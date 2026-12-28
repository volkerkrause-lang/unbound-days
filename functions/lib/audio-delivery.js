import manifest from './audio-assets.json' with {type:'json'};
// Keep the original paths so existing catalogue IDs, range playback,
// verification hashes and offline downloads need not change.
const fail=(status,message,headers={})=>new Response(message,{status,headers:{'Cache-Control':'no-store',...headers}});
export function parseAudioRange(value,size){
 if(value==null||value==='')return null;
 const m=/^bytes=(\d*)-(\d*)$/.exec(value.trim());
 if(!m||(!m[1]&&!m[2]))return false;
 let offset,end;
 if(!m[1]){const suffix=Number(m[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return false;offset=Math.max(0,size-suffix);end=size-1;}
 else{offset=Number(m[1]);end=m[2]?Math.min(size-1,Number(m[2])):size-1;}
 return Number.isSafeInteger(offset)&&Number.isSafeInteger(end)&&offset>=0&&offset<size&&end>=offset?{offset,length:end-offset+1,end}:false;
}
// One-time, idempotent transfer from this immutable deployment's already-public
// approved files. There is no upload endpoint and no user-controlled object key.
const transfers=new Map();
// Temporary migration is restricted to the actual development host.
const migrating=(env,url)=>env.RINGBOUND_AUDIO_MIGRATE==='1'||(env.RINGBOUND_AUDIO_MIGRATE!=='0'&&url.hostname==='unbound-development.pages.dev');
async function populateApprovedObject(context,entry,url){
 const {env}=context,bucket=env.RINGBOUND_AUDIO;
 if(!migrating(env,url)||!env.ASSETS?.fetch)return false;
 if(!transfers.has(entry.key)){
  const work=(async()=>{
   const asset=await env.ASSETS.fetch(new Request(url.origin+url.pathname,{method:'GET'}));
   if(asset.status!==200||!asset.headers.get('Content-Type')?.startsWith('audio/'))return false;
   const declared=Number(asset.headers.get('Content-Length'));if(declared&&declared!==entry.size)return false;
   const bytes=await asset.arrayBuffer();if(bytes.byteLength!==entry.size)return false;
   // R2 validates the digest on PUT; the write is conditional and does not
   // overwrite an already-present object. No browser bytes are accepted.
   await bucket.put(entry.key,bytes,{onlyIf:{etagDoesNotMatch:'*'},sha256:entry.sha256,storageClass:'Standard',
    httpMetadata:{contentType:'audio/mpeg'},customMetadata:{sha256:entry.sha256}});
   return true;
  })().finally(()=>transfers.delete(entry.key));
  transfers.set(entry.key,work);
 }
 return transfers.get(entry.key);
}
export async function onAudioRequest(context){
 const {request,env}=context,url=new URL(request.url);
 // This route is intentionally limited to the allowlist, never customer media.
 const entry=manifest[url.pathname.slice(1)];
 if(!entry)return fail(404,'Audio not found');
 if(!['HEAD','GET'].includes(request.method))return fail(405,'GET or HEAD required');
 const bucket=env?.RINGBOUND_AUDIO;
 if(!bucket)return context.next(); // development until R2 upload/binding verified
 const size=entry.size,etag='"'+entry.sha256+'"';
 const match=request.headers.get('If-None-Match');
 if(match===etag)return new Response(null,{status:304,headers:{ETag:etag,'Cache-Control':'private, max-age=3600'}});
 const requested=request.method==='HEAD'?null:parseAudioRange(request.headers.get('Range'),size);
 if(requested===false)return fail(416,'Range not satisfiable',{'Content-Range':'bytes */'+size,'Accept-Ranges':'bytes'});
 // If-Range mismatch uses the complete file, as required by HTTP.
 const range=request.headers.get('If-Range')&&request.headers.get('If-Range')!==etag?null:requested;
 try{
  const read=()=>request.method==='HEAD'?bucket.head(entry.key):bucket.get(entry.key,range?{range:{offset:range.offset,length:range.length}}:undefined);
  let obj=await read();
  if(!obj&&migrating(env,url)&&request.method==='GET'){
   if(await populateApprovedObject(context,entry,url))obj=await read();
  }
  if(!obj||obj.size!==size||obj.customMetadata?.sha256!==entry.sha256){
   // During the verified migration only, retain the previous static playback
   // if storage is unavailable. When migration finishes, fail closed.
   return migrating(env,url)?context.next():fail(503,'Audio is temporarily unavailable');
  }
  const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(range?range.length:size),'ETag':etag,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff','X-Ringbound-Audio-Source':'R2'};
  if(range)headers['Content-Range']='bytes '+range.offset+'-'+range.end+'/'+size;
  return new Response(request.method==='HEAD'?null:obj.body,{status:range?206:200,headers});
 }catch{return migrating(env,url)?context.next():fail(503,'Audio is temporarily unavailable');}
}

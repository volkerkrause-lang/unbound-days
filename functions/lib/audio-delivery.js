import manifest from './audio-assets.js';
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
export async function onAudioRequest(context){
 const {request,env}=context,url=new URL(request.url);
 // This route is intentionally limited to the allowlist, never customer media.
 const entry=manifest[url.pathname.slice(1)];
 if(!entry)return fail(404,'Audio not found');
 if(!['HEAD','GET'].includes(request.method))return fail(405,'GET or HEAD required');
 const bucket=env?.RINGBOUND_AUDIO;
 if(!bucket){
  // Development Pages publishes audio exclusively through its private binding.
  const host=url.hostname;
  return host==='unbound-development.pages.dev'||host.endsWith('.unbound-development.pages.dev')
    ?fail(503,'Audio is temporarily unavailable'):context.next();
 }
 const size=entry.size,etag='"'+entry.sha256+'"';
 const match=request.headers.get('If-None-Match');
 if(match===etag)return new Response(null,{status:304,headers:{ETag:etag,'Cache-Control':'private, max-age=3600'}});
 const requested=request.method==='HEAD'?null:parseAudioRange(request.headers.get('Range'),size);
 if(requested===false)return fail(416,'Range not satisfiable',{'Content-Range':'bytes */'+size,'Accept-Ranges':'bytes'});
 // If-Range mismatch uses the complete file, as required by HTTP.
 const range=request.headers.get('If-Range')&&request.headers.get('If-Range')!==etag?null:requested;
 try{
  const read=()=>request.method==='HEAD'?bucket.head(entry.key):bucket.get(entry.key,range?{range:{offset:range.offset,length:range.length}}:undefined);
  const obj=await read();
  if(!obj||obj.size!==size||obj.customMetadata?.sha256!==entry.sha256)
   return fail(503,'Audio is temporarily unavailable');
  const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(range?range.length:size),'ETag':etag,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff','X-Ringbound-Audio-Source':'R2'};
  if(range)headers['Content-Range']='bytes '+range.offset+'-'+range.end+'/'+size;
  return new Response(request.method==='HEAD'?null:obj.body,{status:range?206:200,headers});
 }catch{return fail(503,'Audio is temporarily unavailable');}
}

// Defence in depth for an old browser tab: do not let the SDK send an old
// notebook using a different authenticated identity. The server still
// verifies JWT signature, expiry, RLS and auth.uid(); this is not authentication.
const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
const notebookRPC=new Set(['save_notebook','patch_learning_records','read_learning_changes','save_notebook_media_v2','patch_notebook_media_v2','activate_notebook_media_v2']);
function target(path){
 if(path==='/rest/v1/notebooks'||path==='/rest/v1/notebook_imports')return true;
 const match=/^\/rest\/v1\/rpc\/([^/]+)$/.exec(path);return !!match&&notebookRPC.has(match[1]);
}
export function jwtSubject(header){
 if(typeof header!=='string'||header.length>32*1024)return null;
 const match=/^Bearer ([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/i.exec(header);
 if(!match)return null;
 try{
  const raw=atob(match[2].replace(/-/g,'+').replace(/_/g,'/'));
  const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
  const claims=JSON.parse(new TextDecoder().decode(bytes));
  return uuid(claims?.sub)?claims.sub.toLowerCase():null;
 }catch{return null;}
}
const denied=()=>new Response(JSON.stringify({code:'RINGBOUND_NOTEBOOK_SCOPE',message:'Notebook account changed; your device copy is retained. Reload before syncing.'}),{status:401,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export function createBoundNotebookFetch({url,fetcher=fetch}){
 const origin=new URL(url).origin;
 let expected=null,locked=false,selected=false;
 function bind(owner){
  // One session/scope per page, never rebind this transport to another user.
  const normalized=uuid(owner)?owner.toLowerCase():null;
  if(selected&&expected!==normalized){locked=true;return false;}
  if(locked)return false;
  expected=normalized;selected=true;return !!expected;
 }
 function invalidate(){locked=true;}
 const request=async(input,options)=>{
  const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);
  if(u.origin!==origin)return fetcher(input,options);
  let path;try{path=decodeURIComponent(u.pathname).replace(/\/{2,}/g,'/').replace(/\/+$/,'');}catch{return denied();}
  if(!target(path))return fetcher(input,options);
  const headers=new Headers(options?.headers??(typeof input==='object'&&input?.headers?input.headers:undefined));
  const actual=jwtSubject(headers.get('authorization'));
  if(!selected||locked||!expected||actual!==expected)return denied();
  // Fetch exactly the checked request. Do not ask the SDK for another token.
  return fetcher(input,options);
 };
 return {bind,invalidate,fetch:request};
}

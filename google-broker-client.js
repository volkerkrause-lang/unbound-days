// Optional same-origin broker connection. No secrets or provider tokens on disk.
// The browser marker is only a choice of transport and expected Google identity.
export function createIndependentGoogle({scope,active,expected,storage=localStorage,tab=sessionStorage,fetcher=fetch,location=globalThis.location,now=Date.now}){
 const marker=()=>scope()+'-google-independent-v1',pendingKey=()=>scope()+'-google-independent-pending-v1';
 const validSub=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
 const read=(store,key)=>{try{return JSON.parse(store.getItem(key)||'null');}catch{return null;}};
 const selected=()=>{const x=read(storage,marker());return x?.v===1&&validSub(x.account)?x:null;};
 const enabled=()=>Boolean(selected())&&active();
 async function post(action,body){
  const r=await fetcher(new URL('./api/google-oauth/'+action,location.href),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',redirect:'error',keepalive:action==='disconnect'});
  let data;try{data=await r.json();}catch{}
  if(!r.ok)throw Error(data?.status==='account-mismatch'?'The independent Google account does not match this notebook. Disconnect it before setting up a different account.':r.status===503||r.status===404?'Independent automatic Google renewal is not configured or is temporarily unavailable. Use direct session connection for now.':'Independent Google request could not be completed.');
  return data;
 }
 async function start({drive=false}={}){
  if(!active())throw Error('Notebook unavailable.');
  const owner=scope(),sub=expected()||selected()?.account||'';
  const data=await post('start',{expectedSub:sub,drive});
  if(scope()!==owner||!active())throw Error('Notebook changed.');
  const url=new URL(data?.url);
  if(data.status!=='authorize'||url.origin!=='https://accounts.google.com'||url.pathname!=='/o/oauth2/v2/auth')throw Error('Invalid Google authorisation redirect.');
  tab.setItem(pendingKey(),JSON.stringify({v:1,scope:owner,expectedSub:sub,at:now()}));
  location.assign(url.href);
 }
 async function finish(status){
  const owner=scope(),key=pendingKey(),pending=read(tab,key);tab.removeItem(key);
  if(!pending||pending.v!==1||pending.scope!==owner||now()-pending.at>10*60000||!active())return false;
  if(status!=='connected')throw Error(status==='account-mismatch'?'Choose the same Google account. Your previous connection is unchanged.':'Independent Google authorisation was not completed.');
  const data=await post('refresh',{expectedSub:pending.expectedSub||''});
  if(scope()!==owner||!active()||!validSub(data?.account)||data.status!=='connected'||pending.expectedSub&&data.account!==pending.expectedSub)throw Error('Independent Google identity could not be confirmed.');
  storage.setItem(marker(),JSON.stringify({v:1,account:data.account}));
  return true;
 }
 async function invoke(body){
  try {
   if(!enabled())return {data:{status:'disconnected'}};
   const owner=scope(),linked=selected(),sub=expected()||linked.account;
   if(sub!==linked.account)throw Error('Google identity disagrees with the existing notebook.');
   const data=await post('refresh',{expectedSub:sub});
   if(!active()||scope()!==owner||selected()?.account!==linked.account)return {data:{status:'disconnected'}};
   if(data?.accessToken&&data.account!==sub)throw Error('Google account mismatch.');
   return {data};
  }catch(error){return {error};}
 }
 async function disconnect(){storage.removeItem(marker());tab.removeItem(pendingKey());return post('disconnect',{});}
 return {enabled,start,finish,invoke,disconnect,selected};
}

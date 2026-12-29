// Opt-in, device-scoped Google OAuth code broker; independent of Supabase.
// All persistent provider credentials are sealed inside HttpOnly cookies, never returned to JS.
const PREFIX = '/api/google-oauth';
const STATE = '__Host-ringbound-google-state';
const SESSION = '__Host-ringbound-google-session';
const STATE_TTL = 600;
const SESSION_TTL = 90 * 24 * 60 * 60;
const REQUIRED = ['https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/tasks'];
const DRIVE = 'https://www.googleapis.com/auth/drive.file';
const CONTACTS = 'https://www.googleapis.com/auth/contacts.readonly';
const enc = new TextEncoder();
function b64(bytes){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');}
function unb64(value){if(!/^[A-Za-z0-9_-]+$/.test(value))throw Error('encoding');return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(value.length/4)*4,'=')),c=>c.charCodeAt(0));}
function random(){return b64(crypto.getRandomValues(new Uint8Array(32)));}
const jsonHeaders = {'Cache-Control':'no-store, private','Pragma':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
function response(status,body, cookies=[]){
 const h=new Headers({...jsonHeaders,'Content-Type':'application/json; charset=utf-8'});
 for(const c of cookies)h.append('Set-Cookie',c);
 return new Response(JSON.stringify(body),{status,headers:h});
}
function redirect(origin,status,cookies=[]){
 const h=new Headers({...jsonHeaders,Location:origin+'/?google-broker='+status});
 for(const c of cookies)h.append('Set-Cookie',c);
 return new Response(null,{status:303,headers:h});
}
function cookie(name,value,age){return name+'='+value+'; Max-Age='+age+'; Path=/; Secure; HttpOnly; SameSite=Lax';}
function readCookie(req,name){
 const parts=(req.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'='));
 if(parts.length!==1)return '';
 const raw=parts[0].slice(name.length+1);
 return raw.length<=3800?raw:'';
}
function validSub(value){return typeof value==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(value);}
function validToken(value,max=3000){return typeof value==='string'&&value.length>0&&value.length<=max&&!/[\u0000-\u0020\u007f]/.test(value);}
function permittedScopes(value){
 return [...new Set(String(value||'').split(/\s+/).filter(s=>[...REQUIRED,DRIVE,CONTACTS,'openid','email','https://www.googleapis.com/auth/userinfo.email'].includes(s)))];
}
function config(env,url){
 if(env.RINGBOUND_GOOGLE_BROKER_ENABLED!=='true'||!env.RINGBOUND_GOOGLE_CLIENT_ID||!env.RINGBOUND_GOOGLE_CLIENT_SECRET||!env.RINGBOUND_GOOGLE_COOKIE_KEY)return null;
 const origin=env.RINGBOUND_GOOGLE_BROKER_ORIGIN;
 // Exact explicitly enabled origin, no derived Host/header or wildcard trust.
 if(!origin||!origin.startsWith('https://')||url.origin!==origin)return null;
 try{
  const raw=unb64(env.RINGBOUND_GOOGLE_COOKIE_KEY);
  if(raw.byteLength!==32)return null;
  return {origin,raw,clientId:env.RINGBOUND_GOOGLE_CLIENT_ID,secret:env.RINGBOUND_GOOGLE_CLIENT_SECRET,callback:origin+PREFIX+'/callback'};
 }catch{return null;}
}
async function seal(cfg,name,record){
 const key=await crypto.subtle.importKey('raw',cfg.raw,'AES-GCM',false,['encrypt']);
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('ringbound-google-v1:'+cfg.origin+':'+name)},key,enc.encode(JSON.stringify(record)));
 const serialized=b64(new Uint8Array([...iv,...new Uint8Array(data)]));
 if(serialized.length>3500)throw Error('credential too large');
 return serialized;
}
async function unseal(cfg,name,value,now){
 if(!value)return null;
 try{
  const bytes=unb64(value),key=await crypto.subtle.importKey('raw',cfg.raw,'AES-GCM',false,['decrypt']);
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:enc.encode('ringbound-google-v1:'+cfg.origin+':'+name)},key,bytes.slice(12));
  const record=JSON.parse(new TextDecoder().decode(raw));
  if(record.v!==1||!Number.isSafeInteger(record.exp)||record.exp<=now())return null;
  return record;
 }catch{return null;}
}
async function body(req,timeoutMs){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')||'')||Number(req.headers.get('Content-Length'))>2048)throw Error('invalid');
 if(!req.body)throw Error('invalid');
 const reader=req.body.getReader(),bytes=new Uint8Array(2048);let total=0,timedOut=false;
 // A stalled body must not occupy an isolate indefinitely or extend the
 // provider exchange deadline. Cancel and never parse partial input.
 const timer=setTimeout(()=>{timedOut=true;void reader.cancel().catch(()=>{});},timeoutMs);
 try{while(true){const r=await reader.read();if(timedOut)throw Error('timeout');if(r.done)break;if(total+r.value.byteLength>bytes.byteLength){void reader.cancel().catch(()=>{});throw Error('large');}bytes.set(r.value,total);total+=r.value.byteLength;}}
 finally{clearTimeout(timer);reader.releaseLock();}
 const parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,total)));
 if(!parsed||Array.isArray(parsed)||typeof parsed!=='object')throw Error('invalid');
 return parsed;
}
async function googleFetch(fetcher,url,options={}){
 // Never send cookies to Google, follow redirects, or report token-endpoint details.
 return fetcher(url,{...options,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
}
async function token(fetcher,cfg,params){
 const r=await googleFetch(fetcher,'https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:cfg.clientId,client_secret:cfg.secret,...params})});
 const v=await r.json();
 if(!r.ok){
  const invalid=r.status===400&&v.error==='invalid_grant';
  // Fixed, non-sensitive outcome codes only: never copy Google's error text,
  // callback parameters, credentials or account identifiers into the redirect.
  const reason=v.error==='invalid_client'||v.error==='unauthorized_client'?'client-rejected':invalid?'code-rejected':'provider-unavailable';
  return {invalid,reason};
 }
 if(!validToken(v.access_token,8192)||!Number.isFinite(v.expires_in)||v.expires_in<=0)return {};
 return {value:v};
}
async function identity(fetcher,accessToken){
 // A Google access token delivered directly by our code exchange, not client input.
 const r=await googleFetch(fetcher,'https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+accessToken}});
 if(!r.ok)return '';
 const value=await r.json();
 return validSub(value.sub)?value.sub:'';
}
export function createGoogleOAuthBroker({fetcher=fetch,now=Date.now,bodyTimeoutMs=3500}={}){
 // Best-effort per isolate throttling. Cloudflare edge quota/WAF monitoring is still necessary.
 const limits=new Map();
 function rateAllowed(req,path){
  const key=(req.headers.get('CF-Connecting-IP')||'local')+':'+path;
  const time=now();
  for(const [k,v] of limits)if(v.reset<=time)limits.delete(k);
  if(!limits.has(key)&&limits.size>=3000)return false;
  const v=limits.get(key)||{count:0,reset:time+60000};v.count++;limits.set(key,v);
  return v.count<=(path==='/refresh'?12:6);
 }
 return async function handle(req,env){
  const url=new URL(req.url),cfg=config(env,url);
  if(!cfg)return response(503,{status:'unavailable'});
  if(!url.pathname.startsWith(PREFIX+'/'))return response(404,{status:'unavailable'});
  const action=url.pathname.slice(PREFIX.length);
  const expiredState=cookie(STATE,'',0);
  const getSession=()=>unseal(cfg,SESSION,readCookie(req,SESSION),now);
  if(action==='/callback'){
   if(req.method!=='GET')return response(405,{status:'method'});
   const state=await unseal(cfg,STATE,readCookie(req,STATE),now);
   const code=url.searchParams.get('code'),returned=url.searchParams.get('state');
   if(!state||!validToken(state.verifier,128)||!validToken(state.csrf,128)||returned!==state.csrf)
    return redirect(cfg.origin,'state-expired',[expiredState]);
   if(url.searchParams.has('error'))return redirect(cfg.origin,url.searchParams.get('error')==='access_denied'?'consent-denied':'provider-unavailable',[expiredState]);
   if(!validToken(code,4096))return redirect(cfg.origin,'code-rejected',[expiredState]);
   if(!rateAllowed(req,action))return response(429,{status:'retry'});
   let stage='provider-unavailable';
   try{
    const result=await token(fetcher,cfg,{grant_type:'authorization_code',code,redirect_uri:cfg.callback,code_verifier:state.verifier});
    if(!result.value)return redirect(cfg.origin,result.reason||'provider-unavailable',[expiredState]);
    stage='identity-unavailable';
    const t=result.value,sub=await identity(fetcher,t.access_token),old=await getSession();
    if(!sub)return redirect(cfg.origin,'identity-unavailable',[expiredState]);
    if((state.expectedSub&&sub!==state.expectedSub)||(old?.sub&&old.sub!==sub))
     return redirect(cfg.origin,'account-mismatch',[expiredState]);
    const scopes=permittedScopes(t.scope),refresh=t.refresh_token||(old?.sub===sub?old.refreshToken:'');
    if(!REQUIRED.every(s=>scopes.includes(s)))return redirect(cfg.origin,'permissions-missing',[expiredState]);
    if(!validToken(refresh))return redirect(cfg.origin,'renewal-not-issued',[expiredState]);
    const record={v:1,sub,refreshToken:refresh,scopes,exp:now()+SESSION_TTL*1000};
    stage='secure-session-failed';
    return redirect(cfg.origin,'connected',[expiredState,cookie(SESSION,await seal(cfg,SESSION,record),SESSION_TTL)]);
   }catch{return redirect(cfg.origin,stage,[expiredState]);}
  }
  if(!['/start','/refresh','/disconnect'].includes(action))return response(404,{status:'unavailable'});
  if(req.method!=='POST')return response(405,{status:'method'});
  // Same-origin POST plus JSON, no permissive CORS, no wildcard origins.
  if(req.headers.get('Origin')!==cfg.origin||(req.headers.has('Sec-Fetch-Site')&&req.headers.get('Sec-Fetch-Site')!=='same-origin'))
   return response(403,{status:'origin'});
  // Count malformed attempts before reading input. Disconnect remains available
  // to clear this device's cookie even after the start/refresh budget is used.
  if(action!=='/disconnect'&&!rateAllowed(req,action))return response(429,{status:'retry'});
  let input;try{input=await body(req,bodyTimeoutMs);}catch{return response(400,{status:'invalid'});}
  if(input.expectedSub!==undefined&&input.expectedSub!==''&&!validSub(input.expectedSub))return response(400,{status:'invalid'});
  if(action==='/disconnect'){
   // Clear only this device's broker session. Google grant remains intact.
   return response(200,{status:'disconnected'},[cookie(STATE,'',0),cookie(SESSION,'',0)]);
  }
  const session=await getSession();
  if(session?.sub&&input.expectedSub&&session.sub!==input.expectedSub)return response(403,{status:'account-mismatch'});
  if(action==='/start'){
   const csrf=random(),verifier=random(),challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(verifier))));
   const scopes=['openid','email',...REQUIRED,...(input.drive===true?[DRIVE]:[]),...(input.contacts===true?[CONTACTS]:[])];
   const expectedSub=input.expectedSub||session?.sub||'';
   const state={v:1,csrf,verifier,expectedSub,exp:now()+STATE_TTL*1000};
   try{
    const p=new URLSearchParams({client_id:cfg.clientId,redirect_uri:cfg.callback,response_type:'code',scope:scopes.join(' '),access_type:'offline',include_granted_scopes:'true',prompt:'consent select_account',state:csrf,code_challenge:challenge,code_challenge_method:'S256'});
    return response(200,{status:'authorize',url:'https://accounts.google.com/o/oauth2/v2/auth?'+p},[cookie(STATE,await seal(cfg,STATE,state),STATE_TTL)]);
   }catch{return response(503,{status:'unavailable'});}
  }
  if(!session||!validSub(session.sub)||!validToken(session.refreshToken))return response(200,{status:'disconnected'});
  // Existing notebook must provide its expected Google account. For an explicitly
  // connected new device the client first reads the independently verified identity.
  try{
   const result=await token(fetcher,cfg,{grant_type:'refresh_token',refresh_token:session.refreshToken});
   if(result.invalid)return response(200,{status:'reconnect'},[cookie(SESSION,'',0)]);
   if(!result.value)return response(503,{status:'retry'});
   const t=result.value,sub=await identity(fetcher,t.access_token);
   if(!sub||sub!==session.sub)return response(403,{status:'account-mismatch'});
   const scopes=t.scope?permittedScopes(t.scope):session.scopes;
   if(!Array.isArray(scopes)||!REQUIRED.every(s=>scopes.includes(s)))return response(200,{status:'reconnect'});
   const refresh=t.refresh_token||session.refreshToken;
   if(!validToken(refresh))return response(503,{status:'retry'});
   const cookies=[];
   // Rotation only: cookie expiry is intentionally bounded and does not silently extend.
   if(t.refresh_token)cookies.push(cookie(SESSION,await seal(cfg,SESSION,{...session,refreshToken:refresh,scopes}),Math.max(1,Math.floor((session.exp-now())/1000))));
   return response(200,{status:'connected',accessToken:t.access_token,expiresIn:Math.min(3600,t.expires_in),account:sub,scopes},cookies);
  }catch{return response(503,{status:'retry'});}
 };
}
const broker=createGoogleOAuthBroker();
export const onRequest=({request,env})=>broker(request,env);

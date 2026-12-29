// Provider credentials are never included in notebook storage or backups.
export const googleScopes=['https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/tasks','https://www.googleapis.com/auth/drive.file'];
export const birthdayContactsScope='https://www.googleapis.com/auth/contacts.readonly';
export function googleLoginOptions(redirectTo,email,consent=false,birthdayContacts=false){
 return {provider:'google',options:{redirectTo,scopes:[...googleScopes,...(birthdayContacts?[birthdayContactsScope]:[])].join(' '),queryParams:{access_type:'offline',include_granted_scopes:'true',...(consent?{prompt:'consent'}:{}),...(email?{login_hint:email}:{})}}};
}
// New account creation requests identity only. Calendar, Tasks and Drive use
// a separate, optional direct authorisation during first-run setup.
export function googleIdentityLoginOptions(redirectTo){
 return {provider:'google',options:{redirectTo,scopes:'openid email profile',queryParams:{prompt:'select_account'}}};
}
// Supabase persists its own session, but Google credentials belong on the server.
export function authStorage(storage,captureProvider=()=>{}){return {
 getItem:key=>storage.getItem(key),removeItem:key=>storage.removeItem(key),
 setItem(key,value){let clean=value;try{const session=JSON.parse(value);
 // PKCE writes the session before dispatching SIGNED_IN asynchronously.
 // Capture only in memory before stripping provider credentials from disk.
 if(session?.user?.id&&session.provider_token){try{captureProvider(session.user.id,{accessToken:session.provider_token,refreshToken:session.provider_refresh_token||''});}catch{/* Never persist these credentials even if capture fails. */}}
 delete session.provider_token;delete session.provider_refresh_token;clean=JSON.stringify(session);}catch{}storage.setItem(key,clean);}
};}
export function createGoogleSession({invoke,credentials=()=>null,enabled=()=>true,now=Date.now,retryMs=0}){
 let session=null,pending=null,generation=0,retryAt=0,failures=0,lastFailure=0;
 async function restore(force=false){
  if(!enabled())return null;
  if(!force&&session&&session.expiresAt>now()+90000)return session;
  if(pending)return pending;
  if(retryMs&&now()<retryAt)throw Error('Google renewal is temporarily paused. Your local notebook is kept. Use Connect directly to Google if needed.');
  const current=generation;
  pending=(async()=>{
   const tokens=credentials();
   const {data,error}=await invoke({action:tokens?.accessToken?'store':'refresh',...(tokens?.accessToken?tokens:{})});
   if(error){const e=Error('Google connection could not be restored. Check your connection or reconnect in Settings.');e.status=error.context?.status||error.status;throw e;}
   if(current!==generation||!enabled())return null;
   retriesReset();
   if(data?.status==='disconnected'||data?.status==='reconnect'){session=null;return null;}
   if(!data?.accessToken||!data?.account||!Number.isFinite(data.expiresIn))throw Error('Invalid Google connection response.');
   session={...data,expiresAt:now()+data.expiresIn*1000};return session;
  })().catch(error=>{if(current===generation&&retryMs){lastFailure=now();failures++;retryAt=lastFailure+Math.min(error.status===402?7200000:300000,Math.max(error.status===402?300000:retryMs,retryMs*2**Math.min(failures-1,8)));}throw error;}).finally(()=>{pending=null;});
  return pending;
 }
 // A Google 401 invalidates only that cached access token. Do not cancel a
 // renewal already in flight (for example the foreground/background timer).
 function invalidate(token){if(session?.accessToken===token)session=null;}
 function retriesReset(){retryAt=0;failures=0;lastFailure=0;}
 function clear(){generation++;session=null;retriesReset();}
 async function disconnect(){clear();const {error}=await invoke({action:'disconnect'});if(error)throw Error('Google disconnect failed. Try again.');}
 return {restore,invalidate,clear,disconnect};
}


// Auth-js treats HTTP 402 as a terminal refresh failure and may remove an
// expired local session. A billing restriction is not evidence of revocation.
// Map only this project's Auth requests to its retryable service status; retain
// real 401/403 and all PostgREST statuses for normal auth and quota handling.
export function createQuotaSafeAuthFetch({url,fetcher=fetch,now=Date.now,onQuota=()=>{}}){
 const origin=new URL(url).origin;let retryAt=0;
 const temporary=()=>new Response(JSON.stringify({message:'Notebook account service quota unavailable. Local notebook retained.'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 return async(input,options)=>{
  const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);
  if(u.origin!==origin||!u.pathname.startsWith('/auth/v1/'))return fetcher(input,options);
  if(now()<retryAt)return temporary();
  const result=await fetcher(input,options);
  if(result.status===402){retryAt=now()+5*60_000;onQuota();return temporary();}
  return result;
 };
}
// Only trust the already persisted SDK session as a local notebook selector.
// This is never an authorisation mechanism; servers still require valid tokens.
export function localUserAfterAuthOutage({error,before,after}){
 const transient=error?.name==='AuthRetryableFetchError'||[402,500,502,503,504].includes(error?.status);
 if(!transient||!before||!after||before.user?.id!==after.user?.id||before.refresh_token!==after.refresh_token||!after.access_token||!after.refresh_token)return null;
 return /^[a-f0-9-]{36}$/i.test(after.user?.id||'')?after.user:null;
}


// An SDK may retry an expired session for tens of seconds. A stable, already
// persisted identity selects only that device's local notebook; it does not
// grant cloud access. Never fast-open a guest or a different account during
// an OAuth callback or if the persisted credentials have changed.
export async function initialNotebookSession({getSession,readStored,before=readStored(),allowLocalFallback=true,deadlineMs=1500}){
 const transient={status:503};
 const pending=Promise.resolve().then(getSession).catch(error=>({data:{session:null},error}));
 if(!allowLocalFallback||!localUserAfterAuthOutage({error:transient,before,after:before}))return {result:await pending,before};
 const marker=Symbol('local startup');let timer;
 const selected=await Promise.race([pending,new Promise(resolve=>{timer=setTimeout(()=>resolve(marker),deadlineMs)})]);
 clearTimeout(timer);
 if(selected!==marker)return {result:selected,before};
 const cached=localUserAfterAuthOutage({error:transient,before,after:readStored()});
 if(!cached)return {result:await pending,before};
 return {result:{data:{session:null},error:transient},before,pending};
}

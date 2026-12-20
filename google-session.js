// Provider credentials are never included in notebook storage or backups.
export const googleScopes=['https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/tasks','https://www.googleapis.com/auth/drive.file'];
export const birthdayContactsScope='https://www.googleapis.com/auth/contacts.readonly';
export function googleLoginOptions(redirectTo,email,consent=false,birthdayContacts=false){
 return {provider:'google',options:{redirectTo,scopes:[...googleScopes,...(birthdayContacts?[birthdayContactsScope]:[])].join(' '),queryParams:{access_type:'offline',include_granted_scopes:'true',...(consent?{prompt:'consent'}:{}),...(email?{login_hint:email}:{})}}};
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
export function createGoogleSession({invoke,credentials=()=>null,enabled=()=>true,now=Date.now}){
 let session=null,pending=null,generation=0;
 async function restore(force=false){
  if(!enabled())return null;
  if(!force&&session&&session.expiresAt>now()+90000)return session;
  if(pending)return pending;
  const current=generation;
  pending=(async()=>{
   const tokens=credentials();
   const {data,error}=await invoke({action:tokens?.accessToken?'store':'refresh',...(tokens?.accessToken?tokens:{})});
   if(error)throw Error('Google connection could not be restored. Check your connection or reconnect in Settings.');
   if(current!==generation||!enabled())return null;
   if(data?.status==='disconnected'||data?.status==='reconnect'){session=null;return null;}
   if(!data?.accessToken||!data?.account||!Number.isFinite(data.expiresIn))throw Error('Invalid Google connection response.');
   session={...data,expiresAt:now()+data.expiresIn*1000};return session;
  })().finally(()=>{pending=null;});
  return pending;
 }
 // A Google 401 invalidates only that cached access token. Do not cancel a
 // renewal already in flight (for example the foreground/background timer).
 function invalidate(token){if(session?.accessToken===token)session=null;}
 function clear(){generation++;session=null;}
 async function disconnect(){clear();const {error}=await invoke({action:'disconnect'});if(error)throw Error('Google disconnect failed. Try again.');}
 return {restore,invalidate,clear,disconnect};
}

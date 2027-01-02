import {accountConfig} from './account-config.js?v=0.4.539';
import {createBoundNotebookFetch} from './notebook-transport.js?v=0.4.539';
import {deviceAccountDeleted} from './account-device-cleanup.js?v=0.4.539';
import {authStorage,googleLoginOptions,googleIdentityLoginOptions,createQuotaSafeAuthFetch,localUserAfterAuthOutage,initialNotebookSession} from './google-session.js?v=0.4.539';
let providerCredentials=null,providerAccount='';
const identityOnlyKey='ringbound-google-identity-signup-v1';
function clearIdentityOnly(){try{sessionStorage.removeItem(identityOnlyKey);}catch{}}
const captureProvider=(account,tokens)=>{
 // The new signup flow is only for authentication. Never hand its provider
 // token to the legacy notebook-cloud Google service.
 try{const at=Number(sessionStorage.getItem(identityOnlyKey));if(at>0&&Date.now()-at>=0&&Date.now()-at<600000)return;}catch{}
 providerAccount=account;providerCredentials=tokens;
};
export const googleCredentials=()=>providerAccount===user?.id?providerCredentials:null;
export const clearGoogleCredentials=expected=>{if(!expected||providerCredentials===expected){providerCredentials=null;providerAccount='';}};
export const configured=!!(accountConfig.supabaseUrl&&accountConfig.supabasePublishableKey);
export let client=null,user=null,verified=false,recovery=false;
let sdkError='';
export let localOnlyAuth=false;
if(configured){
 try{
 const {createClient}=await import('./supabase-client.js?v=0.4.539');
 const key='sb-'+new URL(accountConfig.supabaseUrl).hostname.split('.')[0]+'-auth-token';
 const readExisting=()=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
 const before=readExisting();
 const notebookTransport=createBoundNotebookFetch({url:accountConfig.supabaseUrl,fetcher:createQuotaSafeAuthFetch({url:accountConfig.supabaseUrl})});
 let notebookSelected=false;
 // A callback must complete before selecting a notebook account. Only normal
 // starts with an intact saved identity may display the local copy early.
 const query=new URLSearchParams(location.search),fragment=new URLSearchParams(location.hash.replace(/^#/,'')),callback=['code','error','error_code','access_token','refresh_token','type'].some(k=>query.has(k)||fragment.has(k));
 client=createClient(accountConfig.supabaseUrl,accountConfig.supabasePublishableKey,{global:{fetch:notebookTransport.fetch},auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:authStorage(localStorage,captureProvider)}});
 client.auth.onAuthStateChange((event,session)=>{if(notebookSelected&&(event==='SIGNED_OUT'||event!=='INITIAL_SESSION'&&(session?.user?.id||null)!==(user?.id||null)))notebookTransport.invalidate();if(event==='PASSWORD_RECOVERY')recovery=true;if(event==='SIGNED_OUT')clearGoogleCredentials();if(session?.user?.id===user?.id&&event==='TOKEN_REFRESHED'){localOnlyAuth=false;}});
 const initial=await initialNotebookSession({getSession:()=>client.auth.getSession(),readStored:readExisting,before,allowLocalFallback:!callback&&!deviceAccountDeleted(before?.user?.id)});
 const {data,error}=initial.result;
 if(error){user=localUserAfterAuthOutage({error,before:initial.before,after:readExisting()});if(!user)throw error;localOnlyAuth=true;sdkError='Notebook account service unavailable; local notebook retained.';}else user=data.session?.user||null;
 if(user&&deviceAccountDeleted(user.id)){user=null;localOnlyAuth=false;clearGoogleCredentials();try{await client.auth.signOut({scope:'local'});}catch{}}
 notebookTransport.bind(user?.id||null);notebookSelected=true;
 // The persisted session selects the local account. It is never server
 // authorisation. A late definitive logout or account change must lock and
 // reload rather than expose or sync the old local notebook under a new user.
 const invalidateScope=()=>{
  notebookTransport.invalidate();
  user=null;verified=false;localOnlyAuth=false;clearGoogleCredentials();
  window.dispatchEvent(new Event('ringbound-auth-scope-invalidated'));
  location.reload();
 };
 const verifyLocal=()=>{
  if(!user||!navigator.onLine||localOnlyAuth)return;
  const sessionUser=user;
  client.auth.getUser().then(async result=>{
   if(user?.id!==sessionUser.id)return;
   if(result.error){if(result.error.status===401||result.error.status===403){notebookTransport.invalidate();user=null;await client.auth.signOut({scope:'local'});return;}throw result.error;}
   if(deviceAccountDeleted(sessionUser.id)||result.data.user?.id!==sessionUser.id){invalidateScope();return;}
   user=result.data.user;verified=true;
  }).catch(e=>{sdkError=e.message;/* retain the scoped offline session if verification is unavailable */});
 };
 if(initial.pending&&user){
  const scoped=user.id;
  void initial.pending.then(result=>{
   if(user?.id!==scoped)return;
   if(result.error&&localUserAfterAuthOutage({error:result.error,before:initial.before,after:readExisting()})?.id===scoped)return;
   if(result.error||result.data?.session?.user?.id!==scoped||deviceAccountDeleted(scoped)){invalidateScope();return;}
   user=result.data.session.user;localOnlyAuth=false;sdkError='';verifyLocal();
  }).catch(()=>{/* The same local scope remains until explicit authentication changes. */});
 }else verifyLocal();
 }catch(e){sdkError=e.message;/* retain scoped offline session if verification unavailable */}
}
export const configurationError=()=>sdkError;
export const redirectURL=()=>new URL('./',location.href).href;
export const result=async promise=>{const r=await promise;if(r.error)throw r.error;return r.data;};
export async function role(){if(!client||!user)return 'user';const data=await result(client.from('profiles').select('role').eq('id',user.id).single());return data.role;}

export async function signInGoogle(consent=false,birthdayContacts=false){clearIdentityOnly();return result(client.auth.signInWithOAuth(googleLoginOptions(redirectURL(),user?.email,consent,birthdayContacts)));}

export async function signInGoogleIdentity(){
 try{sessionStorage.setItem(identityOnlyKey,String(Date.now()));}catch{}
 try{return await result(client.auth.signInWithOAuth(googleIdentityLoginOptions(redirectURL())));}catch(error){clearIdentityOnly();throw error;}
}

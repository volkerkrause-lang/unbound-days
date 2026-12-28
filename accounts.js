import {accountConfig} from './account-config.js?v=0.4.457';
import {deviceAccountDeleted} from './account-device-cleanup.js?v=0.4.457';
import {authStorage,googleLoginOptions,googleIdentityLoginOptions,createQuotaSafeAuthFetch,localUserAfterAuthOutage} from './google-session.js?v=0.4.457';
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
 const {createClient}=await import('./supabase-client.js?v=0.4.457');
 const key='sb-'+new URL(accountConfig.supabaseUrl).hostname.split('.')[0]+'-auth-token';
 const readExisting=()=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
 const before=readExisting();
 client=createClient(accountConfig.supabaseUrl,accountConfig.supabasePublishableKey,{global:{fetch:createQuotaSafeAuthFetch({url:accountConfig.supabaseUrl})},auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:authStorage(localStorage,captureProvider)}});
 client.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY')recovery=true;if(event==='SIGNED_OUT')clearGoogleCredentials();if(session?.user?.id===user?.id&&event==='TOKEN_REFRESHED'){localOnlyAuth=false;}});
 const {data,error}=await client.auth.getSession();
 if(error){user=localUserAfterAuthOutage({error,before,after:readExisting()});if(!user)throw error;localOnlyAuth=true;sdkError='Notebook account service unavailable; local notebook retained.';}else user=data.session?.user||null;
 if(user&&deviceAccountDeleted(user.id)){user=null;localOnlyAuth=false;clearGoogleCredentials();try{await client.auth.signOut({scope:'local'});}catch{}}
 // The persisted session already identifies the local account scope. Verify it
 // in the background so a network round trip cannot hold the notebook screen.
 if(user&&navigator.onLine&&!localOnlyAuth){
  const sessionUser=user;
  client.auth.getUser().then(async result=>{
   if(result.error){if(result.error.status===401||result.error.status===403){if(user?.id===sessionUser.id)user=null;await client.auth.signOut({scope:'local'});return;}throw result.error;}
   if(deviceAccountDeleted(sessionUser.id)){user=null;clearGoogleCredentials();return;}
   user=result.data.user;verified=true;
  }).catch(e=>{sdkError=e.message;/* retain the scoped offline session if verification is unavailable */});
 }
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

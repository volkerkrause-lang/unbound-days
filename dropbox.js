import {cloudConfig} from './cloud-config.js?v=0.4.392';
let token='',expiry=0;
const redirect=()=>location.origin+location.pathname;
export const connected=()=>!!token&&Date.now()<expiry;
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export async function connect(purpose='backup',scope=''){
 if(purpose==='private-backup'&&(!scope||typeof scope!=='string'))throw Error('Choose your notebook before connecting Dropbox.');
 if(!cloudConfig.dropboxAppKey)throw Error('Dropbox connection is awaiting app registration. File backup is available now.');
 const verifier=b64(crypto.getRandomValues(new Uint8Array(48))),state=b64(crypto.getRandomValues(new Uint8Array(24)));
 const challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 sessionStorage.setItem('unbound-dropbox-oauth',JSON.stringify({verifier,state,time:Date.now(),purpose,...(purpose==='private-backup'?{scope}:{})}));
 const p=new URLSearchParams({client_id:cloudConfig.dropboxAppKey,response_type:'code',code_challenge:challenge,code_challenge_method:'S256',state,redirect_uri:redirect(),token_access_type:'online'});
 p.set('token_access_type','online');location.assign('https://www.dropbox.com/oauth2/authorize?'+p);
}
export async function finishAuth(scope=''){
 const p=new URLSearchParams(location.search);if(!p.has('state')||!sessionStorage.getItem('unbound-dropbox-oauth'))return false;
 const pending=JSON.parse(sessionStorage.getItem('unbound-dropbox-oauth'));sessionStorage.removeItem('unbound-dropbox-oauth');history.replaceState(null,'',redirect());
 if(pending.purpose==='private-backup'&&(!scope||scope!==pending.scope))throw Error('Dropbox sign-in did not match this notebook. Connect again.');
 if(p.get('state')!==pending.state||Date.now()-pending.time>600000||Date.now()<pending.time)throw Error('Dropbox sign-in expired. Try again.');if(p.has('error'))throw Error('Dropbox connection was cancelled.');
 const r=await fetch('https://api.dropboxapi.com/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code:p.get('code'),client_id:cloudConfig.dropboxAppKey,code_verifier:pending.verifier,redirect_uri:redirect()})});
 const data=await r.json();if(!r.ok)throw Error(data.error_description||'Dropbox sign-in failed.');token=data.access_token;expiry=Date.now()+data.expires_in*1000;return pending.purpose||'backup';
}
async function api(route,body){if(!connected())throw Error('Reconnect Dropbox to resume backups.');const r=await fetch('https://api.dropboxapi.com/2/'+route,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error(r.status===401?'Reconnect Dropbox to resume backups.':'Dropbox could not complete this backup request.');return r.json();}
export async function listBackups(){let r;try{r=await api('files/list_folder',{path:'/Unbound Days'});}catch(e){if(!connected())throw e;await api('files/create_folder_v2',{path:'/Unbound Days',autorename:false});return [];}
 let entries=[...r.entries];while(r.has_more){r=await api('files/list_folder/continue',{cursor:r.cursor});entries.push(...r.entries);}return entries.filter(x=>x['.tag']==='file'&&x.name.startsWith('unbound-days-')&&x.name.endsWith('.json')).map(x=>({id:x.path_lower,name:x.name,createdTime:x.server_modified})).sort((a,b)=>b.createdTime.localeCompare(a.createdTime));}
export async function backupNotebook(data,device){if(!connected())throw Error('Reconnect Dropbox to resume backups.');const path='/Unbound Days/unbound-days-'+new Date().toISOString().replace(/:/g,'-')+'-'+device+'.json';const r=await fetch('https://content.dropboxapi.com/2/files/upload',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/octet-stream','Dropbox-API-Arg':JSON.stringify({path,mode:'add',autorename:false,mute:true})},body:JSON.stringify(data)});if(!r.ok)throw Error('Dropbox backup failed. Your writing remains on this device.');const x=await r.json();return {id:x.path_lower,createdTime:x.server_modified};}
export async function readBackup(path){if(!/^\/unbound days\/unbound-days-[^/]+\.json$/i.test(path))throw Error('Invalid backup path.');if(!connected())throw Error('Reconnect Dropbox to read backups.');const r=await fetch('https://content.dropboxapi.com/2/files/download',{method:'POST',headers:{Authorization:'Bearer '+token,'Dropbox-API-Arg':JSON.stringify({path})}});if(!r.ok)throw Error('Dropbox copy could not be read.');return r.json();}
export async function uploadTravelAttachment(file,tripId,bookingId){if(!connected())throw Error('Connect Dropbox before adding an attachment.');const clean=file.name.replace(/[\\/:*?"<>|]/g,'_').slice(0,150),folder='/Unbound Days/Travel/'+tripId+'/'+bookingId,path=folder+'/'+clean;let current='';for(const part of folder.split('/').filter(Boolean)){current+='/'+part;const create=await fetch('https://api.dropboxapi.com/2/files/create_folder_v2',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({path:current,autorename:false})});if(!create.ok&&create.status!==409)throw Error('Dropbox could not create the trip attachment folder.');}const r=await fetch('https://content.dropboxapi.com/2/files/upload',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/octet-stream','Dropbox-API-Arg':JSON.stringify({path,mode:'add',autorename:true,mute:true})},body:file});if(!r.ok)throw Error('Dropbox could not store this attachment.');return r.json();}
export async function downloadTravelAttachment(path){if(!connected())throw Error('Reconnect Dropbox to open this attachment.');if(!/^\/unbound days\/travel\/[^/]+\/[^/]+\/[^/]+$/i.test(path))throw Error('Invalid Dropbox attachment path.');const r=await fetch('https://content.dropboxapi.com/2/files/download',{method:'POST',headers:{Authorization:'Bearer '+token,'Dropbox-API-Arg':JSON.stringify({path})}});if(!r.ok)throw Error('Dropbox could not open this attachment.');return r.blob();}
export function disconnect(){token='';expiry=0;}


// Optional, explicitly invoked personal backup session. The token never
// leaves memory; reloading or expiry requires a fresh Dropbox authorisation.
export async function openPersonalBackupSession(isActive=()=>true){
 if(!connected()||!isActive())throw Error('Connect Dropbox before creating a private backup.');
 const captured=token,until=expiry;
 const active=()=>isActive()&&token===captured&&expiry===until&&connected();
 let retryAt=0;
 async function request(host,route,options={}){
  if(!active())throw Error('Dropbox or notebook account changed.');
  if(Date.now()<retryAt)throw Object.assign(Error('Dropbox is busy. Try again later; local writing is safe.'),{status:429,retryAt});
  const response=await fetch(host+'/2/'+route,{method:'POST',...options,headers:{...options.headers,Authorization:'Bearer '+captured}});
  if(!active())throw Error('Dropbox or notebook account changed.');
  if(!response.ok){
   let data={};try{data=await response.json();}catch{}
   const status=response.status,summary=typeof data.error_summary==='string'?data.error_summary:'';
   if(status===429){
    const raw=response.headers.get('Retry-After'),seconds=Number(raw);
    retryAt=Date.now()+Math.max(60000,raw&&Number.isFinite(seconds)?seconds*1000:0);
   }
   throw Object.assign(Error(status===401?'Reconnect Dropbox to continue.':status===429?'Dropbox is busy. Your writing remains local.':'Dropbox could not complete the private backup request.'),{status,summary,retryAt});
  }
  return response;
 }
 const api=async(route,body)=>{
  const result=await request('https://api.dropboxapi.com',route,{headers:{'Content-Type':'application/json'},body:JSON.stringify(body??null)});
  const value=await result.json();if(!active())throw Error('Dropbox or notebook account changed.');return value;
 };
 const content=async(route,args,body)=>{
  const options={headers:{'Dropbox-API-Arg':JSON.stringify(args),...(body?{'Content-Type':'application/octet-stream'}:{})},...(body?{body}:{})};
  const response=await request('https://content.dropboxapi.com',route,options);
  const value=route==='files/download'?await response.blob():await response.json();
  if(!active())throw Error('Dropbox or notebook account changed.');return value;
 };
 // Require a confirmed stable provider account, not an unverified app token
 // or a guessed e-mail address. The user's name and e-mail are never stored.
 const profile=await api('users/get_current_account',null);
 if(typeof profile.account_id!=='string'||!profile.account_id||!active())throw Error('Dropbox account could not be verified.');
 return {identity:profile.account_id,active,api,content};
}

// Personal OneDrive private backup authorisation only; never a live-sync provider.
import {cloudConfig} from './cloud-config.js?v=0.4.392';
import {MAX_BACKUP_BYTES} from './backup-recovery.js?v=0.4.392';
const SESSION='unbound-onedrive-oauth-v1',PREFIX='unbound-onedrive.';
export const RETURN='unbound-onedrive-return-v1';
const AUTH='https://login.microsoftonline.com/consumers/oauth2/v2.0/',GRAPH='https://graph.microsoft.com/v1.0';
export const SCOPE='https://graph.microsoft.com/Files.ReadWrite.AppFolder';
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const random=n=>b64(crypto.getRandomValues(new Uint8Array(n)));
export const configured=()=>/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(cloudConfig.oneDriveClientId||'');
const callback=()=>new URL('./onedrive-return.html',location.href).href;
export function createConnection({clientId=cloudConfig.oneDriveClientId,redirect=callback,storage=()=>sessionStorage,navigate=url=>location.assign(url),request=(...args)=>fetch(...args),now=()=>Date.now()}={}){
 let accessToken='',expiresAt=0,owner='',generation=0,retryAt=0;
 const connected=account=>!!account&&owner===account&&!!accessToken&&now()<expiresAt;
 function disconnect(){generation++;accessToken='';expiresAt=0;owner='';retryAt=0;try{storage().removeItem(SESSION);storage().removeItem(RETURN);}catch{}}
 async function connect(account){
  if(!clientId||!account)throw Error('OneDrive setup is required.');
  disconnect();
  const verifier=random(48),state=PREFIX+random(24),uri=redirect();
  const challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
  storage().setItem(SESSION,JSON.stringify({state,verifier,account,uri,time:now()}));
  navigate(AUTH+'authorize?'+new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri:uri,scope:SCOPE,state,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'}));
 }
 async function finishAuth(account){
  let q,pending;try{const returned=storage().getItem(RETURN);if(!returned)return false;q=new URLSearchParams(returned);pending=JSON.parse(storage().getItem(SESSION)||'null');}catch{disconnect();throw Error('OneDrive sign-in could not be read. Connect again.');}
  if(!q.get('state')?.startsWith(PREFIX))return false;
  disconnect();
  if(!clientId||!pending||pending.account!==account||pending.uri!==redirect()||pending.state!==q.get('state'))throw Error('OneDrive sign-in did not match this notebook. Connect again.');
  if(now()-pending.time>600000||now()<pending.time||q.has('error')||!q.get('code'))throw Error('OneDrive sign-in expired or was cancelled.');
  const epoch=generation,r=await request(AUTH+'token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',client_id:clientId,redirect_uri:pending.uri,code:q.get('code'),code_verifier:pending.verifier,scope:SCOPE})}),token=await r.json().catch(()=>null);
  if(!r.ok||!token?.access_token||!Number.isFinite(Number(token.expires_in))||Number(token.expires_in)<=0||epoch!==generation)throw Error('OneDrive could not be connected. Try again.');
  accessToken=token.access_token;expiresAt=now()+Math.min(Number(token.expires_in),3600)*1000;owner=account;return true;
 }
 async function openPersonalBackupSession(account,isActive=()=>true){
  if(!connected(account)||!isActive())throw Error('Connect your OneDrive before using private backups.');
  const epoch=generation,captured=accessToken;
  const active=()=>generation===epoch&&connected(account)&&accessToken===captured&&isActive();
  const check=()=>{if(!active())throw Error('OneDrive or notebook account changed.');};
  async function graph(path,options={}){
   check();if(now()<retryAt)throw Object.assign(Error('OneDrive is busy. Try again later.'),{status:429,retryAt});
   const url=new URL(path.startsWith('/')?GRAPH+path:path);
   if(url.origin!=='https://graph.microsoft.com'||!url.pathname.startsWith('/v1.0/')||url.username||url.password||url.hash)throw Error('Invalid OneDrive request.');
   const response=await request(url.href,{...options,headers:{...options.headers,Authorization:'Bearer '+captured},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'});
   check();
   if(!response.ok){
    if(response.status===429){
     const header=response.headers.get('Retry-After'),seconds=Number(header);
     retryAt=now()+Math.max(60000,header&&Number.isFinite(seconds)?seconds*1000:Math.max(0,(Date.parse(header)||0)-now()));
    }
    let data={};try{data=await response.json();}catch{}
    check();
    throw Object.assign(Error(response.status===401?'Reconnect OneDrive to continue.':response.status===429?'OneDrive is busy. Your notebook remains local.':'OneDrive could not complete this request.'),{status:response.status,code:typeof data.error?.code==='string'?data.error.code:'',retryAt});
   }
   const value=await response.json();check();return {status:response.status,value};
  }
  const {value:folder}=await graph('/me/drive/special/approot?$select=id,folder,parentReference');
  // Derive the stable storage identity from the authorised app folder; never
  // trust an unverified JWT, email address or identity from the notebook.
  const rootId=folder?.id,driveId=folder?.parentReference?.driveId;
  if(!folder?.folder||typeof rootId!=='string'||!rootId||typeof driveId!=='string'||!driveId)throw Error('The OneDrive app folder could not be verified.');
  async function download(urlString,size){
   check();const url=new URL(urlString);
   // Microsoft supplies an expiring preauthenticated URL. Never attach the
   // Graph token or retain this URL. Fail closed if the host is unrecognised.
   if(url.protocol!=='https:'||url.username||url.password||url.hash||url.port||!(/(^|\.)(1drv\.com|onedrive\.com|microsoftpersonalcontent\.com)$/i.test(url.hostname)))throw Error('Unsupported OneDrive download address.');
   if(!Number.isSafeInteger(size)||size<1||size>MAX_BACKUP_BYTES)throw Error('OneDrive backup is too large to read safely.');
   const response=await request(url.href,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'});
   check();if(!response.ok)throw Error('OneDrive backup could not be downloaded.');
   const reader=response.body?.getReader();if(!reader)throw Error('OneDrive backup could not be read safely.');
   let length=0;const parts=[];
   try{while(true){const {done,value}=await reader.read();check();if(done)break;length+=value.byteLength;if(length>size){await reader.cancel();throw Error('OneDrive backup size changed.');}parts.push(value);}}finally{reader.releaseLock();}
   if(length!==size)throw Error('OneDrive backup size changed.');
   return new Blob(parts);
  }
  check();return {identity:JSON.stringify([driveId,rootId]),rootId,driveId,active,graph,download};
 }
 return {connect,finishAuth,connected,disconnect,openPersonalBackupSession};
}
const connection=createConnection();
export const {connect,finishAuth,connected,disconnect,openPersonalBackupSession}=connection;

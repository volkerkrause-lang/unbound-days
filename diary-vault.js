// Ringbound's single current diary edition. The earlier development diary is
// deliberately isolated as a rollback archive, never written or opened by this edition. All private records and media use independently
// authenticated AES-GCM ciphertext; no passphrase or raw key is persisted.
const enc=new TextEncoder(),dec=new TextDecoder(),ITERATIONS=600000;
export const vaultPrefix='note:diary:current:';
export const vaultConfigKey=vaultPrefix+'config';
export const vaultRecordKey=id=>vaultPrefix+'record:'+id;
export const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id);
const random=n=>crypto.getRandomValues(new Uint8Array(n));
export const b64=buf=>{const a=new Uint8Array(buf);let out='';for(let i=0;i<a.length;i+=32768)out+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(out).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
export const unb64=s=>{if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid encrypted data');const raw=atob(s.replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(raw,c=>c.charCodeAt(0));};
const aes=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function passwordKey(pass,salt,iterations=ITERATIONS){
 if(typeof pass!=='string'||pass.length>1024||iterations!==ITERATIONS||salt.length!==16)throw Error('Invalid passphrase settings');
 const material=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function sealBytes(key,bytes,aad){
 const iv=random(12),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(aad),tagLength:128},key,bytes);
 return {iv:b64(iv),cipher:b64(cipher)};
}
async function openBytes(key,value,aad){
 const iv=unb64(value?.iv),cipher=unb64(value?.cipher);if(iv.length!==12||cipher.length<16)throw Error('Invalid encrypted data');
 return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(aad),tagLength:128},key,cipher));
}
export function validVault(config){return !!config&&config.version===1&&validId(config.id)&&config.iterations===ITERATIONS&&typeof config.salt==='string'&&config.password?.iv&&config.password?.cipher&&config.recovery?.iv&&config.recovery?.cipher;}
export async function createVault(passphrase){
 if(typeof passphrase!=='string'||passphrase.trim().length<12||/^\d+$/.test(passphrase))throw Error('Use a passphrase of at least 12 characters, not a short PIN.');
 const master=random(32),recovery=random(32),salt=random(16),id=crypto.randomUUID();
 try{
  const passKey=await passwordKey(passphrase,salt),recoveryKey=await aes(recovery);
  const config={version:1,id,iterations:ITERATIONS,salt:b64(salt),password:await sealBytes(passKey,master,'ringbound-diary:password:'+id),recovery:await sealBytes(recoveryKey,master,'ringbound-diary:recovery:'+id)};
  return {config,key:await aes(master),recoveryCode:b64(recovery)};
 }finally{master.fill(0);recovery.fill(0);}
}
export async function unlockVaultMaterial(config,credential,{recovery=false}={}){
 if(!validVault(config))throw Error('Diary encryption settings are invalid.');
 let raw;
 try{
  const wrap= recovery?await aes(unb64(String(credential).trim())):await passwordKey(credential,unb64(config.salt),config.iterations);
  raw=await openBytes(wrap,recovery?config.recovery:config.password,'ringbound-diary:'+(recovery?'recovery:':'password:')+config.id);
  if(raw.length!==32)throw Error('Invalid master key');
  return raw.slice();
 }catch{throw Error('The passphrase or recovery code did not unlock this diary.');}finally{raw?.fill(0);}
}
export async function unlockVault(config,credential,options){const raw=await unlockVaultMaterial(config,credential,options);try{return await aes(raw);}finally{raw.fill(0);}}
/* The extra lock is device-local. The diary's master key and all ciphertext
   remain unchanged when the owner changes modes. A no-lock device retains a
   nonextractable WebCrypto wrapping key, never the raw master or recovery code. */
const localAAD=(vault,mode)=>'ringbound-diary:local-protection:'+vault+':'+mode;
export const protectionModes=Object.freeze({none:'No additional lock',pin:'PIN protection',password:'Password protection',biometric:'Fingerprint / Face ID protection'});
export function validProtection(p,config){return !!p&&p.version===1&&p.vault===config?.id&&Object.hasOwn(protectionModes,p.mode)&&(p.mode==='biometric'?p.device?.vault===config.id:!!p.wrapped?.iv&&!!p.wrapped?.cipher&&(p.mode==='none'?p.key?.type==='secret'&&p.key.extractable===false:typeof p.salt==='string'));}
export async function makeProtection(config,raw,mode,credential='',options={}){
 if(!validVault(config)||raw.length!==32||!Object.hasOwn(protectionModes,mode))throw Error('Invalid diary protection.');
 if(mode==='biometric')return {version:1,vault:config.id,mode,device:await registerDeviceMaterial(config,raw,options)};
 if(mode==='pin'&&!/^\d{6,12}$/.test(credential))throw Error('Choose a numerical PIN of 6–12 digits.');
 if(mode==='password'&&(typeof credential!=='string'||credential.trim().length<12||/^\d+$/.test(credential)))throw Error('Choose a password of at least 12 characters.');
 const p={version:1,vault:config.id,mode},salt=random(16);
 const wrap=mode==='none'?await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']):await passwordKey(credential,salt);
 if(mode==='none')p.key=wrap;else p.salt=b64(salt);
 p.wrapped=await sealBytes(wrap,raw,localAAD(config.id,mode));return p;
}
export async function openProtectionMaterial(config,p,credential='',options={}){
 if(!validProtection(p,config))throw Error('Diary protection is not available on this device.');
 if(p.mode==='biometric')return unlockDeviceMaterial(config,p.device,options);
 let raw;try{const wrap=p.mode==='none'?p.key:await passwordKey(credential,unb64(p.salt));raw=await openBytes(wrap,p.wrapped,localAAD(config.id,p.mode));if(raw.length!==32)throw Error('Invalid key');return raw.slice();}
 catch{throw Error(p.mode==='pin'?'Incorrect PIN.':p.mode==='password'?'Incorrect diary password.':'This device cannot open the diary key. Use your recovery code.');}finally{raw?.fill(0);}
}
export async function openProtection(config,p,credential='',options={}){const raw=await openProtectionMaterial(config,p,credential,options);try{return await aes(raw);}finally{raw.fill(0);}}
export async function createUnprotectedVault(){
 const secret=b64(random(32)),made=await createVault(secret),raw=await unlockVaultMaterial(made.config,secret);
 try{made.config.defaultProtection='none';return {...made,protection:await makeProtection(made.config,raw,'none'),recoverySeal:await sealBytes(made.key,enc.encode(made.recoveryCode),'ringbound-diary:local-recovery:'+made.config.id)};}finally{raw.fill(0);}
}
export const importDiaryMaterial=aes;
export async function sealLocalRecovery(key,config,code){return sealBytes(key,enc.encode(code),'ringbound-diary:local-recovery:'+config.id);}
export async function revealLocalRecovery(key,config,sealed){return dec.decode(await openBytes(key,sealed,'ringbound-diary:local-recovery:'+config.id));}
export async function encryptRecord(key,vault,id,value,parent=null){
 if(!validId(id)||!validId(vault))throw Error('Invalid diary record');
 const revision=crypto.randomUUID(),aad='ringbound-diary:record:'+vault+':'+id+':'+revision+':'+(parent||'');
 const data=enc.encode(JSON.stringify(value));
 if(data.length>180000)throw Error('This entry is too long. Start another entry or use an attachment.');
 return {version:1,vault,id,revision,parent,...await sealBytes(key,data,aad)};
}
export async function decryptRecord(key,vault,id,envelope){
 if(envelope?.version!==1||envelope.vault!==vault||envelope.id!==id||!validId(envelope.revision)||envelope.parent!==null&&!validId(envelope.parent))throw Error('Diary record does not belong here.');
 const aad='ringbound-diary:record:'+vault+':'+id+':'+envelope.revision+':'+(envelope.parent||'');
 return JSON.parse(dec.decode(await openBytes(key,envelope,aad)));
}
export async function encryptMedia(key,vault,id,blob){
 if(!validId(vault)||!validId(id)||!blob?.size||blob.size>64*1024*1024)throw Error('Choose a file under 64 MB.');
 const iv=random(12),bytes=await blob.arrayBuffer(),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('ringbound-diary:media:'+vault+':'+id),tagLength:128},key,bytes);
 return new Blob([enc.encode('RBV1'),iv,cipher],{type:'application/octet-stream'});
}
export async function decryptMedia(key,vault,id,blob,type='application/octet-stream'){
 const bytes=new Uint8Array(await blob.arrayBuffer());if(dec.decode(bytes.subarray(0,4))!=='RBV1'||bytes.length<32)throw Error('Invalid diary attachment');
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(4,16),additionalData:enc.encode('ringbound-diary:media:'+vault+':'+id),tagLength:128},key,bytes.subarray(16));
 return new Blob([plain],{type});
}
// Own account-scoped encrypted recovery store, independent of the notebook
// cloud quota. Each transaction commits before any optional notebook mirror.
export function createVaultStorage(scope){
 const db=()=>new Promise((resolve,reject)=>{const q=indexedDB.open('ringbound-diary-current-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('objects');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
 const path=id=>JSON.stringify([scope,id]);
 async function transaction(mode,run){
  const database=await db();return new Promise((resolve,reject)=>{const t=database.transaction('objects',mode),s=t.objectStore('objects');let request;
   try{request=run(s);}catch(e){database.close();reject(e);return;}
   t.oncomplete=()=>{database.close();resolve(request?.result);};t.onerror=t.onabort=()=>{database.close();reject(t.error||Error('Diary storage failed'));};});
 }
 return {
  get:id=>transaction('readonly',s=>s.get(path(id))),
  put:(id,value)=>transaction('readwrite',s=>s.put(value,path(id))),
  putMany:values=>transaction('readwrite',s=>{for(const [id,value] of Object.entries(values))s.put(value,path(id));}),
  async list(){
   const database=await db();return new Promise((resolve,reject)=>{
    const t=database.transaction('objects','readonly'),s=t.objectStore('objects'),request=s.openCursor(),rows=[];
    request.onsuccess=()=>{const cursor=request.result;if(!cursor)return;try{const [owner,id]=JSON.parse(cursor.key);if(owner===scope)rows.push({id,value:cursor.value});}catch{}cursor.continue();};
    t.oncomplete=()=>{database.close();resolve(rows);};t.onerror=t.onabort=()=>{database.close();reject(t.error||Error('Diary storage failed'));};
   });
  },
  async requestPersistence(){try{return !!(await navigator.storage?.persist?.());}catch{return false;}}
 };
}
export const parseEnvelope=value=>{try{return typeof value==='string'?JSON.parse(value):value;}catch{return null;}};
// Return local vs remote decision without trusting device wall clocks.
export function reconciliation(local,remote){
 if(!local)return remote?'remote':'none';
 if(!remote)return 'local';
 if(local.envelope.revision===remote.revision)return 'same';
 if(local.pending&&(local.envelope.parent===remote.revision||local.ancestors?.includes(remote.revision)))return 'local';
 if(!local.pending&&remote.parent===local.envelope.revision)return 'remote';
 // Any divergent or unknown lineage is kept as a separate recovery copy,
 // never overwritten. Other devices may have made multiple edits.
 return 'conflict';
}
// Optional device credential: WebAuthn PRF output wraps the same master key.
// A biometric prompt alone does not decrypt anything. If PRF is unavailable,
// the passphrase/recovery method remains the only supported unlock.
const deviceAAD=(vault,origin,id)=>'ringbound-diary:device:'+vault+':'+origin+':'+id;
function deviceOptions(credential,salt,hostname){return {publicKey:{challenge:random(32),rpId:hostname,allowCredentials:[{type:'public-key',id:unb64(credential)}],userVerification:'required',timeout:60000,extensions:{prf:{eval:{first:salt}}}}};}
function prfResult(credential){const value=credential?.getClientExtensionResults?.()?.prf?.results?.first;return value?new Uint8Array(value):null;}
export async function registerDeviceUnlock(config,passphrase,options){const raw=await unlockVaultMaterial(config,passphrase);try{return await registerDeviceMaterial(config,raw,options);}finally{raw.fill(0);}}
async function registerDeviceMaterial(config,raw,{credentials=globalThis.navigator?.credentials,origin=globalThis.location?.origin,hostname=globalThis.location?.hostname}={}){
 if(!validVault(config)||!credentials?.create||!credentials?.get||!origin||!hostname)throw Error('Secure device unlock is not supported on this browser.');
 let secret;
 try{
  const salt=random(32),cred=await credentials.create({publicKey:{rp:{name:'Ringbound',id:hostname},user:{id:random(32),name:'Ringbound diary',displayName:'Ringbound private diary'},challenge:random(32),pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'preferred',userVerification:'required'},attestation:'none',timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
  if(!cred?.rawId)throw Error('Device registration was not completed.');
  const id=b64(cred.rawId);secret=prfResult(cred);
  if(!secret){const auth=await credentials.get(deviceOptions(id,salt,hostname));if(!auth?.rawId||b64(auth.rawId)!==id)throw Error('Device credential was not confirmed.');secret=prfResult(auth);}
  if(secret?.length!==32)throw Error('This device does not provide the secure encryption extension. Continue using your passphrase.');
  return {version:1,vault:config.id,origin,credential:id,salt:b64(salt),wrapped:await sealBytes(await aes(secret),raw,deviceAAD(config.id,origin,id))};
 }finally{secret?.fill(0);}
}
async function unlockDeviceMaterial(config,descriptor,{credentials=globalThis.navigator?.credentials,origin=globalThis.location?.origin,hostname=globalThis.location?.hostname}={}){
 if(!validVault(config)||descriptor?.version!==1||descriptor.vault!==config.id||descriptor.origin!==origin||!credentials?.get)throw Error('Device unlock is unavailable here. Use your passphrase.');
 let raw,secret;
 try{
  const credential=await credentials.get(deviceOptions(descriptor.credential,unb64(descriptor.salt),hostname));
  if(!credential?.rawId||b64(credential.rawId)!==descriptor.credential)throw Error('Unexpected credential');
  secret=prfResult(credential);if(secret?.length!==32)throw Error('Secure device encryption extension unavailable');
  raw=await openBytes(await aes(secret),descriptor.wrapped,deviceAAD(config.id,origin,descriptor.credential));
  return raw.slice();
 }catch{throw Error('Device unlock did not complete. Use your passphrase or recovery code.');}finally{raw?.fill(0);secret?.fill(0);}
}

export async function unlockWithDevice(config,descriptor,options){const raw=await unlockDeviceMaterial(config,descriptor,options);try{return await aes(raw);}finally{raw.fill(0);}}

// Restart is only offered when a passwordless vault has no usable local
// device wrapper. Explicit PIN/password/biometric locks are never bypassed.
export function canRestartUnlinkedDiary(config,protection,deviceUnlock){
 return validVault(config)&&config.defaultProtection==='none'&&!validProtection(protection,config)&&deviceUnlock?.vault!==config.id;
}
// Keep all ciphertext and legacy settings; only the active vault index changes.
// Keys use a distinct namespace so archived records never appear in the new book.
export const retiredVaultKey=(vault,id='config')=>vaultPrefix+'retired:'+vault+':'+id;
export function archiveDiaryMirror(config,remote){
 const patch={[retiredVaultKey(config.id)]:JSON.stringify(config)};
 for(const [k,value] of Object.entries(remote||{})){
  if(!k.startsWith(vaultPrefix+'record:'))continue;
  const envelope=parseEnvelope(value);
  if(envelope?.vault!==config.id||!envelope.cipher||!envelope.iv)continue;
  patch[retiredVaultKey(config.id,'record:'+k.slice((vaultPrefix+'record:').length))]=value;
  patch[k]=JSON.stringify({version:1,retired:true,vault:config.id,id:envelope.id});
 }
 return patch;
}

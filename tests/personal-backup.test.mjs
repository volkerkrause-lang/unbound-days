import test from 'node:test';
import assert from 'node:assert/strict';
import {createPersonalBackupWriter,createDriveBackupAdapter,createDropboxBackupAdapter,PERSONAL_BACKUP_FORMAT,validatePersonalBackup} from '../personal-backup.js';

const state=()=>({version:1,events:[{id:'private-event',title:'Fixture'}],tasks:[],notes:[],collections:[],habits:[],entries:{'day:2026-12-24:notes':'test note'},ink:{},settings:{cover:1,backupProvider:'dropbox',googleClientId:'client'},cachedGoogle:[{id:'external'}],_cloud:{revision:19,base:{secret:'unneeded'}}});
function driveFixture({lost=false,corrupt=false,quota=false}={}){
 let active=true,sequence=0,creates=0,reads=0;
 const files=new Map();
 const request=async(path,opts)=>{
  assert.ok(active);
  if(path.startsWith('drive/v3/about'))return {storageQuota:{usage:'1000',limit:'9000'}};
  if(path.includes('generateIds'))return {ids:['drive-ID-'+ ++sequence]};
  if(path.startsWith('upload/')){
   creates++;if(quota)throw Object.assign(Error('quota'),{status:403});
   const b=Buffer.from(await opts.body.arrayBuffer()),boundary=opts.headers['Content-Type'].split('boundary=')[1],metadata=JSON.parse(b.subarray(b.indexOf('\r\n\r\n')+4,b.indexOf('\r\n--')).toString());
   let marker=Buffer.from('\r\n\r\n'),start=b.indexOf(marker,b.indexOf('\r\n--')+1)+marker.length,end=b.lastIndexOf('\r\n--'+boundary+'--');
   const bytes=new Blob([b.subarray(start,end)],{type:metadata.mimeType});
   const meta={...metadata,createdTime:'2026-12-24T02:00:00Z',size:String(bytes.size)};
   assert.equal(meta.parents,undefined);assert.equal(meta.permissions,undefined);files.set(meta.id,{meta,bytes});
   if(lost)throw Error('lost upload reply');return meta;
  }
  if(path.startsWith('drive/v3/files?')){
   const q=new URLSearchParams(path.split('?')[1]).get('q'),ns=/namespace' and value='([a-f0-9]+)'/.exec(q)[1];
   return {files:[...files.values()].filter(x=>x.meta.appProperties.namespace===ns).map(x=>x.meta)};
  }
  const id=path.split('/').pop().split('?')[0],file=files.get(id);
  if(!file)throw Object.assign(Error('not found'),{status:404});
  if(path.includes('alt=media')){reads++;return corrupt?new Blob(['wrong']):file.bytes;}
  return file.meta;
 };
 return {session:{identity:'google-fixture',active:()=>active,request},files,counts:()=>({creates,reads}),stop:()=>{active=false;}};
}
function dropboxFixture({lost=false,quota=false,corrupt=false,forbidden=false}={}){
 const dirs=new Set(),files=new Map();let active=true,uploads=0,reads=0;
 const fail=(status,summary)=>Object.assign(Error(summary),{status,summary});
 const api=async(route,args)=>{
  assert.ok(active);
  if(route==='users/get_space_usage')return {used:100,allocation:{'.tag':'individual',allocated:999}};
  const path=args?.path?.toLowerCase();
  if(route==='files/list_folder'){
   if(forbidden)throw fail(403,'not_permitted');
   if(!dirs.has(path))throw fail(409,'path/not_found/');
   return {entries:[...files.values()].filter(f=>f.meta.path_lower.startsWith(path+'/')).map(f=>({...f.meta,'.tag':'file'})),has_more:false};
  }
  if(route==='files/create_folder_v2'){
   assert.ok(!forbidden);
   if(dirs.has(path))throw fail(409,'path/conflict/folder/');
   dirs.add(path);return {};
  }
  if(route==='files/get_metadata'){
   if(!files.has(path))throw fail(409,'path/not_found/');
   return {...files.get(path).meta,'.tag':'file'};
  }
  throw Error('Unexpected '+route);
 };
 const content=async(route,args,blob)=>{
  assert.ok(active);
  const path=args.path.toLowerCase();
  if(route==='files/upload'){
   uploads++;if(quota)throw fail(409,'path/insufficient_space/');
   assert.equal(args.mode,'add');assert.equal(args.autorename,false);assert.equal(args.strict_conflict,true);
   if(files.has(path))throw fail(409,'path/conflict/file/');
   const meta={name:args.path.split('/').pop(),path_lower:path,server_modified:'2026-12-24T02:00:00Z'};
   files.set(path,{meta,blob});
   if(lost)throw Error('lost reply');return meta;
  }
  if(route==='files/download'){
   reads++;
   if(!files.has(path))throw fail(409,'path/not_found/');
   return corrupt?new Blob(['wrong']):files.get(path).blob;
  }
  throw Error('Unexpected '+route);
 };
 return {session:{identity:'dropbox-fixture',active:()=>active,api,content},dirs,files,counts:()=>({uploads,reads}),stop:()=>{active=false;}};
}
const writer=(provider,scope='unbound-days-v1-account-fixture',options={})=>createPersonalBackupWriter({provider,scope,...options});
test('Google private backup uses immutable namespace, verifies full payload, deduplicates unchanged and never stores canonical base/cache',async()=>{
 const f=driveFixture(),p=createDriveBackupAdapter(f.session),w=writer(p),s=state(),snapshot=structuredClone(s);
 const result=await w.save(s);assert.equal(result.status,'saved');assert.equal(f.counts().creates,1);assert.equal(f.counts().reads,1);
 const list=await w.list();assert.equal(list.length,1);assert.deepEqual(await w.quota(),{used:1000,limit:9000});
 const value=await w.read(list[0]);assert.equal(value.format,PERSONAL_BACKUP_FORMAT);assert.equal(value.data.events[0].title,'Fixture');
 assert.equal(value.data._cloud,undefined);assert.equal(value.data.cachedGoogle,undefined);assert.equal(value.data.settings.backupProvider,undefined);
 assert.equal(value.data.settings.googleClientId,undefined);assert.equal(value.data.settings.cover,1);
 assert.deepEqual(s,snapshot);assert.equal((await w.save(s)).status,'unchanged');assert.equal(f.counts().creates,1);
 // A different device scope neither lists nor reads the first notebook, even
 // with the same storage login. No writes are involved.
 const other=writer(p,'other-scope');assert.deepEqual(await other.list(),[]);await assert.rejects(other.read(list[0]),/another namespace/);
});
test('Google lost mutation response checks that exact allocated ID; no duplicate mutation',async()=>{
 const f=driveFixture({lost:true}),w=writer(createDriveBackupAdapter(f.session));
 const result=await w.save(state());assert.equal(result.status,'saved');assert.deepEqual(f.counts(),{creates:1,reads:1});
});
test('Corrupt Google backup and quota failure do not report success or mutate notebook',async()=>{
 const s=state(),snapshot=structuredClone(s);
 for(const flags of [{corrupt:true},{quota:true}]){
  const f=driveFixture(flags),w=writer(createDriveBackupAdapter(f.session));await assert.rejects(w.save(s));assert.equal(f.counts().creates,1);
 }
 assert.deepEqual(s,snapshot);
});
test('Dropbox supports immutable backup, online-only auth session, bounded backup count, quota and full readback',async()=>{
 const f=dropboxFixture(),p=createDropboxBackupAdapter(f.session),w=writer(p,'scope',{maxCopies:1}),s=state();
 const first=await w.save(s);assert.equal(first.status,'saved');assert.equal(f.dirs.size,2);assert.equal((await w.list()).length,1);
 assert.deepEqual(await w.quota(),{used:100,limit:999});assert.equal((await w.read(first.file)).data.entries['day:2026-12-24:notes'],'test note');
 assert.equal((await w.save(s)).status,'unchanged');assert.equal(f.counts().uploads,1);
 s.entries['day:2026-12-24:notes']='another draft';await assert.rejects(w.save(s),/limit reached/);
 assert.equal(f.files.size,1);assert.equal(f.counts().uploads,1);
 f.stop();await assert.rejects(w.list(),/account changed/);
});
test('Dropbox quota, forbidden listing, lost reply and corrupt contents never cause a write retry or create folder after denied listing',async()=>{
 const lost=dropboxFixture({lost:true}),w=writer(createDropboxBackupAdapter(lost.session));
 assert.equal((await w.save(state())).status,'saved');assert.equal(lost.counts().uploads,1);
 const denied=dropboxFixture({forbidden:true});await assert.rejects(writer(createDropboxBackupAdapter(denied.session)).save(state()),/not_permitted/);assert.equal(denied.dirs.size,0);assert.equal(denied.counts().uploads,0);
 for(const flags of [{quota:true},{corrupt:true}]){const f=dropboxFixture(flags);await assert.rejects(writer(createDropboxBackupAdapter(f.session)).save(state()));assert.equal(f.counts().uploads,1);}
});
test('Changing account scope during backup read prevents completion',async()=>{
 const f=driveFixture(),p=createDriveBackupAdapter(f.session);let active=true;
 const read=p.read;p.read=async(...args)=>{const bytes=await read(...args);active=false;return bytes;};
 const w=writer(p,'scope',{active:()=>active});await assert.rejects(w.save(state()),/account changed/);
});
test('backup validation rejects format, scope, content changes and invalid checksums',async()=>{
 const f=driveFixture(),w=writer(createDriveBackupAdapter(f.session));const result=await w.save(state()),value=await w.read(result.file);
 for(const v of [{...value,format:'unbound-days-recovery-v3'},{...value,namespace:'b'.repeat(64)},{...value,data:{...value.data,notes:[{id:'edited'}]}},{...value,checksum:'not-a-checksum'}]){
  await assert.rejects(validatePersonalBackup(v,value.namespace,value.checksum),/could not be verified/);
 }
});
test('Private Dropbox OAuth callback must match starting notebook, and account-specific session expires/disconnects without token storage',async()=>{
 const Dropbox=await import('../dropbox.js');
 const mem=new Map(),requests=[],orig={location:globalThis.location,sessionStorage:globalThis.sessionStorage,history:globalThis.history,fetch:globalThis.fetch};
 let nav='';
 try{
  globalThis.location={origin:'https://example.test',pathname:'/index.html',search:'',assign:url=>{nav=url;}};
  globalThis.sessionStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
  globalThis.history={replaceState:()=>{}};
  globalThis.fetch=async(url,opts)=>{
   requests.push({url,opts});
   if(url.endsWith('/oauth2/token'))return new Response(JSON.stringify({access_token:'synthetic-token',expires_in:100}),{status:200});
   if(url.endsWith('/users/get_current_account'))return new Response(JSON.stringify({account_id:'synthetic-account',email:'not-in-backup@example.test'}),{status:200});
   throw Error('Unexpected request');
  };
  await assert.rejects(Dropbox.connect('private-backup'),/Choose your notebook/);
  await Dropbox.connect('private-backup','scope-A');let auth=new URL(nav).searchParams;assert.equal(auth.get('token_access_type'),'online');assert.equal(auth.get('code_challenge_method'),'S256');
  globalThis.location.search='?'+new URLSearchParams({state:auth.get('state'),code:'test-code'});
  await assert.rejects(Dropbox.finishAuth('scope-B'),/did not match/);assert.equal(requests.length,0);assert.equal(mem.size,0);
  await Dropbox.connect('private-backup','scope-A');auth=new URL(nav).searchParams;globalThis.location.search='?'+new URLSearchParams({state:auth.get('state'),code:'test-code'});
  assert.equal(await Dropbox.finishAuth('scope-A'),'private-backup');assert.equal(mem.size,0);
  const session=await Dropbox.openPersonalBackupSession();assert.equal(session.identity,'synthetic-account');assert.equal(mem.size,0);assert.equal(session.accessToken,undefined);
  assert.equal(session.active(),true);Dropbox.disconnect();assert.equal(session.active(),false);
 }finally{
  Dropbox.disconnect();for(const [k,v] of Object.entries(orig)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
 }
});

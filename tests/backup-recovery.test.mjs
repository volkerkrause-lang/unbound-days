import test from 'node:test';
import assert from 'node:assert/strict';
import {RECOVERY_FORMAT,canonicalJSON,digestText,confirmedRecovery,encodeRecovery,readBackupValue,backupData,autoBackupDelay,AUTO_INTERVAL_MS,createRecoveryWriter,rollingToTrash} from '../backup-recovery.js';
import {cloudContent} from '../account-sync.js';
const account='a'.repeat(64);
const notebook=(title='Task')=>({version:1,events:[],tasks:[{id:'t',title,deleted:true,googleTask:{account:'fixture',list:'l',id:'g',etag:'x',base:{title,deleted:true}},taskConflict:{reason:'missing'}}],notes:[],collections:[],habits:[],travel:{trips:[],attachments:[]},entries:{writing:'A handwritten note with unicode: é, 日本語'},ink:{'day:2027-01-01:ink':Array.from({length:1000},(_,i)=>({points:[{x:i,y:2}],color:'#000000'}))},trash:[],bookmarks:[],settings:{cover:1,googleClientId:'device-only',selectedCalendars:['fixture'],favorites:[]},cachedGoogle:[{id:'cache',title:'Unrelated cache'}],googleCalendars:[]});
function state(revision,title){const n=notebook(title);return {...n,_cloud:{revision,base:cloudContent(n)}};}
const date='2027-01-05T12:00:00Z';
const record=async(revision,title)=>confirmedRecovery(state(revision,title),'Saved to cloud','device-fixture',new Date(date));
function fakeProvider({conditional=true}={}){
 const files=new Map();let serial=0,tick=Date.parse(date),probes=0,updates=0,creates=0,trash=[],beforeUpdate=null;
 const meta=f=>({...f.meta,appProperties:{...f.meta.appProperties}});
 const provider={
  folder:async()=> 'recovery-folder',
  list:async()=>Array.from(files.values()).filter(f=>!f.meta.trashed).map(meta),
  read:async id=>files.get(id).blob,
  meta:async id=>meta(files.get(id)),
  create:async(folder,name,props,blob)=>{creates++;const id='file'+(++serial),f={meta:{id,name,appProperties:props,createdTime:new Date(tick).toISOString(),modifiedTime:new Date(tick).toISOString(),etag:'etag1'},blob};files.set(id,f);return meta(f);},
  supportsConditional:async()=>{probes++;return conditional;},
  update:async(id,name,props,blob,etag)=>{if(beforeUpdate)await beforeUpdate();let f=files.get(id);if(f.meta.etag!==etag)throw Object.assign(new Error('Precondition failed'),{status:412});updates++;f.meta={...f.meta,name,appProperties:props,modifiedTime:new Date(tick).toISOString(),etag:'etag'+(updates+1)};f.blob=blob;return meta(f);},
  markVerified:async id=>{files.get(id).meta.appProperties.verified='yes';},
  trash:async id=>{trash.push(id);files.get(id).meta.trashed=true;}
 };
 return {provider,files,get creates(){return creates;},get updates(){return updates;},get probes(){return probes;},trash,advance(ms){tick+=ms},now:()=>tick,beforeUpdate(fn){beforeUpdate=fn;}};
}
test('confirmed recovery excludes both merge bases and regenerable cache, preserves ink, tombstones and conflicts',async()=>{
 const r=await record(4);
 assert.equal(r.format,RECOVERY_FORMAT);
 assert.equal(r.sourceRevision,4);
 assert.equal(r.base,undefined);
 assert.equal(r.data._cloud,undefined);
 assert.equal(r.data.cachedGoogle,undefined);
 assert.equal(r.data.settings.googleClientId,undefined);
 assert.deepEqual(r.data.ink,notebook().ink);
 assert.deepEqual(r.data.tasks,notebook().tasks);
 const altered=state(4);altered.tasks[0].title='unsynced';
 assert.equal(await confirmedRecovery(altered,'Saved to cloud','d'),null);
 assert.equal(await confirmedRecovery(state(4),'Saving…','d'),null);
 assert.equal(canonicalJSON({b:1,a:2}),canonicalJSON({a:2,b:1}));
});
test('gzip roundtrip is lossless, plain v2 and raw notebook backups still read',async()=>{
 const r=await record(4),encoded=await encodeRecovery(r);
 assert.ok(encoded.size<encoded.rawSize);
 assert.deepEqual(await readBackupValue(encoded.blob),r);
 const legacy={format:'unbound-days-snapshot-v2',device:'fixture',revision:'uuid',base:notebook(),data:notebook()};
 assert.deepEqual(backupData(await readBackupValue(new Blob([JSON.stringify(legacy)]))),legacy.data);
 assert.deepEqual(backupData(await readBackupValue(new Blob([JSON.stringify(notebook())]))),notebook());
 await assert.rejects(readBackupValue(new Blob([JSON.stringify({...r,checksum:'f'.repeat(64)})])),/checksum/);
 const damaged=new Uint8Array(await encoded.blob.arrayBuffer());damaged[damaged.length-1]^=255;
 if(encoded.suffix.endsWith('.gz'))await assert.rejects(readBackupValue(new Blob([damaged])));
});
test('first backup and subsequent verified revisions reuse the same canonical ID, skip duplicate uploads and obey shared interval',async()=>{
 const f=fakeProvider(),a=createRecoveryWriter({provider:f.provider,account,now:f.now}),b=createRecoveryWriter({provider:f.provider,account,now:f.now});
 const one=await a.save(await record(1,'first'));
 assert.equal(one.status,'saved');assert.equal(f.creates,2);
 assert.equal((await b.save(await record(1,'first'))).status,'unchanged');assert.equal(f.creates,2);
 assert.equal((await b.save(await record(2,'second'))).status,'waiting');assert.equal(f.updates,0);
 f.advance(AUTO_INTERVAL_MS+10);
 const two=await b.save(await record(2,'second'));assert.equal(two.status,'saved');assert.equal(two.file.id,one.file.id);assert.equal(f.updates,1);assert.equal(f.creates,2);
 const old=await a.save(await record(1,'first'),{force:true});assert.equal(old.status,'newer');assert.equal(f.updates,1);
 assert.equal((await readBackupValue(await f.provider.read(one.file.id))).sourceRevision,2);
});
test('without proven conditional update support, keep canonical unchanged and create verified rolling copy only at safe cadence',async()=>{
 const f=fakeProvider({conditional:false}),writer=createRecoveryWriter({provider:f.provider,account,now:f.now});
 const first=await writer.save(await record(1,'first'));f.advance(AUTO_INTERVAL_MS+1);
 const next=await writer.save(await record(2,'second'));
 assert.equal(next.status,'rolling-only');assert.equal(next.deferred,true);assert.equal(f.updates,0);
 f.advance(86400_000);
 const daily=await writer.save(await record(2,'second'));assert.equal(daily.status,'rolling-only');assert.equal(f.updates,0);assert.equal(f.creates,3);
 assert.equal((await readBackupValue(await f.provider.read(first.file.id))).sourceRevision,1);
 assert.equal((await readBackupValue(await f.provider.read(daily.file.id))).sourceRevision,2);
});
test('concurrent newer write between metadata read and update causes precondition failure, never overwrite',async()=>{
 const f=fakeProvider(),a=createRecoveryWriter({provider:f.provider,account,now:f.now}),b=createRecoveryWriter({provider:f.provider,account,now:f.now});
 const first=await a.save(await record(1,'first'));f.advance(AUTO_INTERVAL_MS+10);
 f.beforeUpdate(async()=>{f.beforeUpdate(null);await b.save(await record(3,'third'),{force:true});});
 const result=await a.save(await record(2,'second'),{force:true});
 assert.equal(result.status,'retry');assert.equal((await readBackupValue(await f.provider.read(first.file.id))).sourceRevision,3);
});
test('read-back corruption stops before rolling retention, leaves existing old copies untouched',async()=>{
 const f=fakeProvider(),w=createRecoveryWriter({provider:f.provider,account,now:f.now});
 const oldProviderRead=f.provider.read;
 const first=await w.save(await record(1,'first'));f.advance(AUTO_INTERVAL_MS+1);
 f.provider.read=async id=>id===first.file.id?new Blob(['{}']):oldProviderRead(id);
 await assert.rejects(w.save(await record(2,'second')),/could not be verified/);
 assert.equal(f.trash.length,0);assert.equal(f.creates,2);
});
test('retention touches only the new verified rolling namespace, never a legacy or current or unverified file',()=>{
 const make=(day,i,kind='rolling',verified='yes',owner=account)=>({id:'r'+i,createdTime:day+'T00:00:00Z',appProperties:{unboundRecovery:'3',account:owner,kind,verified,day,sourceRevision:String(i)}});
 const files=Array.from({length:40},(_,i)=>make(new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10),i));
 files.push(make('2026-12-01',99,'current'),make('2026-12-01',98,'rolling','no'),make('2026-12-01',97,'rolling','yes','other'),{id:'legacy',createdTime:'2026-12-01T00:00:00Z'});
 const toTrash=rollingToTrash(files,account,Date.parse('2027-01-10T00:00:00Z'));
 assert.ok(toTrash.length>0);assert.ok(toTrash.every(f=>f.appProperties.kind==='rolling'&&f.appProperties.verified==='yes'&&f.appProperties.account===account));assert.ok(!toTrash.some(f=>f.id==='legacy'));
});
test('auto backup waits for idle and throttles at five minutes',()=>{assert.equal(autoBackupDelay(100_000,100_000),300_000);assert.equal(autoBackupDelay(100_000,400_000),20_000);});

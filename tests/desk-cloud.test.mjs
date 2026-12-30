import test from 'node:test';
import assert from 'node:assert/strict';
import {deskCloudNamespace,deskCloudHeads,deskCloudPlan,deskMeta,syncDeskGallery,createDeskDrive} from '../desk-cloud.js';
import {sha256} from '../private-media.js';
const first={name:'Walnut photo',description:'A cosy desk',deleted:false};
const removed=deskMeta(null);
const hash='a'.repeat(64);
const op=(id,data,parents=[],kind='asset',h=hash)=>({id,hash:h,data,parents,kind,type:'image/jpeg',size:3});
function fakeCloud(){
 const rows=[],blobs=new Map();let photoUploads=0,downloads=0,edits=0;
 return {rows,async list(){return structuredClone(rows);},async create(h,data,parents,blob){const r=op('file'+(rows.length+1),data,parents,blob?'asset':'edit',h);rows.push(r);if(blob){photoUploads++;blobs.set(h,blob);}else edits++;return r;},async read(a){downloads++;return blobs.get(a.hash);},get counts(){return {photoUploads,downloads,edits}}};
}
function device(drive){
 const local=new Map();let base={};
 return {local,get base(){return base;},async sync(){const result=await syncDeskGallery({drive,local:new Map(local),base,apply:async(id,old,data,blob)=>{if(data.deleted)local.set(id,{id,deleted:true});else local.set(id,{id,...data,blob});return true;}});base=result.base;return result;}};
}
test('two devices merge photographs, only transfer changed metadata, then sync deletion without photos reappearing',async()=>{
 const drive=fakeCloud(),phone=device(drive),ipad=device(drive);
 const blob=new Blob(['abc'],{type:'image/jpeg'});phone.local.set(hash,{id:hash,...first,blob});
 assert.equal((await phone.sync()).uploaded,1);assert.equal((await ipad.sync()).downloaded,1);
 assert.equal(ipad.local.get(hash).name,first.name);
 await phone.sync();await ipad.sync();assert.deepEqual(drive.counts,{photoUploads:1,downloads:1,edits:0});
 ipad.local.get(hash).name='My library';await ipad.sync();await phone.sync();
 assert.equal(phone.local.get(hash).name,'My library');assert.deepEqual(drive.counts,{photoUploads:1,downloads:1,edits:1});
 phone.local.set(hash,{id:hash,deleted:true});await phone.sync();await ipad.sync();assert.equal(ipad.local.get(hash).deleted,true);
 await ipad.sync();const desktop=device(drive);await desktop.sync();assert.equal(desktop.local.has(hash),false);
 assert.deepEqual(drive.counts,{photoUploads:1,downloads:1,edits:2});
});
test('independent additions from offline devices become available to both',async()=>{
 const cloud=fakeCloud(),a=device(cloud),b=device(cloud),h2='b'.repeat(64);
 const blob=new Blob(['abc'],{type:'image/jpeg'});a.local.set(hash,{...first,blob});b.local.set(h2,{...first,name:'Second',blob});
 await a.sync();await b.sync();await a.sync();assert.equal(a.local.size,2);assert.equal(b.local.size,2);assert.equal(cloud.counts.photoUploads,2);
});
test('simultaneous conflicting metadata and delete never overwrite',()=>{
 const remote=deskCloudHeads([op('a',first),op('b',{...first,name:'Remote'},['a'],'edit')]);
 assert.equal(deskCloudPlan(new Map([[hash,{...first,name:'Local'}]]),{[hash]:first},remote)[0].kind,'conflict');
 assert.equal(deskCloudPlan(new Map([[hash,{deleted:true}]]),{[hash]:first},remote)[0].kind,'conflict');
 const fork=deskCloudHeads([op('a',first),op('b',{...first,name:'Remote'},['a'],'edit'),op('c',removed,['a'],'edit')]);
 assert.equal(fork.get(hash).data,null);
 assert.throws(()=>deskCloudHeads([op('b',first,['a'],'edit')]),/verified/);
});
test('a missing local photo is recovered, not treated as a deletion; unseen deletion does not erase local photo',()=>{
 const remote=deskCloudHeads([op('a',first)]);
 assert.equal(deskCloudPlan(new Map(),{[hash]:first},remote)[0].kind,'pull');
 const tombstone=deskCloudHeads([op('a',first),op('b',removed,['a'],'edit')]);
 assert.equal(deskCloudPlan(new Map([[hash,first]]),{},tombstone)[0].kind,'conflict');
 assert.equal(deskCloudPlan(new Map([[hash,{deleted:true}]]),{[hash]:first},remote)[0].kind,'push');
});
test('account namespaces differ and interrupted cloud session stops before applying',async()=>{
 assert.notEqual(await deskCloudNamespace('a'),await deskCloudNamespace('b'));let active=true,applied=false;
 const cloud=fakeCloud();await cloud.create(hash,first,[],new Blob(['abc'],{type:'image/jpeg'}));
 const read=cloud.read;cloud.read=async a=>{const b=await read(a);active=false;return b;};
 await assert.rejects(syncDeskGallery({drive:cloud,local:new Map(),active:()=>active,apply:async()=>{applied=true;return true;}}),/paused/);assert.equal(applied,false);
});
test('Drive adapter restricts namespace, creates private immutable files, checks binary checksum',async()=>{
 const id=await sha256(new TextEncoder().encode('abc')),namespace=await deskCloudNamespace('demo');let metadata,uploads=0,active=true;
 const blob=new Blob(['abc'],{type:'image/jpeg'});
 const session={active:()=>active,request:async(path,options)=>{
  if(path.startsWith('drive/v3/files?')&&new URLSearchParams(path.split('?')[1]).get('q')?.includes("name = 'Ringbound'"))return {files:[{id:'fixture-ringbound-folder',name:'Ringbound',mimeType:'application/vnd.google-apps.folder',ownedByMe:true,shared:false,trashed:false,capabilities:{canAddChildren:true},permissions:[{type:'user',role:'owner'}]}]};
  if(path.includes('generateIds'))return {ids:['file123']};
  if(path.startsWith('upload/')){uploads++;assert.match(path,/ignoreDefaultVisibility=true/);const txt=await options.body.text();metadata=JSON.parse(txt.split('\r\n')[3]);assert.deepEqual(metadata.parents,['fixture-ringbound-folder']);return {...metadata,size:'3',sha256Checksum:id};}
  if(path.includes('alt=media'))return blob;
  if(path.startsWith('drive/v3/files?'))return {files:[{...metadata,size:'3',sha256Checksum:id}]};
  throw Error(path);
 }};
 const drive=createDeskDrive({session,namespace});const asset=await drive.create(id,first,[],blob);
 assert.equal(uploads,1);assert.equal((await drive.list())[0].id,'file123');assert.equal(await (await drive.read(asset)).text(),'abc');
 metadata.appProperties.namespace='b'.repeat(64);await assert.rejects(drive.list(),/verified/);
 active=false;await assert.rejects(drive.list(),/account changed/);
});

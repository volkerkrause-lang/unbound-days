import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPrivateMediaFile,uploadPrivateMedia,downloadPrivateMedia,privateMediaKey,privateMediaItems,privateMediaAccount,sha256} from '../private-media.js';
import {notebookSectionPatch,reconstructNotebookSectionDelta} from '../account-sync.js';
const file=new File(['private fixture'],'Study notes.txt',{type:'text/plain'});
function fixture({lost=false,corrupt=false}={}){
 let meta,contents,posts=0,gets=0,active=true;
 const request=async(path,options)=>{
  assert.ok(active);
  if(path.includes('generateIds'))return {ids:['drive-1']};
  if(options.method==='POST'){
   posts++;
   const text=await options.body.text();
   meta=JSON.parse(text.split('\r\n\r\n')[1].split('\r\n--')[0]);
   assert.equal(meta.id,'drive-1');assert.equal(meta.parents,undefined);assert.equal(meta.permissions,undefined);
   contents=file;meta={...meta,size:String(file.size),trashed:false};
   if(lost)throw Error('Network disconnected');
   return meta;
  }
  gets++;assert.match(path,/files\/drive-1/);
  return path.includes('alt=media')?(corrupt?new Blob(['wrong']):contents):meta;
 };
 return {request,active:()=>active,identity:'google-A',id:()=> 'ref-1',disable:()=>{active=false;},counts:()=>({posts,gets})};
}
test('Drive attachment sends bytes once, stores only private reference, and reload downloads verified original',async()=>{
 const f=fixture(),ref=await uploadPrivateMedia(file,f);
 assert.equal(ref.account,await privateMediaAccount('google-A'));assert.equal(ref.sha256,await sha256(await file.arrayBuffer()));
 assert.equal(ref.data,undefined);assert.equal(ref.webViewLink,undefined);assert.equal(ref.account.includes('google-A'),false);
 const key=privateMediaKey('note-1',ref.id),entries={'idea:note-1:attachments':'[{"legacy":"kept"}]',[key]:JSON.stringify(ref)};
 assert.deepEqual(privateMediaItems(JSON.parse(JSON.stringify(entries)),'note-1'),[ref]);assert.deepEqual(privateMediaItems(entries,'other'),[]);
 assert.equal(await (await downloadPrivateMedia(ref,f)).text(),await file.text());
 assert.equal(f.counts().posts,1);
 assert.deepEqual(await uploadPrivateMedia(file,{...f,existing:[ref]}),ref);assert.equal(f.counts().posts,1);
 const base={entries:{'idea:note-1:attachments':entries['idea:note-1:attachments']}},next={entries};
 assert.deepEqual(notebookSectionPatch(base,next),{[key]:entries[key]});
 const delta=reconstructNotebookSectionDelta(base,1,2,{base_revision:1,revision:2,changes:{[key]:entries[key]}});assert.equal(delta.data.entries[key],entries[key]);
 const gone={...entries,[key]:JSON.stringify({...ref,deleted:true})};
 assert.deepEqual(privateMediaItems(gone,'note-1'),[]);
 assert.equal(gone['idea:note-1:attachments'],entries['idea:note-1:attachments']);
});
test('lost POST response is recovered only through exact metadata read, no duplicate upload',async()=>{
 const f=fixture({lost:true});const ref=await uploadPrivateMedia(file,f);assert.equal(ref.fileId,'drive-1');assert.deepEqual(f.counts(),{posts:1,gets:1});
});
test('mismatch/account change, corrupt media and unsupported file cannot expose or save contents',async()=>{
 const f=fixture({corrupt:true}),ref=await uploadPrivateMedia(file,f);
 const before=f.counts();
 await assert.rejects(downloadPrivateMedia(ref,{...f,identity:'other'}),/same Google account/);assert.deepEqual(f.counts(),before);
 await assert.rejects(downloadPrivateMedia(ref,f),/could not be verified/);
 f.disable();await assert.rejects(uploadPrivateMedia(file,f),/Connect Google Drive/);
 assert.throws(()=>checkPrivateMediaFile(new File(['<html>'],'bad.html',{type:'text/html'})),/supported image/);
});
test('unconfirmed file never gets a notebook reference',async()=>{
 let posts=0;const f={identity:'a',active:()=>true,request:async(path,options)=>{if(path.includes('generateIds'))return {ids:['x']};if(options.method==='POST'){posts++;throw Error('network');}throw Error('offline');}};
 await assert.rejects(uploadPrivateMedia(file,f),/could not be confirmed/);assert.equal(posts,1);
});
test('opaque diary media is permitted only with the encrypted container header',async()=>{
 const encrypted=new File(['RBV1',new Uint8Array(48)],'ringbound-diary-example.rbvault',{type:'application/octet-stream'});
 assert.doesNotThrow(()=>checkPrivateMediaFile(encrypted));
 let calls=0;const request=async()=>{calls++;throw Error('unexpected');};
 await assert.rejects(uploadPrivateMedia(new File(['plain private text'],'ringbound-diary-example.rbvault',{type:'application/octet-stream'}),{request,active:()=>true,identity:'a'}),/not encrypted/);assert.equal(calls,0);
 assert.throws(()=>checkPrivateMediaFile(new File(['RBV1'],'arbitrary.bin',{type:'application/octet-stream'})),/supported image/);
});

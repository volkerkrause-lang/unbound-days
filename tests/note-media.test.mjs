import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareFormNoteAttachment,stageFormNoteAttachment} from '../note-media.js';

test('new Smart Form attachments use supported formats and bounded notebook size',async()=>{
 const file={name:'Room plan.png',type:'image/png',size:4};
 const deps={read:async()=> 'data:image/png;base64,QUJDRA==',id:()=> 'test-id'};
 assert.deepEqual(await prepareFormNoteAttachment(file,deps),{id:'test-id',name:'Room plan.png',type:'image/png',data:'data:image/png;base64,QUJDRA==',width:100,left:0});
 await assert.rejects(prepareFormNoteAttachment({...file,size:3*1024*1024+1},deps),/smaller than 3 MB/);
 await assert.rejects(prepareFormNoteAttachment({...file,type:'image/svg+xml'},deps),/supported image/);
 await assert.rejects(prepareFormNoteAttachment({...file,size:0},deps),/with content/);
 await assert.rejects(prepareFormNoteAttachment(file,{...deps,read:async()=> 'data:text/html;base64,QUJDRA=='}),/could not be read/);
});

test('notebook attachment staging preserves existing data and references an identical file only once',()=>{
 const first={id:'old',name:'Memo.txt',type:'text/plain',data:'data:text/plain;base64,QUJDRA=='};
 const next={...first,id:'new'},different={...next,name:'Budget.txt'};
 const raw=JSON.stringify([first,{id:'legacy',type:'other',data:'kept'}]);
 assert.deepEqual(stageFormNoteAttachment(raw,next),{id:'old',raw,added:false});
 const result=stageFormNoteAttachment(raw,different);
 assert.equal(result.id,'new');assert.equal(result.added,true);
 assert.deepEqual(JSON.parse(result.raw),[...JSON.parse(raw),different]);
 for(const invalid of ['broken','{}','null'])assert.throws(()=>stageFormNoteAttachment(invalid,next),/Existing attachments were kept/);
});

test('large new raster attachment transmits only optimised image with matching MIME',async()=>{
 const file={name:'Original.jpg',type:'image/jpeg',size:8000000},media={type:'image/webp',size:4};
 const result=await prepareFormNoteAttachment(file,{optimise:async(given,profile)=>{assert.equal(given,file);assert.equal(profile.dimension,2200);return media;},read:async given=>{assert.equal(given,media);return 'data:image/webp;base64,QUJDRA==';},id:()=> 'optimised'});
 assert.equal(result.type,'image/webp');assert.equal(result.name,'Original.jpg');
 const pdf={name:'Original.pdf',type:'application/pdf',size:4};
 const document=await prepareFormNoteAttachment(pdf,{optimise:()=>assert.fail('PDF must not be re-encoded'),read:async()=> 'data:application/pdf;base64,QUJDRA==',id:()=> 'pdf'});
 assert.equal(document.type,'application/pdf');
});

import {createNoteMedia} from '../note-media.js';
function attachmentHistoryFixture(){
 let owner='synthetic-A',note='same-note',blocked=false,saves=0;
 const key='idea:'+note+':attachments';
 const attachment=(label,width=100)=>({id:'same-id',name:label,type:'image/jpeg',data:'data:image/jpeg;base64,'+(label==='A'?'QQ==':'Qg=='),width,left:0});
 const states={'synthetic-A':{[key]:JSON.stringify([attachment('A')])},'synthetic-B':{[key]:JSON.stringify([attachment('B')])}};
 const media=createNoteMedia({notebookId:()=>owner,entries:()=>states[owner],current:()=>note,save(){saves++},render(){},esc:String,toast(){},blocked:()=>blocked});
 return {media,key,states,setOwner(value){owner=value},setBlocked(value){blocked=value},replace(label,width){states[owner]={[key]:JSON.stringify([attachment(label,width)])}},external(label,width){states[owner][key]=JSON.stringify([attachment(label,width)])},
  value(){return JSON.parse(states[owner][key])},resize(width){const control={dataset:{noteWidth:'same-id'},value:String(width),closest:()=>({style:{}})};const handled=media.input(control);media.geometryChange(control);return handled},get saves(){return saves}};
}
test('attachment undo/redo stay inside current notebook despite identical note and attachment IDs',()=>{
 const f=attachmentHistoryFixture();f.resize(70);assert.equal(f.value()[0].width,70);assert.equal(f.media.undo(),true);assert.equal(f.value()[0].width,100);assert.equal(f.media.redo(),true);assert.equal(f.value()[0].width,70);
 f.setOwner('synthetic-B');assert.equal(f.media.undo(),false);assert.equal(f.media.redo(),false);assert.equal(f.value()[0].data,'data:image/jpeg;base64,Qg==');
 f.resize(60);assert.equal(f.media.undo(),true);assert.equal(f.value()[0].name,'B');
 f.media.cancel();f.setOwner('synthetic-A');assert.equal(f.media.undo(),false);assert.equal(f.value()[0].name,'A');
});
test('lock, remote entry replacement and restore invalidate note undo safely',()=>{
 const f=attachmentHistoryFixture();f.resize(80);f.setBlocked(true);assert.equal(f.media.undo(),false);f.resize(65);assert.equal(f.value()[0].width,80);f.setBlocked(false);
 f.external('A',55);assert.equal(f.media.undo(),false);assert.equal(f.value()[0].width,55);
 f.resize(50);f.replace('A',95);assert.equal(f.media.undo(),false);assert.equal(f.value()[0].width,95);
 f.resize(30);f.media.cancel();assert.equal(f.media.undo(),false);assert.equal(f.value()[0].width,30);
});
test('delayed obsolete attachment click cannot delete identical ID in replacement account',async()=>{
 const f=attachmentHistoryFixture();const pending=f.media.click({noteMediaDelete:'same-id'});f.setOwner('synthetic-B');assert.equal(await pending,true);assert.equal(f.value()[0].name,'B');assert.equal(f.saves,0);
});
test('same geometry does not repeatedly save unchanged attachment bytes',()=>{
 const f=attachmentHistoryFixture();f.resize(100);assert.equal(f.saves,0);f.resize(80);f.resize(80);assert.equal(f.saves,1);
});

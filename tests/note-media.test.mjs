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

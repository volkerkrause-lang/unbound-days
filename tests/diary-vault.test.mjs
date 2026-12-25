import test from 'node:test';
import assert from 'node:assert/strict';
import {createVault,unlockVault,encryptRecord,decryptRecord,encryptMedia,decryptMedia,reconciliation,registerDeviceUnlock,unlockWithDevice,b64} from '../diary-vault.js';
import {newDiaryEntry,newDiaryPage,diaryPrefs,orderedDiaryEntries,copyDiarySections,normalizeDiaryEntry} from '../diary-book.js';
const pass='Long example passphrase';
test('passphrase/recovery wrap the same nonextractable key; encrypted records authenticate id, revision and ciphertext',async()=>{
 const {config,key,recoveryCode}=await createVault(pass);
 assert.equal(key.extractable,false);assert.ok(!JSON.stringify(config).includes(pass));assert.ok(!JSON.stringify(config).includes(recoveryCode));
 const envelope=await encryptRecord(key,config.id,'entry-1',{text:'private entry',title:'Secret'});
 assert.ok(!JSON.stringify(envelope).includes('private entry'));assert.equal((await decryptRecord(await unlockVault(config,pass),config.id,'entry-1',envelope)).text,'private entry');
 assert.equal((await decryptRecord(await unlockVault(config,recoveryCode,{recovery:true}),config.id,'entry-1',envelope)).title,'Secret');
 await assert.rejects(unlockVault(config,'another passphrase'));
 await assert.rejects(decryptRecord(key,config.id,'entry-2',envelope));
 await assert.rejects(decryptRecord(key,config.id,'entry-1',{...envelope,parent:'other'}));
 const tampered=envelope.cipher[0]==='A'?'B':'A';await assert.rejects(decryptRecord(key,config.id,'entry-1',{...envelope,cipher:tampered+envelope.cipher.slice(1)}));
 const second=await encryptRecord(key,config.id,'entry-1',{text:'private entry',title:'Secret'});assert.notEqual(second.iv,envelope.iv);
 await assert.rejects(createVault('123456789012'));
});
test('media ciphertext contains no file content and is authenticated to its vault and asset id',async()=>{
 const {key,config}=await createVault(pass),plain=new Blob(['private drawing or photo'],{type:'text/plain'}),blob=await encryptMedia(key,config.id,'image-1',plain);
 assert.equal(blob.type,'application/octet-stream');assert.ok(!(await blob.text()).includes('private drawing'));
 assert.equal(await (await decryptMedia(key,config.id,'image-1',blob,'text/plain')).text(),'private drawing or photo');
 await assert.rejects(decryptMedia(key,config.id,'image-2',blob));
});
test('device unlock needs the actual PRF output, not merely a biometric success response',async()=>{
 const {key,config}=await createVault(pass),rawId=crypto.getRandomValues(new Uint8Array(24)),secret=crypto.getRandomValues(new Uint8Array(32));
 const credential=(bytes)=>({rawId:rawId.buffer,getClientExtensionResults:()=>({prf:{results:{first:bytes.slice().buffer}}})});
 const fake={create:async()=>credential(secret),get:async()=>credential(secret)};const options={credentials:fake,origin:'https://ringbound.test',hostname:'ringbound.test'};
 const descriptor=await registerDeviceUnlock(config,pass,options);assert.ok(!JSON.stringify(descriptor).includes(b64(secret)));
 const envelope=await encryptRecord(key,config.id,'test',{text:'secret'}),unlocked=await unlockWithDevice(config,descriptor,options);assert.equal((await decryptRecord(unlocked,config.id,'test',envelope)).text,'secret');
 await assert.rejects(unlockWithDevice(config,descriptor,{...options,credentials:{get:async()=>credential(new Uint8Array(32).fill(1))}}));
 await assert.rejects(unlockWithDevice(config,descriptor,{...options,origin:'https://different.test'}));
});
test('entry dates can repeat, blank dates are excluded, pages keep IDs and copied text is independent and idempotent',()=>{
 const p=diaryPrefs({paper:'sage',rule:'dotted'}),a=newDiaryEntry('2026-12-25',p,'a'),b=newDiaryEntry('2026-12-25',p,'b'),empty=newDiaryEntry('2026-12-26',p,'empty');
 a.pages[0].text='Memory';b.title='A second entry';a.pages.push(newDiaryPage(p,'stable-page'));
 const copied=copyDiarySections(a,[{label:'Morning intention',text:'Be kind'},{label:'Notes',text:'Ignored',selected:false}],'day:2026-12-25',p);
 assert.equal(a.pages.length,2);assert.equal(copied.pages[1].id,'stable-page');assert.equal(copied.pages[1].text,'Morning intention\nBe kind');assert.equal(copyDiarySections(copied,[{label:'Morning intention',text:'Be kind'}],'day:2026-12-25',p),null);
 assert.equal(orderedDiaryEntries([a,b,empty]).length,2);assert.equal(normalizeDiaryEntry(copied,p).pages[1].id,'stable-page');
});
test('revision reconciliation keeps diverging records and detects known parent and matching revision',()=>{
 const old={revision:'a'},next={revision:'b',parent:'a'},other={revision:'c',parent:'a'};
 assert.equal(reconciliation({envelope:next,pending:true},old),'local');assert.equal(reconciliation({envelope:old,pending:false},next),'remote');assert.equal(reconciliation({envelope:next,pending:true},other),'conflict');assert.equal(reconciliation({envelope:next,pending:true},next),'same');
});

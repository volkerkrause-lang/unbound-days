import test from 'node:test';
import assert from 'node:assert/strict';
import {createVault,unlockVault,encryptRecord,decryptRecord,encryptMedia,decryptMedia,reconciliation,registerDeviceUnlock,unlockWithDevice,b64,createUnprotectedVault,makeProtection,openProtection,openProtectionMaterial,unlockVaultMaterial,validProtection,revealLocalRecovery} from '../diary-vault.js';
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
 assert.equal(reconciliation({envelope:next,pending:true},old),'local');assert.equal(reconciliation({envelope:old,pending:false},next),'remote');assert.equal(reconciliation({envelope:next,pending:true},other),'conflict');assert.equal(reconciliation({envelope:{revision:'d',parent:'a'},pending:true,ancestors:['b']},next),'local');assert.equal(reconciliation({envelope:{revision:'d',parent:'a'},pending:true,ancestors:['b']},other),'conflict');assert.equal(reconciliation({envelope:next,pending:true},next),'same');
});

test('optional lock changes wrap the same master without changing encrypted diary data',async()=>{
 const made=await createUnprotectedVault(),{key,config,protection,recoverySeal,recoveryCode}=made;
 assert.equal(protection.mode,'none');assert.equal(protection.key.extractable,false);assert.equal(key.extractable,false);
 assert.ok(validProtection(protection,config));assert.equal(await revealLocalRecovery(key,config,recoverySeal),recoveryCode);
 const envelope=await encryptRecord(key,config.id,'entry-optional',{text:'A private memory'}),read=async k=>(await decryptRecord(k,config.id,'entry-optional',envelope)).text;
 assert.equal(await read(await openProtection(config,protection)),'A private memory');
 const copied=structuredClone(protection);assert.equal(await read(await openProtection(config,copied)),'A private memory');
 let material=await openProtectionMaterial(config,protection);
 const pin=await makeProtection(config,material,'pin','123456');material.fill(0);
 assert.equal(pin.key,undefined);assert.ok(!JSON.stringify(pin).includes('123456'));await assert.rejects(openProtection(config,pin,'654321'));
 assert.equal(await read(await openProtection(config,pin,'123456')),'A private memory');
 material=await openProtectionMaterial(config,pin,'123456');const password=await makeProtection(config,material,'password','Another strong password');material.fill(0);
 await assert.rejects(openProtection(config,password,'123456'));assert.equal(await read(await openProtection(config,password,'Another strong password')),'A private memory');
 material=await openProtectionMaterial(config,password,'Another strong password');const none=await makeProtection(config,material,'none');material.fill(0);
 assert.equal(await read(await openProtection(config,none)),'A private memory');assert.equal(await read(await unlockVault(config,recoveryCode,{recovery:true})),'A private memory');
 assert.ok(!JSON.stringify(config).includes(recoveryCode));assert.ok(!JSON.stringify(config).includes('Another strong password'));assert.ok(!JSON.stringify(envelope).includes('A private memory'));
});
test('optional biometric mode wraps a real PRF key and never falls back to a UI-only lock',async()=>{
 const {config,protection,key}=await createUnprotectedVault(),material=await openProtectionMaterial(config,protection);
 const rawId=crypto.getRandomValues(new Uint8Array(24)),secret=crypto.getRandomValues(new Uint8Array(32)),cred=(x)=>({rawId:rawId.buffer,getClientExtensionResults:()=>({prf:{results:{first:x.slice().buffer}}})});
 const options={credentials:{create:async()=>cred(secret),get:async()=>cred(secret)},origin:'https://ringbound.test',hostname:'ringbound.test'};
 const bio=await makeProtection(config,material,'biometric','',options);material.fill(0);
 assert.equal(bio.key,undefined);assert.equal(bio.mode,'biometric');const envelope=await encryptRecord(key,config.id,'bio',{text:'Private'});
 assert.equal((await decryptRecord(await openProtection(config,bio,'',options),config.id,'bio',envelope)).text,'Private');
 await assert.rejects(openProtection(config,bio,'',{...options,credentials:{get:async()=>cred(new Uint8Array(32))}}));
});

test('existing password diary migrates to no additional lock without rotating entries or recovery',async()=>{
 const {config,key,recoveryCode}=await createVault(pass),envelope=await encryptRecord(key,config.id,'old-memory',{text:'Saved before update'});
 const material=await unlockVaultMaterial(config,pass);const p=await makeProtection(config,material,'none');material.fill(0);
 assert.equal((await decryptRecord(await openProtection(config,p),config.id,'old-memory',envelope)).text,'Saved before update');
 assert.equal((await decryptRecord(await unlockVault(config,recoveryCode,{recovery:true}),config.id,'old-memory',envelope)).text,'Saved before update');
});

test('five original heritage cover IDs and six writing choices preserve legacy preferences',async()=>{
 const {heritageDiaryCovers,originalDiaryCovers,diaryCoverById,diaryCoverOrnament}=await import('../diary-covers.js');
 const {diaryWritingFonts}=await import('../diary-book.js');
 assert.equal(heritageDiaryCovers.length,5);assert.equal(new Set(heritageDiaryCovers.map(c=>c.id)).size,5);
 for(const c of heritageDiaryCovers){assert.ok(c.inspired&&c.description);assert.equal(diaryPrefs({cover:c.id}).cover,c.id);assert.match(diaryCoverOrnament(c),/<svg/);}
 for(const c of originalDiaryCovers){assert.equal(diaryPrefs({cover:c.id}).cover,c.id);assert.equal(diaryCoverById(c.id).file,c.file);}
 assert.equal(Object.keys(diaryWritingFonts).length,6);
 for(const font of Object.keys(diaryWritingFonts))assert.equal(diaryPrefs({font}).font,font);
 assert.equal(diaryPrefs({cover:47,font:'hand'}).cover,47);
});

test('unlinked no-lock diary may be restarted deliberately; PIN and biometric are never bypassed',async()=>{
 const {canRestartUnlinkedDiary,archiveDiaryMirror,retiredVaultKey,vaultConfigKey,vaultRecordKey}=await import('../diary-vault.js');
 const made=await createUnprotectedVault(),old=await encryptRecord(made.key,made.config.id,'old-entry',{text:'old secret'});
 assert.equal(canRestartUnlinkedDiary(made.config,null,null),true);
 assert.equal(canRestartUnlinkedDiary(made.config,made.protection,null),false);
 assert.equal(canRestartUnlinkedDiary(made.config,null,{vault:made.config.id}),false);
 const raw=await openProtectionMaterial(made.config,made.protection),pin=await makeProtection(made.config,raw,'pin','123456');raw.fill(0);
 assert.equal(canRestartUnlinkedDiary(made.config,pin,null),false);
 const legacy=await createVault('A private password');assert.equal(canRestartUnlinkedDiary(legacy.config,null,null),false);
 const newer=await createUnprotectedVault(),foreign=await encryptRecord(newer.key,newer.config.id,'foreign',{text:'keep me'});
 const source={[vaultConfigKey]:JSON.stringify(made.config),[vaultRecordKey('old-entry')]:JSON.stringify(old),[vaultRecordKey('foreign')]:JSON.stringify(foreign),'other':'unchanged'};
 const patch=archiveDiaryMirror(made.config,source);
 assert.deepEqual(JSON.parse(patch[retiredVaultKey(made.config.id)]),made.config);
 assert.deepEqual(JSON.parse(patch[retiredVaultKey(made.config.id,'record:old-entry')]),old);
 assert.equal(JSON.parse(patch[vaultRecordKey('old-entry')]).retired,true);
 assert.equal(patch[vaultRecordKey('foreign')],undefined);assert.equal(patch.other,undefined);
 assert.equal((await decryptRecord(await unlockVault(made.config,made.recoveryCode,{recovery:true}),made.config.id,'old-entry',JSON.parse(patch[retiredVaultKey(made.config.id,'record:old-entry')]))).text,'old secret');
});

test('selecting a designed diary cover retains the previously uploaded encrypted photo reference',async()=>{
 const {selectDiaryCover,diaryPrefs}=await import('../diary-book.js');
 const photo={id:'private-cover',type:'image/webp',cloud:{id:'encrypted-file'}};
 const old=diaryPrefs({cover:1001,coverPhoto:photo,title:'Private diary'});
 assert.equal(old.useCoverPhoto,true,'existing photo preference stays active on migration');
 const next=selectDiaryCover(old,1004);
 assert.equal(next.cover,1004);assert.equal(next.useCoverPhoto,false);assert.deepEqual(next.coverPhoto,photo);assert.equal(next.title,'Private diary');
 assert.equal(diaryPrefs(next).useCoverPhoto,false);
 assert.equal(diaryPrefs({...next,useCoverPhoto:true}).useCoverPhoto,true);
 assert.throws(()=>selectDiaryCover(old,99999));
});

test('current diary uses a new isolated namespace and keeps earlier diary data outside active records',async()=>{
 const {vaultPrefix,vaultRecordKey,vaultConfigKey}=await import('../diary-vault.js');
 assert.equal(vaultPrefix,'note:diary:current:');
 assert.notEqual(vaultConfigKey,'note:diary:vault:config');
 assert.notEqual(vaultRecordKey('preferences'),'note:diary:vault:record:preferences');
 const {diaryPrefs,selectDiaryCover}=await import('../diary-book.js');
 const p=diaryPrefs({title:'My own story',coverName:'Volker',coverInk:'gold',coverFont:'hand'});
 assert.equal(p.coverName,'Volker');assert.equal(p.coverInk,'gold');assert.equal(p.coverFont,'hand');
 const chosen=selectDiaryCover(p,1004);assert.equal(chosen.coverName,p.coverName);assert.equal(chosen.coverInk,p.coverInk);assert.equal(chosen.coverFont,p.coverFont);
 assert.equal(diaryPrefs({coverInk:'invalid',coverFont:'invalid'}).coverInk,'match');
});

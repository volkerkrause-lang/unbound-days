import test from 'node:test';
import assert from 'node:assert/strict';
import {syncGarden,separateGardenMedia,mergeGardenRecord,gardenPhotoIds,gardenReference} from '../verdant-storage.js';
import {plantTasks,applyCareAction,correctCareAction,projectVerdantCalendar} from '../verdant-care.js';
const cache=()=>{const data=new Map();return {get:async k=>data.get(k),put:async(k,v)=>data.set(k,structuredClone(v))}};
const record=(id,name)=>({id,name,profile:{common:name,scientific:'Euphorbia pulcherrima',waterDays:7,feedDays:0,mistDays:0},createdDate:'2026-12-26',showInCalendar:true,history:[]});
function device(initial={}){
 const entries={...initial},c=cache();
 return {entries,c,run:drive=>syncGarden({drive,entries:()=>entries,cache:c,apply:async(k,expected,v)=>{if(entries[k]!==expected)return false;entries[k]=v;return true;}}),set:(id,p)=>entries['verdant:plant:'+id]=JSON.stringify(p),get:id=>JSON.parse(entries['verdant:plant:'+id])};
}
function mockDrive(){
 const files=[],contents=new Map();let failImages=false;
 return {files,namespace:'test',list:async()=>structuredClone(files),read:async f=>structuredClone(contents.get(f.hash)),create:async(kind,hash,data,key='',parents=[])=>{if(kind==='photo'&&failImages)throw Error('network photo error');files.push({kind,hash,key,parents});contents.set(hash,structuredClone(data));},failPhotos(v){failImages=v;}};
}
test('mobile and iPad records sync independently, with retry and no duplicate revisions',async()=>{
 const drive=mockDrive(),a=device(),b=device();a.set('star',record('star','Christmas Star'));await a.run(drive);await b.run(drive);assert.equal(b.get('star').name,'Christmas Star');
 const katy=record('katy','Flaming Katy');katy.coverPhoto='data:image/jpeg;base64,YWJjZA==';
 a.set('katy',katy);a.entries['verdant:plant:katy']=await separateGardenMedia('verdant:plant:katy',a.entries['verdant:plant:katy'],a.c);const photoId=a.get('katy').coverPhotoId;
 assert.ok(photoId);assert.ok(!a.entries['verdant:plant:katy'].includes('base64'));drive.failPhotos(true);
 const first=await a.run(drive);assert.equal(first.pendingPhotos,1);await b.run(drive);assert.equal(b.get('katy').name,'Flaming Katy');assert.equal(await b.c.get('image:'+photoId),undefined);
 drive.failPhotos(false);await a.run(drive);await b.run(drive);assert.equal((await b.c.get('image:'+photoId)).size,4);
 const count=drive.files.length;await a.run(drive);await b.run(drive);assert.equal(drive.files.length,count);
 b.set('katy',{...b.get('katy'),location:'Kitchen'});await b.run(drive);await a.run(drive);assert.equal(a.get('katy').location,'Kitchen');
 a.set('katy',{...a.get('katy'),archived:true});await a.run(drive);await b.run(drive);assert.equal(b.get('katy').archived,true);
 const clean=device();await clean.run(drive);assert.equal(clean.get('katy').archived,true);
});
test('concurrent distinct fields merge, same-field conflicts preserve both',async()=>{
 const drive=mockDrive(),a=device(),b=device();a.set('star',record('star','Star'));await a.run(drive);await b.run(drive);
 a.set('star',{...a.get('star'),location:'Kitchen'});b.set('star',{...b.get('star'),potSize:20});await a.run(drive);assert.equal((await b.run(drive)).conflicts,0);await a.run(drive);assert.equal(a.get('star').location,'Kitchen');assert.equal(a.get('star').potSize,20);
 a.set('star',{...a.get('star'),location:'A'});b.set('star',{...b.get('star'),location:'B'});await a.run(drive);assert.equal((await b.run(drive)).conflicts,1);assert.equal(b.get('star').location,'B');assert.equal(a.get('star').location,'A');
});
test('legacy photo migration preserves data on a failed cache transaction',async()=>{
 const p=record('star','Star');p.coverPhoto='data:image/jpeg;base64,YQ==';const raw=JSON.stringify(p);
 await assert.rejects(separateGardenMedia('verdant:plant:star',raw,{get:async()=>null,put:async()=>{throw Error('quota')}}));assert.equal(JSON.parse(raw).coverPhoto,p.coverPhoto);
 assert.ok(gardenReference('Euphorbia pulcherrima').credit.includes('CC0'));assert.equal(gardenReference('Unknown plant'),null);
});
test('checking moisture, skipping, rescheduling, disabling and correcting share one schedule',()=>{
 const p=record('star','Star'),day='2026-12-26',water=plantTasks(p,day).find(t=>t.kind==='water');
 const checked=applyCareAction(p,'water','checked',day,{expectedDue:water.due});assert.equal(checked.history[0].action,'checked');assert.equal(applyCareAction(checked,'water','checked',day,{expectedDue:water.due}),checked);
 const changed=applyCareAction(checked,'water','reschedule',day,{expectedDue:plantTasks(checked,day).find(t=>t.kind==='water').due,nextDate:'2026-12-30'});assert.equal(plantTasks(changed,day).find(t=>t.kind==='water').due,'2026-12-30');
 const corrected=correctCareAction(changed,1);assert.equal(corrected.history.length,1);assert.equal(corrected.dueOverrides.water,undefined);
 const disabled={...changed,careSettings:{water:{enabled:false},mist:{interval:0,enabled:true},feed:{enabled:true,interval:20,calendar:false}}};
 assert.ok(!plantTasks(disabled,day).some(t=>['water','mist'].includes(t.kind)));
 assert.ok(![...projectVerdantCalendar({'verdant:plant:star':JSON.stringify(disabled)},day).values()].flat().some(t=>t.kind==='feed'));
});
test('a postponed check can be moved back to today and completed without a duplicate operation',()=>{
 const p=record('star','Star'),day='2026-12-26';
 const later=applyCareAction(p,'water','snooze',day,{expectedDue:day});
 const moved=applyCareAction(later,'water','reschedule',day,{expectedDue:'2026-12-28',nextDate:day});
 const done=applyCareAction(moved,'water','checked',day,{expectedDue:day});
 assert.equal(done.history.length,3);assert.equal(done.dueOverrides.water,undefined);
 assert.equal(new Set(done.history.map(h=>h.id)).size,3);
 assert.equal(applyCareAction(done,'water','checked',day,{expectedDue:day}),done);
});

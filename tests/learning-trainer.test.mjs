import test from 'node:test';
import assert from 'node:assert/strict';
import {learningRead} from '../learning-trainer.js';
import {mergeNotebook} from '../sync.js';
const seeded=()=>({
 'learning:deck:d':{id:'d',title:'Languages',created:1},
 'learning:card:c':{id:'c',deck:'d',sides:['Guten Morgen','Good morning'],created:2}
});
const model=e=>learningRead(e);
test('separate cards and idempotent review events merge across notebooks without replacement',()=>{
 const base=seeded(),a=structuredClone(base),b=structuredClone(base);
 a['learning:card:a']={id:'a',deck:'d',sides:['こんにちは','Hello'],created:3};
 a['learning:review:r1']={id:'r1',card:'c',rating:'good',created:5};
 b['learning:card:b']={id:'b',deck:'d',sides:['Bore da','Good morning'],created:4};
 const {data,conflicts}=mergeNotebook({entries:base},{entries:a},{entries:b});
 assert.equal(conflicts.length,0);
 assert.equal(model(data.entries).cards.length,3);
 const r=model(data.entries).schedules.get('c');assert.equal(r.due,86400005);
 assert.equal(model(mergeNotebook({entries:data.entries},data,data).data.entries).history.length,1);
});
test('deletions and an undone review stay deleted on merge or reload',()=>{
 const base=seeded();base['learning:review:r']={id:'r',card:'c',rating:'good',created:3};
 const a=structuredClone(base);a['learning:card:c'].deleted=true;a['learning:review:r'].deleted=true;
 const {data,conflicts}=mergeNotebook({entries:base},{entries:a},{entries:base});
 assert.equal(conflicts.length,0);
 const later=model(JSON.parse(JSON.stringify(data.entries)));
 assert.equal(later.cards.length,0);assert.equal(later.history.length,0);assert.equal(later.decks.length,1);
});
test('competing changes to the same card produce the existing notebook conflict',()=>{
 const base=seeded(),a=structuredClone(base),b=structuredClone(base);
 a['learning:card:c'].sides=['Guten Abend','Good evening'];b['learning:card:c'].sides=['Gute Nacht','Good night'];
 const {conflicts}=mergeNotebook({entries:base},{entries:a},{entries:b});
 assert.equal(conflicts.length,1);assert.deepEqual(conflicts[0].path,['entries','learning:card:c','sides']);
});

test('Deluxe preview maps media to sides and leaves unusable cards out',async()=>{
 const {parseLearningImport}=await import('../learning-import.js');
 const {assembleDeluxeImport}=await import('../learning-trainer.js');
 const parsed=parseLearningImport('Text 1\tText 2\tPicture 1\tSound 2\tCategory 1\n\tHello\thello.png\thello.wav\tFrench\n',{format:'deluxe',allowMediaOnly:true});
 const image='data:image/png;base64,AA==',audio='data:audio/wav;base64,AA==';
 assert.equal(parsed.errors.length,0);
 const assembled=assembleDeluxeImport(parsed,new Map([['picture:hello.png',image],['sound:hello.wav',audio]]),1000);
 assert.deepEqual(assembled.mediaSummary,{pictures:1,audio:1,notAttached:0});
 assert.equal(assembled.cards[0].media[0].image,image);
 assert.equal(assembled.cards[0].media[1].audio,audio);
 assert.deepEqual(assembled.cards[0].tags,['French']);
 const missing=assembleDeluxeImport(parsed,new Map(),0);
 assert.equal(missing.cards.length,0);assert.equal(missing.mediaSummary.notAttached,2);
 assert.match(missing.warnings.join(' '),/incomplete/);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cookbookKey,syncCookbook,applyCookbookRecipe,recoverableCookbookRecipes} from '../cookbook-cloud.js';
const store=()=>{const m=new Map();return {get:async k=>m.get(k),put:async(k,v)=>m.set(k,structuredClone(v))}};
const cloud=()=>{const files=[],contents=new Map();return {namespace:'fixture',list:async()=>structuredClone(files),read:async f=>structuredClone(contents.get(f.hash)),create:async(kind,hash,value,key='',parents=[])=>{const f={kind,hash,key,parents};files.push(f);contents.set(hash,structuredClone(value));return f;},files}};
const recipe=(id,title)=>({id,title,ingredients:[{raw:'100 g rice'}],instructions:['Cook'],yield:2});
const device=(recipes=[])=>{const entries={[cookbookKey]:JSON.stringify({recipes,meals:[],pantry:['salt']})},cache=store();return {entries,cache,recipes:()=>JSON.parse(entries[cookbookKey]).recipes,change(fn){const d=JSON.parse(entries[cookbookKey]);fn(d.recipes);entries[cookbookKey]=JSON.stringify(d)},sync:drive=>syncCookbook({drive,cache,entries:()=>entries,apply:async(k,expected,value)=>{const next=applyCookbookRecipe(entries[cookbookKey],k,expected,value);if(next===null)return false;entries[cookbookKey]=next;return true;}})}};
test('three recipes move between devices independently without duplicates or full backups',async()=>{
 const a=device([recipe('a','Rice'),recipe('b','Soup'),recipe('c','Salad')]),b=device([recipe('a','Rice')]),drive=cloud();
 assert.equal((await a.sync(drive)).uploaded,3);assert.equal((await b.sync(drive)).downloaded,2);assert.equal(b.recipes().length,3);
 assert.equal((await b.sync(drive)).uploaded,0);assert.equal(drive.files.length,3);
 assert.deepEqual(JSON.parse(b.entries[cookbookKey]).pantry,['salt']);
 b.change(rs=>rs[0].title='Rice with herbs');assert.equal((await b.sync(drive)).uploaded,1);
 assert.equal((await a.sync(drive)).downloaded,1);assert.equal(a.recipes()[0].title,'Rice with herbs');assert.equal(drive.files.length,4);
});
test('explicit removals propagate but missing records recover and conflicts keep each copy',async()=>{
 const drive=cloud(),a=device([recipe('a','Rice')]),b=device();
 await a.sync(drive);await b.sync(drive);a.change(rs=>rs[0].removedFromCookbook=true);await a.sync(drive);await b.sync(drive);
 assert.equal(b.recipes()[0].removedFromCookbook,true);
 b.change(rs=>rs.splice(0,1));await b.sync(drive);assert.equal(b.recipes()[0].removedFromCookbook,true);
 a.change(rs=>rs[0].title='Edited on phone');b.change(rs=>rs[0].title='Edited on desktop');
 await a.sync(drive);const result=await b.sync(drive);assert.equal(result.conflicts,1);assert.equal(b.recipes()[0].title,'Edited on desktop');
});
test('photo uploaded once and reconstructed when pulling a changed recipe',async()=>{
 const image='data:image/jpeg;base64,/9j/2Q==',drive=cloud(),a=device([{...recipe('a','Rice'),image}]),b=device();
 await a.sync(drive);assert.equal(drive.files.filter(f=>f.kind==='photo').length,1);await b.sync(drive);assert.equal(b.recipes()[0].image,image);
 a.change(rs=>rs[0].title='New name');await a.sync(drive);await b.sync(drive);
 assert.equal(drive.files.filter(f=>f.kind==='photo').length,1);assert.equal(b.recipes()[0].image,image);
});

test('explicit cookbook deletion survives an offline fresh device with no Drive base',async()=>{
 const drive=cloud(),old=recipe('a','Old recipe'),keep=recipe('b','My recipe'),a=device([old,keep]);
 await a.sync(drive);
 const phone=device([{...old,removedFromCookbook:true},recipe('c','New recipe')]);
 const sync=await phone.sync(drive);assert.equal(sync.conflicts,0);assert.equal(sync.pending,0);
 assert.equal(phone.recipes().find(x=>x.id==='a').removedFromCookbook,true);
 assert.equal(phone.recipes().find(x=>x.id==='b').title,'My recipe');
 const restored=device([old]);await restored.sync(drive);
 assert.deepEqual(restored.recipes().filter(x=>!x.removedFromCookbook).map(x=>x.id).sort(),['b','c']);
 await a.sync(drive);assert.equal(a.recipes().find(x=>x.id==='a').removedFromCookbook,true);
 assert.equal(a.recipes().find(x=>x.id==='c').title,'New recipe');
});

test('local recovery offers only missing recipes, newest copy first, never deleted recipes',()=>{
 const r=recipe('old','Old recipe'),other=recipe('keep','Kept'),recover=recipe('recover','Recover me');
 const raw=recipes=>JSON.stringify({recipes,meals:[]});
 const history=[{time:'2026-12-01',data:{entries:{[cookbookKey]:raw([r,other,recover])}}},{time:'2026-12-02',data:{entries:{[cookbookKey]:raw([{...r,removedFromCookbook:true},{...recover,title:'Newest recovery'}])}}}];
 const candidates=recoverableCookbookRecipes(raw([other]),history);
 assert.equal(candidates.length,1);assert.equal(candidates[0].recipe.title,'Newest recovery');
 assert.equal(recoverableCookbookRecipes(raw([other,{...recover,removedFromCookbook:true}]),history).length,0);
});

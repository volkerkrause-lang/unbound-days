import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DESK_PRESETS,deskPreset,isDeskMode,placeDeskProps,landscapeDeskItems,DESK_SCENE_ITEMS} from '../desk-presets.js';

test('five fresh decorative desks coexist with the original, custom and no-background modes',async()=>{
 assert.equal(DESK_PRESETS.length,5);
 assert.equal(new Set(DESK_PRESETS.map(x=>x.id)).size,5);
 assert.ok(['wood','none','custom',...DESK_PRESETS.map(x=>x.id)].every(isDeskMode));
 assert.equal(isDeskMode('made-up'),false);
 assert.equal(deskPreset('wood'),undefined);
 for(const {surface,props} of DESK_PRESETS)for(const path of [surface,props]){
  const blob=await readFile(new URL('../'+path.slice(2),import.meta.url));
  assert.equal(blob.toString('ascii',0,4),'RIFF');
  assert.equal(blob.toString('ascii',8,12),'WEBP');
  assert.ok(blob.length<300000,'Each photograph is compact WebP');
 }
});

function guarded(bounds,blocks,aspect,options={}){
 const result=placeDeskProps(bounds,blocks,aspect,options);
 assert.ok(result,'visible props');
 assert.ok(result.left>=bounds.left&&result.top>=bounds.top);
 assert.ok(result.left+result.width<=bounds.right&&result.top+result.height<=bounds.bottom);
 for(const r of blocks)assert.ok(result.left>=r.right||result.left+result.width<=r.left||result.top>=r.bottom||result.top+result.height<=r.top,'no intersection with cover/tabs/controls');
 assert.ok(Math.abs(result.width/result.height-aspect)<1e-9);
 return result;
}
test('props fit beside notebook in tablet portrait, tablet landscape and desktop without touching controls',()=>{
 const cases=[
  [{left:0,top:70,right:834,bottom:1194},[{left:35,top:320,right:610,bottom:930},{left:615,top:82,right:810,bottom:137}]],
  [{left:0,top:70,right:1194,bottom:834},[{left:100,top:140,right:760,bottom:765},{left:900,top:82,right:1180,bottom:137}]],
  [{left:0,top:70,right:1440,bottom:1024},[{left:210,top:240,right:920,bottom:950},{left:1190,top:82,right:1420,bottom:137}]]
 ];
 for(const [bounds,blocks] of cases)for(const aspect of [.65,1,1.4]){
  const placement=guarded(bounds,blocks,aspect);
  assert.ok(placement.width>=120,'visible, not a tiny decoration');
 }
});
test('if a small screen leaves no safe region, props are omitted instead of covering the notebook',()=>{
 assert.equal(placeDeskProps({left:0,top:0,right:390,bottom:700},[{left:0,top:0,right:390,bottom:700}],.8),null);
});


test('portrait contains no accessories, landscape has three ordered objects outside the notebook',async()=>{
 for(const {src} of DESK_SCENE_ITEMS){const blob=await readFile(new URL('../'+src.slice(2),import.meta.url));assert.equal(blob.toString('ascii',8,12),'WEBP');assert.ok(blob.length<90000);}
 const book={left:296,top:59,right:498,bottom:317},obstacles=[{left:491,top:75,right:556,bottom:307},{left:307,top:316,right:351,bottom:384}];
 assert.deepEqual(landscapeDeskItems({left:0,top:56,right:390,bottom:844},book,obstacles),[]);
 const parts=landscapeDeskItems({left:0,top:48,right:844,bottom:390},book,obstacles,{gap:10});
 assert.deepEqual(parts.map(x=>x.id),['plant','cup','pen']);
 const [plant,cup,pen]=parts;assert.ok(plant.left+plant.width<book.left);assert.ok(cup.left>556&&pen.left>556);assert.ok(cup.top+cup.height<pen.top);assert.ok(pen.top+pen.height<390);assert.ok(cup.width>120);
});
test('tablet and desktop avoid both tab and book bounds without a shrinking cluster',()=>{
 for(const [w,h,b] of [[1194,834,{left:345,top:150,right:800,bottom:715}],[1440,1024,{left:430,top:160,right:910,bottom:780}]]){
  const tabs=[{left:b.right-5,top:b.top,right:b.right+70,bottom:b.bottom}];
  const items=landscapeDeskItems({left:0,top:60,right:w,bottom:h},b,tabs,{gap:14});
  assert.equal(items.length,3);assert.ok(items[0].left+items[0].width<b.left);assert.ok(items[1].left>tabs[0].right);assert.ok(items[2].top>items[1].top+items[1].height);assert.ok(items[2].top+items[2].height<=h);assert.ok(items[1].width>=160);
 }
});

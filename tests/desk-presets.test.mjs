import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DESK_PRESETS,deskPreset,isDeskMode,placeDeskProps} from '../desk-presets.js';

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

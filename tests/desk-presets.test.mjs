import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DESK_PRESETS,deskPreset,isDeskMode,placeDeskProps,composeDeskProps} from '../desk-presets.js';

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


test('portrait phone keeps a believable photographic scale instead of shrinking the entire cluster',()=>{
 const bounds={left:0,top:56,right:390,bottom:844};
 const obstacles=[{left:18,top:61,right:388,bottom:93},{left:32,top:247,right:374,bottom:652},{left:52,top:626,right:96,bottom:694}];
 const p=composeDeskProps(bounds,obstacles,1.01,{bookWidth:296,gap:9,minVisible:.28,preferBottom:true});
 assert.ok(p&&p.cropped);assert.ok(p.imageWidth>320);assert.ok(p.width*p.height/(p.imageWidth*p.imageHeight)>=.28);assert.equal(p.top+p.height,bounds.bottom);
 assert.ok(p.imageTop===0);assert.ok(obstacles.every(r=>p.left>=r.right||p.left+p.width<=r.left||p.top>=r.bottom||p.top+p.height<=r.top));
});
test('phone landscape puts a large intact group beside the cover when there is space',()=>{
 const bounds={left:0,top:48,right:844,bottom:390};
 const obstacles=[{left:296,top:59,right:556,bottom:337},{left:561,top:56,right:808,bottom:87},{left:307,top:316,right:351,bottom:384}];
 const p=composeDeskProps(bounds,obstacles,1.02,{bookWidth:202,gap:14});
 assert.ok(p&&!p.cropped);assert.ok(p.imageWidth>=202*.8);assert.ok(p.left>556);
});
test('narrow tablet rail crops at the outer edge with large props, never behind the book',()=>{
 const bounds={left:0,top:48,right:1194,bottom:834};
 const obstacles=[{left:0,top:100,right:970,bottom:800},{left:901,top:56,right:1148,bottom:87}];
 const p=composeDeskProps(bounds,obstacles,1,{bookWidth:500,gap:14,minVisible:.24});
 assert.ok(p&&p.cropped);assert.ok(p.imageWidth>=500);assert.equal(p.left+p.width,1194);assert.ok(p.left>=970);assert.ok(p.flipX);
});
test('no room means clean surface rather than a tiny object or clipped interior photograph',()=>{
 const bounds={left:0,top:0,right:390,bottom:700};
 assert.equal(composeDeskProps(bounds,[{left:0,top:0,right:390,bottom:700}],1,{bookWidth:300}),null);
 assert.equal(composeDeskProps(bounds,[{left:0,top:0,right:390,bottom:330},{left:0,top:365,right:390,bottom:700}],1,{bookWidth:300}),null);
});

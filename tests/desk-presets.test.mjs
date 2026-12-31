import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DESK_PRESETS,deskPreset,isDeskMode,placeDeskProps,landscapeDeskItems,DESK_SCENE_ITEMS,deskSceneItems,DESK_PHOTO_SCENES,landscapeBookFit,deskPhotoFits,isTabletDeskLandscape,isTabletDeskPortrait,tabletDeskItems,tabletDeskSceneItems,deskPhotoFor,dedicatedDeskPhoto,portraitDeskBounds} from '../desk-presets.js';

test('six fresh decorative desks coexist with the original, custom and no-background modes',async()=>{
 assert.equal(DESK_PRESETS.length,6);
 assert.equal(new Set(DESK_PRESETS.map(x=>x.id)).size,6);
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


test('every desk has a different arrangement of complete compact photographic accessories',async()=>{
 for(const {src} of DESK_SCENE_ITEMS){const blob=await readFile(new URL('../'+src.slice(2),import.meta.url));assert.equal(blob.toString('ascii',8,12),'WEBP');assert.ok(blob.length<90000);}
 const sequences=DESK_PRESETS.map(p=>deskSceneItems(p.id).map(x=>x.id).join(','));
 assert.equal(new Set(sequences).size,6);assert.ok(sequences.some(x=>x.includes('calculator')));assert.ok(sequences.some(x=>x.includes('cube')));
 assert.ok(deskSceneItems('kyoto').some(x=>x.id==='matcha'));
});
test('landscape accommodates every theme outside the larger notebook, portrait stays empty',()=>{
 const cases=[[760,390,{left:240,top:55,right:464,bottom:341}],[1194,834,{left:325,top:100,right:814,bottom:725}],[1440,1024,{left:410,top:140,right:942,bottom:820}]];
 for(const [w,h,book] of cases){const obstacles=[{left:book.right-5,top:book.top,right:book.right+65,bottom:book.bottom}];
  for(const preset of DESK_PRESETS){const bounds={left:0,top:52,right:w,bottom:h};const items=landscapeDeskItems(bounds,book,obstacles,{gap:10,presetId:preset.id});
   assert.deepEqual(items.map(x=>x.id),deskSceneItems(preset.id).map(x=>x.id));
   for(const p of items){assert.ok(p.left>=0&&p.top>=bounds.top&&p.left+p.width<=w+1e-6&&p.top+p.height<=h+1e-6);assert.ok(p.width<book.right-book.left);assert.ok(p.side==='left'?p.left+p.width<book.left:p.left>obstacles[0].right);}
   for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=items[i],b=items[j];assert.ok(a.left+a.width<=b.left||b.left+b.width<=a.left||a.top+a.height<=b.top||b.top+b.height<=a.top);}
   assert.deepEqual(landscapeDeskItems({left:0,top:56,right:390,bottom:844},book,obstacles,{presetId:preset.id}),[]);
  }
 }
});


test('the six integrated landscape photos are compact and have inspected safe bands',async()=>{
 for(const preset of DESK_PRESETS){const photo=DESK_PHOTO_SCENES[preset.id];assert.ok(photo&&photo.safeLeft<.30&&photo.safeRight>.70);const blob=await readFile(new URL('../'+photo.src.slice(2),import.meta.url));assert.equal(blob.toString('ascii',8,12),'WEBP');assert.ok(blob.length<300000);}
});
test('photo fit uses the actual centred cover crop, protects tabs and rejects narrow or portrait layouts',()=>{
 for(const photo of Object.values(DESK_PHOTO_SCENES)){
  assert.ok(deskPhotoFits(photo,760,390,{left:249,right:473},[{left:465,right:531}]));
  assert.ok(deskPhotoFits(photo,1194,834,{left:329,right:817},[{left:799,right:860}]));
  assert.ok(deskPhotoFits(photo,1440,1024,{left:421,right:960},[{left:935,right:1043}]));
  assert.equal(deskPhotoFits(photo,390,844,{left:32,right:328}),false);
  assert.equal(deskPhotoFits(photo,760,390,{left:160,right:600}),false);
  assert.equal(deskPhotoFits(photo,760,390,{left:249,right:473},[{left:465,right:750}]),false);
 }
});

test('landscape book grows by twenty percent when its tabs and ribbon fit',()=>{
 const book={left:500,right:900,top:200,bottom:720};
 const children=[{left:900,right:950,top:300,bottom:380},{left:570,right:600,top:700,bottom:760}];
 const fit=landscapeBookFit(book,children,{left:10,right:1430,top:75,bottom:1010});
 assert.equal(fit.scale,1.2);assert.equal(fit.x,0);assert.equal(fit.y,0);
});
test('landscape enlargement respects short height and the photo safe band',()=>{
 const book={left:300,right:510,top:50,bottom:330};
 const children=[{left:510,right:560,top:80,bottom:150},{left:320,right:345,top:330,bottom:370}];
 const bounds={left:7,right:837,top:43,bottom:386};
 const fit=landscapeBookFit(book,children,bounds,{width:844,height:390,photo:DESK_PHOTO_SCENES.walnut});
 assert.ok(fit.scale>1&&fit.scale<1.2);
 const cx=(book.left+book.right)/2,cy=(book.top+book.bottom)/2;
 const rects=[book,...children].map(r=>({left:cx+(r.left-cx)*fit.scale+fit.x,right:cx+(r.right-cx)*fit.scale+fit.x,top:cy+(r.top-cy)*fit.scale+fit.y,bottom:cy+(r.bottom-cy)*fit.scale+fit.y}));
 assert.ok(rects.every(r=>r.top>=bounds.top-1e-6&&r.bottom<=bounds.bottom+1e-6));
 assert.ok(deskPhotoFits(DESK_PHOTO_SCENES.walnut,844,390,rects[0],rects.slice(1)));
});

test('wide preset cover fits the measured photo band even when initially too wide',()=>{
 const book={left:180,right:690,top:60,bottom:458};
 const children=[{left:690,right:756,top:80,bottom:160},{left:200,right:244,top:458,bottom:506}];
 const bounds={left:7,right:837,top:43,bottom:386};
 const photo=DESK_PHOTO_SCENES.walnut;
 assert.equal(deskPhotoFits(photo,844,390,book,children),false);
 const fit=landscapeBookFit(book,children,bounds,{width:844,height:390,photo,fitPhoto:true});
 const cx=(book.left+book.right)/2,cy=(book.top+book.bottom)/2;
 const rects=[book,...children].map(r=>({left:cx+(r.left-cx)*fit.scale+fit.x,right:cx+(r.right-cx)*fit.scale+fit.x,top:cy+(r.top-cy)*fit.scale+fit.y,bottom:cy+(r.bottom-cy)*fit.scale+fit.y}));
 assert.ok(fit.scale<1);
 assert.ok(deskPhotoFits(photo,844,390,rects[0],rects.slice(1)));
 assert.ok(rects.every(r=>r.top>=bounds.top-1e-6&&r.bottom<=bounds.bottom+1e-6));
});

test('tablet landscape balancing excludes portrait, phones and desktop without touch',()=>{
 assert.ok(isTabletDeskLandscape(1194,834,5));
 assert.ok(isTabletDeskLandscape(1366,1024,5));
 assert.ok(!isTabletDeskLandscape(834,1194,5));
 assert.ok(!isTabletDeskLandscape(844,390,5));
 assert.ok(!isTabletDeskLandscape(1440,1024,0));
});
test('measured tablet accessories stay proportional to the marble-sized notebook',()=>{
 const book={left:265,right:905,top:100,bottom:600};
 const bounds={left:0,right:1194,top:60,bottom:834};
 const obstacles=[{left:900,right:970,top:130,bottom:580}];
 for(const {id:presetId} of DESK_PRESETS){
  const items=landscapeDeskItems(bounds,book,obstacles,{presetId,maxBookWidth:.28,maxBookHeight:.38});
  assert.equal(items.length,deskSceneItems(presetId).length);
  for(const p of items){
   assert.ok(p.width<=640*.28+1e-6);
   assert.ok(p.height<=500*.38+1e-6);
   assert.ok(p.side==='left'?p.left+p.width<book.left:p.left>obstacles[0].right);
  }
 }
});

test('tablet portrait detection leaves phone and non-touch desktop alone',()=>{
 assert.ok(isTabletDeskPortrait(834,1194,5));assert.ok(isTabletDeskPortrait(768,1024,1));
 assert.ok(!isTabletDeskPortrait(390,844,5));assert.ok(!isTabletDeskPortrait(1194,834,5));assert.ok(!isTabletDeskPortrait(834,1194,0));
});
test('tablet accessories match realistic notebook-relative dimensions and may crop only outside the safe book area',()=>{
 const scenarios=[
 [{left:0,top:48,right:1194,bottom:834},{left:244,right:820,top:192,bottom:642},[{left:820,right:880,top:220,bottom:610},{left:260,right:320,top:642,bottom:690}],false],
 [{left:0,top:90,right:834,bottom:1194},{left:42,right:526,top:327,bottom:907},[{left:526,right:586,top:365,bottom:867},{left:90,right:114,top:907,bottom:973}],true],
 [{left:0,top:90,right:768,bottom:1024},{left:38,right:483,top:265,bottom:800},[{left:483,right:543,top:300,bottom:760},{left:82,right:104,top:800,bottom:860}],true]
 ];
 for(const [bounds,book,obstacles,portrait] of scenarios)for(const {id:presetId} of DESK_PRESETS){
  const items=tabletDeskItems(bounds,book,obstacles,{presetId,portrait});
  assert.equal(items.length,tabletDeskSceneItems(presetId,portrait).length);
  const clip=r=>({left:Math.max(bounds.left,r.left),right:Math.min(bounds.right,r.left+r.width),top:Math.max(bounds.top,r.top),bottom:Math.min(bounds.bottom,r.top+r.height)});
  const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  for(const [i,item] of items.entries()){
   assert.ok(item.width>=(book.right-book.left)*.35-1&&item.width<=(book.right-book.left)*.65+1);
   assert.ok(Math.abs(item.width/item.height-item.aspect)<1e-9);
   const visible=clip(item);
   assert.ok(visible.right>visible.left&&visible.bottom>visible.top);
   assert.ok(![book,...obstacles].some(o=>overlaps(o,visible)));
   assert.ok(!items.slice(0,i).some(o=>overlaps(clip(o),visible)));
  }
  assert.ok(items.some(o=>o.left<0||o.left+o.width>bounds.right||o.top+o.height>bounds.bottom),'natural edge crop');
 }
});

test('Kyoto and Traveller have independent compact portrait and landscape photos',async()=>{
 for(const id of ['kyoto','traveller']){
  assert.ok(dedicatedDeskPhoto(id));
  const wide=deskPhotoFor(id),tall=deskPhotoFor(id,true);
  assert.notEqual(wide.src,tall.src);assert.ok(wide.width>wide.height&&tall.height>tall.width);
  for(const photo of [wide,tall]){const data=await readFile(new URL('../'+photo.src.slice(2),import.meta.url));assert.equal(data.toString('ascii',8,12),'WEBP');assert.ok(data.length<300000);}
 }
 assert.equal(dedicatedDeskPhoto('marble'),false);
});

test('dedicated iPad portrait scene leaves visible left and right accessories clear of book and tabs',()=>{
 for(const [w,h] of [[768,1024],[834,1194],[1024,1366]])for(const id of ['kyoto','traveller']){
  const bounds=portraitDeskBounds(id,w,h,90),book={left:w*.043,right:w*.643,top:h*.258,bottom:h*.795};
  const tabs=[{left:w*.63,right:w*.705,top:h*.29,bottom:h*.73},{left:w*.09,right:w*.14,top:h*.78,bottom:h*.828}];
  const fit=landscapeBookFit(book,tabs,bounds,{preferred:1});
  assert.ok(fit.x>w*.05&&fit.scale>.65&&fit.scale<=1);
  const cx=(book.left+book.right)/2,cy=(book.top+book.bottom)/2;
  for(const r of [book,...tabs]){
   const left=cx+(r.left-cx)*fit.scale+fit.x,right=cx+(r.right-cx)*fit.scale+fit.x,top=cy+(r.top-cy)*fit.scale+fit.y,bottom=cy+(r.bottom-cy)*fit.scale+fit.y;
   assert.ok(left>=bounds.left-.01&&right<=bounds.right+.01&&top>=bounds.top-.01&&bottom<=bounds.bottom+.01);
  }
 }
 assert.equal(portraitDeskBounds('marble',768,1024),null);
});

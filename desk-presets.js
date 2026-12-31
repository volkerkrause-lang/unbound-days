// The decoration and surface are independent photographic assets. Unlike a
// fixed image crop, a measured free region always keeps the props outside
// the notebook, tabs/ribbons and the controls when the cover is closed.
const root='./assets/desks/';
const preset=(id,name,description,colour,ink,surfaceId=id)=>Object.freeze({
 id,name,description,colour,ink,surface:root+surfaceId+'-table.webp',props:root+surfaceId+'-props.webp'
});
export const DESK_PRESETS=Object.freeze([
 preset('walnut','Walnut library','Tea, reading glasses and fountain pen','#57402e','#fff7e4'),
 preset('marble','Marble morning','Espresso and greenery on white marble','#efebe4','#342e27'),
 preset('coastal','Coastal oak','Citrus cocktail and colourful puzzle cube','#d6c9b5','#362b20'),
 preset('kyoto','Kyoto writing desk','Cherry blossoms, matcha and Japanese calligraphy','#b18655','#2d2119'),
 preset('slate','Slate study','Calculator, espresso and fountain pen','#3d4142','#fff7e4'),
 preset('traveller','Traveller’s desk','Vintage camera, compass and maps','#775133','#fff7e4','walnut')
]);
export const deskPreset=id=>DESK_PRESETS.find(p=>p.id===id);
export const isDeskMode=mode=>['wood','none','custom'].includes(mode)||!!deskPreset(mode);

function intersects(a,b){
 return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
}
// All coordinates are viewport pixels. Enumerating the obstacle boundaries
// finds the largest usable rectangle on either side, above or below the book;
// a single crop cannot make this guarantee on differently shaped screens.
export function placeDeskProps(bounds,obstacles,aspect,{gap=18,maxWidth=420,maxHeight=600,minWidth=66}={}){
 if(!Number.isFinite(aspect)||aspect<=0)return null;
 const area={left:bounds.left+gap,top:bounds.top+gap,right:bounds.right-gap,bottom:bounds.bottom-gap};
 if(area.right<=area.left||area.bottom<=area.top)return null;
 const blocks=obstacles.map(r=>({left:r.left-gap,top:r.top-gap,right:r.right+gap,bottom:r.bottom+gap})).filter(r=>intersects(r,area));
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const x=[...new Set([area.left,area.right,...blocks.flatMap(r=>[clamp(r.left,area.left,area.right),clamp(r.right,area.left,area.right)])])].sort((a,b)=>a-b);
 const y=[...new Set([area.top,area.bottom,...blocks.flatMap(r=>[clamp(r.top,area.top,area.bottom),clamp(r.bottom,area.top,area.bottom)])])].sort((a,b)=>a-b);
 let best=null;
 for(let a=0;a<x.length-1;a++)for(let b=a+1;b<x.length;b++)for(let c=0;c<y.length-1;c++)for(let d=c+1;d<y.length;d++){
  const rect={left:x[a],right:x[b],top:y[c],bottom:y[d]};
  if(blocks.some(r=>intersects(r,rect)))continue;
  const width=Math.min(rect.right-rect.left,(rect.bottom-rect.top)*aspect,maxWidth,maxHeight*aspect);
  if(width<minWidth)continue;
  const height=width/aspect;
  const left=rect.left+(rect.right-rect.left-width)/2;
  const top=rect.top+(rect.bottom-rect.top-height)/2;
  const score=width*height;
  if(!best||score>best.score+0.1||(Math.abs(score-best.score)<0.1&&left>best.left)){
   best={left,top,width,height,score};
  }
 }
 return best&&{left:best.left,top:best.top,width:best.width,height:best.height};
}

// Independently cropped photographic WebPs, loaded only for the chosen desk.
const sceneItem=(id,w,h)=>Object.freeze({id,src:root+'scene-'+id+'.webp',aspect:w/h});
export const DESK_SCENE_ITEMS=Object.freeze([
 sceneItem('plant',459,560),sceneItem('cup',478,560),sceneItem('pen',478,560),
 sceneItem('cube',480,512),sceneItem('calculator',450,512),sceneItem('espresso',530,512),
 sceneItem('cocktail',510,512),sceneItem('matcha',540,485),sceneItem('whisk',540,453),
 sceneItem('origami',540,395),sceneItem('glasses',540,254)
]);
// Each design uses a distinct set, position and scale. A slot is a fraction of
// the usable landscape height, not a fixed pixel coordinate. Props never share
// a slot in the same side lane. The book always gets the first claim on space.
const spot=(id,side,from,to,scale,align=.5)=>Object.freeze({id,side,from,to,scale,align});
export const DESK_SCENE_LAYOUTS=Object.freeze({
 walnut:Object.freeze([spot('glasses','left',.20,.65,.82,.18),spot('cup','right',.02,.49,.78,.66),spot('pen','right',.53,.98,.59,.42)]),
 marble:Object.freeze([spot('espresso','left',.03,.54,.59,.22),spot('plant','right',.36,.96,.68,.72)]),
 coastal:Object.freeze([spot('cocktail','left',.42,.98,.75,.20),spot('cube','right',.08,.65,.67,.75)]),
 kyoto:Object.freeze([spot('origami','left',.02,.44,.75,.15),spot('whisk','left',.50,.97,.68,.58),spot('matcha','right',.15,.76,.78,.68)]),
 slate:Object.freeze([spot('calculator','left',.03,.55,.64,.25),spot('pen','left',.57,.98,.58,.65),spot('espresso','right',.32,.89,.63,.70)]),
 traveller:Object.freeze([spot('espresso','left',.42,.98,.59,.22),spot('pen','right',.36,.96,.59,.72)])
});
export function deskSceneItems(presetId){
 return (DESK_SCENE_LAYOUTS[presetId]||DESK_SCENE_LAYOUTS.walnut).map(slot=>({...DESK_SCENE_ITEMS.find(p=>p.id===slot.id),...slot}));
}
export const isTabletDeskLandscape=(width,height,maxTouchPoints)=>width>height&&width>=768&&height>520&&height<=1100&&maxTouchPoints>0;
export const isTabletDeskPortrait=(width,height,maxTouchPoints)=>height>=width&&width>=768&&width<=1100&&maxTouchPoints>0;
// Realistically sized photographs, calibrated against the marble tabletop.
// Size follows the notebook rather than the available side lane; decorative
// objects naturally run out of frame just as they would in a close desk photo.
const objectWidth=Object.freeze({plant:.65,cup:.47,espresso:.49,pen:.49,calculator:.45,glasses:.52,matcha:.44,whisk:.45,origami:.39,cocktail:.43,cube:.36});
const portraitSpots=Object.freeze({
 walnut:[['cup','top','left',.03],['glasses','top','right',.12],['pen','right','right',.72]],
 marble:[['espresso','top','left',.08],['pen','right','right',.37],['plant','bottom','right',.93],['calculator','bottom','left',.93]],
 coastal:[['cocktail','top','left',.08],['cube','bottom','right',.92]],
 kyoto:[['origami','top','left',.10],['matcha','top','right',.10],['whisk','bottom','right',.90]],
 slate:[['calculator','top','left',.10],['espresso','top','right',.10],['pen','bottom','right',.90]],
 traveller:[['espresso','bottom','left',.93],['pen','bottom','right',.90]]
});
export function tabletDeskSceneItems(presetId,portrait=false){
 if(!portrait)return deskSceneItems(presetId);
 return (portraitSpots[presetId]||portraitSpots.walnut).map(([id,zone,side,anchor])=>({...DESK_SCENE_ITEMS.find(x=>x.id===id),zone,side,anchor}));
}
export function tabletDeskItems(bounds,book,obstacles,{presetId='walnut',portrait=false,gap=16}={}){
 if(!book||book.right<=book.left)return [];
 const w=bounds.right-bounds.left,h=bounds.bottom-bounds.top,bw=book.right-book.left;
 const blocks=[book,...obstacles].filter(o=>o&&[o.left,o.right,o.top,o.bottom].every(Number.isFinite));
 const leftEdge=Math.min(...blocks.map(o=>o.left)),rightEdge=Math.max(...blocks.map(o=>o.right));
 const topEdge=Math.min(...blocks.map(o=>o.top)),bottomEdge=Math.max(...blocks.map(o=>o.bottom));
 const clip=r=>({left:Math.max(bounds.left,r.left),right:Math.min(bounds.right,r.left+r.width),top:Math.max(bounds.top,r.top),bottom:Math.min(bounds.bottom,r.top+r.height)});
 const placed=[];
 for(const item of tabletDeskSceneItems(presetId,portrait)){
  const width=bw*objectWidth[item.id],height=width/item.aspect;
  const crop=item.id==='plant'?.27:item.id==='pen'?.10:.18;
  let left=item.side==='left'?bounds.left-width*crop:bounds.right-width*(1-crop);
  let top;
  if(!portrait){
   left=item.side==='left'?Math.min(left,leftEdge-gap-width):Math.max(left,rightEdge+gap);
   top=bounds.top+h*(item.from+item.to)/2-height/2;
   // Keep edge accessories naturally cropped rather than pushing them into
   // another object's slot or into the book.
   if(item.from<=.05)top=Math.min(top,bounds.top-height*.12);
   if(item.to>=.95)top=Math.max(top,bounds.bottom-height*.88);
  }else if(item.zone==='top'){
   top=Math.min(bounds.top+12,topEdge-gap-height);
  }else if(item.zone==='bottom'){
   top=Math.max(bottomEdge+gap,bounds.bottom-height*.82);
  }else{
   left=Math.max(left,rightEdge+gap);
   top=bounds.top+h*item.anchor-height/2;
  }
  const r={...item,left,top,width,height},visible=clip(r);
  if(visible.right-visible.left<width*.28||visible.bottom-visible.top<height*.28)continue;
  if(blocks.some(b=>intersects(visible,b))||placed.some(p=>intersects(visible,clip(p))))continue;
  placed.push(r);
 }
 return placed;
}

export function landscapeDeskItems(bounds,book,obstacles,{gap=12,minWidth=48,presetId='walnut',maxBookWidth=Infinity,maxBookHeight=Infinity}={}){
 const w=bounds.right-bounds.left,h=bounds.bottom-bounds.top;
 if(w<=h||w<=0||h<=0||!book||book.right<=book.left)return [];
 const bw=book.right-book.left;
 const leftEdge=Math.min(book.left,...obstacles.map(o=>o.left));
 const rightEdge=Math.max(book.right,...obstacles.map(o=>o.right));
 const lanes={left:{start:bounds.left+gap,end:leftEdge-gap},right:{start:rightEdge+gap,end:bounds.right-gap}};
 const upper=bounds.top+gap,available=h-gap*2;
 if(available<=0)return [];
 return deskSceneItems(presetId).flatMap(item=>{
  const lane=lanes[item.side],laneWidth=lane.end-lane.start,slotHeight=(item.to-item.from)*available;
  const width=Math.min(bw*item.scale,laneWidth,slotHeight*item.aspect,bw*maxBookWidth,(book.bottom-book.top)*maxBookHeight*item.aspect);
  if(!Number.isFinite(width)||width<minWidth)return [];
  const height=width/item.aspect;
  const left=lane.start+(laneWidth-width)*item.align,top=upper+available*item.from+(slotHeight-height)/2;
  return [{...item,left,top,width,height}];
 });
}

// Each landscape photograph has an independently inspected, empty central band.
// Keep the existing measured individual-object layout as an offline and narrow
// aspect-ratio fallback, rather than letting a background prop cover the book.
const deskPhoto=(id,left,right,filename=id+'-photo.webp',width=1536,height=1024)=>Object.freeze({id,src:root+filename,width,height,safeLeft:left,safeRight:right});
export const DESK_PHOTO_SCENES=Object.freeze({
 walnut:deskPhoto('walnut',.19,.744),marble:deskPhoto('marble',.21,.735),coastal:deskPhoto('coastal',.26,.79),kyoto:deskPhoto('kyoto',.24,.75,'kyoto-landscape-v2.webp',1448,1086),slate:deskPhoto('slate',.23,.79),traveller:deskPhoto('traveller',.24,.78,'traveller-landscape-v1.webp',1449,1086)
});
// These two desks have a separate, deliberately composed photograph for
// each orientation. Allow natural edge crop; fit the closed portrait cover in its measured clear region.
export const DESK_PORTRAIT_PHOTOS=Object.freeze({
 kyoto:deskPhoto('kyoto',.21,.80,'kyoto-portrait-v2.webp',1086,1448),
 traveller:deskPhoto('traveller',.21,.80,'traveller-portrait-v1.webp',1086,1448)
});
// The central space was measured from the original portrait compositions.
// Account for cover cropping at every iPad aspect ratio, not screen percentages
// alone. The traveller's coffee and maps sit lower than the Kyoto props.
export function portraitDeskBounds(id,width,height,headerBottom=0,gap=8){
 const photo=DESK_PORTRAIT_PHOTOS[id];
 if(!photo||width<=0||height<width)return null;
 const scale=Math.max(width/photo.width,height/photo.height),iw=photo.width*scale,ih=photo.height*scale;
 const ox=(width-iw)/2,oy=(height-ih)/2;
 return {left:Math.max(gap,ox+iw*.19+gap),right:Math.min(width-gap,ox+iw*.79-gap),
  top:Math.max(headerBottom+gap,oy+ih*.245+gap),
  bottom:Math.min(height-gap,oy+ih*(id==='traveller'?.75:.80)-gap)};
}
export const dedicatedDeskPhoto=id=>Object.hasOwn(DESK_PORTRAIT_PHOTOS,id);
export const deskPhotoFor=(id,portrait=false)=>(portrait&&DESK_PORTRAIT_PHOTOS[id])||DESK_PHOTO_SCENES[id];
export function deskPhotoFits(photo,width,height,book,obstacles=[],gap=6){
 if(!photo||!book||!Number.isFinite(width)||!Number.isFinite(height)||width<=height||height<=0||book.right<=book.left)return false;
 const scale=Math.max(width/photo.width,height/photo.height),imageWidth=scale*photo.width;
 const offset=(width-imageWidth)/2;
 const safeLeft=offset+photo.safeLeft*imageWidth+gap,safeRight=offset+photo.safeRight*imageWidth-gap;
 const all=[book,...obstacles];
 return all.every(r=>Number.isFinite(r.left)&&Number.isFinite(r.right)&&r.left>=safeLeft&&r.right<=safeRight);
}

// Enlarge the closed landscape notebook, not the desk image. Fit the complete
// physical silhouette (fore-edge tabs, pages and ribbon) within the viewport.
// When requested, fit even a wider initial notebook inside the photo band.
// Otherwise, if the existing photographic scene fits, keep the enlarged book inside
// its measured unobstructed central band. A short screen may limit the gain.
export function landscapeBookFit(book,obstacles,bounds,{photo=null,width=0,height=0,preferred=1.2,fitPhoto=false}={}){
 const {left,right,top,bottom}=bounds;
 const all=[book,...obstacles].filter(r=>r&&[r.left,r.right,r.top,r.bottom].every(Number.isFinite)&&r.right>r.left&&r.bottom>r.top);
 if(!book||!all.length||right<=left||bottom<=top)return {scale:1,x:0,y:0};
 let minX=left,maxX=right;
 if(photo&&width>height&&height>0&&(fitPhoto||deskPhotoFits(photo,width,height,book,obstacles))){
  const imageWidth=Math.max(width/photo.width,height/photo.height)*photo.width,offset=(width-imageWidth)/2;
  minX=Math.max(minX,offset+photo.safeLeft*imageWidth+10);
  maxX=Math.min(maxX,offset+photo.safeRight*imageWidth-10);
 }
 const x0=Math.min(...all.map(r=>r.left)),x1=Math.max(...all.map(r=>r.right));
 const y0=Math.min(...all.map(r=>r.top)),y1=Math.max(...all.map(r=>r.bottom));
 const cx=(book.left+book.right)/2,cy=(book.top+book.bottom)/2;
 const scale=Math.min(preferred,Math.max(0.1,(maxX-minX)/(x1-x0)),Math.max(0.1,(bottom-top)/(y1-y0)));
 const clamp=(target,lo,hi)=>Math.max(lo,Math.min(hi,target));
 return {scale,x:clamp(0,minX-(cx+(x0-cx)*scale),maxX-(cx+(x1-cx)*scale)),y:clamp(0,top-(cy+(y0-cy)*scale),bottom-(cy+(y1-cy)*scale))};
}

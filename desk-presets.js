// The decoration and surface are independent photographic assets. Unlike a
// fixed image crop, a measured free region always keeps the props outside
// the notebook, tabs/ribbons and the controls when the cover is closed.
const root='./assets/desks/';
const preset=(id,name,description,colour,ink)=>Object.freeze({
 id,name,description,colour,ink,surface:root+id+'-table.webp',props:root+id+'-props.webp'
});
export const DESK_PRESETS=Object.freeze([
 preset('walnut','Walnut library','Tea, reading glasses & fountain pen','#57402e','#fff7e4'),
 preset('marble','Marble morning','Espresso, eucalyptus & brass pen','#efebe4','#342e27'),
 preset('coastal','Coastal oak','Blue cup, seashells & sea glass','#d6c9b5','#362b20'),
 preset('kyoto','Kyoto writing desk','Matcha, bamboo whisk & calligraphy brush','#b18655','#2d2119'),
 preset('slate','Slate study','Amber tea, pocket watch & silver pencil','#3d4142','#fff7e4')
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

// The notebook provides the scale reference: a real cup and pen do not shrink
// when a phone is rotated. Fit the photograph at a believable size where
// possible. On a constrained portrait screen, let it continue beyond the
// table's outer edge (never underneath a book/tab/control), or omit it.
export function composeDeskProps(bounds,obstacles,aspect,{bookWidth,gap=12,minVisible=.30,maxWidth=560,preferBottom=false}={}){
 if(!Number.isFinite(aspect)||aspect<=0||!Number.isFinite(bookWidth)||bookWidth<=0)return null;
 const nominal=Math.min(maxWidth,Math.max(125,bookWidth*1.15));
 const full=placeDeskProps(bounds,obstacles,aspect,{gap,minWidth:nominal*.80,maxWidth:nominal,maxHeight:nominal/aspect});
 if(full)return {...full,imageLeft:0,imageTop:0,imageWidth:full.width,imageHeight:full.height,cropped:false};
 const area={...bounds};if(area.right<=area.left||area.bottom<=area.top)return null;
 const iw=nominal,ih=iw/aspect;
 const blocks=obstacles.map(r=>({left:r.left-gap,top:r.top-gap,right:r.right+gap,bottom:r.bottom+gap})).filter(r=>intersects(r,area));
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const xs=[...new Set([area.left,area.right,...blocks.flatMap(r=>[clamp(r.left,area.left,area.right),clamp(r.right,area.left,area.right)])])].sort((a,b)=>a-b);
 const ys=[...new Set([area.top,area.bottom,...blocks.flatMap(r=>[clamp(r.top,area.top,area.bottom),clamp(r.bottom,area.top,area.bottom)])])].sort((a,b)=>a-b);
 let best=null;
 function axis(start,end,size,outerStart,outerEnd){
  const length=end-start;
  if(length>=size)return {start:start+(length-size)/2,offset:0,length:size};
  // Crop only at a real outer edge. Never cut a photograph against an internal
  // notebook boundary; the entire visible rectangle remains in the free space.
  if(end===outerEnd)return {start,offset:0,length};
  if(start===outerStart)return {start,offset:length-size,length};
  return null;
 }
 for(let a=0;a<xs.length-1;a++)for(let b=a+1;b<xs.length;b++)for(let c=0;c<ys.length-1;c++)for(let d=c+1;d<ys.length;d++){
  const rect={left:xs[a],right:xs[b],top:ys[c],bottom:ys[d]};
  if(blocks.some(r=>intersects(r,rect)))continue;
  const x=axis(rect.left,rect.right,iw,area.left,area.right),y=axis(rect.top,rect.bottom,ih,area.top,area.bottom);
  if(!x||!y||x.length<55||y.length<55)continue;
  const coverage=x.length*y.length/(iw*ih);
  if(coverage<minVisible)continue;
  // Greater visible area first. Prefer the right-hand side of the desk when
  // otherwise tied, as in the original sunlit desk photograph.
  const score=coverage+(preferBottom&&rect.bottom===area.bottom?.045:0);
  if(!best||score>best.score+.001||(Math.abs(score-best.score)<=.001&&x.start>best.left))best={left:x.start,top:y.start,width:x.length,height:y.length,imageLeft:x.offset,imageTop:y.offset,imageWidth:iw,imageHeight:ih,cropped:x.length<iw||y.length<ih,flipX:x.length<iw&&rect.right===area.right,score};
 }
 if(!best)return null;
 const {score,...position}=best;return position;
}

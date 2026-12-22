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

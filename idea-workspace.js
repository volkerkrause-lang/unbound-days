const clamp = value => Math.max(0, Math.min(1, value));

export function normaliseStroke(stroke = {}) {
  const tool = ['pen', 'pencil', 'highlighter', 'eraser'].includes(stroke.tool) ? stroke.tool : 'pen';
  return {
    tool,
    color: stroke.color || '#313a41',
    size: Number(stroke.size) || (tool === 'highlighter' ? 16 : tool === 'eraser' ? 22 : 3),
    opacity: Number.isFinite(Number(stroke.opacity)) ? Number(stroke.opacity) : tool === 'highlighter' ? .3 : tool === 'pencil' ? .72 : 1,
    points: Array.isArray(stroke.points) ? stroke.points.map(point => ({x:clamp(Number(point.x)||0), y:clamp(Number(point.y)||0), p:Number(point.p)||.5})) : [],
  };
}

export function pointInPolygon(point, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    const crosses = (a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / ((b.y - a.y) || Number.EPSILON) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

export function selectedStrokeIndexes(strokes, polygon) {
  if (!Array.isArray(polygon) || polygon.length < 3) return [];
  const crosses=(a,b,c,d)=>{
    const side=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
    const boxesOverlap=Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x))<=Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))
      &&Math.max(Math.min(a.y,b.y),Math.min(c.y,d.y))<=Math.min(Math.max(a.y,b.y),Math.max(c.y,d.y));
    return boxesOverlap&&side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0;
  };
  return strokes.flatMap((stroke,index)=>{
    const points=normaliseStroke(stroke).points;
    const hit=points.some((point,i)=>pointInPolygon(point,polygon)||
      (i>0&&polygon.some((edge,j)=>crosses(points[i-1],point,edge,polygon[(j+1)%polygon.length]))));
    return hit?[index]:[];
  });
}

export function selectionBounds(strokes, indexes) {
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const index of indexes) for(const point of (strokes[index]?.points||[])){
    if(!Number.isFinite(point.x)||!Number.isFinite(point.y))continue;
    left=Math.min(left,point.x);top=Math.min(top,point.y);
    right=Math.max(right,point.x);bottom=Math.max(bottom,point.y);
  }
  return left===Infinity?null:{left,top,right,bottom};
}

// Clamp the whole selection's translation, never individual points: otherwise
// a word dragged against the page edge gets squashed and cannot be recovered.
export function moveStrokes(strokes, indexes, dx, dy) {
  const bounds=selectionBounds(strokes,indexes);
  if(!bounds||!Number.isFinite(dx)||!Number.isFinite(dy))return strokes;
  dx=Math.max(-bounds.left,Math.min(1-bounds.right,dx));
  dy=Math.max(-bounds.top,Math.min(1-bounds.bottom,dy));
  if(!dx&&!dy)return strokes;
  const selected=new Set(indexes);
  return strokes.map((stroke,index)=>selected.has(index)
    ? {...stroke,points:stroke.points.map(point=>({...point,x:clamp(point.x+dx),y:clamp(point.y+dy)}))}
    : stroke);
}

export function scaleStrokes(strokes, indexes, factor) {
  const bounds = selectionBounds(strokes, indexes);
  if (!bounds || !Number.isFinite(factor) || factor <= 0) return strokes.map(normaliseStroke);
  const selected = new Set(indexes), cx=(bounds.left+bounds.right)/2, cy=(bounds.top+bounds.bottom)/2;
  return strokes.map((stroke, index) => selected.has(index) ? {...normaliseStroke(stroke), points:normaliseStroke(stroke).points.map(point => ({...point,x:clamp(cx+(point.x-cx)*factor),y:clamp(cy+(point.y-cy)*factor)}))} : normaliseStroke(stroke));
}

export function eraseWholeStrokes(strokes, point, radius = .025) {
  return strokes.filter(stroke => normaliseStroke(stroke).tool === 'eraser' || !normaliseStroke(stroke).points.some(candidate => Math.hypot(candidate.x-point.x,candidate.y-point.y) <= radius)).map(normaliseStroke);
}

export function paperEntry(noteId, suffix = 'paper') {
  return `idea:${noteId}:${suffix}`;
}

// One solid centreline for both Notes and planning drawings; no offset nib edges.
export function drawInkStroke(ctx,path,width,height){
 const ps=path.points||[];if(!ps.length)return;
 // Multiply translucent markers instead of reordering historical strokes. A
 // highlighter laid over dark ink can only darken it; legacy erasers keep
 // their chronological destination-out semantics.
 ctx.globalCompositeOperation=path.tool==='eraser'?'destination-out':path.tool==='highlighter'?'multiply':'source-over';
 ctx.globalAlpha=Number.isFinite(path.opacity)?path.opacity:path.tool==='pencil'?.72:path.tool==='highlighter'?.3:1;
 ctx.strokeStyle=path.color||'#313a41';ctx.lineWidth=path.size||3;
 ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
 const first=ps[0];
 if(ps.length===1){ctx.arc(first.x*width,first.y*height,Math.max(.5,(path.size||3)/2),0,Math.PI*2);}
 else{
  ctx.moveTo(first.x*width,first.y*height);
  for(let i=1;i<ps.length-1;i++){const a=ps[i],b=ps[i+1];ctx.quadraticCurveTo(a.x*width,a.y*height,(a.x+b.x)*width/2,(a.y+b.y)*height/2);}
  const last=ps.at(-1);ctx.quadraticCurveTo(last.x*width,last.y*height,last.x*width,last.y*height);
 }
 ctx.stroke();
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}

// Normalised ink coordinates remain the only persisted shape format. CSS-pixel
// distances keep input filtering and hold thresholds consistent on every DPR.
const finiteSize=(width,height)=>Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0;
const validPoint=point=>point&&Number.isFinite(point.x)&&Number.isFinite(point.y);
const pressure=point=>Number.isFinite(point?.p)&&point.p>0?Math.min(1,point.p):.5;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pixelDistance=(a,b,width,height)=>Math.hypot((a.x-b.x)*width,(a.y-b.y)*height);
const normalPoint=point=>({x:clamp(point.x),y:clamp(point.y),p:pressure(point)});

export function eventToInkPoint(event,rect){
 if(!event||!rect||!finiteSize(rect.width,rect.height)||!Number.isFinite(rect.left)||!Number.isFinite(rect.top)||!Number.isFinite(event.clientX)||!Number.isFinite(event.clientY))return null;
 return {x:clamp((event.clientX-rect.left)/rect.width),y:clamp((event.clientY-rect.top)/rect.height),p:Number.isFinite(event.pressure)&&event.pressure>0?Math.min(1,event.pressure):.5};
}

export function appendDistinctPoint(points,point,width,height,minDistance=.35){
 if(!Array.isArray(points)||!validPoint(point)||!finiteSize(width,height))return false;
 const clean=normalPoint(point),last=points.at(-1);
 if(last&&validPoint(last)&&pixelDistance(last,clean,width,height)<=Math.max(0,minDistance))return false;
 points.push(clean);return true;
}

export function appendPointerSamples(points,event,rect){
 if(!event||!rect||!finiteSize(rect.width,rect.height))return null;
 let samples=[];
 try{if(typeof event.getCoalescedEvents==='function')samples=event.getCoalescedEvents()||[];}catch{/* Safari may not supply coalesced events. */}
 // A dispatched pointermove can repeat the last coalesced sample, or even
 // contain an older coordinate. Avoid creating a backwards segment. Pointerup
 // is different: the terminal position must be included if distinct.
 const source=Array.from(samples).filter(sample=>sample&&
   (sample.pointerId===undefined||event.pointerId===undefined||sample.pointerId===event.pointerId));
 if(!source.length||event.type==='pointerup')source.push(event);
 let last=null;
 for(const sample of source){const point=eventToInkPoint(sample,rect);if(!point)continue;
  appendDistinctPoint(points,point,rect.width,rect.height);last=point;
 }
 return last;
}

const angleSnap=7*Math.PI/180;
export function straightenInkLine(start,end,width,height){
 if(!validPoint(start)||!validPoint(end)||!finiteSize(width,height))return null;
 let dx=(end.x-start.x)*width,dy=(end.y-start.y)*height;
 if(Math.abs(dy)<=Math.abs(dx)*Math.tan(angleSnap))dy=0;
 else if(Math.abs(dx)<=Math.abs(dy)*Math.tan(angleSnap))dx=0;
 return [normalPoint(start),normalPoint({...end,x:start.x+dx/width,y:start.y+dy/height})];
}

const pathLength=points=>points.reduce((sum,p,i)=>i?sum+distance(p,points[i-1]):0,0);
const mean=values=>values.reduce((sum,v)=>sum+v,0)/values.length;
const toPixels=(points,width,height)=>points.map(point=>({x:point.x*width,y:point.y*height,p:pressure(point)}));
const toNormal=(points,width,height,p)=>points.map(point=>normalPoint({x:point.x/width,y:point.y/height,p}));
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const pointToLine=(p,a,b)=>Math.abs(cross(a,b,p))/distance(a,b);
const segmentProjection=(p,a,b)=>((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/(distance(a,b)**2);

// Uniform arc-length samples avoid bias from the slow/stationary end of a
// stroke. Limiting the fit to 96 samples also keeps a hold gesture cheap.
function resample(points,count,length){
 const result=[points[0]];let i=1,along=0;
 for(let step=1;step<count-1;step++){
  const target=length*step/(count-1);
  while(i<points.length-1&&along+distance(points[i-1],points[i])<target){along+=distance(points[i-1],points[i]);i++;}
  const a=points[i-1],b=points[i],span=distance(a,b),t=span?Math.max(0,Math.min(1,(target-along)/span)):0;
  result.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 }
 result.push(points.at(-1));return result;
}
function convexHull(points){
 const sorted=[...points].sort((a,b)=>a.x-b.x||a.y-b.y),lower=[],upper=[];
 for(const point of sorted){while(lower.length>=2&&cross(lower.at(-2),lower.at(-1),point)<=0)lower.pop();lower.push(point);}
 for(const point of sorted.reverse()){while(upper.length>=2&&cross(upper.at(-2),upper.at(-1),point)<=0)upper.pop();upper.push(point);}
 return lower.slice(0,-1).concat(upper.slice(0,-1));
}
function boxAt(points,angle){
 const cos=Math.cos(angle),sin=Math.sin(angle),rotate=p=>({x:p.x*cos+p.y*sin,y:-p.x*sin+p.y*cos}),unrotate=p=>({x:p.x*cos-p.y*sin,y:p.x*sin+p.y*cos});
 const rotated=points.map(rotate),xs=rotated.map(p=>p.x),ys=rotated.map(p=>p.y);
 const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys),w=r-l,h=b-t;
 return {angle,l,r,t,b,w,h,rotated,rotate,unrotate,area:w*h,cx:(l+r)/2,cy:(t+b)/2};
}
function minimumBox(points){
 const hull=convexHull(points);let best=null;
 for(let i=0;i<hull.length;i++){
  const a=hull[i],b=hull[(i+1)%hull.length],angle=Math.atan2(b.y-a.y,b.x-a.x),box=boxAt(points,angle);
  if(!best||box.area<best.area)best=box;
 }
 return best;
}
function principalAngle(points){
 const cx=mean(points.map(p=>p.x)),cy=mean(points.map(p=>p.y));let xx=0,yy=0,xy=0;
 for(const p of points){const x=p.x-cx,y=p.y-cy;xx+=x*x;yy+=y*y;xy+=x*y;}
 return .5*Math.atan2(2*xy,xx-yy);
}
function winding(points,cx,cy){
 const angles=points.map(p=>Math.atan2(p.y-cy,p.x-cx));let turn=0,total=0;
 for(let i=1;i<angles.length;i++){
  let delta=angles[i]-angles[i-1];while(delta>Math.PI)delta-=2*Math.PI;while(delta< -Math.PI)delta+=2*Math.PI;
  turn+=delta;total+=Math.abs(delta);
 }
 return Math.abs(turn)>=1.75*Math.PI&&Math.abs(turn)<=2.25*Math.PI&&total-Math.abs(turn)<.55?Math.sign(turn):0;
}
function corners(box){return [{x:box.l,y:box.t},{x:box.r,y:box.t},{x:box.r,y:box.b},{x:box.l,y:box.b}];}
function rectangleFit(points,box,length){
 if(!box||Math.min(box.w,box.h)<18||Math.max(box.w,box.h)/Math.min(box.w,box.h)>7)return null;
 const snapAngle=Math.round(box.angle/(Math.PI/2))*Math.PI/2;
 if(Math.abs(box.angle-snapAngle)<=angleSnap)box=boxAt(points,snapAngle);
 const side=Math.min(box.w,box.h),perimeter=2*(box.w+box.h);
 if(length<perimeter*.86||length>perimeter*1.14)return null;
 const edgeErrors=box.rotated.map(p=>Math.min(Math.abs(p.x-box.l),Math.abs(p.x-box.r),Math.abs(p.y-box.t),Math.abs(p.y-box.b)));
 if(mean(edgeErrors)>Math.max(3,side*.065)||Math.max(...edgeErrors)>Math.max(7,side*.16))return null;
 let cs=corners(box);
 if(cs.some(c=>Math.min(...box.rotated.map(p=>distance(c,p)))>Math.max(5,side*.13)))return null;
 const direction=winding(box.rotated,box.cx,box.cy);if(!direction)return null;
 if(direction<0)cs=cs.reverse();
 const first=box.rotated[0];let start=0;for(let i=1;i<cs.length;i++)if(distance(first,cs[i])<distance(first,cs[start]))start=i;
 cs=cs.slice(start).concat(cs.slice(0,start));
 const geometry=[];
 for(let i=0;i<4;i++){
  const a=cs[i],b=cs[(i+1)%4],sideLength=distance(a,b);
  // Keep the standard quadratic renderer's midpoint rounding below half a
  // CSS pixel. Points near each corner make the shape visually crisp.
  for(const offset of [0,.7,sideLength-.7])geometry.push(box.unrotate({x:a.x+(b.x-a.x)*offset/sideLength,y:a.y+(b.y-a.y)*offset/sideLength}));
 }
 geometry.push(geometry[0]);return geometry;
}
function ellipseFit(points,box,length){
 if(!box||Math.min(box.w,box.h)<22||Math.max(box.w,box.h)/Math.min(box.w,box.h)>5)return null;
 const rx=box.w/2,ry=box.h/2,normal=box.rotated.map(p=>({x:(p.x-box.cx)/rx,y:(p.y-box.cy)/ry}));
 const radialErrors=normal.map(p=>Math.abs(Math.hypot(p.x,p.y)-1));
 const error=mean(radialErrors);
 if(error>.11||Math.max(...radialErrors)>.27)return null;
 const perimeter=Math.PI*(3*(rx+ry)-Math.sqrt((3*rx+ry)*(rx+3*ry)));
 if(length<perimeter*.84||length>perimeter*1.15)return null;
 const direction=winding(normal,0,0);if(!direction)return null;
 const theta=Math.atan2(normal[0].y,normal[0].x),count=Math.max(48,Math.min(128,Math.ceil(perimeter/5)));
 const geometry=Array.from({length:count+1},(_,i)=>{
  const a=theta+direction*i/count*Math.PI*2;return box.unrotate({x:box.cx+rx*Math.cos(a),y:box.cy+ry*Math.sin(a)});
 });
 return {geometry,error};
}

/** Recognise a deliberately held gesture. Reject small loops, partial shapes,
 * retracing and open curves. The returned points use exactly the legacy format. */
export function recogniseInkShape(points,width,height){
 if(!finiteSize(width,height)||!Array.isArray(points)||points.length<2||points.some(p=>!validPoint(p)))return null;
 const pixels=toPixels(points,width,height).filter((p,i,a)=>!i||distance(p,a[i-1])>.15);
 if(pixels.length<2)return null;
 const length=pathLength(pixels),first=pixels[0],last=pixels.at(-1),chord=distance(first,last);
 if(length<30)return null;
 // Check all original points for a line so tiny hooks and reversals are not
 // accidentally lost by resampling. Very small handwriting marks are ignored.
 if(chord>=30&&chord/length>=.90){
  const tolerance=Math.max(3.2,Math.min(9,chord*.05));
  let sum=0,max=0,previous=0,backtrack=0;
  for(const p of pixels){const error=pointToLine(p,first,last),position=segmentProjection(p,first,last);sum+=error;max=Math.max(max,error);backtrack+=Math.max(0,previous-position);previous=position;}
  if(sum/pixels.length<=tolerance*.5&&max<=tolerance&&backtrack<.04){
   return {kind:'line',points:straightenInkLine(points[0],points.at(-1),width,height)};
  }
 }
 if(pixels.length<4||length<65||chord>Math.max(10,Math.min(28,length*.095)))return null;
 const uniform=resample(pixels,Math.max(48,Math.min(96,Math.ceil(length/3))),length),box=minimumBox(uniform),p=mean(pixels.map(pressure));
 const rectangle=rectangleFit(uniform,box,length);
 if(rectangle)return {kind:'rectangle',points:toNormal(rectangle,width,height,p)};
 const ellipses=[box,boxAt(uniform,principalAngle(uniform))].map(candidate=>ellipseFit(uniform,candidate,length)).filter(Boolean).sort((a,b)=>a.error-b.error);
 if(ellipses.length)return {kind:'ellipse',points:toNormal(ellipses[0].geometry,width,height,p)};
 return null;
}

/** One hold controller per active stroke. The caller owns pointer capture,
 * persistence and undo. Only the active stroke is ever changed here. */
export function createHoldStraightener({stroke,getSize,onChange=()=>{},onSnap=()=>{},isCurrent=()=>true,delay=450,radius=8,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 let timer=null,anchor=stroke?.points?.at(-1),snapped=null,cancelled=false,attemptedCount=-1;
 const clear=()=>{if(timer!==null){clearTimer(timer);timer=null;}};
 function currentSize(){const size=getSize?.();return size&&finiteSize(size.width,size.height)?{width:size.width,height:size.height}:null;}
 let geometry=currentSize();
 // CSS fractional rounding and backing-bitmap/device-pixel-ratio changes are
 // not a different physical gesture. A real layout resize invalidates only
 // the pending attempt, not the controller for the rest of that stroke.
 const sameSize=(a,b)=>a&&b&&Math.abs(a.width-b.width)<.5&&Math.abs(a.height-b.height)<.5;
 function arm(){
  clear();if(cancelled||snapped||!validPoint(anchor)||!['pen','pencil','highlighter'].includes(stroke?.tool))return;
  const expected=currentSize();if(!expected)return;
  geometry=expected;
  timer=setTimer(()=>{
   timer=null;if(cancelled||snapped||!isCurrent())return;
   const size=currentSize();
   if(!sameSize(size,expected)){geometry=size;attemptedCount=-1;if(size)arm();return;}
   attemptedCount=stroke.points.length;
   let recognised=recogniseInkShape(stroke.points,size.width,size.height);
   // Pencil jitter while resting can add a tiny hooked tail at the closing
   // point. Try the deliberate stroke before that stationary tail; never
   // remove meaningful motion or modify a rejected drawing.
   if(!recognised&&stroke.points.length>5){
    const tail=stroke.points.at(-1),samples=stroke.points.slice();
    let i=samples.length-1;
    while(i>2&&pixelDistance(samples[i-1],tail,size.width,size.height)<=radius)i--;
    if(i<samples.length-2)recognised=recogniseInkShape(samples.slice(0,i+1),size.width,size.height);
   }
   if(!recognised)return;
   snapped=recognised.kind;stroke.points=recognised.points;onChange();onSnap(snapped);
  },delay);
 }
 arm();
 return {
  get snapped(){return snapped;},
  update(point){
   if(cancelled||!isCurrent()||!validPoint(point))return false;
   const size=currentSize();if(!size){clear();geometry=null;attemptedCount=-1;return false;}
   if(!sameSize(size,geometry)){clear();geometry=size;anchor=normalPoint(point);attemptedCount=-1;}
   if(snapped==='line'){
    const fresh=straightenInkLine(stroke.points[0],point,size.width,size.height),last=stroke.points.at(-1);
    if(!fresh||pixelDistance(fresh.at(-1),last,size.width,size.height)<.1)return false;
    stroke.points=fresh;onChange();return true;
   }
   if(snapped)return false;
   if(!validPoint(anchor)||pixelDistance(anchor,point,size.width,size.height)>radius){
    anchor=normalPoint(point);arm();
   }else if(timer===null&&stroke.points.length!==attemptedCount){
    // A previous pause may have occurred before the stroke became long or
    // closed enough. A small but real continuation must get a fresh hold.
    anchor=normalPoint(point);arm();
   }
   return false;
  },
  cancel(){cancelled=true;clear();},
 };
}

// Reuse completed ink between drawing frames. Only the current stroke needs
// a fresh curve; the historical bitmap is disposable and never stored.
export function createInkLayerCache({createCanvas=()=>document.createElement('canvas'),drawPath=drawInkStroke}={}){
 let layer=null,history=[],w=0,h=0,cssW=0,cssH=0;
 return {draw(ctx,paths,active,width,height,pixelWidth,pixelHeight){
  if(!ctx?.drawImage||!finiteSize(width,height)||!finiteSize(pixelWidth,pixelHeight)){for(const p of paths)drawPath(ctx,p,width,height);return;}
  const drawing=active&&paths.at(-1)===active?active:null,committed=drawing?paths.slice(0,-1):paths;
  const sameSize=layer&&w===pixelWidth&&h===pixelHeight&&cssW===width&&cssH===height;
  const appendOnly=sameSize&&history.length<=committed.length&&history.every((path,i)=>path===committed[i]);
  if(!appendOnly){layer=createCanvas();layer.width=pixelWidth;layer.height=pixelHeight;history=[];w=pixelWidth;h=pixelHeight;cssW=width;cssH=height;}
  const cached=layer.getContext('2d');
  if(!cached){for(const p of paths)drawPath(ctx,p,width,height);return;}
  cached.setTransform(pixelWidth/width,0,0,pixelHeight/height,0,0);
  for(let i=history.length;i<committed.length;i++)drawPath(cached,committed[i],width,height);
  history=committed.slice();
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  ctx.drawImage(layer,0,0,width,height);
  if(drawing)drawPath(ctx,drawing,width,height);
 },reset(){layer=null;history=[];}};
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
 appendDistinctPoint,appendPointerSamples,eventToInkPoint,recogniseInkShape,
 straightenInkLine,createHoldStraightener,drawInkStroke,createInkLayerCache,
} from '../idea-workspace.js';

const width=600,height=400,rect={left:32,top:24,width,height};
const points=coords=>coords.map(([x,y],i)=>({x:x/width,y:y/height,p:.3+(i%5)*.1}));
const xy=(x,y,pressure=.5)=>({clientX:rect.left+x,clientY:rect.top+y,pressure,pointerId:1});
const verifyLegacy=shape=>{
 for(const p of shape.points){assert.deepEqual(Object.keys(p).sort(),['p','x','y']);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.p));assert.ok(p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1);}
};

test('point dedup is in CSS pixels, not resolution-dependent, and retains genuinely distinct input',()=>{
 const stroke=[];
 const a=eventToInkPoint(xy(100,110,.8),rect);
 assert.deepEqual(a,{x:100/width,y:110/height,p:.8});
 assert.equal(appendDistinctPoint(stroke,a,width,height),true);
 assert.equal(appendDistinctPoint(stroke,a,width,height),false);
 assert.equal(appendDistinctPoint(stroke,eventToInkPoint(xy(100.1,110.1,.9),rect),width,height),false);
 assert.equal(appendDistinctPoint(stroke,eventToInkPoint(xy(101,110,.6),rect),width,height),true);
 assert.equal(stroke.length,2);
 assert.equal(eventToInkPoint(xy(3,5),{...rect,width:0}),null);
 assert.deepEqual(eventToInkPoint(xy(-5,height+8,0),rect),{x:0,y:1,p:.5});
});

test('coalesced duplicates, stale dispatch coordinates and repeated pointerup produce a single sequence',()=>{
 const stroke=[eventToInkPoint(xy(100,100),rect)];let calls=0;
 const event={...xy(100,100),type:'pointermove',getCoalescedEvents(){calls++;return [xy(105,100,.6),xy(105.1,100,.8),xy(110,100,.9),{...xy(40,40),pointerId:2}];}};
 assert.deepEqual(appendPointerSamples(stroke,event,rect),eventToInkPoint(xy(110,100,.9),rect));
 assert.equal(calls,1);
 // Repeated final coordinate should never create a double stroke (or point).
 appendPointerSamples(stroke,{...xy(110,100,0),type:'pointerup'},rect);
 assert.deepEqual(stroke.map(p=>p.x),[100,105,110].map(x=>x/width));
 appendPointerSamples(stroke,{...xy(116,100,0),type:'pointerup',getCoalescedEvents(){return [xy(112,100,.7),xy(116,100,.8)];}},rect);
 assert.deepEqual(stroke.map(p=>p.x),[100,105,110,112,116].map(x=>x/width));
 appendPointerSamples(stroke,{...xy(120,101),type:'pointermove',getCoalescedEvents(){throw Error('unavailable');}},rect);
 assert.equal(stroke.at(-1).x,120/width);
});

test('held straight strokes project to a clean line and snap near-horizontal or vertical within seven degrees',()=>{
 const stroke=points([[30,90],[50,90.7],[80,91.4],[115,91],[180,94]]);
 const shape=recogniseInkShape(stroke,width,height);assert.equal(shape.kind,'line');verifyLegacy(shape);
 assert.equal(shape.points.length,2);assert.equal(shape.points[0].y,shape.points[1].y);
 const vertical=recogniseInkShape(points([[90,30],[91,60],[92,90],[94,150]]),width,height);
 assert.equal(vertical.kind,'line');assert.equal(vertical.points[0].x,vertical.points[1].x);
 const diagonal=recogniseInkShape(points([[30,40],[55,60],[80,80],[120,112]]),width,height);
 assert.equal(diagonal.kind,'line');assert.notEqual(diagonal.points[0].x,diagonal.points[1].x);assert.notEqual(diagonal.points[0].y,diagonal.points[1].y);
 const [a,b]=straightenInkLine(...points([[50,80],[110,89]]),width,height);assert.notEqual(a.y,b.y,'a slope over seven degrees is not flattened');
 assert.equal(recogniseInkShape(points([[30,30],[45,30]]),width,height),null,'short letters cannot trigger snapping');
});

test('closed rectangular and oval paths fit geometry without introducing new stored shape fields',()=>{
 const original=points([[110,90],[140,90.8],[190,89],[230,90],[233,140],[230,170],[230,200],[165,200.5],[110,200],[108,155],[110,91]]);
 const frozen=structuredClone(original),shape=recogniseInkShape(original,width,height);
 assert.equal(shape.kind,'rectangle');verifyLegacy(shape);assert.deepEqual(shape.points[0],shape.points.at(-1));assert.deepEqual(original,frozen,'only caller may replace active points');
 const rotated=recogniseInkShape(points([[100,100],[200,140],[180,190],[80,150],[100,100]]),width,height);
 assert.equal(rotated.kind,'rectangle');verifyLegacy(rotated);
 const ellipsePoints=Array.from({length:65},(_,i)=>{const a=i/64*2*Math.PI;return [290+75*Math.cos(a)+.7*Math.cos(5*a),185+43*Math.sin(a)];});
 const oval=recogniseInkShape(points(ellipsePoints),width,height);
 assert.equal(oval.kind,'ellipse');verifyLegacy(oval);assert.ok(oval.points.length>=48);
 assert.ok(Math.hypot(oval.points[0].x-oval.points.at(-1).x,oval.points[0].y-oval.points.at(-1).y)<1e-9);
 const circlePoints=Array.from({length:61},(_,i)=>[250+45*Math.cos(i/60*2*Math.PI),185+45*Math.sin(i/60*2*Math.PI)]);
 assert.equal(recogniseInkShape(points(circlePoints),width,height).kind,'ellipse');
});

test('normal cursive curves, small closed glyphs, retracing, partial loops and zigzags are not straightened',()=>{
 const examples=[
  [[30,100],[45,65],[60,125],[75,85],[95,130],[115,95]],
  [[30,30],[40,60],[65,90],[110,100]],
  [[30,80],[120,80],[50,80],[140,80]],
  [[30,30],[130,30],[130,120],[30,120]],
  [[50,50],[130,50],[110,130],[50,50]],
  Array.from({length:40},(_,i)=>[160+8*Math.cos(i/39*2*Math.PI),170+11*Math.sin(i/39*2*Math.PI)]),
  Array.from({length:81},(_,i)=>[220+80*Math.cos(i/80*4*Math.PI),180+45*Math.sin(i/80*4*Math.PI)]),
  Array.from({length:50},(_,i)=>[220+80*Math.cos(i/49*1.6*Math.PI),180+45*Math.sin(i/49*1.6*Math.PI)]),
 ];
 for(const example of examples)assert.equal(recogniseInkShape(points(example),width,height),null,JSON.stringify(example.slice(0,5)));
});

function clock(){let now=0,id=0;const queue=new Map();return {
 setTimer(fn,delay){const key=++id;queue.set(key,{fn,time:now+delay});return key;},
 clearTimer(key){queue.delete(key);},advance(delta){const end=now+delta;for(;;){const task=[...queue.entries()].filter(([,job])=>job.time<=end).sort((a,b)=>a[1].time-b[1].time)[0];if(!task)break;queue.delete(task[0]);now=task[1].time;task[1].fn();}now=end;},get pending(){return queue.size;},
};}

test('hold timer restarts on real movement, snaps once and allows endpoint adjustment until cancellation',()=>{
 const c=clock(),stroke={tool:'pen',points:points([[100,100]])};let changes=0;const snaps=[];
 const controller=createHoldStraightener({stroke,getSize:()=>({width,height}),onChange:()=>changes++,onSnap:kind=>snaps.push(kind),setTimer:c.setTimer,clearTimer:c.clearTimer});
 c.advance(300);
 for(const next of points([[115,100],[155,100],[205,101]])){stroke.points.push(next);controller.update(next);}
 c.advance(400);assert.equal(controller.snapped,null);assert.equal(stroke.points.length,4);
 // Sub-radius movement is a continued hold.
 const near=points([[206,102]])[0];stroke.points.push(near);controller.update(near);c.advance(50);
 assert.equal(controller.snapped,'line');assert.deepEqual(snaps,['line']);assert.equal(changes,1);assert.equal(stroke.points.length,2);
 controller.update(points([[240,140]])[0]);assert.equal(stroke.points.length,2);assert.equal(stroke.points[1].x,240/width);assert.equal(changes,2);
 controller.cancel();c.advance(1000);assert.deepEqual(snaps,['line']);assert.equal(c.pending,0);assert.equal(controller.update(points([[320,100]])[0]),false);
});

test('hold cancellation, stale canvas, resizing and disallowed tools never snap stored strokes',()=>{
 for(const mode of ['cancel','stale','eraser']){
  const c=clock(),stroke={tool:mode==='eraser'?'eraser':'pen',points:points([[40,40],[170,40]])},old=structuredClone(stroke);let size={width,height},current=true,snaps=0;
  const shape=createHoldStraightener({stroke,getSize:()=>size,isCurrent:()=>current,onSnap:()=>snaps++,setTimer:c.setTimer,clearTimer:c.clearTimer});
  if(mode==='cancel')shape.cancel();if(mode==='stale')current=false;if(mode==='resize')size={width:width+1,height};
  c.advance(500);assert.equal(snaps,0,mode);assert.deepEqual(stroke,old);assert.equal(c.pending,0);
 }
});

test('highlights multiply over dark ink without reordering erasers, then restore canvas drawing state',()=>{
 const seen=[],ctx={beginPath(){},moveTo(){},quadraticCurveTo(){},stroke(){seen.push([this.globalCompositeOperation,this.globalAlpha]);}};
 const rows=[{tool:'pen',opacity:1},{tool:'highlighter'},{tool:'eraser',opacity:1},{tool:'pencil'}];
 for(const row of rows)drawInkStroke(ctx,{...row,points:points([[10,10],[90,10]])},width,height);
 assert.deepEqual(seen,[['source-over',1],['multiply',.3],['destination-out',1],['source-over',.72]]);
 assert.equal(ctx.globalCompositeOperation,'source-over');assert.equal(ctx.globalAlpha,1);
});

test('a failed early hold rearms after a small continuation and snaps on the same stroke',()=>{
 const c=clock(),stroke={tool:'pen',points:points([[30,80]])};
 const controller=createHoldStraightener({stroke,getSize:()=>({width,height}),setTimer:c.setTimer,clearTimer:c.clearTimer});
 const short=points([[54,80]])[0];stroke.points.push(short);controller.update(short);
 c.advance(500);assert.equal(controller.snapped,null);
 const end=points([[61,80.6]])[0];stroke.points.push(end);controller.update(end);
 c.advance(450);assert.equal(controller.snapped,'line');assert.equal(stroke.points.length,2);
 controller.cancel();
});

test('a real resize delays the fit; a steady hold can snap after layout stabilises',()=>{
 const c=clock(),stroke={tool:'pen',points:points([[40,80],[130,82]])};let size={width,height};
 const controller=createHoldStraightener({stroke,getSize:()=>size,setTimer:c.setTimer,clearTimer:c.clearTimer});
 size={width:width+25,height};c.advance(500);assert.equal(controller.snapped,null);
 c.advance(450);assert.equal(controller.snapped,'line');controller.cancel();
});

test('hand-drawn wobbly underlines and approximate rectangles still fit but handwriting is not flattened',()=>{
 const underline=points([[30,100],[45,102],[60,96],[80,103],[100,98],[122,104],[140,100],[150,102]]);
 assert.equal(recogniseInkShape(underline,width,height)?.kind,'line');
 const box=points([[100,80],[140,83],[182,77],[220,80],[222,112],[218,152],[220,180],[180,182],[140,178],[100,181],[97,145],[102,111],[101,90]]);
 assert.equal(recogniseInkShape(box,width,height)?.kind,'rectangle');
 const letter=points([[30,100],[45,78],[55,102],[66,77],[82,105],[92,80]]);
 assert.equal(recogniseInkShape(letter,width,height),null);
});

test('successive held shapes recover from tiny layout shifts and stationary Pencil jitter',()=>{
 const c=clock();let size={width,height};const snaps=[];
 const shapes=[
  Array.from({length:65},(_,i)=>[250+70*Math.cos(i/64*2*Math.PI)+2*Math.cos(i/64*2*Math.PI*4),160+62*Math.sin(i/64*2*Math.PI)]),
  [[80,80],[110,81],[150,78],[205,83],[209,115],[204,145],[207,185],[170,189],[122,181],[81,185],[77,145],[80,110],[82,83]]
 ];
 for(const coords of shapes){
  const stroke={tool:'pencil',points:[points([coords[0]])[0]]};
  const controller=createHoldStraightener({stroke,getSize:()=>size,onSnap:k=>snaps.push(k),setTimer:c.setTimer,clearTimer:c.clearTimer});
  for(const p of points(coords.slice(1))){stroke.points.push(p);controller.update(p);c.advance(8);}
  const last=stroke.points.at(-1);for(let i=0;i<3;i++){const jitter={...last,x:last.x+(i%2?1:-1)/width};stroke.points.push(jitter);controller.update(jitter);}
  size={width:size.width+1,height};
  c.advance(950);assert.ok(controller.snapped);controller.cancel();
 }
 assert.deepEqual(snaps,['ellipse','rectangle']);
});
test('ink history layer draws completed curves only once and redraws after undo or resize',()=>{
 const painted=[];let buffers=0; const ctx={drawImage(){},globalCompositeOperation:'',globalAlpha:0};
 const cache=createInkLayerCache({createCanvas:()=>({getContext(){return {setTransform(){}}},id:++buffers}),drawPath:(target,path)=>painted.push(path.id)});
 const first={id:1},second={id:2},active={id:3};
 cache.draw(ctx,[first,second,active],active,width,height,1200,800);
 cache.draw(ctx,[first,second,active],active,width,height,1200,800);
 assert.deepEqual(painted,[1,2,3,3]);assert.equal(buffers,1);
 cache.draw(ctx,[first,second,active],null,width,height,1200,800);
 assert.deepEqual(painted,[1,2,3,3,3]);assert.equal(buffers,1);
 cache.draw(ctx,[first],null,width,height,1200,800);
 assert.equal(painted.at(-1),1);assert.equal(buffers,2);
 cache.draw(ctx,[first],null,width,height,1800,1200);assert.equal(buffers,3);
});

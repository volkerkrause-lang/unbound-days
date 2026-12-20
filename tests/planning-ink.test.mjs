// Exercise the actual form drawing controller without needing a device or browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mountPlanningCanvas} from '../planning-builder.js';

const key='planner:example:drawing';
function fixture({finger=false,saved={},fallback=false}={}){
 let allocations=0,paints=0,width=1,height=1,rect={left:0,top:0,width:400,height:200};
 let callbacks=new Map(),nextFrame=0,observer,blocked=false,identity='notebook-a';
 const captures=new Set(),listeners=new Map(),listenerOptions=new Map(),checkpoints=[],commits=[],store=structuredClone(saved),history={undo:[],redo:[]};
 const ctx={setTransform(){},clearRect(){},beginPath(){},arc(){},moveTo(){},quadraticCurveTo(){},stroke(){paints++;}};
 const buttons={};
 const toolButtons=['pen','pencil','eraser'].map(tool=>({dataset:{customInkTool:tool},setAttribute(){}}));
 ['undo','redo','clear'].forEach(name=>buttons[`[data-custom-ink-${name}]`]={});
 const canvas={style:{},isConnected:true,previousElementSibling:{
  querySelector:s=>buttons[s]||null,
  querySelectorAll:s=>s==='[data-custom-ink-tool]'?toolButtons:[],
  },get width(){return width;},set width(value){allocations++;width=value;},
  get height(){return height;},set height(value){allocations++;height=value;},
  getBoundingClientRect:()=>rect,getContext:()=>ctx,
  setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),
  releasePointerCapture:id=>{captures.delete(id);canvas.onlostpointercapture?.({pointerId:id,type:'lostpointercapture'});},
  addEventListener(type,fn,opts){listeners.set(type,fn);listenerOptions.set(type,opts);},
  removeEventListener(type){listeners.delete(type);}
 };
 const original={};
 const install=(name,value)=>{original[name]=Object.getOwnPropertyDescriptor(globalThis,name);Object.defineProperty(globalThis,name,{configurable:true,writable:true,value});};
 install('navigator',{maxTouchPoints:5});
 install('devicePixelRatio',2);
 install('requestAnimationFrame',fn=>{callbacks.set(++nextFrame,fn);return nextFrame;});
 install('cancelAnimationFrame',id=>callbacks.delete(id));
 install('ResizeObserver',class{constructor(fn){this.fn=fn;observer=this;}observe(){}disconnect(){}});
 const options={ink:()=>store,allowFinger:()=>finger,notebookIdentity:()=>identity,blocked:()=>blocked,
  protectInk:(k,paths)=>checkpoints.push(structuredClone(paths)),
  save:()=>commits.push(structuredClone(store[key])),
  ...(fallback?{}:{commitInk:(k,paths)=>{assert.equal(k,key);store[key]=structuredClone(paths);commits.push(structuredClone(paths));}})
 };
 const mount=mountPlanningCanvas(canvas,key,history,options);
 const event=(type,{id=1,pointerType='pen',x=100,y=50,pressure=.7,button=0,...extra}={})=>{
  const e={type,pointerId:id,pointerType,clientX:x,clientY:y,pressure,button,isPrimary:false,...extra,preventDefault(){this.prevented=true;}};
  canvas['on'+type]?.(e);return e;
 };
 const touch=(type,changedTouches=[])=>{
  const e={type,changedTouches,preventDefault(){this.prevented=true;}};
  listeners.get(type)?.(e);return e;
 };
 return {canvas,store,history,captures,listenerOptions,event,touch,checkpoints,commits,
  tool:name=>toolButtons.find(b=>b.dataset.customInkTool===name).onclick(),
  press:name=>buttons[`[data-custom-ink-${name}]`].onclick(),
  allocations:()=>allocations,paints:()=>paints,
  resize:(w,h)=>{rect={...rect,width:w,height:h};observer.fn();},
  flush:()=>{const frames=[...callbacks.values()];callbacks.clear();frames.forEach(fn=>fn());},
  finish:()=>mount.finish(),block:()=>blocked=true,switchNotebook:()=>identity='other',
  cleanup:()=>{mount.dispose();for(const [name,descriptor] of Object.entries(original)){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}}
 };
}

test('form canvas draws one deduplicated stroke, reuses bitmap and saves on completion',()=>{
 const n=fixture();try{
  const initial=n.allocations();
  assert.equal(initial,2);
  n.resize(400,200);assert.equal(n.allocations(),initial);
  n.event('pointerdown');assert.equal(n.checkpoints.length,1);assert.equal(n.commits.length,0);
  let reads=0;
  n.event('pointermove',{getCoalescedEvents:()=>{reads++;return [
   {clientX:110,clientY:50,pressure:.4},{clientX:110,clientY:50,pressure:.4},
   {clientX:150,clientY:50,pressure:.8},{clientX:150.1,clientY:50,pressure:.8}
  ];}});
  n.flush();
  n.event('pointermove',{x:170});n.flush();
  assert.equal(n.allocations(),initial,'pointer redraw does not reset bitmap');
  assert.equal(n.commits.length,0,'no full writes in a pointer move');
  assert.equal(reads,1);
  n.event('pointerup',{x:180});n.flush();
  assert.equal(n.commits.length,1);
  assert.equal(n.store[key].length,1);
  assert.deepEqual(n.store[key][0].points.map(p=>p.x),[.25,.275,.375,.425,.45]);
  assert.equal(n.captures.size,0);
  n.resize(600,200);assert.equal(n.allocations(),initial+1);
 }finally{n.cleanup();}
});

test('form canvas rejects palms, competing pointer finishes and hover, preserving touch option',()=>{
 const n=fixture();try{
  assert.equal(n.event('pointerdown',{pointerType:'touch'}).prevented,undefined);
  assert.equal(n.touch('touchmove').prevented,undefined);
  n.event('pointerdown',{id:1});
  assert.equal(n.listenerOptions.get('touchstart').passive,false);
  assert.equal(n.touch('touchmove').prevented,true);
  n.event('pointerdown',{id:2,pointerType:'touch'});
  n.event('pointercancel',{id:2,pointerType:'touch'});
  n.event('lostpointercapture',{id:2});
  assert.equal(n.commits.length,0);
  n.event('pointermove',{id:3,x:199});n.event('pointerup',{id:1});
  assert.equal(n.store[key].length,1);assert.equal(n.store[key][0].points.length,1);
 }finally{n.cleanup();}
 const fingers=fixture({finger:true});try{
  fingers.event('pointerdown',{id:1,pointerType:'touch',x:300});
  fingers.event('pointerdown',{id:2,pointerType:'pen',x:50});
  fingers.event('pointermove',{id:2,x:150});
  fingers.event('pointerup',{id:1,pointerType:'touch'});
  fingers.event('pointerup',{id:2,x:150});
  assert.equal(fingers.store[key].length,1);
  assert.equal(fingers.store[key][0].points[0].x,.125);
  fingers.event('pointerdown',{pointerType:'touch',id:3});
  fingers.event('pointerup',{pointerType:'touch',id:3});
  assert.equal(fingers.store[key].length,2);
 }finally{fingers.cleanup();}
});

test('cancel/lost capture and page rerender finish exactly once; undo redo restore old paths',()=>{
 const prior={tool:'pen',color:'#123456',size:3,points:[{x:.1,y:.1,p:.5}]};
 const n=fixture({saved:{[key]:[prior]}});try{
  n.event('pointerdown');n.event('pointermove',{x:130});
  n.event('lostpointercapture');n.event('pointercancel');n.finish();
  assert.equal(n.commits.length,1);
  assert.equal(n.store[key].length,2);
  assert.deepEqual(n.store[key][0],prior);
  n.press('undo');assert.deepEqual(n.store[key],[prior]);
  n.press('redo');assert.equal(n.store[key].length,2);
  n.event('pointerdown',{id:2});
  n.finish();assert.equal(n.store[key].length,3);
  n.press('clear');assert.deepEqual(n.store[key],[]);
  n.press('undo');assert.equal(n.store[key].length,3);
 }finally{n.cleanup();}
});

test('legacy save fallback persists a completed stroke; blocked or replaced notebooks never commit old ink',()=>{
 const n=fixture({fallback:true});try{
  n.event('pointerdown');n.event('pointercancel');
  assert.equal(n.commits.length,1);
  n.event('pointerdown',{id:2});n.switchNotebook();n.finish();
  assert.equal(n.commits.length,1);
 }finally{n.cleanup();}
 const n2=fixture();try{
  n2.block();
  n2.event('pointerdown');n2.event('pointerup');assert.equal(n2.commits.length,0);
 }finally{n2.cleanup();}
});

test('form canvas can hold to straighten successive strokes with one save per gesture',async()=>{
 const n=fixture();try{
  for(let i=0;i<2;i++){
   n.event('pointerdown',{x:30,y:50+i*30});
   n.event('pointermove',{x:70,y:52+i*30});
   n.event('pointermove',{x:150,y:50+i*30});
   await new Promise(resolve=>setTimeout(resolve,550));
   n.event('pointerup',{x:155,y:50+i*30});
   assert.equal(n.commits.length,i+1);
   assert.equal(n.store[key][i].points.length,2);
   assert.equal(n.store[key][i].points[0].y,n.store[key][i].points[1].y);
  }
 }finally{n.cleanup();}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as helpers from '../idea-workspace.js';

const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const start=source.indexOf('function inkTouchGuard('), end=source.indexOf('function setupCalendarHighlight()',start);
assert.ok(start>=0&&end>start,'shared surface handlers found');

function fixture({mode=true,finger=false}={}){
 const captures=new Set(), frames=new Map(), events={}, commits=[], paths=[], checkpoints=[];
 let width=0,height=0,allocations=0,frame=0,paint=0,enabled=mode;
 const context={setTransform(){},clearRect(){paint++},beginPath(){},arc(){},moveTo(){},quadraticCurveTo(){},stroke(){},lineTo(){}};
 const canvas={isConnected:true,dataset:{},get width(){return width},set width(v){width=v;allocations++},get height(){return height},set height(v){height=v;allocations++},
   getContext:()=>context,getBoundingClientRect:()=>({left:0,top:0,width:400,height:300}),
   addEventListener(t,cb,options){events[t]={cb,options}},setPointerCapture:i=>captures.add(i),hasPointerCapture:i=>captures.has(i),releasePointerCapture:i=>captures.delete(i)};
 let resize;
 const sandbox={...helpers,devicePixelRatio:2,accountLocked:false,externalChange:false,storageCorrupt:false,state:{settings:{fingerDrawing:finger}},
   navigator:{maxTouchPoints:5},drawingPointers:new Set(),toast(){},
   protectInk:(k,v)=>checkpoints.push({k,length:v.length}),
   commitProtectedInk:(k,v)=>commits.push({k,paths:structuredClone(v)}),
   ResizeObserver:class{constructor(cb){resize=cb}observe(){}disconnect(){}},
   requestAnimationFrame:cb=>{frames.set(++frame,cb);return frame},cancelAnimationFrame:id=>frames.delete(id),
   canvas,paths,enabled:()=>enabled};
 vm.createContext(sandbox);
 const mounted=vm.runInContext(source.slice(start,end)+`\nmountSimpleInk({canvas,surface:canvas,key:'day:2026-12-20:ink',getPaths:()=>paths,enabled,newStroke:p=>normaliseStroke({tool:'pen',points:[p]})});`,sandbox);
 function stroke(type,{pointerId=1,pointerType='pen',clientX=15,clientY=20,...rest}={}) {
   const e={type,pointerId,pointerType,clientX,clientY,pressure:.7,button:0,preventDefault(){},stopPropagation(){},...rest};
   canvas['on'+type]?.(e);
 }
 const flush=()=>{for(const [id,callback] of [...frames]){frames.delete(id);callback()}};
 return {canvas,paths,commits,checkpoints,events,captures,mounted,stroke,flush,resize:()=>resize(),get allocations(){return allocations},get paints(){return paint},set enabled(v){enabled=v}};
}
test('simple day/task/calendar canvas keeps one stroke, deduplicates samples and never reallocates on pointermove',()=>{
 const f=fixture();f.flush();const initial=f.allocations;
 f.stroke('pointerdown');for(let i=0;i<8;i++)f.stroke('pointermove',{clientX:30,getCoalescedEvents:()=>[{clientX:30,clientY:20,pressure:.5,pointerId:1}]});
 f.stroke('pointercancel',{pointerId:2,pointerType:'touch'});
 assert.equal(f.commits.length,0);
 f.stroke('pointerup',{clientX:50});f.stroke('lostpointercapture');f.flush();f.resize();f.flush();
 assert.equal(f.allocations,initial);
 assert.equal(f.commits.length,1);
 assert.equal(f.commits[0].paths[0].points.length,3);
 assert.equal(f.captures.size,0);f.mounted.cleanup();
});
test('palm rejection and explicit mode preserve touch input when not drawing',()=>{
 const f=fixture({mode:false});
 assert.equal(f.events.touchstart.options.passive,false);
 let prevented=0;const event={cancelable:true,preventDefault(){prevented++}};
 f.events.touchstart.cb(event);f.stroke('pointerdown');assert.equal(f.paths.length,0);assert.equal(prevented,0);
 f.enabled=true;f.events.touchmove.cb(event);assert.equal(prevented,1);
 f.stroke('pointerdown',{pointerType:'touch'});assert.equal(f.paths.length,0);
 f.stroke('pointerdown');f.mounted.cleanup();assert.equal(f.commits.length,1);
});
test('pen takes priority over tentative finger contact and cleanup checkpoints only the real stroke',()=>{
 const f=fixture({finger:true});f.stroke('pointerdown',{pointerType:'touch',pointerId:9,clientX:100});
 f.stroke('pointerdown',{pointerType:'pen',pointerId:10,clientX:15});f.stroke('pointermove',{pointerId:10,clientX:50});
 f.stroke('pointerup',{pointerType:'touch',pointerId:9});assert.equal(f.commits.length,0);
 f.mounted.cleanup();assert.equal(f.commits.length,1);assert.equal(f.commits[0].paths.length,1);assert.equal(f.commits[0].paths[0].points[0].x,15/400);
});

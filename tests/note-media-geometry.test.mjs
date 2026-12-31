import {test} from 'node:test';import assert from 'node:assert/strict';
import {createNoteMedia} from '../note-media.js';
function fixture(){
 let owner='synthetic-A',note='same-note',blocked=false,saves=0,bytes=0,counter=0,timers=new Map();
 const key='idea:'+note+':attachments',data='data:image/jpeg;base64,'+Buffer.alloc(1024*1024,32).toString('base64');
 const make=(label,width=100)=>JSON.stringify([{id:'same-id',name:label,type:'image/jpeg',data,width,left:0}]);
 const states={'synthetic-A':{[key]:make('A')},'synthetic-B':{[key]:make('B')}};
 const media=createNoteMedia({notebookId:()=>owner,entries:()=>states[owner],current:()=>note,save(){saves++;bytes+=Buffer.byteLength(JSON.stringify(states[owner]));},render(){},esc:String,toast(){},blocked:()=>blocked,scheduleGeometry(fn){const id=++counter;timers.set(id,fn);return id;},cancelGeometry(id){timers.delete(id)}});
 const figure={style:{}};
 const fields=new Map();let lastKind='noteWidth';
 const field=(kind,value)=>{if(!fields.has(kind))fields.set(kind,{dataset:{[kind]:'same-id'},closest:()=>figure});const el=fields.get(kind);if(value!==undefined)el.value=String(value);return el};
 return {media,figure,field,input(value,kind='noteWidth'){lastKind=kind;media.input(field(kind,value));},change(kind=lastKind){media.geometryChange(field(kind));},start(kind='noteWidth',pointerId=1){media.geometryStart({target:field(kind),pointerId});},end(type='pointerup',pointerId=1){media.geometryEnd({type,pointerId});},flushIdle(){for(const [id,fn] of [...timers]){timers.delete(id);fn();}},
  value(){return JSON.parse(states[owner][key])[0]},setOwner(v){owner=v},setBlocked(v){blocked=v},external(w){states[owner][key]=make(owner,w)},replace(w){states[owner]={[key]:make(owner,w)}},get saves(){return saves},get bytes(){return bytes},get data(){return data},get pending(){return timers.size}};
}
test('31 input ticks update visual geometry live; release writes once and one-step undo restores original',()=>{
 const f=fixture();for(let width=100;width>=70;width--)f.input(width);
 assert.equal(f.figure.style.width,'70%');assert.equal(f.value().width,100);assert.equal(f.saves,0);assert.equal(f.pending,1);
 f.change();assert.equal(f.value().width,70);assert.equal(f.saves,1);assert.equal(f.pending,0);assert.equal(f.value().data,f.data);
 console.log('synthetic 1MiB photo: serialized bytes on one drag',f.bytes);
 assert.equal(f.media.undo(),true);assert.equal(f.value().width,100);assert.equal(f.media.undo(),false);assert.equal(f.media.redo(),true);assert.equal(f.value().width,70);
});
test('idle and pagehide-style explicit flush preserve latest width and position, no duplicate final save',()=>{
 const f=fixture();f.input(70);f.input(48);f.flushIdle();assert.equal(f.value().width,48);assert.equal(f.saves,1);
 f.input(99,'noteLeft');assert.equal(f.figure.style.marginLeft,'52%');f.media.flushGeometry();assert.equal(f.value().left,52);f.change();assert.equal(f.saves,2);
});
test('account switch, lock, external same-note replacement and cancel invalidate pending geometry',()=>{
 for(const scenario of ['switch','lock','external','replace','cancel']){
  const f=fixture();f.input(55);
  if(scenario==='switch')f.setOwner('synthetic-B');
  if(scenario==='lock')f.setBlocked(true);
  if(scenario==='external')f.external(85);
  if(scenario==='replace')f.replace(90);
  if(scenario==='cancel')f.media.cancel();
  f.flushIdle();assert.equal(f.saves,0,scenario);assert.equal(f.value().width,scenario==='external'?85:scenario==='replace'?90:100,scenario);
 }
});
test('position and scale clamp and no-op resize do not serialize unchanged data',()=>{
 const f=fixture();f.input(100);f.change();assert.equal(f.saves,0);
 f.input(15);f.change();f.input(100,'noteLeft');f.change();assert.equal(f.value().left,85);assert.equal(f.value().width,15);
 f.input(70);f.change();assert.equal(f.value().left,30);assert.equal(f.value().width,70);
});

test('held pointer pauses are not extra saves; release outside provides one fallback commit',()=>{
 const f=fixture();f.start();f.input(86);assert.equal(f.pending,0);f.flushIdle();assert.equal(f.saves,0);
 f.input(59);f.end('pointerup',2);assert.equal(f.pending,0);f.end();assert.equal(f.pending,1);
 f.flushIdle();assert.equal(f.saves,1);assert.equal(f.value().width,59);f.change();assert.equal(f.saves,1);
});
test('stale change from another control and stale pointer do not flush current draft',()=>{
 const f=fixture();f.start();f.input(75);f.change('noteLeft');assert.equal(f.saves,0);f.end('pointercancel',5);assert.equal(f.saves,0);
 f.end('pointercancel');assert.equal(f.saves,1);assert.equal(f.value().width,75);
});
test('a page switch can flush old note before leaving, but an account replacement must not',()=>{
 const f=fixture();f.start();f.input(77);assert.equal(f.media.flushGeometry(),true);assert.equal(f.value().width,77);
 f.input(55);f.setOwner('synthetic-B');assert.equal(f.media.flushGeometry(),false);assert.equal(f.value().width,100);
});

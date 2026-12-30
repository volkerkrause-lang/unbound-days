import test from 'node:test';
import assert from 'node:assert/strict';
import {createDictation,prefersKeyboardDictation,keyboardDictationHint,formatSpokenPunctuation} from '../dictation.js';
class Element extends EventTarget{
 constructor(){super();this.value='';this.isConnected=true;this.classes=new Set();this.classList={add:(...xs)=>xs.forEach(x=>this.classes.add(x)),remove:(...xs)=>xs.forEach(x=>this.classes.delete(x)),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};this.style={};this.children=new Map();}
 setAttribute(){}setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b;}focus(){this.focusCount=(this.focusCount||0)+1;}remove(){this.isConnected=false;}contains(){return false;}
 querySelector(key){if(!this.children.has(key))this.children.set(key,new Element());return this.children.get(key);}
}
test('dictation restarts unexpected session endings, stops on second tap, and inserts each final once',async()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};globalThis.innerHeight=800;
 const field=new Element(),button=new Element();let rec,user='one',writes=0;field.addEventListener('input',()=>writes++);
 class Recognition{constructor(){rec=this;}start(){this.onstart?.();}stop(){this.onend?.();}abort(){this.onend?.();}}
 const options={toast(){},identity:()=>user,Recognition:()=>Recognition};const api=createDictation(options);
 const emit=(slots,resultIndex=0)=>rec.onresult?.({resultIndex,results:slots.map(([transcript,isFinal])=>Object.assign([{transcript}],{isFinal}))});
 api.start(field,button);assert.equal(rec.continuous,false);assert.equal(rec.interimResults,true);assert.ok(button.classes.has('recording'));
 emit([['Keep this',false]]);assert.equal(field.value,'Keep this','interim speech is shown progressively');emit([['Keep this safe',true]]);assert.equal(field.value,'Keep this safe');const count=writes;emit([['Keep this safe',true]]);assert.equal(writes,count);
 const ended=rec;ended.onend();assert.ok(button.classes.has('reconnecting'));assert.ok(!button.classes.has('recording'));
 await new Promise(resolve=>setTimeout(resolve,400));assert.notEqual(rec,ended);assert.ok(button.classes.has('recording'));assert.equal(field.value,'Keep this safe');
 const intentional=rec;api.start(field,button);assert.ok(!button.classes.has('recording'));assert.ok(!button.classes.has('reconnecting'));intentional.onend?.();await new Promise(resolve=>setTimeout(resolve,400));assert.equal(rec,intentional);assert.equal(field.value,'Keep this safe');
 // Growing final-result lists use the latest final slot, preserving repetitions.
 api.start(field,button);emit([['again',true],['again again',true]],1);assert.equal(field.value,'Keep this safe again again');api.stop();assert.ok(!button.classes.has('recording'));
 field.value='';field.setSelectionRange(0,0);api.start(field,button);emit([['so',true],['so is',true],['so is possible to dictate',true]],0);assert.equal(field.value,'So is possible to dictate');api.stop();
 field.value='I wonder if this works for Every single place';const every=field.value.indexOf('Every');field.setSelectionRange(every,every+5);api.start(field,button);emit([['Every',true]]);assert.equal(field.value,'I wonder if this works for every single place');api.stop();
 field.value='Done. every detail';field.setSelectionRange(6,11);api.start(field,button);emit([['every',true]]);assert.equal(field.value,'Done. Every detail');api.stop();
 field.value='Bring blue folder';field.setSelectionRange(6,10);api.start(field,button);emit([['NASA',true]]);assert.equal(field.value,'Bring NASA folder');api.stop();
 field.value='';field.setSelectionRange(0,0);api.start(field,button);emit([['so',true],['so it is possible to dictate',true]],1);assert.equal(field.value,'So it is possible to dictate');api.stop();
 field.value='So it is possible to dictate';field.setSelectionRange(field.value.length,field.value.length);api.start(field,button);emit([['a phrase recognised so far',false]]);api.stop();assert.equal(field.value,'So it is possible to dictate a phrase recognised so far','stopping preserves the latest interim transcript');
 api.start(field,button);const stale=rec.onresult;api.stop();stale?.({results:[],resultIndex:0});assert.equal(field.value,'So it is possible to dictate a phrase recognised so far');
 api.start(field,button);const previous=rec;const replacement=createDictation(options);assert.equal(previous.onresult,null);assert.equal(previous.onerror,null);assert.equal(previous.onend,null);
 field.value='Manual';field.setSelectionRange(6,6);replacement.start(field,button);user='two';rec.onresult?.({resultIndex:0,results:[Object.assign([{transcript:'wrong account'}],{isFinal:true})]});assert.equal(field.value,'Manual');replacement.destroy();
});

test('Quick Capture dictation can transcribe and restart without focusing its text field',async()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};globalThis.innerHeight=800;
 const field=new Element(),button=new Element();let rec;
 class Recognition{constructor(){rec=this;}start(){this.onstart?.();}stop(){this.onend?.();}abort(){this.onend?.();}}
 const states=[];
 const api=createDictation({toast(){},identity:()=> 'quick-capture',Recognition:()=>Recognition});
 api.start(field,button,{focusField:false,onStateChange:state=>states.push(state)});
 assert.equal(states.at(-1),'listening','the state machine exposes successful recognition start');
 assert.equal(field.focusCount||0,0,'starting dictation must not focus the textarea');
 rec.onresult?.({resultIndex:0,results:[Object.assign([{transcript:'Spoken words'}],{isFinal:true})]});
 assert.equal(field.value,'Spoken words','transcribed text remains visible in the field');
 assert.equal(field.focusCount||0,0,'transcription must not focus the textarea');
 const ended=rec;ended.onend();
 assert.equal(states.at(-1),'reconnecting','unexpected session endings expose the automatic restart state');
 await new Promise(resolve=>setTimeout(resolve,400));
 assert.notEqual(rec,ended,'speech recognition can restart');
 assert.equal(field.focusCount||0,0,'recognition restarts without opening the keyboard');
 api.stop();assert.deepEqual(states.slice(-2),['stopping','idle'],'intentional stop transitions cleanly to idle');
 api.destroy();
});

test('Quick Capture microphone denial reports the error and releases recognition handlers',()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};globalThis.innerHeight=800;
 const field=new Element(),button=new Element();let rec,message='';
 class Recognition{constructor(){rec=this;}start(){this.onstart?.();}stop(){}abort(){this.aborted=true;}}
 const states=[];
 const api=createDictation({toast(value){message=value;},identity:()=> 'quick-capture',Recognition:()=>Recognition});
 api.start(field,button,{focusField:false,onStateChange:state=>states.push(state)});
 rec.onerror?.({error:'not-allowed'});
 assert.equal(states.at(-1),'error','permission denial ends in a visible error state');
 assert.match(message,/Allow microphone and speech recognition/);
 assert.equal(rec.aborted,true,'failed permission aborts the recognition session');
 assert.equal(rec.onresult,null);assert.equal(rec.onerror,null);assert.equal(rec.onend,null);
 assert.equal(field.focusCount||0,0,'permission errors do not open the keyboard');
 assert.equal(button.classes.has('recording'),false);
 api.destroy();
});

test('continuous capture preserves separate phrases and folds cumulative recognition slots',()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};globalThis.innerHeight=800;
 const field=new Element(),button=new Element();let rec;
 class Recognition{constructor(){rec=this;}start(){this.onstart?.();}stop(){}abort(){}}
 const api=createDictation({toast(){},identity:()=>1,Recognition:()=>Recognition});
 try{
  const emit=slots=>rec.onresult?.({resultIndex:0,results:slots.map(([transcript,isFinal])=>Object.assign([{transcript}],{isFinal}))});
  api.start(field,button,{continuous:true,focusField:false});
  assert.equal(rec.continuous,true);
  emit([['milk eggs',true],['bread',false]]);
  assert.equal(field.value,'Milk eggs bread');
  emit([['milk eggs',true],['bread tomatoes',true]]);
  assert.equal(field.value,'Milk eggs bread tomatoes');
  emit([['milk eggs',true],['milk eggs bread tomatoes',true],['chicken rice',true]]);
  assert.equal(field.value,'Milk eggs bread tomatoes chicken rice');
 }finally{api.destroy();}
});

test('iPad-compatible single utterance recognition restarts while accumulating a pantry list',async()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};globalThis.innerHeight=800;
 const field=new Element(),button=new Element();let rec;
 class Recognition{constructor(){rec=this;}start(){this.onstart?.();}stop(){}abort(){}}
 const api=createDictation({toast(){},identity:()=>1,Recognition:()=>Recognition});
 try{
  api.start(field,button,{continuous:true,singleUtterance:true,focusField:false});
  assert.equal(rec.continuous,false);
  rec.onresult?.({results:[Object.assign([{transcript:'pepper salt'}],{isFinal:true})]});
  rec.onend();await new Promise(resolve=>setTimeout(resolve,400));
  rec.onresult?.({results:[Object.assign([{transcript:'turmeric paprika sugar'}],{isFinal:true})]});
  assert.equal(field.value,'Pepper salt turmeric paprika sugar');
  assert.equal(field.focusCount||0,0);
  api.stop();assert.equal(button.classes.has('recording'),false);
 }finally{api.destroy();}
});

test('switching fields while recording aborts the previous microphone and rejects stale callbacks',async()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};globalThis.innerHeight=800;
 const a=new Element(),b=new Element(),button=new Element();let rec,busy=false;
 class Recognition{
  constructor(){rec=this;}
  start(){if(busy)throw Object.assign(new Error('Previous microphone releasing'),{name:'InvalidStateError'});this.onstart?.();}
  abort(){this.aborted=true;busy=true;setTimeout(()=>busy=false,100);}
 }
 const api=createDictation({toast(){},identity:()=>1,Recognition:()=>Recognition});
 const result=phrase=>({results:[Object.assign([{transcript:phrase}],{isFinal:true})]});
 try{
  api.start(a,button);const previous=rec,stale=rec.onresult;
  stale(result('First priority'));api.start(b,button);
  assert.ok(previous.aborted);assert.ok(button.classes.has('reconnecting'));
  stale(result('Wrong field'));
  await new Promise(resolve=>setTimeout(resolve,320));
  assert.notEqual(rec,previous);assert.ok(button.classes.has('recording'));
  rec.onresult(result('Second priority'));
  assert.equal(a.value,'First priority');assert.equal(b.value,'Second priority');
  api.start(b,button);assert.ok(!button.classes.has('recording'));
 }finally{api.destroy();}
});

test('iPad field handoff waits for an asynchronous microphone release and ignores late callbacks',async()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};
 const a=new Element(),b=new Element(),button=new Element();let rec,busy=false,starts=0;
 class Recognition{
  constructor(){rec=this;}
  start(){assert.equal(busy,false,'do not start before old microphone has released');busy=true;starts++;this.onstart?.();}
  abort(){setTimeout(()=>{busy=false;this.onend?.();},90);}
  stop(){this.abort();}
 }
 const api=createDictation({toast(){},identity:()=>1,Recognition:()=>Recognition});
 const opts={focusField:false,awaitRelease:true,singleUtterance:true,continuous:true};
 const result=phrase=>({results:[Object.assign([{transcript:phrase}],{isFinal:true})]});
 try{
  api.start(a,button,opts);let old=rec,late=rec.onresult;late(result('First'));
  api.dismissField(a);api.start(b,button,opts);assert.equal(starts,1);
  late(result('Wrong'));await new Promise(resolve=>setTimeout(resolve,130));
  assert.equal(starts,2);assert.notEqual(rec,old);rec.onresult(result('Second'));
  assert.equal(a.value,'First');assert.equal(b.value,'Second');
  api.stop();api.start(b,button,opts);assert.equal(starts,2);
  await new Promise(resolve=>setTimeout(resolve,130));assert.equal(starts,3);
  rec.onresult(result('again'));assert.equal(b.value,'Second again');
 }finally{api.destroy();}
});


test('Apple touch devices use keyboard dictation without starting browser recognition and retain the selected field',()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};
 assert.equal(prefersKeyboardDictation({userAgent:'iPhone'}),true);
 assert.equal(prefersKeyboardDictation({userAgent:'Safari',platform:'MacIntel',maxTouchPoints:5}),true);
 assert.equal(prefersKeyboardDictation({userAgent:'Safari',platform:'MacIntel',maxTouchPoints:0}),false);
 assert.equal(prefersKeyboardDictation({userAgent:'Android',platform:'Linux',maxTouchPoints:5}),false);
 let constructors=0,message='',states=[];
 const a=new Element(),b=new Element(),button=new Element();a.value='Existing text';
 const api=createDictation({toast:m=>message=m,identity:()=>1,Recognition:()=>{constructors++;throw Error('Browser microphone should not start');}});
 try{
  const opts={preferNative:true,focusField:false,onStateChange:s=>states.push(s)};
  assert.equal(api.start(a,button,opts),'native');assert.equal(a.focusCount,1);
  assert.equal(api.start(b,button,opts),'native');assert.equal(b.focusCount,1);
  assert.equal(api.start(a,button,opts),'native');assert.equal(a.focusCount,2);
  assert.equal(constructors,0);assert.equal(a.value,'Existing text');assert.equal(b.value,'');
  assert.equal(states.at(-1),'native');assert.equal(message,keyboardDictationHint);
 }finally{api.destroy();}
});

test('private-only diary dictation never silently falls back to browser speech',()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};globalThis.innerHeight=800;
 const field=new Element(),button=new Element(),messages=[];let browserCalls=0;
 const api=createDictation({toast:m=>messages.push(m),identity:()=> 'diary',LocalRecognition:()=>null,Recognition:()=>{browserCalls++;return null;}});
 api.start(field,button,{preferLocal:true,requireLocal:true});assert.equal(browserCalls,0);assert.match(messages.at(-1),/Private dictation is unavailable/);api.destroy();
});

test('live browser stop accepts final words and a rapid third tap restarts only after release',async()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};globalThis.innerHeight=800;
 const field=new Element(),button=new Element(),runs=[];
 class Recognition{constructor(){runs.push(this);}start(){this.onstart?.();}stop(){this.stopped=true;}abort(){this.onend?.();}}
 const api=createDictation({toast(){},identity:()=>1,Recognition:()=>Recognition});
 const result=text=>({results:[Object.assign([{transcript:text}],{isFinal:true})]});
 try{
  api.start(field,button,{continuous:true,focusField:false});const first=runs[0];first.onresult(result('Hello'));
  api.start(field,button);assert.equal(first.stopped,true);api.start(field,button);
  first.onresult(result('Hello there'));assert.equal(field.value,'Hello there');
  first.onend();assert.equal(runs.length,2);runs[1].onresult(result('again'));assert.equal(field.value,'Hello there again');
  api.start(field,button);runs[1].onend();assert.equal(runs.length,2);assert.ok(!button.classes.has('recording'));
 }finally{api.destroy();}
});

test('focus in diary control disclosure does not discard active dictation',()=>{
 const handlers={};globalThis.document=new Element();const original=document.addEventListener.bind(document);
 document.addEventListener=(name,fn,options)=>{handlers[name]=fn;original(name,fn,options);};
 document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};
 const field=new Element(),button=new Element(),header=new Element(),other=new Element(),scope={contains:node=>node===header};
 let rec,aborted=0;class Recognition{constructor(){rec=this;}start(){this.onstart?.();}abort(){aborted++;}stop(){this.onend?.();}}
 const api=createDictation({toast(){},identity:()=>1,Recognition:()=>Recognition});
 try{api.start(field,button,{focusScope:scope,continuous:true});handlers.focusin({target:header});
  assert.equal(aborted,0);assert.ok(button.classes.has('recording'));
  rec.onresult({results:[Object.assign([{transcript:'still recording'}],{isFinal:true})]});assert.equal(field.value,'Still recording');
  handlers.focusin({target:other});assert.equal(rec.onresult,null);assert.ok(!button.classes.has('recording'));
 }finally{api.destroy();}
});

test('explicit spoken punctuation commands preserve ordinary mentions of punctuation',()=>{
 assert.equal(formatSpokenPunctuation('I arrived insert comma then I sat down insert full stop it was quiet'), 'I arrived, then I sat down. It was quiet');
 assert.equal(formatSpokenPunctuation('insert question mark'), '?');
 assert.equal(formatSpokenPunctuation('the comma and full stop are punctuation'), 'the comma and full stop are punctuation');
});
test('dictation inserts explicit spoken punctuation at the active caret and keeps later sentences capitalised',()=>{
 globalThis.document=new Element();document.body={append(){}};document.createElement=()=>new Element();globalThis.window={};globalThis.innerHeight=800;
 const field=new Element(),button=new Element();let rec;class Recognition{constructor(){rec=this;}start(){this.onstart?.();}stop(){}abort(){}}
 const api=createDictation({toast(){},identity:()=>1,Recognition:()=>Recognition});
 try{field.value='I arrived';field.setSelectionRange(field.value.length,field.value.length);api.start(field,button,{continuous:true});rec.onresult?.({results:[Object.assign([{transcript:'insert full stop it was quiet insert comma so I rested'}],{isFinal:true})]});assert.equal(field.value,'I arrived. It was quiet, so I rested');}finally{api.destroy();}
});

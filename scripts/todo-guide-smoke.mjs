import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {TODO_GUIDE_CUES,TODO_GUIDE_AUDIO} from '../feature-help.js';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const mock=process.env.TODO_GUIDE_MOCK==='1';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
try{
 for(const [width,height] of [[320,720],[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce',serviceWorkers:mock?'block':'allow'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00Z'));
  await page.addInitScript(mock=>{
   window.recordings=[];const NativeAudio=window.Audio;window.Audio=mock?function(){const a={currentTime:0,src:'',paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},removeAttribute(){this.src=''},load(){}};window.recordings.push(a);return a;}:function(...args){const a=new NativeAudio(...args);window.recordings.push(a);return a;};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[{id:'real-task',title:'My real task',date:'2026-12-28',listId:'local',done:false}],notes:[],habits:[{id:'existing',title:'Actual habit',startDate:'2026-12-28',frequency:'daily',checks:[]}],entries:{},settings:{cover:0,favorites:[]},ink:{},trash:[],bookmarks:[]}));
  },mock);
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').click();await page.locator('.section-tabs [data-section=tasks]').click();
  if(!mock){await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);}
  const audioURL=new URL('assets/day-page-guidance/todo-with-habits.mp3?v=1af9ed8c',base).href;assert.equal(await page.evaluate(()=>window.recordings.length),0);
  const sheet=page.locator('[data-todo-guide-sheet]'),real=sheet.locator('.todo-view'),guide=sheet.locator('[data-feature-help=todo-guide]'),demo=sheet.locator('[data-todo-demo]'),stop=sheet.locator('.ritual-header-stop');
  await real.locator('#task-quick input[name=title]').fill('Unsaved task draft');
  const snapshot=await page.evaluate(()=>localStorage.getItem('unbound-days-v1'));
  assert.match(await real.innerText(),/My real task/);
  await guide.click();await demo.waitFor();assert.equal(await stop.count(),1);if(!mock){await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.1&&window.recordings.at(-1)?.duration>60);await page.waitForFunction(url=>caches.match(url).then(v=>!!v),audioURL);await page.evaluate(()=>window.recordings.at(-1).playbackRate=.25);}
  assert.equal(await real.evaluate(el=>el.hidden&&el.inert),true);
  assert.doesNotMatch(await demo.innerText(),/My real task|Actual habit|Unsaved task draft/);
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),new URL('assets/day-page-guidance/'+new URL(TODO_GUIDE_AUDIO).pathname.split('/').at(-1)+new URL(TODO_GUIDE_AUDIO).search,base).href);
  for(const cue of TODO_GUIDE_CUES){
   await page.evaluate(t=>{window.recordings.at(-1).currentTime=t+.01},cue.at);
   await page.waitForFunction(k=>document.querySelector('[data-todo-demo] .ritual-guide-current')?.dataset.ritualGuideTarget===k,cue.target);
   assert.ok(await demo.locator('.ritual-guide-current').isVisible(),cue.target);
   assert.ok(await demo.locator('.ritual-guide-pointer').isVisible());
   await page.waitForFunction(()=>{const demo=document.querySelector('[data-todo-demo]'),marker=demo.querySelector('.ritual-guide-pointer').getBoundingClientRect(),head=document.querySelector('.todo-guide-heading').getBoundingClientRect();return marker.bottom>Math.max(0,head.bottom)&&marker.top<innerHeight;},null,{timeout:3500});
   assert.ok(await stop.isVisible());
   const stopVisible=await stop.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {ok:r.top>=0&&r.bottom<=innerHeight&&el.contains(hit),rect:r.toJSON(),hit:hit?.outerHTML.slice(0,180),bar:document.querySelector('.app-bar')?.getBoundingClientRect().toJSON(),tabs:document.querySelector('.section-tabs')?.getBoundingClientRect().toJSON()};});
   assert.ok(stopVisible.ok,'Stop demo remains tappable at '+cue.target+' '+JSON.stringify(stopVisible));
   if(cue.target==='reminder')assert.equal(await demo.locator('[data-todo-demo-reminder]').evaluate(el=>el.open),true);
   if(cue.target==='details')assert.equal(await demo.locator('[data-todo-demo-details]').evaluate(el=>el.open),true);
   assert.equal(await demo.locator('.todo-demo-reminder').count(),0,'reminder belongs to task composer');
   if(cue.target==='frequency'||cue.target==='repetitions')assert.equal(await demo.locator('[data-todo-demo-ritual]').isVisible(),true);
   if(cue.target==='preferred-time')assert.equal(await demo.locator('[data-todo-demo-more]').evaluate(el=>el.open),true);
   if(cue.target==='calendar')assert.equal(await demo.locator('[data-todo-demo-final-calendar]').isVisible(),true);
   assert.ok(await demo.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'no horizontal overflow '+cue.target);
  }
  await demo.locator('[data-todo-demo-action]').first().dispatchEvent('click');
  await page.evaluate(()=>{const el=document.querySelector('[data-todo-demo] [aria-label="Example task date"]');el.value='2027-01-01';el.dispatchEvent(new Event('change',{bubbles:true}));});
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-days-v1')),snapshot);
  await stop.click();await demo.waitFor({state:'detached'});
  assert.equal(await real.evaluate(el=>el.hidden||el.inert),false);
  assert.equal(await real.locator('#task-quick input[name=title]').inputValue(),'Unsaved task draft');
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).paused&&!window.recordings.at(-1).src),true);
  await guide.click();await demo.waitFor();if(mock)await page.evaluate(()=>window.recordings.at(-1).onended());else await page.evaluate(()=>{const a=window.recordings.at(-1);a.currentTime=a.duration-.12;});await demo.waitFor({state:'detached'});
  assert.equal(await real.locator('#task-quick input[name=title]').inputValue(),'Unsaved task draft');
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-days-v1')),snapshot);
  await guide.click();await demo.waitFor();await page.locator('.section-tabs [data-section=calendar]').click();await demo.waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).paused),true);
  if(!mock){await page.context().setOffline(true);const offline=await page.evaluate(async url=>{const r=await fetch(url,{headers:{Range:'bytes=0-15'}});return {status:r.status,size:(await r.arrayBuffer()).byteLength};},audioURL);assert.deepEqual(offline,{status:206,size:16});}
  assert.deepEqual(errors,[]);console.log(width+'x'+height+': '+(mock?'mock':'real MP3 + offline cache')+'; To-Do cues, isolated example forms, storage and draft preservation, stop/end/navigation passed.');
  await page.close();
 }
}finally{await browser.close();}

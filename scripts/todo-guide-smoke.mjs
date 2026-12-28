import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {TODO_GUIDE_CUES,TODO_GUIDE_AUDIO} from '../feature-help.js';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[320,720],[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00Z'));
  await page.addInitScript(()=>{
   window.recordings=[];window.Audio=function(){const a={currentTime:0,src:'',paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},removeAttribute(){this.src=''},load(){}};window.recordings.push(a);return a;};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[{id:'real-task',title:'My real task',date:'2026-12-28',listId:'local',done:false}],notes:[],habits:[{id:'existing',title:'Actual habit',startDate:'2026-12-28',frequency:'daily',checks:[]}],entries:{},settings:{cover:0,favorites:[]},ink:{},trash:[],bookmarks:[]}));
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').click();await page.locator('.section-tabs [data-section=tasks]').click();
  const sheet=page.locator('[data-todo-guide-sheet]'),real=sheet.locator('.todo-view'),guide=sheet.locator('[data-feature-help=todo-guide]'),demo=sheet.locator('[data-todo-demo]'),stop=sheet.locator('.ritual-header-stop');
  await real.locator('#task-quick input[name=title]').fill('Unsaved task draft');
  const snapshot=await page.evaluate(()=>localStorage.getItem('unbound-days-v1'));
  assert.match(await real.innerText(),/My real task/);
  await guide.click();await demo.waitFor();assert.equal(await stop.count(),1);
  assert.equal(await real.evaluate(el=>el.hidden&&el.inert),true);
  assert.doesNotMatch(await demo.innerText(),/My real task|Actual habit|Unsaved task draft/);
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),new URL('assets/narration/'+new URL(TODO_GUIDE_AUDIO).pathname.split('/').at(-1)+new URL(TODO_GUIDE_AUDIO).search,base).href);
  for(const cue of TODO_GUIDE_CUES){
   await page.evaluate(t=>{window.recordings.at(-1).currentTime=t+.01},cue.at);
   await page.waitForFunction(k=>document.querySelector('[data-todo-demo] .ritual-guide-current')?.dataset.ritualGuideTarget===k,cue.target);
   assert.ok(await demo.locator('.ritual-guide-current').isVisible(),cue.target);
   assert.ok(await demo.locator('.ritual-guide-pointer').isVisible());
   await page.waitForFunction(()=>{const demo=document.querySelector('[data-todo-demo]'),marker=demo.querySelector('.ritual-guide-pointer').getBoundingClientRect(),head=document.querySelector('.todo-guide-heading').getBoundingClientRect();return marker.bottom>Math.max(0,head.bottom)&&marker.top<innerHeight;},null,{timeout:3500});
   assert.ok(await stop.isVisible());
   const stopVisible=await stop.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {ok:r.top>=0&&r.bottom<=innerHeight&&el.contains(hit),rect:r.toJSON(),hit:hit?.outerHTML.slice(0,180),bar:document.querySelector('.app-bar')?.getBoundingClientRect().toJSON(),tabs:document.querySelector('.section-tabs')?.getBoundingClientRect().toJSON()};});
   assert.ok(stopVisible.ok,'Stop demo remains tappable at '+cue.target+' '+JSON.stringify(stopVisible));
   if(cue.target==='reminder-date')assert.equal(await demo.locator('[data-todo-demo-reminder]').isVisible(),true);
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
  await guide.click();await demo.waitFor();await page.evaluate(()=>window.recordings.at(-1).onended());await demo.waitFor({state:'detached'});
  assert.equal(await real.locator('#task-quick input[name=title]').inputValue(),'Unsaved task draft');
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-days-v1')),snapshot);
  await guide.click();await demo.waitFor();await page.locator('.section-tabs [data-section=calendar]').click();await demo.waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).paused),true);
  assert.deepEqual(errors,[]);console.log(width+'x'+height+': To-Do cues, isolated example forms, storage and draft preservation, stop/end/navigation passed.');
  await page.close();
 }
}finally{await browser.close();}

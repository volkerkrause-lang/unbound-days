// Real Day-page help and native media in six synthetic responsive layouts.
// No account access or speech synthesis; the five approved recordings are used.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',key='unbound-days-v1',day='2026-12-30';
const cases=[["countdowns","Countdowns","Countdowns are set in Open the Day under Look Ahead and show how much time remains until important dates or events."],["plant-care","Plant Care","Plant Care sits within Things to do and shows which plants need attention today. Tap its heading to expand the list, tick individual checks as you complete them, or open Plant by Plant for details."],["tasks","Things to do","Things to do brings together today's tasks and can synchronise with Google Tasks. Tap plus Task to add one. Choose a date, a time and an optional reminder. Expand Plant Care to see and tick off your plant checks."],["rituals","Daily Habits","Habits help you build meaningful routines, track your progress and stay consistent with what matters to you."],["agenda","On the agenda","On the agenda shows what is scheduled in your calendar today. It can be synchronised with Google Calendar."]];
const plant={id:'guide-plant',name:'Demo aloe',showInCalendar:true,createdDate:'2020-01-01',profile:{waterDays:8,feedDays:28,mistDays:0},season:'spring/summer'};
const pin={id:'guide-pin',title:'Demo future event',date:'2027-01-03',recurring:false,external:false};
const seed={version:1,tasks:[{id:'guide-task',title:'Demo task',date:day,done:false}],events:[{...pin},{id:'guide-event',title:'Demo meeting',date:day,time:'09:00',endTime:'10:00'}],notes:[],habits:[{id:'guide-habit',title:'Read',startDate:day,frequency:'daily',checks:[]}],entries:{'countdown:v1:guide-pin':JSON.stringify(pin),'verdant:plant:guide-plant':JSON.stringify(plant)},settings:{cover:0,favorites:[]},ink:{},trash:[],bookmarks:[]};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [w,h] of [[320,720],[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<1200,timezoneId:'Europe/London',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date(day+'T12:00:00Z'));
  await page.addInitScript(({key,seed})=>{
   localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));
   window.testAudio=[];const A=window.Audio;window.Audio=function(...args){const a=new A(...args);window.testAudio.push(a);return a;};
   window.testSpoken=0;Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak(){window.testSpoken++},cancel(){},pause(){},resume(){}}});
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(t){this.text=t}}});
  },{key,seed});
  await page.goto(origin);await page.locator('[data-action=open]').first().click();await page.locator('.bookmark-today').click();await page.locator('.day-spread').waitFor();
  const state=()=>page.evaluate(()=>({countdowns:document.querySelector('.day-countdown-strip')?.open,plants:document.querySelectorAll('#day-task-list [data-verdant-task-row]').length,plantGroupOpen:document.querySelector('[data-verdant-task-group]')?.open,tasks:document.querySelector('#day-task-list')?.hidden,reminders:document.querySelector('#day-reminder-list')?.hidden,agenda:document.querySelector('#day-agenda-content')?.hidden}));
  const before=await state();
  assert.ok(await page.evaluate(()=>{const q=s=>document.querySelector(s),before=(a,b)=>Boolean(q(a).compareDocumentPosition(q(b))&Node.DOCUMENT_POSITION_FOLLOWING);return before(".day-countdown-strip",".priorities")&&Boolean(q('#day-task-list [data-verdant-task-row]'))&&before(".day-task-section",".day-meal-section")&&!q('.calendar-verdant-day');}));assert.ok(before.plants>0);assert.equal(before.plantGroupOpen,false);assert.equal(before.tasks,false);assert.equal(before.countdowns,false);
  assert.equal(await page.locator('.day-reminder-section,[data-feature-help="reminders"]').count(),0);
  const panel=page.locator('.feature-help-panel');
  for(const [id,title,exact] of cases){
   const icon=page.locator('[data-feature-help="'+id+'"]');assert.equal(await icon.count(),1,id);
   await icon.click();await panel.waitFor();assert.equal(await panel.locator('#feature-help-title').textContent(),title);assert.equal(await panel.locator('#feature-help-description').textContent(),exact);
   assert.deepEqual(await state(),before,'help must not toggle the section');
   const geom=await icon.evaluate(el=>{const r=el.getBoundingClientRect();return {width:r.width,height:r.height,left:r.left,right:r.right,viewport:innerWidth};});assert.ok(geom.width>=20&&geom.height>=20&&geom.left>=0&&geom.right<=geom.viewport+1,JSON.stringify(geom));
   await panel.getByRole('button',{name:'Listen: '+title,exact:true}).click();
   await page.waitForFunction(()=>window.testAudio.at(-1)?.currentTime>.1);
   assert.equal(await page.evaluate(()=>window.testSpoken),0);
   if(id!=='agenda')await panel.getByRole('button',{name:'Stop narration'}).click();await panel.getByRole('button',{name:'Close explanation'}).click();await panel.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.testAudio.at(-1).paused),true);assert.deepEqual(await state(),before);
  }
  // All three primary Add controls stay aligned and do not overflow.
  const buttonRects=await page.locator('.day-action-heading>.day-add-action:visible').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,right:r.right,width:r.width,height:r.height,viewport:innerWidth};}));
  assert.ok(buttonRects.length>=2);assert.ok(Math.max(...buttonRects.map(r=>r.right))-Math.min(...buttonRects.map(r=>r.right))<=2,JSON.stringify(buttonRects));
  assert.ok(buttonRects.every(r=>r.right<=r.viewport+1));
  assert.deepEqual(errors,[]);console.log(w,h,'five exact explanations, real recorded playback, closure and unchanged section state passed');await page.close();
 }
}finally{await browser.close();}

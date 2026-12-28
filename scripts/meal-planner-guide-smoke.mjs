import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {MEAL_GUIDE_CUES} from '../feature-help.js';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[320,720],[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00Z'));
  await page.addInitScript(()=>{
   window.recordings=[];
   // Controlled audio state permits precise cue tests even when the recording
   // is being integrated separately; production uses real HTMLAudio.
   window.Audio=function(){const a={currentTime:0,src:'',paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},removeAttribute(){this.src=''},load(){}};window.recordings.push(a);return a;};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'meal-planner:data':JSON.stringify({recipes:[{id:'real',title:'My real stew',yield:2,ingredients:[{raw:'100 g rice'}],instructions:['Cook']}],meals:[]})},settings:{cover:0,favorites:[]},ink:{},trash:[],bookmarks:[]}));
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();
  await page.locator('[data-action=add-calendar-meal]').click();
  const form=page.locator('#event-form'),guide=page.locator('[data-feature-help=meal-guide]'),demo=page.locator('[data-meal-demo]'),stop=page.locator('.modal-head .ritual-header-stop');
  await form.locator('[data-meal-pick-recipe=real]').click();await form.locator('[name=mealPortions]').fill('3');
  const snap=await page.evaluate(()=>localStorage.getItem('unbound-days-v1'));
  const original=await form.evaluate(f=>Object.fromEntries(new FormData(f)));
  await guide.click();await demo.waitFor();assert.equal(await stop.count(),1);
  assert.equal(await form.evaluate(el=>el.hidden&&el.inert),true);
  assert.doesNotMatch(await demo.innerText(),/My real stew/);
  assert.equal(await demo.locator('.mp-picker-row').count(),3);
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),new URL('assets/narration/meal-planner-guide.mp3?v=3a37e185',base).href);
  for(const cue of MEAL_GUIDE_CUES){
   await page.evaluate(t=>{window.recordings.at(-1).currentTime=t+.01},cue.at);
   await page.waitForFunction(k=>document.querySelector('[data-meal-demo] .ritual-guide-current')?.dataset.ritualGuideTarget===k,cue.target);
   const highlight=demo.locator('.ritual-guide-current');
   assert.ok(await highlight.isVisible(),cue.target);
   assert.ok(await demo.locator('.ritual-guide-pointer').isVisible());
   await page.waitForFunction(()=>{const demo=document.querySelector('[data-meal-demo]'),scroll=demo.querySelector('.meal-demo-scroll').getBoundingClientRect(),marker=demo.querySelector('.ritual-guide-pointer').getBoundingClientRect();return marker.bottom>scroll.top&&marker.top<scroll.bottom;},null,{timeout:3000});

   if(cue.target.startsWith('ai'))assert.equal(await demo.locator('[data-meal-demo-ai]').evaluate(el=>el.open),true);
   if(cue.target.startsWith('web'))assert.equal(await demo.locator('[data-meal-demo-web]').evaluate(el=>el.open),true);
   if(cue.target==='type')assert.equal(await demo.locator('[data-meal-demo-web]').evaluate(el=>el.open),false);
   const geometry=await demo.evaluate(el=>{const scroll=el.querySelector('.event-editor-grid').getBoundingClientRect(),footer=el.querySelector('.modal-footer').getBoundingClientRect();return {scrollBottom:scroll.bottom,footerTop:footer.top,footerBottom:footer.bottom,viewport:innerHeight,scrollWidth:el.scrollWidth,width:el.clientWidth}});
   assert.ok(geometry.scrollBottom<=geometry.footerTop+2,JSON.stringify(geometry));assert.ok(geometry.footerBottom<=height+1,JSON.stringify(geometry));
   assert.ok(geometry.scrollWidth<=geometry.width+2,JSON.stringify(geometry));
  }
  // Dummy save buttons and input changes cannot trigger real actions.
  await demo.locator('.meal-demo-footer .primary').dispatchEvent('click');
  await demo.locator('[aria-label="Example meal portions"]').fill('9');
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-days-v1')),snap);
  await stop.click();await demo.waitFor({state:'detached'});
  assert.equal(await form.evaluate(el=>el.hidden||el.inert),false);
  assert.deepEqual(await form.evaluate(f=>Object.fromEntries(new FormData(f))),original);
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).paused&&!window.recordings.at(-1).src),true);
  await guide.click();await demo.waitFor();
  await page.evaluate(()=>window.recordings.at(-1).onended());await demo.waitFor({state:'detached'});
  assert.deepEqual(await form.evaluate(f=>Object.fromEntries(new FormData(f))),original);
  await guide.click();await demo.waitFor();
  await page.locator('#modal .modal-head [data-action=close-modal]').click();
  await demo.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.recordings.at(-1).paused),true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-days-v1')),snap);assert.deepEqual(errors,[]);
  console.log(width+'x'+height+': cue disclosures, isolated demo, stationary footer, stop/end/close preserve real form.');
  await page.close();
 }
}finally{await browser.close();}

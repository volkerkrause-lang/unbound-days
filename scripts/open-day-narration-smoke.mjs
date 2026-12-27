// Synthetic notebook; verify the recorded asset and its three entry points,
// including mobile no-autoplay, playback and cache without account access.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {assertRitualHelpGeometry,assertRitualHelpClosed,assertRitualGuideTarget} from './ritual-help-geometry.mjs';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
for(const [name,width,height,touch] of [['desktop',1440,1000,false],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['small-phone',320,720,true],['phone',390,844,true],['phone-landscape',844,390,true]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio',...(process.env.CHROMIUM_EXECUTABLE_PATH?['--no-zygote','--single-process']:[])]});
  try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:process.env.UNBOUND_TEST_MOTION||'reduce',serviceWorkers:'allow'});
  page.setDefaultTimeout(20000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-25T12:00:00Z'));
  await page.addInitScript(()=>{
   window.recordings=[];window.syntheses=[];
   const NativeAudio=window.Audio;window.Audio=function(...args){const a=new NativeAudio(...args);window.recordings.push(a);return a;};
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak(u){window.syntheses.push(u.text);u.onstart?.();},cancel(){},pause(){},resume(){}}});
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text;}}});
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[
     {id:'ap',title:'Family lunch',date:'2026-12-25',time:'14:00',category:'personal'},
     {id:'rem',title:'Call family',date:'2026-12-25',time:'09:00',source:'notebook-reminder',category:'personal'}
    ],tasks:[
     {id:'task-open',title:'Pack a bag',date:'2026-12-25',done:false},
     {id:'task-done',title:'Wrap gifts',date:'2026-12-25',done:true},
     {id:'task-priority',title:'Prepare the table',date:'2026-12-25',done:false},
     {id:'task-yesterday',title:'Old task',date:'2026-12-24',done:false}
    ],notes:[],habits:[{id:'water',title:'Drink water',startDate:'2026-12-21',frequency:'daily',checks:[]}],
    entries:{'day:2026-12-25:priority:1':'Prepare the table','day:2026-12-25:priority:1:taskId':'task-priority'},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[]}}));
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('[data-action="open"]').click();
  await page.locator('.bookmark-today').click();
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const audioURL=new URL('assets/narration/open-the-day.mp3?v=580c3d04',base).href;
  const count=()=>page.evaluate(()=>window.recordings.length);
  assert.equal(await count(),0);
  assert.equal(await page.evaluate(url=>caches.match(url).then(x=>!!x),audioURL),false,'recording is not precached');
  const help=page.locator('#app [data-feature-help=open]');
  if(touch)await help.tap();else await help.click();const panel=page.locator('.feature-help-panel');
  await panel.waitFor();assert.equal(await count(),0,'opening information never autoplays the long clip');
  await panel.locator('.help-transcript summary').click();assert.match(await panel.locator('.help-transcript').innerText(),/a little less stress/);
  await panel.locator('.help-transcript summary').click();
  const listen=async button=>{await button.click();await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.1);assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),audioURL);};
  await listen(panel.getByRole('button',{name:'Listen',exact:true}));
  await panel.getByRole('button',{name:'Pause',exact:true}).click();assert.ok(await page.evaluate(()=>window.recordings.at(-1).paused));
  await panel.getByRole('button',{name:'Resume',exact:true}).click();
  await panel.getByRole('button',{name:'Close explanation'}).click();assert.ok(await page.evaluate(()=>window.recordings.at(-1).paused&&!window.recordings.at(-1).getAttribute('src')));
  await page.waitForFunction(url=>caches.match(url).then(x=>!!x),audioURL);
  // Verify a cached range request even without connectivity.
  await page.context().setOffline(true);
  const offline=await page.evaluate(async url=>{const r=await fetch(url,{headers:{Range:'bytes=0-15'}});return {status:r.status,range:r.headers.get('Content-Range'),size:(await r.arrayBuffer()).byteLength};},audioURL);
  assert.equal(offline.status,206);assert.match(offline.range,/^bytes 0-15\//);assert.equal(offline.size,16);
  await page.context().setOffline(false);
  await page.locator('[data-action=open-day-ritual]').click();
  const sheet=page.locator('[data-day-ritual-sheet]'),today=sheet.locator('.ritual-step-1');
  assert.match(await today.innerText(),/Family lunch/);assert.match(await today.innerText(),/Call family/);
  assert.match(await today.innerText(),/Pack a bag/);assert.match(await today.innerText(),/Wrap gifts/);assert.match(await today.innerText(),/2 to do · 1 complete · 1 in priorities/);
  assert.doesNotMatch(await today.innerText(),/Prepare the table|Old task/);assert.match(await today.innerText(),/Daily Rituals/);assert.match(await today.locator('.ritual-today-habits').innerText(),/Drink water\s+0\/1/);
  if(touch)await sheet.locator('[data-feature-help=open]').tap();else await sheet.locator('[data-feature-help=open]').click();
  await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.1);assert.equal(await count(),2);
  assert.equal(await panel.locator('[data-help-listen]').count(),0);
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),audioURL);
  await assertRitualHelpGeometry(sheet,width,height,true);
  await assertRitualGuideTarget(page,sheet,'open',13.5,'lookahead');
  // Follow the narrated Look Ahead control without dismissing the guide.
  await sheet.locator('.appointment-lookahead summary').click();
  assert.ok(await sheet.locator('.appointment-lookahead').evaluate(el=>el.open));
  assert.ok(await page.evaluate(()=>!window.recordings.at(-1).paused&&!!window.recordings.at(-1).getAttribute('src')));
  for(const [time,target] of [[45,'today'],[50,'tasks'],[56.5,'rituals'],[67,'yesterday'],[76.6,'plan'],[79,'priorities'],[92,'intention'],[108,'finish']]){
    await assertRitualGuideTarget(page,sheet,'open',time,target);
  }
  await assertRitualHelpGeometry(sheet,width,height,true);
  const intention=sheet.locator('[data-ritual-guide-target=intention] textarea');
  await intention.focus();await page.evaluate(()=>{const modal=document.querySelector('#modal'),scrollBy=modal.scrollBy.bind(modal);window.guideScrollCalls=0;modal.scrollBy=(...args)=>{window.guideScrollCalls++;return scrollBy(...args);};});
  await assertRitualGuideTarget(page,sheet,'open',67.4,'yesterday');
  assert.equal(await page.evaluate(()=>window.guideScrollCalls),0,'the guide never scrolls while a field is being edited');
  const stickyStop=page.locator('#modal .modal-head').getByRole('button',{name:'Stop narration',exact:true});
  assert.equal(await page.getByRole('button',{name:'Stop narration',exact:true}).filter({visible:true}).count(),1);
  await stickyStop.click();
  assert.equal(await sheet.locator('.ritual-guide-pointer,.ritual-guide-current').count(),0);
  await assertRitualHelpClosed(sheet);
  await sheet.locator('[data-feature-help=open]').click();
  await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.1);
  await assertRitualHelpGeometry(sheet,width,height,true);
  await stickyStop.click();
  await assertRitualHelpClosed(sheet);
  assert.ok(await page.evaluate(()=>window.recordings.at(-1).paused));
  await page.locator('#modal .modal-head [data-action=close-modal]').click();
  await page.locator('.app-bar [data-action=settings]').click();await page.locator('#modal [data-action=how-to-use]').click();
  const guide=page.locator('.notebook-guide'),first=guide.locator('.guide-card').first();
  assert.match(await first.locator('summary').first().innerText(),/Open the Day/);
  await first.locator('.help-transcript summary').click();assert.equal(await first.locator('.help-transcript p').count(),16);
  await first.locator('.help-transcript summary').click();
  await listen(first.getByRole('button',{name:'Listen',exact:true}));
  await first.locator('summary').first().click();
  // Native details delivers toggle asynchronously after the click. Wait for
  // the real media teardown rather than racing the browser's toggle task.
  await page.waitForFunction(()=>window.recordings.at(-1).paused&&!window.recordings.at(-1).getAttribute('src'));
  assert.equal(await first.getAttribute('open'),null,'the guide is folded');
  const next=guide.locator('.guide-card').filter({has:page.getByText('Calendar & appointments',{exact:true})});await next.locator('summary').click();await next.getByRole('button',{name:'Listen',exact:true}).click();
  assert.ok(await page.evaluate(()=>window.syntheses.at(-1).startsWith('Calendar & appointments')),'unrelated narration still uses browser speech');
  assert.deepEqual(errors,[]);
  console.log(name+': all 3 recorded help locations, deliberate Listen, real MP3 playback, transcript, task summary, cached offline range and unchanged other TTS passed');
  await page.close();
  }finally{await browser.close();}
 }

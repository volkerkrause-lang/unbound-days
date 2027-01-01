// Synthetic notebook; verify the recorded asset and its three entry points,
// including mobile no-autoplay, playback and cache without account access.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {assertRitualHelpGeometry,assertRitualHelpClosed,assertRitualGuideTarget} from './ritual-help-geometry.mjs';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
for(const [name,width,height,touch] of [['desktop',1440,1000,false],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['small-phone',320,720,true],['phone',390,844,true],['phone-landscape',844,390,true]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio',...(process.env.CHROMIUM_EXECUTABLE_PATH&&process.platform==='linux'?['--no-zygote','--single-process']:[])]});
  try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:process.env.UNBOUND_TEST_MOTION||'reduce',serviceWorkers:'allow'});
  page.setDefaultTimeout(20000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-25T12:00:00Z'));
  await page.addInitScript(()=>{
   window.recordings=[];window.syntheses=[];
   window.testHidden=false;window.wakeRequests=0;window.wakeReleases=0;
   Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.testHidden});
   Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async type=>{
     if(type!=='screen')throw new Error('Unexpected lock type');
     window.wakeRequests++;
     const lock=new EventTarget();
     lock.release=async()=>{window.wakeReleases++;lock.dispatchEvent(new Event('release'));};
     return lock;
   }}});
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
  const audioURL=new URL('assets/narration/open-the-day.mp3?v=580c3d04',base).href, demoURL=new URL('assets/narration/open-the-day-guide.mp3?v=6e1cf7a6',base).href,summaryURL=new URL('assets/narration/open-the-day-summary.mp3?v=aa793f24',base).href;
  const count=()=>page.evaluate(()=>window.recordings.length);
  assert.equal(await count(),0);
  assert.equal(await page.evaluate(url=>caches.match(url).then(x=>!!x),audioURL),false,'recording is not precached');
  const help=page.locator('#app [data-feature-help=open-summary]');
  if(touch)await help.tap();else await help.click();const panel=page.locator('.feature-help-panel');
  await panel.waitFor();assert.equal(await count(),0,'opening information never autoplays the long clip');
  assert.match(await panel.innerText(),/Start your morning with Open the Day/);
  assert.match(await panel.innerText(),/For more information, open the feature and tap the info button/);
  assert.equal(await panel.locator('.help-transcript').count(),0);
  const listen=async button=>{await button.click();await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.1);assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),audioURL);};
  await panel.getByRole('button',{name:'Listen: Open the Day',exact:true}).click();
  await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.1);
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),summaryURL);
  assert.ok(await page.evaluate(()=>window.recordings.at(-1).duration<25));
  await panel.getByRole('button',{name:'Close explanation'}).click();assert.ok(await page.evaluate(()=>window.recordings.at(-1).paused&&!window.recordings.at(-1).getAttribute('src')));
  await page.waitForFunction(url=>caches.match(url).then(x=>!!x),summaryURL);
  // Verify a cached range request even without connectivity.
  await page.context().setOffline(true);
  const offline=await page.evaluate(async url=>{const r=await fetch(url,{headers:{Range:'bytes=0-15'}});return {status:r.status,range:r.headers.get('Content-Range'),size:(await r.arrayBuffer()).byteLength};},summaryURL);
  assert.equal(offline.status,206);assert.match(offline.range,/^bytes 0-15\//);assert.equal(offline.size,16);
  await page.context().setOffline(false);
  await page.locator('[data-action=open-day-ritual]').click();
  const sheet=page.locator('[data-day-ritual-sheet]'),today=sheet.locator('.ritual-step-1');
  assert.match(await today.innerText(),/Family lunch/);assert.match(await today.locator('.ritual-today-tasks').first().innerText(),/Call family/);assert.equal(await today.locator('.ritual-agenda-line').filter({hasText:'Call family'}).count(),0);
  assert.match(await today.innerText(),/Pack a bag/);assert.match(await today.innerText(),/Wrap gifts/);assert.match(await today.innerText(),/3 to do · 1 complete · 1 in priorities/);
  assert.doesNotMatch(await today.innerText(),/Prepare the table|Old task/);assert.match(await today.innerText(),/Daily Habits/);assert.match(await today.locator('.ritual-today-habits').innerText(),/Drink water\s+0\/1/);
  const snapshot=await page.evaluate(()=>localStorage.getItem('unbound-days-v1'));
  if(touch)await sheet.locator('[data-feature-help=open]').tap();else await sheet.locator('[data-feature-help=open]').click();
  await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.1);assert.equal(await count(),2);
  assert.equal(await panel.locator('[data-help-listen]').count(),0);
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),demoURL);await page.waitForFunction(url=>caches.match(url).then(x=>!!x),demoURL);
  await assertRitualHelpGeometry(sheet,width,height,true);
  const demo=sheet.locator('[data-ritual-demo=open]');
  await demo.waitFor();assert.equal(await sheet.locator('[data-ritual-demo-hidden]').evaluate(el=>el.inert&&el.hidden),true);
  assert.match(await demo.innerText(),/Lunch with a friend/);assert.doesNotMatch(await demo.innerText(),/Family lunch|Old task/);
  await assertRitualGuideTarget(page,sheet,'open',7.5,'lookahead');
  assert.ok(await demo.locator('.appointment-lookahead').evaluate(el=>el.open),'Look Ahead opens at its narration cue');
  await page.waitForFunction(()=>window.wakeRequests===1);
  // Simulate screen lock/app switch, and ensure the original Audio object,
  // pointer and example data survive. Returning never plays sound itself.
  await page.evaluate(()=>{window.testHidden=true;document.dispatchEvent(new Event('visibilitychange'));});
  const resume=page.getByRole('button',{name:'Resume narration',exact:true});
  await resume.waitFor();assert.ok(await page.evaluate(()=>window.recordings.at(-1).paused));
  const pausedTime=await page.evaluate(()=>window.recordings.at(-1).currentTime);
  assert.ok(pausedTime>=7.5);assert.ok(await demo.isVisible());
  await page.waitForFunction(()=>window.wakeReleases===1);
  await page.evaluate(()=>{window.testHidden=false;document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForTimeout(250);
  assert.ok(await page.evaluate(()=>window.recordings.at(-1).paused));
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).currentTime),pausedTime);
  await resume.click();await page.waitForFunction(time=>window.recordings.at(-1).currentTime>time+.05,pausedTime);
  assert.equal(await count(),2,'resume uses original recording, not a new one');
  await page.waitForFunction(()=>window.wakeRequests===2);
  // Native media pause may occur without a visibility change (audio focus).
  await page.evaluate(()=>window.recordings.at(-1).pause());await resume.waitFor();
  await page.waitForFunction(()=>window.wakeReleases===2);
  const interruptedTime=await page.evaluate(()=>window.recordings.at(-1).currentTime);
  await resume.click();await page.waitForFunction(time=>window.recordings.at(-1).currentTime>time+.05,interruptedTime);
  await page.waitForFunction(()=>window.wakeRequests===3);
  assert.equal(await count(),2);assert.ok(await demo.isVisible());
  // An incidental hover/focus on another explainer must not dismiss a
  // running pinned walkthrough.
  if(!touch){
    await page.evaluate(()=>{
      const trigger=document.createElement('button');trigger.dataset.featureHelp='agenda';document.querySelector('[data-day-ritual-sheet]').append(trigger);
      trigger.dispatchEvent(new PointerEvent('pointerover',{pointerType:'mouse',bubbles:true}));
      trigger.focus();trigger.remove();
    });
    assert.ok(await page.evaluate(()=>!window.recordings.at(-1).paused));assert.equal(await count(),2);
  }
  assert.equal(await demo.locator('[data-demo-range]').count(),3);
  await demo.locator('[data-demo-range=month]').click();assert.match(await demo.locator('[data-demo-lookahead-results]').innerText(),/Holiday begins/);
  await demo.locator('[data-demo-range=custom]').click();assert.ok(await demo.locator('[data-demo-from]').isVisible());
  await demo.locator('[data-demo-range=week]').click();assert.match(await demo.locator('[data-demo-pinned]').innerText(),/Alex’s birthday/);const pin=demo.locator('[data-demo-action=pin][data-demo-id=dentist]');await pin.click();assert.equal(await pin.getAttribute('aria-pressed'),'true');assert.match(await demo.locator('[data-demo-pinned]').innerText(),/Dentist appointment/);
  assert.ok(await page.evaluate(()=>!window.recordings.at(-1).paused&&!!window.recordings.at(-1).getAttribute('src')));
  for(const [time,target] of [[38.9,'today'],[44,'tasks'],[50.5,'rituals'],[61.2,'yesterday'],[70.5,'plan'],[73,'priorities'],[86,'intention'],[102,'finish']]){
    await assertRitualGuideTarget(page,sheet,'open',time,target);
  }
  await assertRitualGuideTarget(page,sheet,'open',61.2,'yesterday');
  await demo.locator('[data-demo-action=bring]').first().click();assert.match(await demo.locator('[data-demo-tasks]').innerText(),/Return library books/);
  await demo.locator('[data-demo-action=prioritise]').first().click();
  assert.match(await demo.locator('[data-demo-priorities]').innerText()+' '+await demo.locator('[aria-label="Example priority 2"]').inputValue(),/Pick up groceries/);
  await assertRitualHelpGeometry(sheet,width,height,true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-days-v1')),snapshot,'sample actions never write notebook data');
  const stickyStop=page.locator('#modal .modal-head').getByRole('button',{name:'Stop narration',exact:true});
  assert.equal(await page.getByRole('button',{name:'Stop narration',exact:true}).filter({visible:true}).count(),1);
  await stickyStop.click();await page.waitForFunction(()=>window.wakeReleases===3);
  assert.equal(await sheet.locator('.ritual-guide-pointer,.ritual-guide-current').count(),0);
  await assertRitualHelpClosed(sheet);
  assert.equal(await demo.count(),0);assert.match(await today.innerText(),/Family lunch/);assert.doesNotMatch(await today.innerText(),/Return library books/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-days-v1')),snapshot);
  await sheet.locator('[data-feature-help=open]').click();
  await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.1);
  await assertRitualHelpGeometry(sheet,width,height,true);
  await page.evaluate(()=>{window.recordings.at(-1).currentTime=window.recordings.at(-1).duration-.12;});
  await demo.waitFor({state:'detached'});await assertRitualHelpClosed(sheet);await page.waitForFunction(()=>window.wakeReleases===4);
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

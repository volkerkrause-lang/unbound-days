// Real prerecorded playback against a synthetic guest notebook. No personal
// data, real microphone, remote account, or external service is used.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {assertRitualHelpGeometry,assertRitualHelpClosed,assertRitualGuideTarget} from './ritual-help-geometry.mjs';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
for(const [name,width,height,touch] of [['desktop',1440,1000,false],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['small-phone',320,720,true],['phone',390,844,true],['phone-landscape',844,390,true]]){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio',...(process.env.CHROMIUM_EXECUTABLE_PATH&&process.platform==='linux'?['--no-zygote','--single-process']:[])]});
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:process.env.UNBOUND_TEST_MOTION||'reduce',serviceWorkers:'allow'});
  page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-25T21:00:00Z'));
  await page.addInitScript(()=>{
   window.recordings=[];window.syntheses=[];
   const NativeAudio=window.Audio;window.Audio=function(...args){const a=new NativeAudio(...args);window.recordings.push(a);return a;};
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak(u){window.syntheses.push(u.text);u.onstart?.();},cancel(){},pause(){},resume(){}}});
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text;}}});
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[]}}));
  });
  const tap=locator=>touch?locator.tap():locator.click();
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();
  await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const closeURL=new URL('assets/narration/close-the-day.mp3?v=716d7242',base).href,openURL=new URL('assets/narration/open-the-day.mp3?v=580c3d04',base).href,summaryURL=new URL('assets/narration/close-the-day-summary.mp3?v=b4d90b51',base).href;
  const count=()=>page.evaluate(()=>window.recordings.length);
  const stopped=()=>page.evaluate(()=>window.recordings.at(-1).paused&&!window.recordings.at(-1).getAttribute('src'));
  const written=async box=>{
   const content=await box.innerText();
   assert.match(content,/Take a few moments to bring your day to a thoughtful conclusion\./);
   assert.deepEqual(await box.locator('.help-summary-points li').allTextContents(),[
    "Look back: Review and appreciate what you've accomplished.",
    'Unfinished tasks: Carry them forward to tomorrow, move them to another day or simply let them go.',
    'Reflect: Write a little something about your day. A single line to remember.',
    'Start bedtime: Choose your favourite sleep story or sleep sound.'
   ]);
   assert.match(content,/And now, it’s time to rest\./);
   assert.equal(await box.locator('audio,[data-help-pause],[data-help-stop],.help-transcript').count(),0);
  };
  const play=async(button,url)=>{
   await button.click();await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.1);
   assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),url);
  };
  assert.equal(await count(),0);
  assert.equal(await page.evaluate(url=>caches.match(url).then(x=>!!x),closeURL),false);
  await tap(page.locator('#app [data-feature-help=close-summary]'));
  const panel=page.locator('.feature-help-panel');await panel.waitFor();assert.match(await panel.innerText(),/Close the Day helps you reflect/);assert.match(await panel.innerText(),/Nightfall, Ringbound’s sleep app/);assert.equal(await panel.locator('.help-transcript').count(),0);
  const speaker=panel.getByRole('button',{name:'Listen: Close the Day',exact:true});
  assert.equal(await speaker.textContent(),'');assert.equal(await speaker.locator('svg').count(),1);assert.equal(await count(),0,'no autoplay after opening the compact info');
  await play(speaker,summaryURL);const stop=panel.getByRole('button',{name:'Stop narration',exact:true});await stop.click();assert.ok(await stopped());
  await play(speaker,summaryURL);await panel.getByRole('button',{name:'Close explanation'}).click();assert.ok(await stopped());
  await page.waitForFunction(url=>caches.match(url).then(x=>!!x),summaryURL);
  await page.context().setOffline(true);
  const res=await page.evaluate(async url=>{const r=await fetch(url,{headers:{Range:'bytes=0-15'}});return {status:r.status,n:(await r.arrayBuffer()).byteLength};},summaryURL);
  assert.deepEqual(res,{status:206,n:16});await page.context().setOffline(false);
  assert.equal(await page.evaluate(url=>caches.match(url).then(x=>!!x),openURL),false,'opening Close has not fetched Open');
  await page.locator('[data-action=close-day-ritual]').click();
  const sheet=page.locator('[data-day-ritual-sheet]');const snapshot=await page.evaluate(()=>localStorage.getItem('unbound-days-v1'));await tap(sheet.locator('[data-feature-help=close]'));
  await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.1);assert.equal(await count(),3);
  assert.equal(await panel.locator('[data-help-listen]').count(),0,'no extra Listen action');
  assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),closeURL);await page.waitForFunction(url=>caches.match(url).then(x=>!!x),closeURL);
  const demo=sheet.locator('[data-ritual-demo=close]');await demo.waitFor();
  assert.equal(await demo.locator('[data-ritual-guide-target=bedtime]').count(),1);
  assert.equal(await sheet.getByRole('button',{name:'Close the book',exact:false}).count(),0);
  assert.equal(await sheet.locator('.ritual-main-content:not([data-ritual-demo])').evaluate(el=>el.lastElementChild?.dataset.ritualGuideTarget),'bedtime','bedtime is the final section');
  assert.equal(await sheet.locator('[data-ritual-demo-hidden] [data-action=ritual-finish]').count(),1);
  await assertRitualHelpGeometry(sheet,width,height,true);
  for(const [time,target] of [[5,'accomplished'],[15.4,'unfinished'],[26,'reflection'],[41.7,'bedtime']])await assertRitualGuideTarget(page,sheet,'close',time,target);
  // Follow the actual media clock across the spoken bedtime transition, not
  // only a seek into that section. This also exercises continuous playback.
  await assertRitualGuideTarget(page,sheet,'close',39.4,'reflection');
  await page.waitForFunction(()=>document.querySelector('.ritual-guide-current')?.dataset.ritualGuideTarget==='bedtime');
  assert.ok(await page.evaluate(()=>window.recordings.at(-1).currentTime>=41.12));
  assert.equal(await sheet.locator('.ritual-guide-pointer').count(),1);
  await demo.locator('[data-demo-action=preview]').first().click();assert.equal(await count(),3,'sample bedtime never starts another audio recording');
  // Return to the reflection cue before editing, leaving ample audio time
  // even on a slow browser runner after exercising the final bedtime cue.
  await assertRitualGuideTarget(page,sheet,'close',26,'reflection');
  assert.match(await demo.getByLabel('Example evening note').inputValue(),/lovely lunch/);
  await demo.getByLabel('Example evening note').click();
  assert.match(await demo.locator('[data-ritual-guide-target=accomplished]').innerText(),/Pick up groceries/);
  await demo.locator('[data-demo-action=tomorrow]').first().click();
  await demo.locator('summary').filter({hasText:'Another day'}).first().click();await demo.locator('[data-demo-action=move]').first().click();
  await demo.locator('summary').filter({hasText:'Retire'}).first().click();
  await demo.locator('[data-demo-action=retire]').first().click();

  assert.match(await demo.locator('[data-demo-unfinished]').innerText(),/All example tasks reviewed/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-days-v1')),snapshot);
  assert.ok(await page.evaluate(()=>!window.recordings.at(-1).paused&&!!window.recordings.at(-1).getAttribute('src')));
  await assertRitualHelpGeometry(sheet,width,height,true);
  await page.locator('#modal .ritual-header-stop').click();await page.waitForFunction(()=>window.recordings.at(-1).paused&&!window.recordings.at(-1).getAttribute('src'));assert.ok(await stopped());
  await assertRitualHelpClosed(sheet);assert.equal(await demo.count(),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-days-v1')),snapshot);
  await page.locator('#modal .modal-head [data-action=close-modal]').click();
  await page.locator('.app-bar [data-action=how-to-use]').click();
  const guide=page.locator('.notebook-guide');
  assert.match(await guide.locator('.guide-card').nth(0).locator('summary').first().innerText(),/Open the Day/);
  assert.match(await guide.locator('.guide-card').nth(1).locator('summary').first().innerText(),/Close the Day/);
  const close=guide.locator('.guide-card').filter({has:page.getByText('Close the Day',{exact:true})});
  assert.equal(await close.getByRole('button',{name:'Listen: Close the Day'}).isVisible(),false);
  await close.locator('summary').click();await written(close);assert.equal(await count(),3);
  const guideSpeaker=close.getByRole('button',{name:'Listen: Close the Day',exact:true});await play(guideSpeaker,closeURL);
  await close.locator('summary').click();
  // Native details emits toggle on a later task; verify actual teardown.
  await page.waitForFunction(()=>window.recordings.at(-1).paused&&!window.recordings.at(-1).getAttribute('src'));
  assert.equal(await close.getAttribute('open'),null,'the guide is folded');
  await close.locator('summary').click();await play(guideSpeaker,closeURL);
  // Starting Open directly while Close plays must stop Close immediately.
  const open=guide.locator('.guide-card').filter({has:page.getByText('Open the Day',{exact:true})});
  assert.equal(await open.locator('.help-transcript p').count(),16);
  await play(open.getByRole('button',{name:'Listen',exact:true}),openURL);
  assert.ok(await page.evaluate(()=>window.recordings.at(-2).paused&&!window.recordings.at(-2).getAttribute('src')));
  const next=guide.locator('.guide-card').filter({has:page.getByText('Calendar & appointments',{exact:true})});
  await next.locator('summary').click();await next.getByRole('button',{name:'Listen',exact:true}).click();
  assert.ok(await stopped());assert.ok(await page.evaluate(()=>window.syntheses.at(-1).startsWith('Calendar & appointments')));
  // People who prefer not to start bedtime can still save their review
  // without playing anything. The removed third button was redundant.
  await page.locator('#modal .modal-head [data-action=close-modal]').click();
  await page.locator('[data-action=close-day-ritual]').click();
  await sheet.getByLabel('What went well? What will you take from today?',{exact:true}).fill('A quiet evening');
  await sheet.getByRole('button',{name:'Finish my day',exact:true}).click();
  await sheet.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['day:2026-12-25:evening-note']),'A quiet evening');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['day:2026-12-25:ritual-closed']),'true');
  assert.deepEqual(errors,[]);
  console.log(name+': Close recorded audio at all 3 entry points, exact concise summary, support for one-tap ritual guide, speaker/Stop, offline range and no overlapping audio; Open and other TTS remain intact');
  await page.close();
 }finally{await browser.close();}
}

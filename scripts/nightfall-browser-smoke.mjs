import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {nightfallSounds,nightfallStories} from '../nightfall-catalogue.js';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const layouts=[['desktop',1440,1000,false],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['small-phone',320,720,true],['phone-landscape',844,390,true]];
const offlineTest=process.env.NIGHTFALL_OFFLINE_TEST==='1';
for(const [name,width,height,touch] of layouts){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_EXECUTABLE_PATH&&process.platform==='linux'?['--no-zygote','--single-process']:[])]});
 try{
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:name==='small-phone',reducedMotion:'reduce',serviceWorkers:offlineTest?'allow':'block',timezoneId:'Europe/London'});
  const page=await context.newPage(),errors=[],nightfallRequests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/nightfall'))nightfallRequests.push(r.url());});
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   const NativeAudio=window.Audio;window.nfTestAudio=[];window.Audio=class extends NativeAudio{constructor(...a){super(...a);window.nfTestAudio.push(this);}};
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});
  if(offlineTest){await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);}
  assert.ok(!nightfallRequests.some(url=>url.includes('/nightfall.js')||url.includes('/nightfall/audio/')),'Nightfall lazy at startup');
  const tap=el=>touch?el.tap():el.click();
  await tap(page.locator('[data-action=open]').first());
  await tap(page.locator('.section-tabs [data-section=goals]'));
  await page.locator('#planner-search').fill('sleep');
  await tap(page.locator('[data-library-open=nightfall]').first());
  const nf=page.locator('[data-nightfall]');await nf.locator('.nf-nav').waitFor();
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.nf-nav')).display==='grid');
  const act=(a,id)=>nf.locator('[data-nf-action="'+a+'"]'+(id?'[data-id="'+id+'"]':''));
  const tab=t=>tap(nf.locator('[data-nf-action=tab][data-tab="'+t+'"]').first());
  assert.equal(await page.evaluate(()=>window.nfTestAudio.length),0,'Opening never plays audio');
  await tab('stories');assert.equal(await nf.locator('.nf-card').count(),10);
  assert.equal(await nf.locator('.nf-card .nf-pending').count(),nightfallStories.filter(a=>!a.ready).length);
  assert.equal(await nf.locator('.nf-card [data-nf-action=play]').count(),nightfallStories.filter(a=>a.ready).length);
  if(name==='small-phone'||name==='desktop')await page.screenshot({path:'/tmp/nightfall-stories-'+name+'.png'});
  // Real completed stories: never mock the media, verify actual decoder and seek.
  const candidates=nightfallStories.filter(a=>a.ready);
  const throttle=process.env.NIGHTFALL_THROTTLE_TEST==='1';
  const readyStories=throttle?candidates.sort((a,b)=>b.bytes-a.bytes).slice(0,1):candidates;
  let mobileNetwork;
  if(throttle){
   assert.equal(name,'small-phone');
   mobileNetwork=await context.newCDPSession(page);
   await mobileNetwork.send('Network.enable');
   await mobileNetwork.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:512*1024,uploadThroughput:128*1024,connectionType:'cellular4g'});
  }
  for(const a of readyStories){
   const playStarted=Date.now();await tap(act('play',a.id));
   const playing=()=>page.waitForFunction(id=>window.nfTestAudio.some(m=>m.src.includes('/'+id+'-')&&!m.paused&&m.readyState>=2&&m.currentTime>.1),a.id,{timeout:throttle?90000:20000});
   await playing();if(throttle)console.log('Throttled mobile start:',Date.now()-playStarted,'ms;',a.bytes,'bytes');
   const decoded=await page.evaluate(id=>window.nfTestAudio.find(m=>m.src.includes('/'+id+'-')&&!m.paused).duration,a.id);
   assert.ok(Math.abs(decoded-a.duration)<1, 'Decoded story duration matches catalogue');
   const seek=nf.locator('[data-nf-seek]');
   for(const fraction of [.05,.5,.9]){
    const target=Math.floor(a.duration*fraction);
    await seek.evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},target);
    await page.waitForFunction(({id,target})=>window.nfTestAudio.some(m=>m.src.includes('/'+id+'-')&&Math.abs(m.currentTime-target)<2&&!m.seeking&&m.readyState>=2),{id:a.id,target},{timeout:throttle?90000:20000});
   }
   await tap(act('toggle-play'));await page.waitForFunction(()=>window.nfTestAudio.every(m=>m.paused));
   await tap(act('toggle-play'));await playing();
   const storyTimer=nf.locator('[data-nf-timer=story]');
   if(!await nf.locator('.nf-timer-details').evaluate(e=>e.open))await tap(nf.locator('.nf-timer-details>summary'));
   await storyTimer.locator('[name=timerMode]').selectOption('custom');
   await storyTimer.locator('[name=minutes]').fill('1');
   await storyTimer.locator('[name=fade]').selectOption('0');
   await tap(storyTimer.getByRole('button',{name:'Apply timer'}));
   assert.match(await storyTimer.locator('[data-nf-deadline]').innerText(),/Stops at/);
   if(name==='desktop'&&a===readyStories[0]){
    // The real one-minute narration deadline must stop media without user action.
    await page.waitForFunction(()=>window.nfTestAudio.every(m=>m.paused),null,{timeout:70000});
   }else await tap(act('stop'));
   if(offlineTest){
    await tap(act('download',a.id));
    await nf.locator('[data-nf-card="'+a.id+'"]').getByText('✓ Downloaded',{exact:true}).waitFor({timeout:90000});
    if(mobileNetwork)await mobileNetwork.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    await context.setOffline(true);
    await tap(act('play',a.id));await playing();
    const target=Math.floor(a.duration*.5);
    await nf.locator('[data-nf-seek]').evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},target);
    await page.waitForFunction(({id,target})=>window.nfTestAudio.some(m=>m.src.includes('/'+id+'-')&&Math.abs(m.currentTime-target)<2&&!m.seeking),{id:a.id,target},{timeout:throttle?90000:20000});
    await tap(act('stop'));await context.setOffline(false);if(mobileNetwork)await mobileNetwork.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await tap(act('remove-download',a.id));await act('download',a.id).waitFor();
   }
   console.log(name+': actual story '+a.id+' playback, seeking, pause/resume and timer'+(offlineTest?', offline download/seek':'')+' passed');
  }

  if(throttle){assert.ok(readyStories.length,'at least one ready story');assert.deepEqual(errors,[]);continue;}
  await tab('sounds');assert.equal(await nf.locator('.nf-card').count(),10);
  await nf.locator('[data-nf-search]').fill('rain on the window');assert.equal(await nf.locator('.nf-card').count(),1);
  const rain=nightfallSounds.find(a=>a.id==='rain-window');
  if(offlineTest){
    const range=await page.evaluate(async src=>{const r=await fetch(src,{headers:{Range:'bytes=12-99'}});return {status:r.status,contentRange:r.headers.get('Content-Range'),length:(await r.arrayBuffer()).byteLength};},rain.src+'?v=nightfall-range-fallback');
    assert.equal(range.status,206,'service worker provides media range even when static origin returns full 200');
    assert.equal(range.length,88);assert.match(range.contentRange,/^bytes 12-99\//);
    assert.equal(await page.evaluate(async src=>!!await (await caches.open('ringbound-nightfall-media-v1')).match(new URL(src,location.href).href)),false,'streaming alone is not an offline download');
  }
  assert.ok(rain.ready);await tap(act('favourite',rain.id));await tap(nf.locator('[data-filter=favourites]'));assert.equal(await nf.locator('.nf-card').count(),1);
  await tap(act('play',rain.id));await page.waitForFunction(()=>window.nfTestAudio.some(a=>!a.paused&&a.currentTime>.15&&a.readyState>=2),null,{timeout:15000});
  assert.equal(await nf.locator('.nf-playing-scene.nf-scene-rain-window').count(),1);
  assert.equal(await nf.locator('.nf-playing-scene .nf-motion').count(),0,'No motion layer');assert.equal(await nf.locator('.nf-playing-scene img').evaluate(el=>getComputedStyle(el).animationName),'none');
  // New track from explicit gesture; no duplicate stream for a duplicate layer.
  await nf.locator('[data-nf-search]').fill('');await tap(nf.locator('[data-filter=all]'));
  await tap(act('layer','hearth'));await page.waitForFunction(()=>window.nfTestAudio.filter(a=>!a.paused&&a.currentTime>.1).length===2,null,{timeout:15000});
  const count=await page.evaluate(()=>window.nfTestAudio.length);await tap(act('layer','hearth'));assert.equal(await page.evaluate(()=>window.nfTestAudio.length),count);
  const timer=nf.locator('[data-nf-timer=sound]');
  if(!await nf.locator('.nf-timer-details').evaluate(e=>e.open))await tap(nf.locator('.nf-timer-details>summary'));await timer.locator('[name=timerMode]').selectOption('custom');await timer.locator('[name=minutes]').fill('1');await tap(timer.getByRole('button',{name:'Apply timer'}));
  assert.match(await timer.locator('[data-nf-deadline]').innerText(),/Stops at/);
  await tap(act('toggle-play'));await page.waitForFunction(()=>window.nfTestAudio.every(a=>a.paused));await tap(act('toggle-play'));await page.waitForFunction(()=>window.nfTestAudio.filter(a=>!a.paused).length===2);
  await tap(act('dark'));assert.ok(await page.locator('.nf-black').isVisible());assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),2);await page.keyboard.press('Escape');assert.ok(!await page.locator('.nf-black').isVisible());
  await nf.locator('[data-nf-save-mix] input').fill('Rain and fire');const mixForm=nf.locator('[data-nf-save-mix]');assert.deepEqual(await mixForm.locator('.shared-write-tools button:visible').evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label'))),['Pen','Dictate','Type']);await tap(mixForm.getByRole('button',{name:'Save mix',exact:true}));await nf.getByText('Rain and fire',{exact:true}).waitFor();
  // Bedtime never mixes a story and sound, and chooses presets independently.
  await tap(act('stop'));
  await tap(act('play',rain.id));await page.waitForFunction(()=>window.nfTestAudio.some(a=>!a.paused&&a.currentTime>.1));
  await tap(act('routine-save'));await tab('stories');
  const chosenStory=nightfallStories.find(a=>a.ready);
  await tap(act('play',chosenStory.id));await page.waitForFunction(id=>window.nfTestAudio.some(m=>m.src.includes('/'+id+'-')&&!m.paused&&m.currentTime>.1),chosenStory.id);
  assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),1);assert.ok(await page.evaluate(()=>window.nfTestAudio.filter(a=>a.src.includes('rain-window')).every(a=>a.paused)));
  await tap(act('routine-save'));await tab('sounds');assert.equal(await act('layer','hearth').isVisible(),false);
  await tap(act('play',rain.id));await page.waitForFunction(()=>window.nfTestAudio.some(a=>!a.paused&&a.src.includes('rain-window')));
  assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),1);await tap(act('stop'));
  await tab('tonight');assert.equal(await nf.getByText('Back to sleep',{exact:true}).count(),0);
  await tap(nf.locator('.nf-bedtime-settings>summary'));
  await nf.locator('[data-nf-bedtime-id=story]').selectOption(chosenStory.id);await nf.locator('[data-nf-bedtime-id=sound]').selectOption(rain.id);
  await nf.locator('[data-nf-bedtime-display=story]').selectOption('dark');await nf.locator('[data-nf-bedtime-display=sound]').selectOption('scene');
  const bedtimeStoryTimer=nf.locator('[data-nf-bedtime-timer=story]'),bedtimeSoundTimer=nf.locator('[data-nf-bedtime-timer=sound]');
  await bedtimeStoryTimer.locator('[name=timerMode]').selectOption('end');await tap(bedtimeStoryTimer.getByRole('button',{name:'Save timer'}));
  await bedtimeSoundTimer.locator('[name=timerMode]').selectOption('30');await bedtimeSoundTimer.locator('[name=fade]').selectOption('30');await tap(bedtimeSoundTimer.getByRole('button',{name:'Save timer'}));
  await tap(nf.locator('[data-nf-action=bedtime-start][data-kind=story]'));await page.locator('.nf-black:not(.nf-full-scene)').waitFor();await page.waitForFunction(id=>window.nfTestAudio.some(a=>!a.paused&&a.src.includes('/'+id+'-')),chosenStory.id);assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),1);await page.keyboard.press('Escape');
  // Story offers an animated full-screen scene or dark screen; preserve its original poster.
  // Switching the display must not restart audio or add an audio source.
  await page.emulateMedia({reducedMotion:'no-preference'});await tap(act('scene'));await page.locator('.nf-full-scene').waitFor();
  const storyArt=page.locator('.nf-full-scene .nf-full-cover img');await storyArt.waitFor();assert.equal(await storyArt.getAttribute('src'),chosenStory.cover);assert.equal(await storyArt.evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),1);
  await page.keyboard.press('Escape');await page.emulateMedia({reducedMotion:'reduce'});await tap(act('dark'));await page.locator('.nf-black:not(.nf-full-scene)').waitFor();await page.keyboard.press('Escape');await tap(act('stop'));
  await tap(nf.locator('[data-nf-action=bedtime-start][data-kind=sound]'));await page.locator('.nf-full-scene.nf-scene-rain-window').waitFor();assert.equal(await page.locator('.nf-full-scene .nf-full-cover .nf-motion,.nf-full-scene .nf-full-cover svg').count(),0);assert.equal(await page.locator('.nf-full-scene').getByRole('button',{name:'Reveal playback controls'}).count(),1);assert.equal(await page.locator('.nf-full-scene .nf-full-cover img').getAttribute('src'),rain.cover);await page.waitForFunction(()=>window.nfTestAudio.some(a=>!a.paused&&a.src.includes('rain-window')));assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),1);await page.keyboard.press('Escape');
  const geometry=await nf.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,buttons:[...el.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().height).map(b=>b.getBoundingClientRect().height)}));
  assert.ok(geometry.scroll<=geometry.width+2,'No horizontal overflow '+JSON.stringify(geometry));assert.ok(geometry.buttons.every(h=>h>=43),'Comfortable touch targets');
  if(name==='small-phone'||name==='desktop')await page.screenshot({path:'/tmp/nightfall-bedtime-'+name+'.png',fullPage:true});
  await tap(page.locator('.section-tabs [data-section=calendar]'));await page.locator('.nf-mini').waitFor();assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),1);await tap(page.locator('.nf-mini [data-nf-action=stop]'));await page.waitForFunction(()=>window.nfTestAudio.every(a=>a.paused));
  // Start bedtime straight from Close the Day. Save review, close book, play only the chosen source.
  await tap(page.locator('.bookmark-today'));await tap(page.locator('[data-action=close-day-ritual]'));const bedtime=page.locator('.ritual-nightfall-entry');
  await bedtime.locator('[data-nf-action=bedtime-start][data-kind=sound]').waitFor();assert.match(await bedtime.innerText(),/30 min · 30s fade/);
  assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),0);
  await tap(bedtime.locator('[data-nf-action=bedtime-start][data-kind=sound]'));await page.locator('.nf-full-scene.nf-scene-rain-window').waitFor({timeout:20000});await page.waitForFunction(()=>window.nfTestAudio.some(a=>!a.paused&&a.src.includes('rain-window')));assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),1);
  assert.ok(!await bedtime.isVisible());await page.keyboard.press('Escape');await page.locator('.nf-mini [data-nf-action=stop]').click();await page.waitForFunction(()=>window.nfTestAudio.every(a=>a.paused));
  await tap(page.locator('[data-action=open]').first());await tap(page.locator('.section-tabs [data-section=calendar]'));await tap(page.locator('.bookmark-today'));await tap(page.locator('[data-action=close-day-ritual]'));await bedtime.locator('[data-nf-action=bedtime-start][data-kind=story]').waitFor();await tap(bedtime.locator('[data-action=open-nightfall]'));await nf.locator('.nf-nav').waitFor();
  // Opt-in local history and privacy; no notebook sync by default.
  await tab('tonight');await tap(nf.locator('.nf-settings>summary'));const history=nf.locator('[data-nf-pref=historyEnabled]');assert.equal(await history.isChecked(),false);await history.check();assert.equal(await nf.locator('[data-nf-pref=syncEnabled]').isChecked(),false);
  await tab('sounds');await nf.locator('[data-nf-search]').fill('rain on the window');await tap(act('play',rain.id));await page.waitForFunction(()=>window.nfTestAudio.some(a=>!a.paused&&a.currentTime>.1));await tap(act('stop'));assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1-nightfall-v1')).history.some(x=>x.id==='rain-window')));
  if(name==='desktop'){
   // Every sound retains its original image and no motion with motion allowed.
   await page.emulateMedia({reducedMotion:'no-preference'});await nf.locator('[data-nf-search]').fill('');
   for(const a of nightfallSounds.filter(a=>a.ready)){
    await tap(act('play',a.id));const scene=nf.locator('.nf-playing-scene'),cover=scene.locator('img');
    await cover.scrollIntoViewIfNeeded();await cover.evaluate(el=>el.decode());
    assert.equal(await cover.getAttribute('src'),a.cover);assert.equal(await cover.evaluate(el=>getComputedStyle(el).animationName),'none');assert.equal(await scene.locator('.nf-motion,svg').count(),0);await tap(act('stop'));
   }
   await page.emulateMedia({reducedMotion:'reduce'});
   await nf.locator('[data-nf-search]').fill('rain on the window');
  }
  if(offlineTest){
   await tap(act('download',rain.id));await nf.getByText('✓ Downloaded',{exact:true}).waitFor({timeout:30000});
   await context.setOffline(true);await tap(act('play',rain.id));await page.waitForFunction(()=>window.nfTestAudio.some(a=>!a.paused&&a.currentTime>.15),null,{timeout:15000});
   await tap(act('stop'));await context.setOffline(false);await tap(act('remove-download',rain.id));await act('download',rain.id).waitFor();
  }
  await page.reload();await tap(page.locator('[data-action=open]').first());await tap(page.locator('.section-tabs [data-section=goals]'));await page.locator('#planner-search').fill('sleep');await tap(page.locator('[data-library-open=nightfall]').first());await nf.locator('.nf-nav').waitFor();
  assert.ok(!await nf.locator('[data-nf-action=bedtime-start][data-kind=story]').isDisabled());assert.ok(!await nf.locator('[data-nf-action=bedtime-start][data-kind=sound]').isDisabled());assert.equal(await page.evaluate(()=>window.nfTestAudio.length),0);assert.deepEqual(errors,[]);
  if(name==='desktop'){
   await tab('sounds');await nf.locator('[data-nf-search]').fill('rain on the window');await tap(act('play',rain.id));await page.waitForFunction(()=>window.nfTestAudio.some(a=>!a.paused));
   const other=await context.newPage();await other.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());await other.goto(base);await other.locator('[data-action=open]').first().click();await other.locator('.section-tabs [data-section=goals]').click();await other.locator('#planner-search').fill('sleep');await other.locator('[data-library-open=nightfall]').first().click();const otherNf=other.locator('[data-nightfall]');await otherNf.locator('.nf-nav [data-tab=sounds]').click();await otherNf.locator('[data-nf-action=play][data-id=hearth]').click();
   await page.waitForFunction(()=>window.nfTestAudio.every(a=>a.paused&&(!a.getAttribute('src')||a.src==='')));
   await otherNf.locator('[data-nf-action=stop]').click();await other.close();
  }
  if(name==='small-phone'||name==='desktop'){
   const fresh=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'}),first=await fresh.newPage();
   const requested=[];first.on('request',r=>requested.push(r.url()));
   await first.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   await first.addInitScript(()=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');const NativeAudio=window.Audio;window.nfTestAudio=[];window.Audio=class extends NativeAudio{constructor(...a){super(...a);window.nfTestAudio.push(this);}};localStorage.setItem('unbound-days-v1-nightfall-v1',JSON.stringify({bedtime:{story:{id:'bookshop',timer:{mode:'end'},display:'dark',master:.6,gain:.8},sound:{id:'rain-window',timer:{mode:'seconds',fade:30},display:'scene',master:.5,gain:.35}}}));});
   await first.goto(base);assert.ok(!requested.some(u=>u.includes('/nightfall.js')));await first.locator('[data-action=open]').first().click();await first.locator('.bookmark-today').click();
   await first.locator('[data-action=close-day-ritual]').click();const chooser=first.locator('[data-nightfall-bedtime]');await chooser.locator('[data-kind=story]').waitFor();
   assert.match(await chooser.innerText(),/Bookshop After Dark/);assert.match(await chooser.innerText(),/30 sec · 30s fade/);assert.equal(await first.evaluate(()=>window.nfTestAudio.length),0);
   await chooser.locator('[data-kind=story]').click();await first.locator('.nf-black:not(.nf-full-scene)').waitFor();await first.waitForFunction(()=>window.nfTestAudio.some(a=>a.src.includes('bookshop')&&!a.paused));
   await first.keyboard.press('Escape');await first.locator('.nf-mini [data-nf-action=stop]').click();
   if(name==='small-phone'&&!offlineTest){
    await first.locator('[data-action=open]').first().click();await first.locator('.bookmark-today').click();await first.locator('[data-action=close-day-ritual]').click();
    await first.locator('[data-nightfall-bedtime] [data-kind=sound]').click();await first.locator('.nf-full-scene.nf-scene-rain-window').waitFor();await first.waitForFunction(()=>window.nfTestAudio.some(a=>!a.paused&&a.src.includes('rain-window')));
    await first.waitForFunction(()=>window.nfTestAudio.every(a=>a.paused),null,{timeout:40000});
    await first.locator('.nf-black:not(.nf-full-scene) [data-nf-ended]').waitFor();await first.keyboard.press('Escape');
   }
   await fresh.close();
  }
  console.log(name+': actual sound playback, sound-only layers, exclusive playback, timers, screen choices, saved bedtime, persistence, direct Close Day, optional history'+(offlineTest?', actual offline media':'')+' passed');
 }finally{await browser.close();}
}

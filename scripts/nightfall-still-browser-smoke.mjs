// Static scenes except the one native-video Rain on the Window pilot.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {nightfallSounds,nightfallStories} from '../nightfall-catalogue.js';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [layout,width,height] of [['desktop',1366,900],['ipad',834,1194],['ipad-landscape',1194,834],['phone',390,844],['phone-landscape',844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference',serviceWorkers:'block',hasTouch:width<1000}),page=await ctx.newPage();
  const external=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin===new URL(base).origin)return r.continue();external.push(r.request().url());return r.abort();});
  await page.addInitScript(()=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');const NativeAudio=window.Audio;window.nfTestAudio=[];window.Audio=class extends NativeAudio{constructor(...a){super(...a);window.nfTestAudio.push(this);}};});
  await page.goto(base);await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('sleep');await page.locator('[data-library-open=nightfall]').click();
  const nf=page.locator('[data-nightfall]');await nf.locator('.nf-nav').waitFor();
  const getAct=a=>nf.locator('[data-nf-action="'+a+'"]');
  const settings=nf.locator('.nf-bedtime-settings');await settings.locator('summary').click();
  for(const kind of ['story','sound']){
   const select=nf.locator('[data-nf-bedtime-display='+kind+']');assert.deepEqual(await select.locator('option').allTextContents(),[kind==='sound'&&(await nf.locator('[data-nf-bedtime-id=sound]').inputValue())==='rain-window'?'Animated scene':'Full-screen picture','Dark screen']);
   await select.selectOption('scene');
  }
  const catalogue=[...nightfallStories.map(a=>({...a,kind:'story'})),...nightfallSounds.map(a=>({...a,kind:'sound'}))];
  for(const item of catalogue){
   if(layout!=='desktop'&&!['midnight-express','heather-hills','winter-sanctuary','night-train','rain-window','hearth','moonlit-ocean'].includes(item.id))continue;
   if(!await settings.evaluate(el=>el.open))await settings.locator('summary').click();
   await nf.locator('[data-nf-bedtime-id='+item.kind+']').selectOption(item.id);
   console.log(layout+' checking '+item.id);await nf.locator('[data-nf-action=bedtime-start][data-kind='+item.kind+']').click();
   const screen=page.locator('.nf-full-scene'),art=screen.locator('.nf-full-cover img');
   await screen.waitFor();await page.waitForFunction(()=>{const el=document.querySelector('.nf-full-scene .nf-full-cover img');return el?.complete&&el.naturalWidth>0;},null,{timeout:15000});await art.evaluate(el=>el.decode());
   assert.equal(await art.getAttribute('src'),item.cover);
   assert.equal(await screen.locator('.nf-full-cover .nf-motion,.nf-full-cover .nf-cine-moving,.nf-full-cover [data-nf-motion],.nf-full-cover svg').count(),0);
   assert.equal(await screen.locator('.nf-full-cover').evaluate(el=>el.getAnimations({subtree:true}).length),0);
   if(item.id==='rain-window'){
    const video=screen.locator('video.nf-rain-video');
    const reveal=screen.getByRole('button',{name:'Reveal playback controls'});
    assert.equal(await reveal.count(),1);
    const openWidth=(await reveal.boundingBox()).width;assert.ok(openWidth>100);
    await reveal.locator('.nf-reveal-label').waitFor();

    await page.waitForFunction(()=>{const v=document.querySelector('.nf-rain-video');return v?.classList.contains('nf-video-ready')&&v.currentTime>0.15;},null,{timeout:20000});
    assert.deepEqual(await video.evaluate(v=>({muted:v.muted,loop:v.loop,inline:v.playsInline,width:v.videoWidth,height:v.videoHeight,duration:v.duration})),{muted:true,loop:true,inline:true,width:768,height:768,duration:12});
    assert.deepEqual(await video.evaluate(v=>{const r=v.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,fit:getComputedStyle(v).objectFit};}),{x:0,y:0,width,height,fit:'cover'});
    assert.equal(await art.evaluate(el=>getComputedStyle(el).objectFit),'cover');

    // Seek close to the seam and verify the decoder loops without stopping.
    await video.evaluate(v=>{v.currentTime=11.75;});
    await page.waitForFunction(()=>{const v=document.querySelector('.nf-rain-video');return v&&v.currentTime>0.1&&v.currentTime<2&&!v.paused;},null,{timeout:4000});
    await page.waitForFunction(()=>{const el=document.querySelector('.nf-reveal-quiet');return el&&el.getBoundingClientRect().width<=47&&Number(getComputedStyle(el.querySelector('.nf-reveal-label')).opacity)===0;},null,{timeout:6000});
    const quietBox=await reveal.boundingBox();assert.ok(quietBox.width>=44&&quietBox.height>=44&&quietBox.x+quietBox.width<=width&&quietBox.y+quietBox.height<=height);
    const active=await page.evaluate(()=>window.nfTestAudio.some(a=>!a.paused&&a.src.includes('rain-window-')));assert.ok(active);

   }else assert.equal(await screen.locator('video').count(),0);
   const box=await screen.boundingBox();assert.equal(box.width,width);assert.equal(box.height,height);
   await page.waitForFunction(id=>window.nfTestAudio.some(a=>!a.paused&&a.src.includes('/'+id+'-')),item.id);
   assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),1);
   if(item.id==='rain-window')await screen.getByRole('button',{name:'Reveal playback controls'}).click();else await page.keyboard.press('Escape');assert.equal(await page.locator('.nf-rain-video').count(),0);await getAct('stop').click();await page.waitForFunction(()=>window.nfTestAudio.every(a=>a.paused));
  }
  if(!await settings.evaluate(el=>el.open))await settings.locator('summary').click();
  await nf.locator('[data-nf-bedtime-display=sound]').selectOption('dark');await nf.locator('[data-nf-action=bedtime-start][data-kind=sound]').click();
  const dark=page.locator('.nf-black:not(.nf-full-scene)');await dark.waitFor();assert.equal(await dark.locator('img,svg,.nf-motion').count(),0);assert.equal(await dark.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(0, 0, 0)');
  await page.keyboard.press('Escape');assert.equal(await page.locator('.nf-rain-video').count(),0);await getAct('stop').click();assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  await ctx.close();console.log(layout+': full-screen pictures, native rain loop, exclusive audio and dark screen passed.');
 }
 // Dedicated failure/reduced-motion and cache tests. A failed video must never
 // interrupt the sleep sound or obscure its original poster.
 for(const scenario of ['unavailable','reduced-motion','cached']){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:scenario==='reduced-motion'?'reduce':'no-preference',serviceWorkers:scenario==='cached'?'allow':'block'}),page=await ctx.newPage();
  let requests=0;const clip='assets/nightfall/video/rain-window-loop-v1.mp4';
  await ctx.route('**/*',r=>{
   if(new URL(r.request().url()).origin!==new URL(base).origin)return r.abort();
   if(r.request().url().includes(clip)){requests++;if(scenario==='unavailable')return r.abort();}
   return r.continue();
  });
  await page.addInitScript(()=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');const A=window.Audio;window.nfTestAudio=[];window.Audio=class extends A{constructor(...a){super(...a);window.nfTestAudio.push(this)}};});
  await page.goto(base);
  if(scenario==='cached'){
   await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
   if(!await page.evaluate(()=>!!navigator.serviceWorker.controller))await page.reload();
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  }
  await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('sleep');await page.locator('[data-library-open=nightfall]').click();
  const nf=page.locator('[data-nightfall]');await nf.locator('.nf-nav').waitFor();
  assert.equal(requests,0);
  await nf.locator('.nf-bedtime-settings summary').click();
  await nf.locator('[data-nf-bedtime-id=sound]').selectOption('rain-window');
  await nf.locator('[data-nf-bedtime-display=sound]').selectOption('scene');
  await nf.locator('[data-nf-action=bedtime-start][data-kind=sound]').click();
  await page.waitForFunction(()=>window.nfTestAudio.some(a=>!a.paused&&a.src.includes('rain-window-')));
  if(scenario==='cached'){
   await page.waitForFunction(()=>document.querySelector('.nf-rain-video')?.classList.contains('nf-video-ready'));
   const saved=await page.evaluate(async clip=>{const r=await (await caches.open('ringbound-nightfall-art-v1')).match(new URL(clip,location.href).href);return r?(await r.blob()).size:0;},clip);
   assert.equal(saved,1689136);
   await page.keyboard.press('Escape');await ctx.setOffline(true);
   await nf.locator('[data-nf-action=scene]').click();
   await page.waitForFunction(()=>{const v=document.querySelector('.nf-rain-video');return v?.classList.contains('nf-video-ready')&&v.currentTime>.1;});
   await ctx.setOffline(false);
  }else{
   await page.waitForFunction(()=>!document.querySelector('.nf-rain-video'));
   assert.equal(await page.locator('.nf-full-cover img').count(),1);
   if(scenario==='reduced-motion')assert.equal(requests,0);
  }
  await page.keyboard.press('Escape');await nf.locator('[data-nf-action=stop]').click();await ctx.close();
  console.log('Rain pilot '+scenario+' passed.');
 }
}finally{await browser.close();}

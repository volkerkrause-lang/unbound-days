// Static screen regression after retiring the experimental moving overlays.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {nightfallSounds,nightfallStories} from '../nightfall-catalogue.js';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4411/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [layout,width,height] of [['desktop',1366,900],['ipad',834,1194],['phone',390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference',serviceWorkers:'block',hasTouch:width<1000}),page=await ctx.newPage();
  const external=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin===new URL(base).origin)return r.continue();external.push(r.request().url());return r.abort();});
  await page.addInitScript(()=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');const NativeAudio=window.Audio;window.nfTestAudio=[];window.Audio=class extends NativeAudio{constructor(...a){super(...a);window.nfTestAudio.push(this);}};});
  await page.goto(base);await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('sleep');await page.locator('[data-library-open=nightfall]').click();
  const nf=page.locator('[data-nightfall]');await nf.locator('.nf-nav').waitFor();
  const getAct=a=>nf.locator('[data-nf-action="'+a+'"]');
  const settings=nf.locator('.nf-bedtime-settings');await settings.locator('summary').click();
  for(const kind of ['story','sound']){
   const select=nf.locator('[data-nf-bedtime-display='+kind+']');assert.deepEqual(await select.locator('option').allTextContents(),['Full-screen picture','Dark screen']);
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
   assert.equal(await screen.locator('.nf-motion,.nf-cine-moving,[data-nf-motion],svg').count(),0);
   assert.equal(await screen.evaluate(el=>el.getAnimations({subtree:true}).length),0);
   const box=await screen.boundingBox();assert.equal(box.width,width);assert.equal(box.height,height);
   await page.waitForFunction(id=>window.nfTestAudio.some(a=>!a.paused&&a.src.includes('/'+id+'-')),item.id);
   assert.equal(await page.evaluate(()=>window.nfTestAudio.filter(a=>!a.paused).length),1);
   await page.keyboard.press('Escape');await getAct('stop').click();await page.waitForFunction(()=>window.nfTestAudio.every(a=>a.paused));
  }
  if(!await settings.evaluate(el=>el.open))await settings.locator('summary').click();
  await nf.locator('[data-nf-bedtime-display=sound]').selectOption('dark');await nf.locator('[data-nf-action=bedtime-start][data-kind=sound]').click();
  const dark=page.locator('.nf-black:not(.nf-full-scene)');await dark.waitFor();assert.equal(await dark.locator('img,svg,.nf-motion').count(),0);assert.equal(await dark.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(0, 0, 0)');
  await page.keyboard.press('Escape');await getAct('stop').click();assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  await ctx.close();console.log(layout+': original full-screen pictures, no animation, exclusive audio and dark screen passed.');
 }
}finally{await browser.close();}

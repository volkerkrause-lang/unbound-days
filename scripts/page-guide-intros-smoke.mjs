import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {PLANNING_GUIDE_CUES,NOTES_GUIDE_CUES,PLANNING_GUIDE_AUDIO,NOTES_GUIDE_AUDIO} from '../feature-help.js';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
try{
 for(const [width,height] of [[320,720],[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce',serviceWorkers:'allow'}),errors=[];
  page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   window.recordings=[];const NativeAudio=window.Audio;window.Audio=function(...args){const a=new NativeAudio(...args);window.recordings.push(a);return a;};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[{id:'real-note',title:'My existing idea',idea:true,date:'2026-12-28'}],habits:[],entries:{'note:real-note':'Private original thought'},settings:{cover:0,favorites:[]},ink:{},trash:[],bookmarks:[]}));
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').click();
  await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  for(const [kind,section,cues,asset] of [['planning','goals',PLANNING_GUIDE_CUES,PLANNING_GUIDE_AUDIO],['notes','launchpad',NOTES_GUIDE_CUES,NOTES_GUIDE_AUDIO]]){
   await page.locator('.section-tabs [data-section='+section+']').click();
   const sheet=page.locator('[data-'+kind+'-guide-sheet]'),guide=sheet.locator('[data-feature-help='+kind+'-guide]'),demo=sheet.locator('[data-'+kind+'-demo]'),stop=sheet.locator('.ritual-header-stop');
   await guide.waitFor();assert.ok(await guide.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.width>=100}));
   const snapshot=await page.evaluate(()=>localStorage.getItem('unbound-days-v1'));
   const original=kind==='planning'?await sheet.locator('.library-tile').count():await sheet.locator('.launchpad-layout').innerText();
   const url=new URL('assets/narration/'+new URL(asset).pathname.split('/').at(-1)+new URL(asset).search,base).href;
   assert.equal(await page.evaluate(u=>caches.match(u).then(v=>!!v),url),false,'on-demand audio');
   await guide.click();await demo.waitFor();await page.waitForFunction(()=>window.recordings.at(-1)?.currentTime>.08);
   assert.ok(!await guide.isVisible());assert.equal(await page.evaluate(()=>window.recordings.at(-1).src),url);
   await page.waitForFunction(u=>caches.match(u).then(v=>!!v),url);
   await page.evaluate(()=>window.recordings.at(-1).playbackRate=.25);
   if(kind==='notes'){assert.ok(await sheet.locator('.launchpad-layout').evaluate(el=>el.inert&&el.hidden));assert.doesNotMatch(await demo.innerText(),/My existing idea|Private original thought/);}
   for(const cue of cues){
    await page.evaluate(t=>{window.recordings.at(-1).currentTime=t+.02},cue.at);
    await page.waitForFunction(k=>document.querySelector('.ritual-help-open .ritual-guide-current')?.dataset.ritualGuideTarget===k,cue.target);
    await page.waitForFunction(()=>{const marker=document.querySelector('.ritual-help-open .ritual-guide-pointer')?.getBoundingClientRect(),head=document.querySelector('.ritual-help-open .todo-guide-heading')?.getBoundingClientRect();return marker&&head&&marker.bottom>Math.max(0,head.bottom)&&marker.top<innerHeight},null,{timeout:3500});
    assert.ok(await stop.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}),'Stop visible '+kind+' '+cue.target);
    if(width===320||width===1440)await page.screenshot({path:'/tmp/rb444-'+kind+'-'+width+'-'+cue.target+'.png'});
   }
   await stop.click();await demo.waitFor({state:'detached'});assert.ok(await guide.isVisible());
   assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-days-v1')),snapshot);
   if(kind==='planning')assert.equal(await sheet.locator('.library-tile').count(),original);else {assert.ok(await sheet.locator('.launchpad-layout').evaluate(el=>!el.inert&&!el.hidden));assert.equal(await sheet.locator('.launchpad-layout').innerText(),original);}
   await guide.click();await demo.waitFor();await page.evaluate(()=>{const a=window.recordings.at(-1);a.currentTime=a.duration-.1;});await demo.waitFor({state:'detached'});
   await page.context().setOffline(true);const range=await page.evaluate(async u=>{const r=await fetch(u,{headers:{Range:'bytes=0-15'}});return {status:r.status,size:(await r.arrayBuffer()).byteLength};},url);assert.deepEqual(range,{status:206,size:16});await page.context().setOffline(false);
  }
  assert.deepEqual(errors,[]);console.log(width+'x'+height+': Planning Tools and Notes & Ideas real audio, pointer cues and offline playback; no data changes.');await page.close();
 }
}finally{await browser.close();}

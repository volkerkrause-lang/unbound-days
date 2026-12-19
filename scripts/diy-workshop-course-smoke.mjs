// Verify the real Planning Tools entry point using an isolated guest notebook.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {plumbingLessons} from '../diy-workshop-plumbing.js';
import {serviceLessons} from '../diy-workshop-services.js';
import {fixingLessons} from '../diy-workshop-fixings.js';
import {patchLesson,finishLessons,switchesLesson} from '../diy-workshop-finishes.js';
const lessons=[...plumbingLessons,...serviceLessons,...fixingLessons,patchLesson,...finishLessons,switchesLesson];
const site=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({...proxy?{proxy:{server:proxy}}:{},executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
 const p=await context.newPage(),errors=[];p.setDefaultTimeout(10000);
 await p.route('**/*',route=>new URL(route.request().url()).origin===new URL(site).origin?route.continue():route.abort());
 p.on('pageerror',e=>errors.push(e.message));
 const nav=async()=>{
  const cover=p.locator('[data-action=open]'),planning=p.locator('.section-tabs [data-section=goals]');
  await cover.or(planning).first().waitFor();
  if(await cover.isVisible())await cover.click();
  await planning.click();await p.locator('[data-planner-choice=forms]').click();
  await p.locator('.planner-category-card[data-planner-category=skills]').click();await p.locator('[data-planner-choice=diy]').click();
 };
 await p.addInitScript(()=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(localStorage.getItem('unbound-days-v1'))return;const entries=Object.fromEntries(['read','practice-0','practice-1','quiz'].map(k=>['diy-workshop:measure:'+k,'yes']));localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{...entries,'diy-unrelated-test':'keep me'},settings:{cover:0,favorites:[],selectedCalendars:[],ink:'#313a41'},ink:{},trash:[],bookmarks:[]}));});
 await p.goto(site,{waitUntil:'domcontentloaded'});await nav();
 assert.equal(await p.locator('.diy-index-chapter').count(),15);
 assert.ok(await p.getByText('True Measure earned',{exact:true}).isVisible());
 for(const ch of lessons){
  await p.locator('.diy-index-chapter[data-diy-open="'+ch.id+'"]').click();
  assert.ok(await p.getByRole('heading',{name:ch.title,exact:true}).isVisible());
  assert.ok(await p.locator('.diy-mechanism svg').isVisible());
  assert.equal(await p.locator('.diy-video').getAttribute('href'),ch.video.url);
  await p.locator('[data-diy-section=guide]').click();
  assert.equal(await p.locator('.diy-steps li:visible').count(),ch.steps.length);
  await p.locator('.diy-troubleshooting summary').first().click();
  assert.ok(await p.locator('.diy-troubleshooting details[open] p').first().isVisible());
  await p.locator('[data-diy-section=quiz]').click();
  assert.equal(await p.locator('.diy-question:visible').count(),ch.quiz.length);
  const wrong=(ch.quiz[0].correct+1)%3;
  await p.locator('[data-diy-question="0"][data-diy-answer="'+wrong+'"]').click();
  assert.match(await p.locator('[data-diy-feedback="0"]').innerText(),/Not quite/);
  if(ch.id==='dripping-tap'){
   await p.locator('[data-diy-mark=read]').click();
   await p.locator('[data-diy-mark=read][aria-pressed=true]').waitFor();
   await p.locator('[data-diy-mark=guide]').click();
   await p.locator('[data-diy-mark=guide][aria-pressed=true]').waitFor();
   await p.locator('[data-diy-section=practice]').click();
   for(const mark of ['practice-0','practice-1']){
    await p.locator('[data-diy-mark="'+mark+'"]').click();
    await p.locator('[data-diy-mark="'+mark+'"][aria-pressed=true]').waitFor();
   }
   for(const [i,q] of ch.quiz.entries()){
    await p.locator('[data-diy-question="'+i+'"][data-diy-answer="'+q.correct+'"]').click();
    await p.locator('[data-diy-feedback="'+i+'"]').getByText(/Correct\./).waitFor();
   }
   await p.getByText(ch.medal+' medal earned',{exact:true}).waitFor();
  }
  await p.getByRole('button',{name:'Back to contents',exact:true}).click();
 }
 await p.reload({waitUntil:'domcontentloaded'});await nav();
 assert.ok(await p.getByText('True Measure earned',{exact:true}).isVisible());
 const ch=lessons.find(x=>x.id==='dripping-tap');
 await p.locator('.diy-index-chapter[data-diy-open="dripping-tap"]').click();
 await p.getByText(ch.medal+' medal earned',{exact:true}).waitFor();
 for(const [w,h] of [[375,780],[430,880],[820,1180],[1180,820],[1366,900]]){
  await p.setViewportSize({width:w,height:h});
  assert.ok(await p.locator('.diy-workshop').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 }
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['diy-unrelated-test']),'keep me');
 assert.deepEqual(errors,[]);
 console.log('15 chapters: twelve diagrams, videos, troubleshooting and quiz paths; new and legacy medals survive reload; phone/tablet/desktop layout checked.');
}finally{await browser.close();}

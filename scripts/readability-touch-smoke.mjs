// Synthetic guest only. Sample normal flat-paper text and compact controls;
// this is a targeted regression test, not a complete WCAG conformance audit.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const fixture={version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]};
try{
 for(const [w,h] of [[320,720],[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<1200,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(f=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(f));},fixture);
  await page.goto(url);await page.locator('[data-action=open]').waitFor();await page.locator('#account-open').waitFor();
  const reflow=async ()=>assert.ok(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.book,.page-content,.modal-body,.app-bar,.planner-library,.todo-view,.task-entry-panel')].filter(e=>e.clientWidth).every(e=>e.scrollWidth<=e.clientWidth+2)),w+' horizontal reflow');
  const min=async selector=>{const rects=await page.locator(selector).evaluateAll(els=>els.filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible').map(e=>{const r=e.getBoundingClientRect();return [r.width,r.height]}));assert.ok(rects.length>0,selector);assert.ok(rects.every(([a,b])=>a>=23.9&&b>=23.9),selector+JSON.stringify(rects));};
  const contrast=async selector=>{const ratios=await page.locator(selector).evaluateAll(els=>{
   const rgba=s=>s.match(/[\d.]+/g)?.map(Number);
   const luminance=c=>c.slice(0,3).map(x=>x/255).reduce((sum,x,i)=>sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4),0);
   return els.filter(e=>e.getClientRects().length).map(e=>{const c=rgba(getComputedStyle(e).color);let bg=null;for(let a=e;a;a=a.parentElement){const s=getComputedStyle(a);if(s.backgroundImage!=='none')return null;const x=rgba(s.backgroundColor);if(x&&(x.length===3||x[3]===1)){bg=x;break;}if(x?.[3]>0)return null;}if(!bg||!c||c[3]<1)return null;const x=luminance(c),y=luminance(bg);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}).filter(x=>x!==null);
  });assert.ok(ratios.length>0,'sample flat backgrounds '+selector);assert.ok(ratios.every(x=>x>=4.5),selector+JSON.stringify(ratios));};
  await reflow();
  if(w<600){await min('.app-bar .brand,.app-bar .home-button');const a=await page.locator('.app-bar .brand').boundingBox(),b=await page.locator('.app-bar .home-button').boundingBox();assert.ok(a.y+a.height<=b.y+.5,'Home no longer overlaps the brand');}
  await page.locator('[data-action=open]').click();
  await reflow();await page.locator('[data-action=toggle-day-agenda][aria-expanded=false]').click();await min('.day-spread .day-task-collapse,.day-agenda-mode button,#year-select');
  await page.locator('[data-action=toggle-day-priorities][aria-expanded=false]').click();await page.locator('[data-action=toggle-day-tasks][aria-expanded=false]').click();
  await contrast('.day-spread .empty-note,.day-spread .day-task-count,.priority-input>span:first-child');
  await page.locator('.section-tabs [data-section=tasks]').click();await reflow();await min('.todo-view .strip-next,.todo-view .task-mobile-actions-toggle');await contrast('.todo-view .empty-note');
  await page.locator('.section-tabs [data-section=goals]').click();await reflow();
  await page.locator('#account-open').click();await page.locator('#account-signup').click();await reflow();await min('#account-form [name=email],#account-form [name=password],#account-form button[type=submit]');
  assert.deepEqual(errors,[]);console.log(w+'x'+h+': reflow, Home/brand, minimum selected targets, sampled text contrast, signup controls passed');await page.close();
 }
}finally{await browser.close()}

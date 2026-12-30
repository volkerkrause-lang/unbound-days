// Populated, collapsed Ritual cards are a distinct geometry from empty cards.
// Use only synthetic guest records, Android-like mobile viewport and density.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height,mobile] of [[320,720,true],[360,800,true],[390,844,true],[412,915,true],[844,390,true],[834,1194,true],[1440,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2.625:1,reducedMotion:'reduce',serviceWorkers:'block',timezoneId:'Europe/London'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-30T09:00:00Z'));
  await page.addInitScript(()=>{const key='unbound-days-v1',day='2026-12-30';localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,tasks:[],events:[],habits:Array.from({length:10},(_,i)=>({id:'h'+i,title:'Synthetic ritual '+i,frequency:'daily',startDate:day,checks:[]})),notes:[],entries:{},ink:{},settings:{cover:0,favorites:[],ritualsCollapsed:true},trash:[],bookmarks:[]}));});
  await page.goto(url);await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();
  const check=async()=>{const m=await page.evaluate(()=>{
    const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};
    const buttons=['.day-add-ritual','.day-task-heading>.text-action','.day-add-reminder'].map(s=>{const e=document.querySelector(s);return{...rect(e),background:getComputedStyle(e).backgroundImage,card:getComputedStyle(e.closest('section')).backgroundColor};});
    const first=document.querySelector('.daily-rituals header.day-action-heading'),progress=first.querySelector('.ritual-insights-button'),count=first.querySelector('.ritual-count'),label=first.querySelector('strong');
    const bell=document.querySelector('.day-reminder-heading .day-heading-icon'),bellSvg=bell.querySelector('svg'),reminderHeading=bell.closest('h2'),reminderCount=document.querySelector('.day-reminder-heading .day-task-count');
    return{buttons,progress:rect(progress),count:rect(count),label:rect(label),header:rect(first),innerWidth,scrollWidth:document.documentElement.scrollWidth,reminderBorder:getComputedStyle(reminderHeading).borderBottomWidth,bell:rect(bell),bellSvg:rect(bellSvg),bellHidden:bell.getAttribute('aria-hidden'),reminderHeading:rect(reminderHeading),reminderCount:rect(reminderCount)};
   });
   assert.equal(new Set(m.buttons.map(v=>v.w+'x'+v.h)).size,1,JSON.stringify(m));
   assert.equal(new Set(m.buttons.map(v=>v.background)).size,3);assert.equal(new Set(m.buttons.map(v=>v.card)).size,1);
   assert.ok(Math.max(...m.buttons.map(x=>x.right))-Math.min(...m.buttons.map(x=>x.right))<=1,JSON.stringify(m));
   assert.ok(m.buttons.every(x=>x.x>=0&&x.right<=m.innerWidth+1),JSON.stringify(m));
   assert.ok(m.progress.w>=24&&m.progress.w<=30,JSON.stringify(m));
   assert.ok(Math.abs((m.progress.y+m.progress.h/2)-(m.count.y+m.count.h/2))<=1,JSON.stringify(m));
   assert.ok(m.progress.right<=m.buttons[0].x,JSON.stringify(m));
   assert.ok(m.scrollWidth<=m.innerWidth+1,JSON.stringify(m));assert.equal(m.reminderBorder,'0px');
   assert.ok(m.bell.w>=20&&m.bell.w<=22&&m.bell.h===m.bell.w&&m.bellSvg.w>=14,JSON.stringify(m));assert.equal(m.bellHidden,'true');
   assert.ok(m.bell.x>=m.reminderHeading.x&&m.bell.right<m.reminderHeading.right&&m.reminderHeading.right<=m.buttons[2].x+1,JSON.stringify(m));
   if(width>=360&&width<=600)assert.ok(Math.abs((m.label.y+m.label.h/2)-(m.progress.y+m.progress.h/2))<=2,JSON.stringify(m));
   console.log(width,height,'geometry:',m.buttons.map(x=>[x.w,x.h,x.right]),'progress',m.progress.w,'header',m.header.h);
  };
  assert.equal(await page.locator('.daily-rituals [data-action=toggle-rituals]').getAttribute('aria-expanded'),'true');await check();
  await page.locator('.daily-rituals [data-action=toggle-rituals]').click();await check();
  await page.locator('[data-action=toggle-day-reminders]').click();await check();await page.locator('[data-action=toggle-day-reminders]').click();await check();
  await page.locator('.ritual-insights-button').click();await page.locator('.ritual-progress-head').waitFor();await page.locator('.modal-footer [data-action=close-modal]').click();
  await page.locator('.daily-rituals [data-action=toggle-rituals]').click();await page.locator('.ritual-row').first().waitFor();await check();
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser.close()}

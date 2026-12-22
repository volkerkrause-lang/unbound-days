import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const p={id:'calendar-test',name:'Test aloe',showInCalendar:true,createdDate:'2020-01-01',profile:{waterDays:8,feedDays:28,mistDays:0},season:'spring/summer'};
const seed={version:1,events:[],tasks:[],notes:[],habits:[],entries:{sentinel:'keep me','verdant:plant:calendar-test':JSON.stringify(p),'verdant:plant:sample':JSON.stringify({...p,id:'sample',name:'Example only',sample:true}),'verdant:plant:disabled':JSON.stringify({...p,id:'disabled',name:'Disabled',showInCalendar:false})},settings:{cover:0,favorites:[],selectedCalendars:[]},ink:{},trash:[],bookmarks:[]};
try{
 for(const [width,height] of [[390,844],[834,1194],[1194,834],[1440,1024]].filter(([width])=>!process.env.VERDANT_VIEWPORT||width===Number(process.env.VERDANT_VIEWPORT))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.addInitScript(seed=>{const key='unbound-days-v1';localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},seed);
  await page.goto(origin);await page.locator('.cover-book').waitFor();await page.locator('.ribbon').click();
  const card=page.locator('.calendar-verdant-day');await card.waitFor();
  assert.match(await card.innerText(),/Test aloe/);assert.doesNotMatch(await card.innerText(),/Example only|Disabled/);
  assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  await card.locator('[data-verdant-care-action=snooze]').click();
  await page.waitForFunction(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['verdant:plant:calendar-test']).dueOverrides?.water);
  assert.equal(await card.locator('[data-verdant-kind=water]').count(),0);
  await card.locator('[data-verdant-kind=feed]').click();
  await page.waitForFunction(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['verdant:plant:calendar-test']).lastCare?.feed);
  const record=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.deepEqual(record.events,[]);assert.deepEqual(record.tasks,[]);assert.equal(record.entries.sentinel,'keep me');
  await page.locator('[data-view=week]:visible,[data-mobile-view=week]:visible').first().click();assert.ok(await page.locator('.calendar-verdant-chip').count()>0);
  await page.locator('[data-view=month]:visible,[data-mobile-view=month]:visible').first().click();assert.ok(await page.locator('.calendar-verdant-chip').count()>0);
  await page.locator('.calendar-verdant-chip').first().click();await card.waitFor();
  await page.reload();
  await page.locator('.ribbon').or(page.locator('.bookmark-today')).first().waitFor();
  const ribbon=page.locator('.ribbon');if(await ribbon.isVisible())await ribbon.click();
  const todayButton=page.locator('.bookmark-today');if(await todayButton.isVisible())await todayButton.click();
  await card.waitFor();
  assert.equal(await card.locator('[data-verdant-kind=water]').count(),0);
  assert.deepEqual(errors,[]);console.log(width+'px calendar projection, snooze, completion, week/month, persistence passed');await page.close();
 }
}finally{await browser.close()}

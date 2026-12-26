import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const p={id:'calendar-test',name:'Test aloe',showInCalendar:true,createdDate:'2020-01-01',profile:{waterDays:8,feedDays:28,mistDays:0},season:'spring/summer'};
const seed={version:1,events:[],tasks:[],notes:[],habits:[],entries:{sentinel:'keep me','verdant:plant:calendar-test':JSON.stringify(p),'verdant:plant:second':JSON.stringify({...p,id:'second',name:'Second plant',careSettings:{feed:{enabled:false}}}),'verdant:plant:sample':JSON.stringify({...p,id:'sample',name:'Example only',sample:true}),'verdant:plant:disabled':JSON.stringify({...p,id:'disabled',name:'Disabled',showInCalendar:false})},settings:{cover:0,favorites:[],selectedCalendars:[]},ink:{},trash:[],bookmarks:[]};
try{
 for(const [width,height] of [[320,720],[390,844],[844,390],[834,1194],[1194,834],[1440,1024]].filter(([width])=>!process.env.VERDANT_VIEWPORT||width===Number(process.env.VERDANT_VIEWPORT))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.addInitScript(seed=>{const key='unbound-days-v1';localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},seed);
  await page.goto(origin);await page.locator('.cover-book').waitFor();await page.locator('.ribbon').click();
  const card=page.locator('.calendar-verdant-day');await card.waitFor();
  assert.equal(await card.evaluate(e=>e.open),false,'plant section starts collapsed');
  await card.locator(':scope > summary').click();
  assert.match(await card.innerText(),/Test aloe/);assert.doesNotMatch(await card.innerText(),/Example only|Disabled/);
  assert.equal(await card.locator('.calendar-verdant-plant').count(),2,'one card per plant, not one per check');
  assert.match(await card.locator(':scope > summary').innerText(),/2 plants/);
  const plant=card.locator('[data-verdant-plant-review="calendar-test"]');
  assert.equal(await plant.evaluate(e=>e.open),false);
  assert.equal(await card.locator('.calendar-verdant-actions:visible').count(),0,'no repeated buttons in the compact overview');
  assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  const overviewHeight=await card.evaluate(e=>e.getBoundingClientRect().height);
  await plant.locator(':scope > summary').click();
  assert.ok(await plant.locator('.calendar-plant-check').count()>3,'all care actions retained');
  await plant.locator('.calendar-plant-check').filter({has:page.locator('[data-verdant-kind=water]')}).locator('summary').click();
  assert.equal(await card.locator('.calendar-verdant-actions:visible').count(),1);
  await plant.locator('[data-verdant-kind=water][data-verdant-care-action=snooze]').click();
  await page.waitForFunction(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['verdant:plant:calendar-test']).dueOverrides?.water);
  await page.waitForFunction(()=>document.querySelector('[data-verdant-plant-review="calendar-test"]')?.open);
  assert.equal(await plant.locator('[data-verdant-kind=water]').count(),0);
  await plant.locator('.calendar-plant-check').filter({has:page.locator('[data-verdant-kind=feed]')}).locator('summary').click();
  await plant.locator('[data-verdant-kind=feed][data-verdant-care-action=done]').click();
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
  assert.equal(await card.locator('[data-verdant-plant-review="calendar-test"] [data-verdant-kind=water]').count(),0);
  assert.deepEqual(errors,[]);console.log(width+'x'+overviewHeight+'px compact plant overview; grouped projection, snooze, completion, week/month, persistence passed');await page.close();
 }
}finally{await browser.close()}

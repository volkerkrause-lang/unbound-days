import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const sourceRoot=fileURLToPath(new URL('../',import.meta.url));
const origin='http://127.0.0.1:4435/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const day='2027-01-01';
const plant={id:'synthetic-care',name:'Test orchid',profile:{common:'Orchid',scientific:'Phalaenopsis',waterDays:7,feedDays:28,mistDays:0},createdDate:day,showInCalendar:true,history:[]};
const seed={version:1,events:[],tasks:[],notes:[],habits:[{id:'synthetic-ritual',title:'Read a book',startDate:day,frequency:'daily',checks:[]}],entries:{['verdant:plant:'+plant.id]:JSON.stringify(plant)},settings:{cover:0,favorites:[],selectedCalendars:[]},ink:{},trash:[],bookmarks:[]};
try{
 for(const [width,height] of [[390,844],[834,1194],[1440,1000]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',timezoneId:'Europe/London',reducedMotion:'reduce'});
  page.setDefaultTimeout(12000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date(day+'T08:00Z'));
  await page.route('**/*',async r=>{
    const u=new URL(r.request().url());if(u.origin!==new URL(origin).origin)return r.abort();
    const file=path.resolve(sourceRoot,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));
    if(!file.startsWith(sourceRoot))return r.abort();
    const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
    try{return await r.fulfill({status:200,contentType:types[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{return r.fulfill({status:404,body:'Not found'})}
  });
  await page.addInitScript(seed=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(seed));},seed);
  await page.goto(origin);await page.locator('.cover-book').waitFor();await page.locator('.ribbon').click();
  const habit=page.locator('[data-edit-ritual="synthetic-ritual"]');
  await habit.waitFor();await habit.click();
  const form=page.locator('#ritual-form');await form.waitFor();await form.locator('[data-habit-reminder-pick]').click();
  const clock=page.locator('.rb-task-clock');await clock.getByRole('button',{name:'Enter time with keyboard'}).click();await clock.locator('[name=clock-hour]').fill('9');await clock.locator('[name=clock-minute]').fill('20');await clock.locator('[data-clock-period="0"]').click();await clock.getByRole('button',{name:'Done',exact:true}).click();
  assert.equal(await form.evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);
  await form.locator('button[type=submit]').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).habits.find(h=>h.id==='synthetic-ritual').reminderTime==='09:20');
  await habit.locator('.ritual-reminder-mark').waitFor();
  await habit.click();
  await form.locator('[data-ritual-reminder-off]').click();await form.locator('button[type=submit]').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).habits.find(h=>h.id==='synthetic-ritual').reminderTime==='');
  const water=page.locator('[data-verdant-task-row][data-verdant-plant="synthetic-care"][data-verdant-kind="water"]');
  const careGroup=page.locator('[data-verdant-task-group]');await careGroup.locator('summary').first().click();
  await water.waitFor();await water.locator('summary').click();
  await water.locator('[data-verdant-open="synthetic-care"]').click();
  await page.locator('.vd-plant-profile').waitFor();
  const plan=page.locator('[data-vd-fold="plant-synthetic-care-plan"]');
  await plan.locator('summary').click();
  const row=plan.locator('[data-vd-care-row="water"]');
  await row.locator('[data-vd-care-field="reminderTime"]').fill('10:30');
  await page.waitForFunction(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['verdant:plant:synthetic-care']).careSettings?.water?.reminderTime==='10:30');
  assert.equal(await row.evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);
  await row.locator('[data-vd-action="care-reminder-off"]').click();
  await page.waitForFunction(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['verdant:plant:synthetic-care']).careSettings?.water?.reminderTime==='');
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.deepEqual(state.tasks,[]);assert.deepEqual(state.events,[]);
  assert.deepEqual(errors,[]);
  console.log(width+'px linked ritual and plant reminder create/remove; responsive controls; source records only passed');
  await page.close();
 }
}finally{await browser.close()}

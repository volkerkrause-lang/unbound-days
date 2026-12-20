// Synthetic guest notebook only; no authenticated services or real records.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4191/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const read=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
async function travel(page){
 const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
 await cover.or(planning).first().waitFor();
 if(await cover.isVisible())await cover.click();
 await planning.click();
 const trip=page.locator('[data-travel-open="smoke-trip"]');
 if(await page.locator('.travel-hub-summary').isVisible())return;
 if(!await trip.isVisible()){
  const forms=page.locator('[data-planner-choice="forms"]').first();
  if(await forms.isVisible())await forms.click();
  const category=page.locator('[data-planner-category="travel"]').first();
  if(await category.isVisible())await category.click();
  const tool=page.locator('[data-planner-choice="travel"]');
  if(await tool.isVisible())await tool.click();
 }
 await page.locator('.travel-hub-summary').or(page.locator('#travel-my-trips')).first().waitFor();
 if(await page.locator('.travel-hub-summary').isVisible())return;
 await trip.click();
 await page.locator('.travel-hub-summary').waitFor();
}
try{
 for(const [device,width,height] of [['phone',390,844],['desktop',1366,1024]]){
  if(process.env.UNBOUND_DEVICE&&device!==process.env.UNBOUND_DEVICE)continue;
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',hasTouch:device==='phone'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(15000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(localStorage.getItem('unbound-days-v1'))return;
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[],travel:{trips:[{id:'smoke-trip',name:'Synthetic Lille excursion',destination:'Lille',startDate:'2027-01-03',endDate:'2027-01-06',sections:{},currency:'GBP',budget:250}],bookings:[{id:'smoke-train',title:'Synthetic train booking',tripId:'smoke-trip',type:'Train',date:'2027-01-03',time:'09:04',endTime:'11:30'}],budgetEntries:[{id:'smoke-estimate',tripId:'smoke-trip',type:'estimate',category:'Travel',title:'Train estimate',amount:80},{id:'smoke-actual',tripId:'smoke-trip',type:'actual',category:'Travel',title:'Train ticket',amount:65}]}}));
  });
  await page.goto(url);
  await travel(page);
  const hub=page.locator('.travel-hub-summary'),local=hub.locator('[data-travel-local-calendar]');
  assert.match(await hub.innerText(),/Planned £80\.00/);assert.match(await hub.innerText(),/Spent £65\.00/);
  await local.check();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).travel.trips[0].showInCalendar);
  await hub.locator('[data-travel-jump-calendar]').click();
  const links=page.locator('[data-open-trip-event="smoke-trip"]');
  await links.first().waitFor();assert.equal(await links.count(),2);assert.match(await links.allTextContents().then(a=>a.join(' ')),/Synthetic train booking/);
  assert.ok((await links.first().getAttribute('data-event-day'))==='2027-01-03');
  await links.first().click();await hub.waitFor();
  await local.uncheck();await hub.locator('[data-travel-jump-calendar]').click();await links.first().waitFor({state:'detached'});
  assert.equal((await read(page)).travel.bookings.length,1);assert.equal((await read(page)).events.length,0);
  await travel(page);
  await hub.locator('[data-travel-checklist]').click();
  await page.locator('#travel-checklist').waitFor();await page.locator('#travel-checklist button[type=submit]').click();
  await hub.getByText('Open packing ›').waitFor();
  const form=(await read(page)).travel.checklists[0].formKey;
  assert.equal((await read(page)).travel.checklists.length,1);
  await hub.locator('[data-travel-pack]').click();
  await page.locator('[data-pack-view="packing"]').waitFor();
  // Newly linked lists start empty; add one item using existing list controls.
  await page.locator('[data-pack-catalogue]').click();
  const include=page.locator('[data-pack-toggle][data-pack-field="included"]').first();await include.waitFor();
  await include.click();
  await page.locator('[data-pack-catalogue]').click();
  const check=page.locator('[data-pack-check]').first();await check.waitFor();await check.click();
  await page.waitForFunction(f=>Object.entries(JSON.parse(localStorage.getItem('unbound-days-v1')).entries).some(([key,value])=>key.startsWith('form:'+f+':pack:')&&key.endsWith(':packed')&&Number(value)>0),form);
  await page.reload();await travel(page);
  assert.match(await hub.innerText(),/[1-9]\d* of [1-9]\d* packed/);
  assert.match(await hub.innerText(),/Spent £65\.00/);
  await hub.locator('[data-travel-pack]').click();await page.locator('[data-pack-view="packing"]').waitFor();
  assert.equal((await read(page)).travel.checklists.length,1);assert.equal((await read(page)).travel.checklists[0].formKey,form);
  assert.deepEqual(errors,[]);
  console.log(`Travel hub opt-in, click-through, packing link/progress and budget persistence verified at ${device} ${width}×${height}`);
  await page.close();
 }
}finally{await browser.close();}

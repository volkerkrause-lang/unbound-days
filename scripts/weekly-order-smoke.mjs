// Chronological DOM and visual reading order; old annotations are not moved or erased.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const days=['2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25','2026-12-26','2026-12-27'];
const oldKey='calendar-highlight:week:2026-12-21';
const strokes=[{tool:'highlighter',color:'#f4d36c',opacity:.34,size:17,points:[{x:.12,y:.18,p:.5},{x:.27,y:.18,p:.5}]}];
for(const [name,width,height,touch] of [['phone',390,844,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false],['phone-landscape',844,390,true]]){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:process.env.CHROMIUM_EXECUTABLE_PATH?['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--disable-gpu-sandbox','--in-process-gpu']:[]});
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-25T12:00:00Z'));
  await page.addInitScript(({days,oldKey,strokes})=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:days.map((date,i)=>({id:'synthetic-'+i,title:'Appointment '+i,date,time:'10:00'})),tasks:[{id:'week-task',title:'Collect the exceptionally long appointment documents before the meeting',date:days[0],done:false}],notes:[],habits:[{id:'water',title:'Drink water',frequency:'daily',startDate:days[0],checks:[]}],entries:{},ink:{[oldKey]:strokes},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  },{days,oldKey,strokes});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();
  await page.locator('[data-view="week"]:visible,[data-mobile-view="week"]:visible').first().click();
  const grid=page.locator('.weekly-grid'),titles=grid.locator('.week-day-title button');
  await grid.waitFor();
  const actual=await titles.evaluateAll(els=>els.map(e=>({date:e.dataset.date,y:e.getBoundingClientRect().top,x:e.getBoundingClientRect().left})));
  assert.deepEqual(actual.map(x=>x.date),days);
  assert.deepEqual(actual.slice().sort((a,b)=>Math.abs(a.y-b.y)<2?a.x-b.x:a.y-b.y).map(x=>x.date),days);
  assert.deepEqual(await titles.allTextContents(),['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']);
  assert.equal(await grid.locator(':scope > section').last().locator('h2').innerText(),'This week');
  const monday=grid.locator('.week-day').first(),ritual=monday.locator('details.week-ritual-disclosure'),summary=ritual.locator('summary');
  const task=monday.locator('.task-name'),appointment=monday.locator('.week-event-row .entry-chip');
  const tasks=monday.locator('details.week-task-disclosure'),taskSummary=tasks.locator('summary');
  assert.equal(await tasks.evaluate(el=>el.open),false);assert.equal(await task.isVisible(),false);assert.ok(await appointment.isVisible());
  assert.match(await taskSummary.innerText(),/^Tasks\s*1$/);assert.equal(await grid.locator('details.week-task-disclosure').count(),1);
  await taskSummary.click();assert.ok(await task.isVisible());assert.ok(await appointment.isVisible());
  await page.waitForFunction(()=>localStorage.getItem('unbound-days-v1-calendar-display-week-tasks:2026-12-21')==='1');
  assert.ok(await task.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  assert.equal(await task.evaluate(el=>getComputedStyle(el).fontSize),await appointment.evaluate(el=>getComputedStyle(el).fontSize));
  const taskCheck=tasks.locator('[data-task-check]');await taskCheck.check();assert.equal(await taskCheck.isChecked(),true);assert.equal(await tasks.evaluate(el=>el.open),true);await taskCheck.uncheck();assert.equal(await taskCheck.isChecked(),false);
  assert.equal(await ritual.evaluate(el=>el.open),false);
  assert.equal(await ritual.locator('.ritual-title').isVisible(),false);
  await summary.click();assert.equal(await ritual.evaluate(el=>el.open),true);
  assert.ok(await ritual.locator('.ritual-title').isVisible());
  await page.waitForFunction(()=>localStorage.getItem('unbound-days-v1-calendar-display-week-rituals:2026-12-21')==='1');
  await summary.click();assert.equal(await ritual.evaluate(el=>el.open),false);
  await page.waitForFunction(()=>!localStorage.getItem('unbound-days-v1-calendar-display-week-rituals:2026-12-21'));
  await summary.focus();await page.keyboard.press('Enter');
  assert.equal(await ritual.evaluate(el=>el.open),true);
  await page.waitForFunction(()=>localStorage.getItem('unbound-days-v1-calendar-display-week-rituals:2026-12-21')==='1');
  await page.locator('[data-view="month"]:visible,[data-mobile-view="month"]:visible').first().click();
  const toggle=page.getByLabel('Show rituals');
  assert.equal(await toggle.isChecked(),false);
  assert.equal(await page.locator('.calendar-ritual-chip').count(),0);
  await toggle.check();assert.ok(await page.locator('.calendar-ritual-chip').count()>0);
  await page.locator('[data-view="week"]:visible,[data-mobile-view="week"]:visible').first().click();
  assert.equal(await ritual.evaluate(el=>el.open),true);assert.equal(await tasks.evaluate(el=>el.open),true);
  await page.locator('[data-view="month"]:visible,[data-mobile-view="month"]:visible').first().click();
  assert.equal(await toggle.isChecked(),true);
  await toggle.uncheck();assert.equal(await page.locator('.calendar-ritual-chip').count(),0);
  await page.locator('[data-view="week"]:visible,[data-mobile-view="week"]:visible').first().click();
  await summary.click();assert.equal(await ritual.evaluate(el=>el.open),false);
  await taskSummary.focus();await page.keyboard.press('Enter');assert.equal(await tasks.evaluate(el=>el.open),false);assert.equal(await task.isVisible(),false);
  await page.waitForFunction(()=>!localStorage.getItem('unbound-days-v1-calendar-display-week-tasks:2026-12-21'));
  assert.ok(await appointment.isVisible());
  assert.equal(await page.locator('#calendar-highlight-canvas').isVisible(),false,'old strokes are not misaligned on re-ordered dates');
  const legacyButton=page.getByRole('button',{name:'Show original highlights'});await legacyButton.click();
  assert.ok(await grid.evaluate(el=>el.classList.contains('original-week-order')));
  assert.equal(await grid.locator('details.week-task-disclosure').count(),0);assert.ok(await grid.locator('.task-name').first().isVisible());
  assert.equal(await page.locator('#calendar-highlight-canvas').isVisible(),true);
  await page.getByRole('button',{name:'Monday–Sunday layout'}).click();
  assert.deepEqual(await titles.evaluateAll(els=>els.map(e=>e.dataset.date)),days);
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem('unbound-days-v1')).ink[k],oldKey);
  assert.deepEqual(saved,strokes);
  // Chronological ink from the immediately preceding release retains its expanded task geometry.
  await page.evaluate(k=>{const d=JSON.parse(localStorage.getItem('unbound-days-v1'));d.entries['layout:'+k]='chronological-events';localStorage.setItem('unbound-days-v1',JSON.stringify(d));},oldKey);
  await page.reload();await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();await page.locator('[data-view=week]:visible,[data-mobile-view=week]:visible').first().click();
  assert.equal(await tasks.evaluate(el=>el.open),false);await page.getByRole('button',{name:'Show original highlights'}).click();assert.ok(await grid.evaluate(el=>el.classList.contains('chronological-week-order')));assert.ok(await grid.locator('.task-name').first().isVisible());assert.equal(await grid.locator('details.week-task-disclosure').count(),0);assert.equal(await page.locator('#calendar-highlight-canvas').isVisible(),true);await page.getByRole('button',{name:'Monday–Sunday layout'}).click();assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem('unbound-days-v1')).ink[k],oldKey),strokes);
  // New week also reads in chronological order, with standard highlighting available.
  await page.getByRole('button',{name:'Next week',exact:true}).click();
  assert.ok(await grid.evaluate(el=>el.classList.contains('chronological-week-order')));
  assert.equal(await titles.first().innerText(),'Monday');
  assert.equal(await page.locator('[data-action="highlight-toggle"]').isVisible(),true);
  assert.deepEqual(errors,[]);
  console.log(name+': compact readable rows, task and ritual disclosure/keyboard/persistence, month toggle, Monday–Sunday order, legacy ink passed');
 }finally{await browser.close();}
}

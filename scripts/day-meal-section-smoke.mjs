// Use only a synthetic notebook and verify the actual Day page entry point.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
for(const [name,width,height,touch] of [['desktop',1440,1000,false],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['small-phone',320,720,true],['phone-landscape',844,390,true]]){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_EXECUTABLE_PATH?['--no-zygote','--single-process']:[])]});
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-25T12:00:00Z'));
  await page.addInitScript(()=>{
   const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');if(localStorage.getItem(k))return;
   const stroke={color:'#91a58f',points:[{x:.15,y:.1,p:.5},{x:.35,y:.1,p:.5}]};
   localStorage.setItem(k,JSON.stringify({version:1,events:[{id:'event',title:'Family lunch',date:'2026-12-25',time:'12:00',category:'personal'}],tasks:[],notes:[],habits:[],entries:{'day:2026-12-25:notes':'My note','meal-planner:data':JSON.stringify({recipes:[{id:'lentils',title:'Lentil stew',yield:2,ingredients:[{raw:'200 g lentils'}],instructions:['Simmer.']}],meals:[],pantry:[]})},ink:{'calendar-highlight:day:2026-12-26':[stroke]},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const enter=async()=>{await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();};
  await page.goto(base,{waitUntil:'domcontentloaded'});await enter();
  const meal=page.locator('.day-meal-section'),body=meal.locator('#day-meal-content'),header=meal.locator('.day-meal-heading'),toggle=header.locator('[data-day-section-toggle]');
  await meal.waitFor();assert.equal(await page.locator('#day-agenda-content [data-action=add-calendar-meal]').count(),0);
  assert.deepEqual(await page.locator('.day-spread').evaluate(el=>[...el.querySelectorAll('.priorities,.daily-rituals,.day-task-section,.day-agenda-section,.day-meal-section,.day-ink-section')].map(x=>['priorities','daily-rituals','day-task-section','day-agenda-section','day-meal-section','day-ink-section'].find(c=>x.classList.contains(c)))),['priorities','daily-rituals','day-task-section','day-agenda-section','day-meal-section','day-ink-section']);
  assert.equal(await meal.locator('[data-feature-help=meal]').count(),1);assert.ok(await body.isVisible());
  await header.getByText('Plan a meal',{exact:true}).click();await body.waitFor({state:'hidden'});assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1'))),before=await read();
  await page.reload();await enter();assert.equal(await body.isVisible(),false,'meal disclosure is remembered after reload');
  // The planning action remains usable, even while the field is folded.
  await meal.getByRole('button',{name:'Plan a meal',exact:true}).click();
  const form=page.locator('#event-form');await form.waitFor();assert.equal(await form.locator('[name=date]').inputValue(),'2026-12-25');
  await form.locator('[data-meal-picker-disclosure] summary').click();await form.locator('[data-meal-pick-recipe=lentils]').click();
  await form.locator('[name=mealSlot]').selectOption('Dinner');await form.locator('[name=mealPortions]').fill('3');
  await form.getByText('Scheduling & reminders',{exact:true}).click();
  await form.locator('[name=title]').fill('Lentil stew');await form.getByRole('button',{name:'Save meal',exact:true}).click();await form.waitFor({state:'hidden'});
  await header.getByText('Plan a meal',{exact:true}).click();await body.waitFor();
  const row=meal.getByRole('button',{name:'Open planned meal: Lentil stew'});await row.waitFor();assert.match(await row.innerText(),/Dinner/);
  assert.equal(await page.locator('#day-agenda-content [data-edit-event]').filter({hasText:'Lentil stew'}).count(),1,'the meal still appears on the schedule');
  const after=await read();assert.equal(after.events.filter(e=>e.mealPlannerRecipeId==='lentils').length,1);assert.equal(after.events.find(e=>e.mealPlannerRecipeId==='lentils').mealPlannerPortions,3);
  await row.click();await form.waitFor();assert.equal(await form.locator('[name=mealRecipeId]').inputValue(),'lentils');await page.locator('#modal .modal-head [data-action=close-modal]').click();await form.waitFor({state:'hidden'});
  await page.locator('.day-agenda-header').getByText('On the agenda',{exact:true}).click();assert.equal(await page.locator('#day-agenda-content').isVisible(),false);assert.ok(await meal.isVisible());
  await page.locator('.day-agenda-header').getByText('On the agenda',{exact:true}).click();await page.locator('[data-day-schedule-mode=timeline]').click();await page.locator('.day-timeline').waitFor();assert.ok(await meal.isVisible());
  await page.locator('[data-day-schedule-mode=list]').click();await page.locator('[data-action=next]').click();
  assert.equal(await meal.count(),0,'old annotated page keeps the original geometry');assert.equal(await page.locator('#day-agenda-content [data-action=add-calendar-meal]').count(),1);
  assert.deepEqual((await read()).ink,before.ink);assert.equal((await read()).entries['day:2026-12-25:notes'],'My note');
  assert.deepEqual(errors,[]);console.log(name+': day meal section order, collapse, saved recipe, independent agenda, and preserved legacy ink passed');
 }finally{await browser.close();}
}

// Use only a synthetic notebook and verify the actual Day page entry point.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
for(const [name,width,height,touch] of [['desktop',1440,1000,false],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['small-phone',320,720,true],['phone-landscape',844,390,true]]){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio',...(process.env.CHROMIUM_EXECUTABLE_PATH?['--no-zygote','--single-process']:[])]});
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-25T12:00:00Z'));
  await page.addInitScript((withRitual)=>{
   window.mealAudio=[];const NativeAudio=window.Audio;window.Audio=function(...args){const a=new NativeAudio(...args);window.mealAudio.push(a);return a;};
   const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');if(localStorage.getItem(k))return;
   const stroke={color:'#91a58f',points:[{x:.15,y:.1,p:.5},{x:.35,y:.1,p:.5}]};
   localStorage.setItem(k,JSON.stringify({version:1,events:[{id:'event',title:'Family lunch',date:'2026-12-25',time:'12:00',category:'personal'}],tasks:[],notes:[],habits:withRitual?[{id:'exercise',title:'Gym',start:'2026-12-25',schedule:{type:'daily'}}]:[],entries:{'day:2026-12-25:notes':'My note','meal-planner:data':JSON.stringify({recipes:[{id:'lentils',title:'Lentil stew',yield:2,ingredients:[{raw:'200 g lentils'},{raw:'2 tomatoes'},{raw:'1 apple'},{raw:'200 ml milk'},{raw:'100 g cheddar'},{raw:'50 g dark chocolate'},{raw:'1 tin chickpeas'}],instructions:['Simmer.']}],meals:[],pantry:[]})},ink:{'calendar-highlight:day:2026-12-26':[stroke]},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  },name==='desktop'||name==='ipad-portrait');
  const enter=async()=>{await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();};
  await page.goto(base,{waitUntil:'domcontentloaded'});await enter();
  const meal=page.locator('.day-meal-section'),body=meal.locator('#day-meal-content'),header=meal.locator('.day-meal-heading'),toggle=header.locator('[data-day-section-toggle]');
  await meal.waitFor();assert.equal(await page.locator('#day-agenda-content [data-action=add-calendar-meal]').count(),0);
  assert.deepEqual(await page.locator('.day-spread').evaluate(el=>[...el.querySelectorAll('.priorities,.daily-rituals,.day-task-section,.day-agenda-section,.day-reminder-section,.day-meal-section,.day-ink-section')].map(x=>['priorities','day-agenda-section','day-task-section','daily-rituals','day-meal-section','day-ink-section'].find(c=>x.classList.contains(c)))),['priorities','day-agenda-section','day-task-section','daily-rituals','day-meal-section','day-ink-section']);
  const help=meal.locator('[data-feature-help=meal-summary]');assert.equal(await help.count(),1);assert.ok(await body.isVisible());
  if(touch)await help.tap();else await help.click();
  const panel=page.locator('.feature-help-panel');await panel.waitFor();assert.match(await panel.innerText(),/Plan a Meal helps you choose what to cook, organise the ingredients and add the meal to your day/);
  assert.equal(await page.evaluate(()=>window.mealAudio.length),0);
  await panel.getByRole('button',{name:'Listen: Plan a Meal'}).click();await page.waitForFunction(()=>window.mealAudio.at(-1)?.currentTime>.1);
  assert.equal(await page.evaluate(()=>window.mealAudio.at(-1).src),new URL('assets/narration/plan-a-meal-summary.mp3?v=8ae9f97b',base).href);
  assert.ok(await page.evaluate(()=>window.mealAudio.at(-1).duration<20));
  await panel.getByRole('button',{name:'Close explanation'}).click();assert.ok(await page.evaluate(()=>window.mealAudio.at(-1).paused&&!window.mealAudio.at(-1).getAttribute('src')));
  assert.ok(await body.isVisible(),'info does not collapse the meal section');
  const ritual=page.locator('.daily-rituals'),ritualHelp=ritual.locator('[data-feature-help=rituals]'),ritualState=await ritual.getAttribute('class');
  assert.equal(await ritualHelp.count(),1);
  await ritualHelp.click();await panel.waitFor();assert.match(await panel.innerText(),/Habits help you build meaningful routines, track your progress and stay consistent with what matters to you\./);
  await panel.getByRole('button',{name:'Listen: Daily Habits'}).click();await page.waitForFunction(()=>window.mealAudio.at(-1)?.currentTime>.1);
  assert.equal(await page.evaluate(()=>window.mealAudio.at(-1).src),new URL('assets/day-page-guidance/habits-summary.mp3?v=410737aa',base).href);
  assert.ok(await page.evaluate(()=>window.mealAudio.at(-1).duration<10));
  await panel.getByRole('button',{name:'Stop narration'}).click();assert.ok(await page.evaluate(()=>window.mealAudio.at(-1).paused&&!window.mealAudio.at(-1).getAttribute('src')));
  await panel.getByRole('button',{name:'Close explanation'}).click();assert.equal(await ritual.getAttribute('class'),ritualState);

  await header.getByText('Plan a meal',{exact:true}).click();await body.waitFor({state:'hidden'});assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1'))),before=await read();
  await page.reload();await enter();assert.equal(await body.isVisible(),false,'meal disclosure is remembered after reload');
  // The planning action remains usable, even while the field is folded.
  await meal.getByRole('button',{name:'Plan a meal',exact:true}).click();
  const form=page.locator('#event-form');await form.waitFor();assert.equal(await form.locator('[name=date]').inputValue(),'2026-12-25');
  await form.locator('[data-meal-pick-recipe=lentils]').click();
  await form.locator('[name=mealSlot]').selectOption('Dinner');await form.locator('[name=mealPortions]').fill('3');
  await form.getByRole('button',{name:'Save meal',exact:true}).click();await form.waitFor({state:'hidden'});
  await header.getByText('Plan a meal',{exact:true}).click();await body.waitFor();
  const row=meal.getByRole('button',{name:'Open planned meal: Lentil stew'});await row.waitFor();assert.match(await row.innerText(),/Dinner/);
  assert.equal(await page.locator('#day-agenda-content [data-edit-event]').filter({hasText:'Lentil stew'}).count(),0,'the meal appears only in Plan a meal on the Day page');
  const after=await read();assert.equal(after.events.filter(e=>e.mealPlannerRecipeId==='lentils').length,1);assert.equal(after.events.find(e=>e.mealPlannerRecipeId==='lentils').mealPlannerPortions,3);
  await page.getByRole('button',{name:'Meal shopping list',exact:true}).click();
  const list=page.locator('.mp-day-shopping');
  await list.waitFor();
  for(const [key,label,count] of [['produce','Fruit & veg',2],['chilled','Dairy & chilled',2],['confectionery','Confectionery & snacks',1],['pantry','Cupboard',2]]){
    const group=list.locator('[data-aisle='+key+']');assert.equal(await group.locator('h3').textContent(),label);assert.equal(await group.locator('input').count(),count);
  }
  await list.locator('[data-aisle=chilled] input').first().check();
  await page.waitForFunction(()=>Object.entries(JSON.parse(localStorage.getItem('unbound-days-v1')).entries).some(([k,v])=>k.startsWith('meal-shopping:')&&v==='true'));
  await page.locator('#modal .modal-head [data-action=close-modal]').click();
  await page.getByRole('button',{name:'Meal shopping list',exact:true}).click();
  assert.ok(await list.locator('[data-aisle=chilled] input').first().isChecked(),'day checklist keeps ticks across reopening');
  await page.locator('#modal .modal-head [data-action=close-modal]').click();
  await row.click();await form.waitFor();assert.equal(await form.locator('[name=mealRecipeId]').inputValue(),'lentils');await page.locator('#modal .modal-head [data-action=close-modal]').click();await form.waitFor({state:'hidden'});
  await page.locator('.day-agenda-header').getByText('On the agenda',{exact:true}).click();assert.equal(await page.locator('#day-agenda-content').isVisible(),false);assert.ok(await meal.isVisible());
  await page.locator('.day-agenda-header').getByText('On the agenda',{exact:true}).click();await page.locator('[data-day-schedule-mode=timeline]').click();await page.locator('.day-timeline').waitFor();assert.ok(await meal.isVisible());assert.equal(await page.locator('#day-agenda-content').getByText('Lentil stew',{exact:true}).count(),0);
  await page.locator('[data-day-schedule-mode=list]').click();await page.locator('[data-action=next]').click();
  assert.equal(await meal.count(),0,'old annotated page keeps the original geometry');assert.equal(await page.locator('#day-agenda-content [data-action=add-calendar-meal]').count(),1);assert.equal(await page.locator('#day-agenda-content [data-feature-help=meal-summary]').count(),1);
  assert.deepEqual((await read()).ink,before.ink);assert.equal((await read()).entries['day:2026-12-25:notes'],'My note');
  assert.deepEqual(errors,[]);console.log(name+': day meal section order, collapse, saved recipe, independent agenda, and preserved legacy ink passed');
 }finally{await browser.close();}
}

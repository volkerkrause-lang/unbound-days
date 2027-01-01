// Verify content-aware defaults across days, not global collapse settings.
// All records are synthetic and no external account or sync is available.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',key='unbound-days-v1',today='2026-12-29',populated='2026-12-30';
const actions=['toggle-day-priorities','toggle-day-tasks','toggle-rituals','toggle-day-agenda'];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [w,h] of [[320,720],[390,844],[834,1194],[1440,1000]]){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<1200,timezoneId:'Europe/London',serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date(today+'T12:00:00Z'));
  await page.addInitScript(({key,today,populated})=>{
   localStorage.setItem(key+'-backup-onboarding','deferred');
   if(localStorage.getItem(key))return;
   localStorage.setItem(key,JSON.stringify({version:1,tasks:[{id:'archived',title:'Archived fixture',date:today,archived:true,listId:'local'},{id:'task',title:'Scheduled fixture',date:populated,done:false,listId:'local'}],
    events:[{id:'appointment',title:'Appointment fixture',date:populated,time:'09:00'},{id:'reminder',title:'Reminder fixture',date:populated,time:'10:00',source:'notebook-reminder',reminder:'0',reminderTimeZone:'Europe/London'}],
    habits:[{id:'ritual',title:'Weekly fixture',frequency:'interval',intervalDays:7,startDate:populated,checks:[]}],notes:[],
    entries:{['day:'+today+':priority:1']:'   ',['day:'+populated+':priority:1']:'Priority fixture'},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[],ritualsCollapsed:true,dayPrioritiesCollapsed:true,dayTasksCollapsed:true}}));
  },{key,today,populated});
  const enter=async()=>{await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();};
  const state=async expected=>{for(const a of actions)await page.waitForFunction(({a,expected})=>document.querySelector('[data-action="'+a+'"]')?.getAttribute('aria-expanded')===String(expected),{a,expected});};
  const toggle=async a=>page.locator('[data-action='+a+']').click();
  const nav=async action=>page.locator('[data-action='+action+']:visible').first().click();
  await page.goto(url);await enter();await state(false);
  for(const a of actions)await toggle(a);await state(true); // manually open empty day
  await nav('next');await state(true); // new populated day ignores legacy collapsed flags
  assert.equal(await page.locator('.priority-text').first().inputValue(),'Priority fixture');
  await page.getByText('Weekly fixture',{exact:true}).waitFor();
  await page.getByText('Scheduled fixture',{exact:true}).waitFor();
  await page.locator('#day-task-list').getByText('Reminder fixture',{exact:true}).waitFor();assert.equal(await page.locator('.day-reminder-section').count(),0);assert.equal(await page.locator('#day-agenda-content').getByText('Reminder fixture',{exact:true}).count(),0);
  await page.getByText('Appointment fixture',{exact:true}).waitFor();
  const order=await page.locator('.day-spread>div>section').evaluateAll(els=>els.map(el=>['priorities','day-agenda-section','day-task-section','daily-rituals','day-meal-section','day-ink-section'].find(c=>el.classList.contains(c))));
  assert.deepEqual(order,['priorities','day-agenda-section','day-task-section','daily-rituals','day-meal-section','day-ink-section']);
  for(const a of actions)await toggle(a);await state(false);
  await nav('next');await state(false); // no scheduled ritual despite active definition
  await nav('prev');await state(false); // original manual choices preserved for this date
  for(const a of actions)await toggle(a);await state(true);
  await page.reload();await enter();await state(true); // empty day's own manual choices survive reload
  await toggle('toggle-day-tasks');
  await page.locator('.day-task-heading>.text-action').click();
  await page.locator('#task-form [name=title]').fill('Newly scheduled fixture');
  await page.locator('#task-form [type=submit]').click();
  await page.waitForFunction(()=>document.querySelector('[data-action=toggle-day-tasks]')?.getAttribute('aria-expanded')==='true');
  await page.locator('#task-form').waitFor({state:'hidden'});
  const addedTask=page.locator('#day-task-list').getByRole('button',{name:'Newly scheduled fixture',exact:true});
  await addedTask.waitFor();assert.equal(await addedTask.count(),1);
  assert.deepEqual(errors,[]);console.log(w,h,'content-aware defaults, per-day manual toggles, reload, automatic opening on add passed');await page.close();
 }
}finally{await browser.close();}

// Actual packaged composer, same-ID repeat completion, and Undo. No provider traffic or private data.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {projectTaskReminders} from '../task-scheduling.js';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',key='unbound-days-v1';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 for(const [width,height] of [[390,844],[834,1194],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',locale:'en-GB',serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2027-01-01T08:00:00Z'));
  await page.addInitScript(key=>{localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,tasks:[],events:[],habits:[],notes:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));},key);
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.goto(origin);await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();
  const form=page.locator('#task-form'),name='Synthetic recurring task';
  await page.locator('.day-task-heading>[data-action=add-task]').click();await form.locator('[name=title]').fill(name);
  await form.locator('[data-unified-task-date=today]').click();
  await form.locator('[data-unified-clock]').click();const clock=page.locator('.rb-task-clock');await clock.getByRole('button',{name:'Enter time with keyboard'}).click();await clock.locator('[name=clock-hour]').fill('14');await clock.locator('[name=clock-minute]').fill('00');await clock.getByRole('button',{name:'Done',exact:true}).click();
  await form.locator('[data-task-repeat-toggle]').click();await form.locator('[data-task-repeat-choice=day]').click();
  await form.getByRole('button',{name:'Save task',exact:true}).click();await form.waitFor({state:'hidden'});
  let saved=(await read()).tasks.find(t=>t.title===name);const id=saved.id;
  assert.equal(saved.taskReminder,null);assert.equal(saved.taskRepeat.unit,'day');assert.equal(saved.date,'2027-01-01');
  assert.deepEqual(await projectTaskReminders([saved]),[]);
  const row=page.locator('.unified-day-task-row').filter({hasText:name});await row.waitFor();
  await row.locator('[data-task-check]').click();
  let notebook=await read();saved=notebook.tasks.find(t=>t.id===id);
  assert.equal(notebook.tasks.filter(t=>t.title===name).length,1);assert.equal(saved.date,'2027-01-02');assert.equal(saved.time,'14:00');assert.equal(saved.done,false);
  await page.locator('[data-action=next]:visible').first().click();await row.waitFor();
  await row.locator('[data-edit-task]').click();await form.waitFor();
  await form.locator('[data-unified-reminder-toggle]').click();await form.locator('[data-unified-reminder-choice="60"]').click();
  await form.getByRole('button',{name:'Save task',exact:true}).click();await form.waitFor({state:'hidden'});
  saved=(await read()).tasks.find(t=>t.id===id);assert.equal(saved.taskRepeat.unit,'day');assert.equal(saved.taskReminder.minutes,60);const [delivery]=await projectTaskReminders([saved]);assert.equal(delivery.date,'2027-01-02');assert.equal(delivery.time,'13:00');assert.equal(delivery.id,'task_'+id);
  await page.locator('.section-tabs [data-section=tasks]').click();
  const showAll=page.getByRole('button',{name:'Show all tasks',exact:true});if(await showAll.isVisible())await showAll.click();
  const card=page.locator('[data-task-row="'+id+'"]');await card.waitFor();
  await card.locator('[data-task-done]').click();
  saved=(await read()).tasks.find(t=>t.id===id);assert.equal(saved.date,'2027-01-03');assert.equal((await read()).tasks.filter(t=>t.title===name).length,1);
  await page.locator('[data-task-action=undo-completion]').click();
  saved=(await read()).tasks.find(t=>t.id===id);assert.equal(saved.date,'2027-01-02');assert.equal(saved.taskReminder.minutes,60);
  await card.locator('[data-edit-task]').click();await form.waitFor();
  await form.locator('[data-task-repeat-toggle]').click();await form.locator('[data-task-repeat-choice=none]').click();
  await form.getByRole('button',{name:'Save task',exact:true}).click();await form.waitFor({state:'hidden'});
  saved=(await read()).tasks.find(t=>t.id===id);assert.equal(saved.taskRepeat,null);assert.equal(saved.taskReminder.minutes,60);assert.equal((await read()).events.length,0);assert.deepEqual(errors,[]);
  console.log(width,height,'repeat only, repeat plus reminder, Day completion, same task ID, ToDo Undo and remove repeat passed');await page.close();
 }
}finally{await browser.close();}

import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {taskReminderTarget} from '../task-scheduling.js';
const importedId='gt:synthetic-account:synthetic-list:synthetic-item';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',key='unbound-days-v1',day='2027-01-01';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [w,h] of [[320,720],[390,844],[844,390],[834,1194],[1440,1000]]){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<1200,timezoneId:'Europe/London',locale:'en-GB',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date(day+'T08:00:00Z'));
  await page.addInitScript(({key,day,importedId})=>{localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,tasks:[{id:'old',title:'Existing task',date:day,priority:'urgent',goal:'Original goal',notes:'Keep writing',done:false},{id:importedId,title:'Imported synthetic task',date:'2027-01-02',time:'00:15',taskReminder:{minutes:30,zone:'Europe/London'},done:false,listId:'gt:synthetic-account:synthetic-list',googleTask:{account:'synthetic-account',list:'synthetic-list',id:'synthetic-item'}}],events:[],habits:[],notes:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));},{key,day,importedId});
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.goto(origin);await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();
  const form=page.locator('#task-form'),title=form.locator('[name=title]'),date=form.locator('[name=date]'),time=form.locator('[name=time]');
  await page.locator('.day-task-heading>[data-action=add-task]').click();await form.waitFor();
  assert.equal(await date.inputValue(),day);assert.equal(await form.locator('[name=priority],[name=goal]').count(),0);
  assert.equal(await form.locator('details[open]').count(),0);assert.equal(await form.locator('[data-unified-task-date=week]').count(),0);assert.equal(await form.locator('[data-unified-task-date=next]').getAttribute('title'),'Monday, 4 January');
  await title.fill('Send insurance form');await title.focus();assert.ok(await page.locator('.shared-write-tools:visible').count()>0);
  for(const [choice,expected] of [['tomorrow','2027-01-02'],['next','2027-01-04'],['someday',''],['today',day]]){
   await form.locator('[data-unified-task-date='+choice+']').click();assert.equal(await date.inputValue(),expected);
  }
  const picker=page.locator('dialog.rb-task-calendar');
  await form.locator('[data-unified-calendar]').click();await picker.waitFor();
  assert.equal(await picker.locator('[data-calendar-day="2027-01-01"]').getAttribute('aria-pressed'),'true');
  await picker.locator('[data-calendar-next]').click();await picker.locator('[data-calendar-day="2027-02-28"]').waitFor();
  await picker.locator('[data-calendar-prev]').click();await picker.locator('[data-calendar-day="2027-01-05"]').click();await picker.waitFor({state:'detached'});
  assert.equal(await date.inputValue(),'2027-01-05');
  assert.match(await form.locator('[data-unified-when-summary]').innerText(),/Tue 5 Jan/);
  await form.locator('[data-unified-clock]').click();const clock=page.locator('.rb-task-clock');await clock.waitFor();
  await clock.getByRole('button',{name:'Enter time with keyboard'}).click();
  await clock.locator('[name=clock-hour]').fill('14');await clock.locator('[name=clock-minute]').fill('00');
  await clock.getByRole('button',{name:'Done',exact:true}).click();await clock.waitFor({state:'detached'});
  assert.equal(await time.inputValue(),'14:00');assert.equal(await title.inputValue(),'Send insurance form');
  assert.match(await form.locator('[data-unified-when-summary]').innerText(),/Tue 5 Jan · 14:00/);
  await form.locator('[data-unified-task-date=today]').click();assert.equal(await date.inputValue(),day);
  const bell=form.locator('[data-unified-reminder-toggle]'),panel=form.locator('#unified-task-reminder-panel');
  assert.equal(await panel.isVisible(),false);assert.equal(await bell.getAttribute('aria-label'),'Set reminder');
  await bell.click();await panel.waitFor({state:'visible'});assert.equal(await panel.locator('[data-unified-reminder-choice="1440"]').innerText(),'1 day before');assert.equal(await panel.locator('[data-unified-reminder-choice="10080"]').innerText(),'1 week before');
  await panel.locator('[data-unified-reminder-choice="15"]').click();assert.equal(await panel.isVisible(),false);assert.equal(await bell.getAttribute('data-active'),'true');
  await form.locator('details').last().locator('summary').click();
  await form.locator('[name=notes]').fill('Attach the signed form.');
  await form.locator('[name=newSubtasks]').fill('Find policy number\nAttach document');
  assert.ok(await form.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'composer fits');
  await form.locator('[type=submit]').click();await form.waitFor({state:'hidden'});
  const saved=await read(),task=saved.tasks.find(t=>t.title==='Send insurance form');
  assert.ok(task);assert.equal(task.date,day);assert.equal(task.time,'14:00');assert.deepEqual(task.taskReminder,{minutes:15,zone:'Europe/London'});assert.equal(task.notes,'Attach the signed form.');
  assert.equal(saved.tasks.filter(t=>t.parentId===task.id).length,2);assert.equal(saved.events.length,0);
  const row=page.locator('.unified-day-task-row').filter({hasText:'Send insurance form'});await row.waitFor();
  assert.equal(await row.locator('.task-bell-mark').count(),1);
  await row.locator('[data-task-check]').check();assert.equal((await read()).tasks.find(t=>t.id===task.id).done,true);
  await row.locator('[data-task-check]').uncheck();
  await row.locator('[data-edit-task]').click();await form.waitFor();await bell.click();await panel.locator('[data-unified-reminder-choice="10080"]').click();await form.locator('[type=submit]').click();await form.waitFor({state:'hidden'});assert.equal((await read()).tasks.find(t=>t.id===task.id).taskReminder.minutes,10080);
  await row.locator('[data-edit-task]').click();await form.waitFor();assert.equal(await bell.getAttribute('aria-label'),'Edit reminder: 1 week before');await bell.click();await panel.locator('[data-unified-reminder-choice="1440"]').click();await form.locator('[type=submit]').click();await form.waitFor({state:'hidden'});assert.equal((await read()).tasks.find(t=>t.id===task.id).taskReminder.minutes,1440);
  await row.locator('[data-edit-task]').click();await form.waitFor();await bell.click();await panel.locator('[data-unified-reminder-choice="custom"]').click();await form.locator('[name=taskReminderCustom]').fill('75');await panel.locator('[data-unified-reminder-done]').click();assert.equal(await bell.getAttribute('aria-label'),'Edit reminder: 75 minutes before');await bell.click();await panel.locator('[data-unified-reminder-choice=""]').click();
  await form.locator('[type=submit]').click();await form.waitFor({state:'hidden'});assert.equal((await read()).tasks.find(t=>t.id===task.id).taskReminder,null);
  await page.locator('[data-edit-task=old]').click();await title.fill('Existing task edited');await form.locator('[type=submit]').click();await form.waitFor({state:'hidden'});const old=(await read()).tasks.find(t=>t.id==='old');assert.equal(old.priority,'urgent');assert.equal(old.goal,'Original goal');assert.equal(old.notes,'Keep writing');
  await page.reload();await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();await row.waitFor();assert.equal(await row.locator('.task-bell-mark').count(),0);
  const notificationUrl=new URL(origin);notificationUrl.searchParams.set('reminderDay','2026-12-31');notificationUrl.hash='ringboundTask='+task.id;
  await page.goto(notificationUrl.href);await page.locator('.day-period').waitFor();await row.waitFor();
  assert.equal(await page.evaluate(()=>location.hash),'','private navigation fragment is removed after use');
  const importedUrl=new URL(origin);importedUrl.searchParams.set('reminderDay','2027-01-01');importedUrl.hash='ringboundTask='+await taskReminderTarget(importedId);
  await page.goto(importedUrl.href);const imported=page.locator('.unified-day-task-row').filter({hasText:'Imported synthetic task'});await imported.waitFor();assert.equal(await imported.locator('.task-bell-mark').count(),1);assert.equal(await page.evaluate(()=>location.hash),'');assert.equal((await read()).tasks.find(t=>t.id===importedId).time,'00:15');
  assert.equal((await read()).events.length,0);assert.deepEqual(errors,[]);
  console.log(w,h,'unified task/clock/notes/subtasks/reminder/legacy data and reload passed');await page.close();
 }
}finally{await browser.close()}

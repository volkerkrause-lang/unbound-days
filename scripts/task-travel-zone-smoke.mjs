// Synthetic cross-zone edit: no real records, speech or network.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {projectTaskReminders} from '../task-scheduling.js';
import {reminderInstant} from '../calendar.js';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[390,844],[834,1194],[1440,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width===390,timezoneId:'Europe/Berlin',locale:'en-GB',serviceWorkers:'block'});
  p.setDefaultTimeout(15000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await p.clock.setFixedTime(new Date('2027-01-14T22:30Z'));
  await p.addInitScript(()=>{
    const key='unbound-days-v1';if(localStorage.getItem(key))return;
    localStorage.setItem(key+'-backup-onboarding','deferred');
    localStorage.setItem(key,JSON.stringify({version:1,tasks:[{id:'travel-fixture',title:'Travel fixture',date:'2027-01-14',time:'23:30',listId:'local',taskReminder:{minutes:0,zone:'Europe/London'},taskRepeat:{unit:'day',interval:1,zone:'Europe/London'}}],events:[],habits:[],notes:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  await p.goto(origin);await p.locator('[data-action=open]').click();await p.locator('.bookmark-today').click();
  const open=async()=>{await p.locator('#day-task-list [data-edit-task=travel-fixture]').click();await form.waitFor();};
  const form=p.locator('#task-form'),zone=form.locator('[name=taskScheduleZone]'),voice=p.locator('.rb-task-voice');
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.find(t=>t.id==='travel-fixture'));
  const save=async()=>{await form.getByRole('button',{name:'Save task',exact:true}).click();await form.waitFor({state:'hidden'});};
  await open();assert.equal(await zone.inputValue(),'Europe/London');assert.match(await form.locator('[data-unified-when-summary]').innerText(),/Europe\/London/);
  // Editing title only cannot move the original reminder.
  await form.locator('[name=title]').fill('Travel fixture edited');await save();let task=await saved();assert.equal(task.time,'23:30');assert.equal(task.taskReminder.zone,'Europe/London');assert.equal(task.taskRepeat.zone,'Europe/London');
  await open();
  const dictate=async expected=>{await form.locator('[data-task-voice=when]').click();await voice.locator('[data-voice-type]').click();await voice.locator('[data-voice-phrase]').fill('in two hours');assert.match(await voice.locator('[data-voice-preview]').innerText(),expected);await voice.locator('[data-voice-confirm]').click();};
  await dictate(/00:30.*Europe\/London/);assert.equal(await form.locator('[name=date]').inputValue(),'2027-01-15');
  await save();task=await saved();assert.equal(task.time,'00:30');assert.equal(task.taskReminder.zone,'Europe/London');
  const [priorDue]=await projectTaskReminders([task]);assert.equal(reminderInstant(priorDue.date,priorDue.time,priorDue.reminderTimeZone),Date.parse('2027-01-15T00:30Z'));
  if(!await p.locator('#day-task-list [data-edit-task=travel-fixture]').count())await p.locator('[data-action=next]:visible').first().click();
  await open();assert.equal(await zone.inputValue(),'Europe/London');

  // Explicitly switch before interpreting a local phrase; values/zone must agree.
  await zone.selectOption('Europe/Berlin');await dictate(/01:30.*Europe\/Berlin/);
  assert.match(await form.locator('[data-task-summary-when]').innerText(),/01:30.*Europe\/Berlin/);
  assert.equal(await form.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  await save();task=await saved();assert.equal(task.date,'2027-01-15');assert.equal(task.time,'01:30');assert.equal(task.taskTimeZone,'Europe/Berlin');assert.equal(task.taskReminder.zone,'Europe/Berlin');assert.equal(task.taskRepeat.zone,'Europe/Berlin');
  const [due]=await projectTaskReminders([task]);assert.equal(reminderInstant(due.date,due.time,due.reminderTimeZone),Date.parse('2027-01-15T00:30Z'));
  if(!await p.locator('#day-task-list [data-edit-task=travel-fixture]').count())await p.locator('[data-action=next]:visible').first().click();
  await open();assert.equal(await zone.count(),0);assert.match(await form.locator('[data-unified-when-summary]').innerText(),/01:30/);
  assert.deepEqual(errors,[]);console.log(width,height,'travelling edit preserves zone, explicit switch and projection agree');await p.close();
 }
}finally{await browser.close();}

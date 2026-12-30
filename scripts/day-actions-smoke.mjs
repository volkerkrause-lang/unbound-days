// Synthetic local guest data only. No external account or notification traffic.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const day='2026-12-29',key='unbound-days-v1';
try{
 for(const [w,h] of [[320,720],[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
  const p=await b.newPage({viewport:{width:w,height:h},hasTouch:w<1200,timezoneId:'Europe/London',serviceWorkers:'block',reducedMotion:'reduce'});
  p.setDefaultTimeout(20000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await p.clock.setFixedTime(new Date(day+'T08:00:00Z'));
  await p.addInitScript(({key,day})=>{localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,tasks:[],events:[],habits:[],notes:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));},{key,day});
  await p.goto(url);await p.locator('[data-action=open]').click();await p.locator('.bookmark-today').click();
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  for(const action of ['toggle-day-priorities','toggle-day-tasks','toggle-rituals','toggle-day-reminders'])assert.equal(await p.locator('[data-action='+action+']').getAttribute('aria-expanded'),'false',action+' empty by default');
  const check=await p.evaluate(()=>['.day-add-ritual','.day-add-reminder','.day-task-heading>.text-action'].map(sel=>{const e=document.querySelector(sel),r=e.getBoundingClientRect();return{w:r.width,h:r.height,right:r.right,background:getComputedStyle(e).backgroundImage,inside:r.right<=innerWidth+1&&r.left>=-1,card:getComputedStyle(e.closest('section')).backgroundColor,cardBorder:getComputedStyle(e.closest('section')).borderTopWidth}}));
  assert.equal(new Set(check.map(x=>x.w+'x'+x.h)).size,1);assert.equal(new Set(check.map(x=>x.background)).size,3);assert.ok(check.every(x=>x.inside));assert.ok(Math.max(...check.map(x=>x.right))-Math.min(...check.map(x=>x.right))<=1,'all primary actions align to the same right edge');assert.equal(new Set(check.map(x=>x.card)).size,1,'all cards use the same quiet paper background');assert.equal(new Set(check.map(x=>x.cardBorder)).size,1);assert.equal(await p.locator('.day-reminder-heading .small-heading').evaluate(e=>getComputedStyle(e).borderBottomWidth),'0px');
  await p.locator('.day-add-ritual').click();await p.locator('#ritual-form').waitFor();assert.equal(await p.locator('#ritual-form [name=startDate]').inputValue(),day);
  await p.locator('#ritual-form [name=title]').fill('Test routine');await p.locator('#ritual-form [type=submit]').click();await p.locator('.ritual-insights-button').waitFor();await p.locator('.ritual-row').first().waitFor();
  await p.locator('.ritual-insights-button').click();await p.locator('.ritual-progress-head').waitFor();await p.locator('.modal-footer [data-action=close-modal]').click();
  await p.locator('.day-task-heading>.text-action').click();await p.locator('#task-form').waitFor();await p.locator('#task-form [name=title]').fill('Test task');await p.locator('#task-form [type=submit]').click();await p.locator('#task-form').waitFor({state:'hidden'});assert.equal((await read()).tasks[0].date,day);assert.equal(await p.locator('[data-action=toggle-day-tasks]').getAttribute('aria-expanded'),'true');
  const add=p.locator('.day-add-reminder'),form=p.locator('#task-reminder-form');
  await add.click();assert.equal(await form.locator('[name=date]').inputValue(),day);
  assert.equal(await form.locator('.reminder-editor-extra').evaluate(e=>e.open),false);
  assert.equal(await form.locator('.reminder-until').isVisible(),false);
  const formGeometry=await form.evaluate(e=>{const a=e.elements.date.getBoundingClientRect(),b=e.elements.time.getBoundingClientRect(),footer=e.querySelector('.modal-footer').getBoundingClientRect(),content=e.querySelector('.reminder-editor-content');return {equal:Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1,noOverflow:content.scrollWidth<=content.clientWidth+1,footerFits:footer.bottom<=innerHeight+1}});
  assert.ok(formGeometry.equal&&formGeometry.noOverflow&&formGeometry.footerFits,JSON.stringify(formGeometry));
  await form.locator('[name=title]').fill('Fixture reminder');await form.locator('[name=time]').fill('11:00');await form.locator('[name=repeat]').selectOption('daily');assert.equal(await form.locator('.reminder-until').isVisible(),true);await form.locator('[name=until]').fill('2027-01-02');await form.getByRole('button',{name:'Set reminder',exact:true}).click();await form.waitFor({state:'hidden'});
  const row=p.locator('#day-reminder-list').getByRole('button',{name:'Fixture reminder',exact:true});await row.waitFor();assert.equal((await read()).events.length,1);
  assert.equal((await read()).events[0].reminderTimeZone,'Europe/London');assert.equal((await read()).events[0].until,'2027-01-02');
  await row.click();await form.locator('[name=time]').fill('12:00');await form.getByRole('button',{name:'Save reminder',exact:true}).click();await form.waitFor({state:'hidden'});assert.equal((await read()).events[0].time,'12:00');
  await row.click();await form.getByRole('button',{name:'Mark done',exact:true}).click();await form.waitFor({state:'hidden'});await p.locator('#day-reminder-list').getByText('Done',{exact:true}).waitFor();
  await row.click();await form.getByRole('button',{name:'Mark pending',exact:true}).click();await form.waitFor({state:'hidden'});
  await row.click();await form.getByRole('button',{name:'Dismiss',exact:true}).click();await form.waitFor({state:'hidden'});await p.locator('#day-reminder-list').getByText('Dismissed',{exact:true}).waitFor();
  await row.click();await form.getByRole('button',{name:'Postpone',exact:true}).click();await form.locator('[name=time]').fill('13:00');await form.getByRole('button',{name:'Move reminder',exact:true}).click();await form.waitFor({state:'hidden'});assert.equal((await read()).events.length,2);assert.ok((await read()).events[0].exdates.includes(day));
  await p.locator('[data-action=next]:visible').first().click();await p.locator('#day-reminder-list').getByRole('button',{name:'Fixture reminder',exact:true}).first().waitFor();
  // Recurring series still exists; moved occurrence can be deleted independently.
  const moved=(await read()).events.find(e=>e.reminderParentId);await p.locator('#day-reminder-list [data-edit-event="'+moved.id+'"]').click();await form.getByRole('button',{name:'Delete',exact:true}).click();await p.locator('#confirm-action').click();await p.locator('#confirm-action').waitFor({state:'hidden'});assert.equal((await read()).events.length,1);
  await p.reload();await p.locator('[data-action=open]').click();await p.locator('.bookmark-today').click();assert.equal(await p.locator('#day-reminder-list').getByRole('button',{name:'Fixture reminder',exact:true}).count(),0);
  assert.deepEqual(errors,[]);console.log(w,h,'day actions and reminder lifecycle pass');await p.close();
 }
}finally{await b.close();}

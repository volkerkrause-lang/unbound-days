import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try {
 for(const [width,height] of [[390,844],[820,1180],[1366,1024]]) {
  const page=await browser.newPage({viewport:{width,height},timezoneId:'Europe/London',hasTouch:width<1100,reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
  await page.clock.setFixedTime(new Date('2026-12-19T09:00:00Z'));
  await page.addInitScript(()=>{
   const k='unbound-days-v1';
   localStorage.setItem(k+'-backup-onboarding','deferred');
   if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:1,tasks:[{id:'archived',title:'Archived fixture',date:'2026-12-19',archived:true}],events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[],taskLists:[{id:'projects',title:'Projects'}]},trash:[],bookmarks:[]}));
  });
  const view=key=>page.locator(`[data-view="${key}"]:visible,[data-mobile-view="${key}"]:visible`).first();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('[data-action="open"]').click();
  const todo=page.locator('.section-tabs [data-section="tasks"]');
  await todo.click();await page.locator('[data-tlist="projects"]').click();
  const quick=page.locator('#task-quick');
  for(const [title,schedule,day] of [['Today fixture','today','2026-12-19'],['Tomorrow fixture','tomorrow','2026-12-20'],['Custom fixture','custom','2026-12-21'],['No-date fixture','','']]){
   await quick.getByRole('textbox',{name:'New task title'}).fill(title);
   await quick.getByRole('button',{name:'Add task',exact:true}).click();
   const composer=page.locator('#task-form');await composer.waitFor();
   if(schedule==='custom'){
    await composer.locator('[data-unified-calendar]').click();
    await page.locator('dialog.rb-task-calendar [data-calendar-day="'+day+'"]').click();
   }else await composer.locator('[data-unified-task-date="'+(schedule||'someday')+'"]').click();
   await composer.locator('[type=submit]').click();await composer.waitFor({state:'hidden'});
   const matches=(await read()).tasks.filter(t=>t.title===title);
   assert.equal(matches.length,1);
   assert.equal(matches[0].date,day);
   assert.equal(matches[0].listId,'projects');
  }
  await quick.getByRole('textbox',{name:'New task title'}).fill('Sunday reminder');await quick.getByRole('button',{name:'Add task',exact:true}).click();
  const reminder=page.locator('#task-form');await reminder.locator('[data-unified-task-date=tomorrow]').click();
  assert.equal(await reminder.locator('[name=date]').inputValue(),'2026-12-20');
  await reminder.locator('[data-unified-clock]').click();
  const clock=page.locator('.rb-task-clock');
  await clock.getByRole('button',{name:'Enter time with keyboard'}).click();
  await clock.locator('[name=clock-hour]').fill('11');await clock.locator('[name=clock-minute]').fill('00');
  await clock.getByRole('button',{name:'Done',exact:true}).click();
  assert.equal(await reminder.locator('[name=time]').inputValue(),'11:00');
  await reminder.locator('details').first().locator('summary').click();await reminder.locator('[name=taskReminderChoice]').selectOption('0');await reminder.locator('[type=submit]').click();await reminder.waitFor({state:'hidden'});
  assert.equal((await read()).tasks.find(t=>t.title==='Sunday reminder').taskReminder.minutes,0);assert.equal((await read()).events.filter(e=>e.title==='Sunday reminder').length,0);
  await page.getByRole('textbox',{name:'New habit name'}).fill('Weekday reading');
  await page.getByRole('button',{name:'Add Habit',exact:true}).click();
  const ritual=page.locator('#ritual-form');
  await ritual.getByText('Custom',{exact:true}).click();
  for(const day of ['Mon','Tue','Wed','Thu','Fri'])await ritual.locator('.ritual-days').getByText(day,{exact:true}).click();
  await ritual.locator('[data-habit-date]').click();await page.locator('dialog.rb-task-calendar [data-calendar-day="2026-12-21"]').click();
  await ritual.getByRole('button',{name:'Add Habit',exact:true}).click();
  await ritual.waitFor({state:'hidden'});

  await page.getByRole('button',{name:'View Today fixture in Calendar',exact:true}).click();
  const day=page.locator('.day-period');
  await day.getByRole('button',{name:'Today fixture',exact:true}).waitFor();
  assert.equal(await day.getByRole('button',{name:/Archived fixture|Weekday reading|No-date fixture/}).count(),0);
  await day.getByRole('checkbox',{name:'Complete Today fixture'}).check();
  assert.equal((await read()).tasks.find(t=>t.title==='Today fixture').done,true);
  await page.locator('[data-action=next]:visible').first().click();
  await day.getByRole('button',{name:'Tomorrow fixture',exact:true}).waitFor();
  await day.locator('.task-row').getByRole('button',{name:'Sunday reminder',exact:true}).waitFor();
  assert.equal(await day.getByRole('button',{name:'Weekday reading',exact:true}).count(),0);
  await page.locator('[data-action=next]:visible').first().click();
  await day.getByRole('button',{name:'Custom fixture',exact:true}).waitFor();
  await day.locator('.daily-rituals').getByRole('button',{name:'Weekday reading',exact:true}).waitFor();
  await view('week').click();
  for(const d of ['2026-12-21','2026-12-22']){const panel=page.locator('[data-week-rituals="'+d+'"]');if(!(await panel.evaluate(el=>el.open)))await panel.locator('summary').click();}
  await page.getByRole('button',{name:'Complete Weekday reading for 2026-12-21',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Uncheck Weekday reading for 2026-12-21',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.getByRole('button',{name:'Complete Weekday reading for 2026-12-22',exact:true}).getAttribute('aria-pressed'),'false');
  await view('month').click();
  const sunday=page.locator('[data-day-cell="2026-12-20"]');
  assert.match(await sunday.locator('.more-count').innerText(),/\+1 more/);
  await sunday.locator('[data-edit-task]').filter({hasText:'Tomorrow fixture'}).waitFor();
  await page.locator('[data-month-rituals]').check();
  await page.getByRole('button',{name:'1 habit on 21 December',exact:true}).click();
  await day.getByRole('button',{name:'Uncheck Weekday reading for 2026-12-21',exact:true}).waitFor();
  const saved=await read();
  assert.equal(saved.events.length,0,'no separate calendar copies of tasks, linked reminders or rituals');
  assert.equal(saved.tasks.find(t=>t.title==='Sunday reminder').date,'2026-12-20');
  assert.equal(saved.habits.length,1);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('[data-action="open"]').click();
  await todo.click();await page.locator('[data-tlist="projects"]').click();
  await page.getByRole('button',{name:'View Custom fixture in Calendar',exact:true}).click();
  await day.getByRole('button',{name:'Custom fixture',exact:true}).waitFor();
  await day.getByRole('button',{name:'Uncheck Weekday reading for 2026-12-21',exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log(width+': To-Do dates, reminder time and weekday ritual remain linked to Calendar after reload.');
  await page.close();
 }
} finally {await browser.close();}

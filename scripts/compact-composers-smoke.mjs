// Synthetic notebook only: compact scheduling sheets following title entry.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,720],[390,844],[834,1194],[1194,834],[1440,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await p.addInitScript(()=>{const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');localStorage.setItem(k,JSON.stringify({version:1,tasks:[],events:[],habits:[],notes:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));});
  await p.goto(url);await p.locator('[data-action=open]').click();await p.locator('.bookmark-today').click();
  const modal=p.locator('#modal'),task=modal.locator('#task-form'),habit=modal.locator('#ritual-form');
  const enter=async(form,text,control)=>{
   const title=form.locator('[name=title]');await title.waitFor();assert.equal(await title.getAttribute('inputmode'),'none');await title.fill(text);
   const cont=form.locator('[data-composer-continue]');
   if(await cont.isVisible())await cont.click();
   await form.locator(control).waitFor();
   assert.equal(await title.inputValue(),text);assert.equal(await modal.evaluate(e=>e.open),true);
  };
  const geometry=async(form,selectors)=>{
   const g=await form.evaluate((e,selectors)=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,scroll:e.scrollWidth,client:e.clientWidth,controls:selectors.map(s=>{const el=e.querySelector(s),r=el.getBoundingClientRect();return {s,x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom,bg:getComputedStyle(el).backgroundColor};})};},selectors);
   assert.ok(g.scroll<=g.client+1,JSON.stringify(g));for(const c of g.controls)assert.ok(c.x>=-1&&c.x+c.w<=width+1&&c.y>=-1&&c.bottom<=height+1,JSON.stringify(g));
   return g;
  };
  await p.locator('.day-task-heading>[data-action=add-task]').click();await enter(task,'A compact task','[data-unified-calendar]');
  const tg=await geometry(task,['.unified-task-when','[data-unified-reminder-toggle]','[data-task-repeat-toggle]','.unified-task-details','.task-final-summary','.modal-footer']);
  assert.notEqual(tg.controls[1].bg,tg.controls[2].bg);
  assert.ok(await task.locator('[data-task-voice=when] svg').isVisible());
  if(width===390||width===320)await modal.screenshot({path:'/tmp/rb541-task-compact-'+width+'.png'});
  await task.locator('[data-unified-task-date=tomorrow]').click();await task.locator('[data-unified-clock]').click();const clock=p.locator('.rb-task-clock');await clock.locator('[data-ring=hour][data-position="5"]').click();await clock.locator('[data-ring=minute][data-position="0"]').click();await clock.locator('.rb-clock-set').click();
  await task.locator('[data-unified-reminder-toggle]').click();await task.locator('[data-unified-reminder-choice="60"]').click();
  await task.locator('[data-task-repeat-toggle]').click();await task.locator('[data-task-repeat-choice=week]').click();
  await task.locator('.unified-task-details summary').click();await task.locator('[name=notes]').fill('Synthetic task note');
  await task.getByRole('button',{name:'Save task',exact:true}).click();await task.waitFor({state:'hidden'});
  await p.locator('.daily-rituals:not(.legacy-ritual-geometry)').getByRole('button',{name:'Add a Habit'}).click();await enter(habit,'A compact habit','.ritual-frequency');
  const hg=await geometry(habit,['.ritual-frequency','.habit-row','.habit-reminder-row','.ritual-more','.modal-footer']);
  assert.notEqual(hg.controls[0].bg,hg.controls[1].bg);assert.notEqual(hg.controls[1].bg,hg.controls[2].bg);
  if(width===390||width===320)await modal.screenshot({path:'/tmp/rb541-habit-compact-'+width+'.png'});
  await habit.getByText('Custom',{exact:true}).click();await habit.locator('.ritual-days').getByText('Mon',{exact:true}).click();
  await habit.getByRole('button',{name:'More times per day'}).click();assert.equal(await habit.locator('[name=dailyTarget]').inputValue(),'2');
  await habit.getByRole('button',{name:'Add Habit',exact:true}).click();await habit.waitFor({state:'hidden'});
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.equal(saved.tasks[0].title,'A compact task');assert.equal(saved.tasks[0].taskRepeat.unit,'week');assert.equal(saved.habits[0].title,'A compact habit');assert.deepEqual(saved.habits[0].days,[0]);assert.deepEqual(errors,[]);
  console.log(width,height,'task body',tg.h,'habit body',hg.h,'all initial stage-two controls fit; saved independent schedule data');await p.close();
 }
}finally{await browser.close();}

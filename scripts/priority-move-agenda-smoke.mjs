// Isolated guest fixture, no cloud/Google writes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4218/';
try{
 for(const [name,width,height,touch] of [['mobile',390,800,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-20T18:00:00Z'));
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[{id:'focus-task',title:'Write review',date:'2026-12-20',listId:'local',done:false}],notes:[],events:[{id:'meeting',title:'Meeting',date:'2026-12-20',time:'09:00',endTime:'10:00'}],habits:[{id:'book',title:'Read a book',startDate:'2026-12-20',frequency:'daily',checks:[]}],entries:{},settings:{cover:0,favorites:[]},ink:{},trash:[],bookmarks:[]}));
  });
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  await page.getByRole('button',{name:'Open today',exact:true}).click();
  const ritual=page.locator('.daily-rituals:not(.legacy-ritual-geometry)'),agenda=page.locator('.day-agenda-header');
  assert.ok((await agenda.boundingBox()).y<(await ritual.boundingBox()).y);
  await page.locator('[data-day-schedule-mode=timeline]').click();
  await page.locator('[data-day-schedule-mode=timeline][aria-pressed=true]').waitFor();
  assert.equal((await saved()).settings.dayScheduleMode,'timeline');
  assert.ok((await agenda.boundingBox()).y<(await ritual.boundingBox()).y);
  await page.locator('[data-action=next]').click();
  assert.equal(await page.locator('[data-action=toggle-day-agenda]').getAttribute('aria-expanded'),'false');
  await page.locator('[data-action=toggle-day-agenda]').click();
  assert.equal(await page.locator('[data-day-schedule-mode=timeline]').getAttribute('aria-pressed'),'true');
  await page.locator('.bookmark-today').click();
  await page.locator('[data-action=open-day-ritual]').click();
  const sheet=page.locator('[data-day-ritual-sheet]');
  await sheet.getByRole('button',{name:'Make Write review a priority'}).click();
  const key='day:2026-12-20:priority:1';
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries[k+':taskId']==='focus-task',key);
  assert.equal(await sheet.getByRole('button',{name:'Make Write review a priority'}).count(),0);
  await sheet.getByRole('button',{name:'Begin my day'}).click();
  await sheet.waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-task-check="focus-task"]').count(),0);
  assert.equal(await page.locator('.priorities').getByLabel('Priority 1',{exact:true}).inputValue(),'Write review');
  await page.locator('.section-tabs [data-section=tasks]').click();
  assert.equal(await page.locator('[data-task-row="focus-task"]').count(),0);
  assert.equal((await saved()).tasks.length,1);
  await page.locator('.bookmark-today').click();
  await page.locator('[data-priority-done="'+key+':done"]').click();
  assert.equal((await saved()).tasks[0].done,true);assert.equal((await saved()).tasks[0].completedOn,'2026-12-20');
  await page.locator('[data-action=close-day-ritual]').click();
  await sheet.locator('.ritual-done-row').getByText('Write review',{exact:true}).waitFor();
  assert.equal(await sheet.locator('.ritual-done-row').getByText('Write review',{exact:true}).count(),1);
  await sheet.locator('[data-action=close-modal]').click();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Open today',exact:true}).click();
  assert.equal(await page.locator('[data-day-schedule-mode=timeline]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-priority-done="'+key+':done"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-priority-done="'+key+':done"]').click();
  assert.equal((await saved()).tasks[0].done,false);
  await page.locator('[data-return-priority="'+key+'"]').click();
  await page.locator('[data-task-check="focus-task"]').waitFor();
  assert.equal((await saved()).entries[key+':taskId'],undefined);
  assert.equal((await saved()).tasks[0].listId,'local');
  await page.locator('[data-day-schedule-mode=list]').click();
  await page.locator('[data-day-schedule-mode=list][aria-pressed=true]').waitFor();
  await page.reload({waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Open today',exact:true}).click();
  assert.equal(await page.locator('[data-day-schedule-mode=list]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);console.log(name+': agenda before rituals, remembered timeline/list, original task moved/completed/returned and reload verified');
  await page.close();
 }
}finally{await browser.close();}

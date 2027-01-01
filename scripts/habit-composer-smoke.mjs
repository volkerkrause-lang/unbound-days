import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 for(const [width,height] of [[320,720],[390,844],[834,1194],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,locale:'en-GB',timezoneId:'Europe/London',serviceWorkers:'block',reducedMotion:'reduce'});
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  await page.clock.setFixedTime(new Date('2027-01-01T09:00:00Z'));
  await page.addInitScript(()=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],habits:[{id:'legacy-workdays',title:'Legacy workdays',frequency:'weekdays',startDate:'2026-12-01',checks:['2026-12-30']}],notes:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));});
  await page.goto(base);await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();
  const form=page.locator('#ritual-form'),day=page.locator('.daily-rituals:not(.legacy-ritual-geometry)'),read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).habits);
  await day.locator('[data-edit-ritual="legacy-workdays"]').click();await form.waitFor();
  assert.equal(await form.locator('[name=frequency]:checked').inputValue(),'custom');
  assert.equal(await form.locator('.ritual-days input:checked').count(),5);
  await form.getByRole('button',{name:'Save Habit',exact:true}).click();await form.waitFor({state:'hidden'});
  assert.equal((await read()).find(r=>r.id==='legacy-workdays').frequency,'weekdays');
  assert.deepEqual((await read()).find(r=>r.id==='legacy-workdays').checks,['2026-12-30']);
  for(const [kind,title] of [['Daily','Daily fixture'],['Weekly','Weekly fixture'],['Monthly','Monthly fixture'],['Custom','Custom fixture'],['Every…','Every fixture']]){
   await day.getByRole('button',{name:'Add a Habit'}).click();await form.waitFor();await form.locator('[name=title]').fill(title);await form.getByText(kind,{exact:true}).click();
   if(kind==='Custom')for(const d of ['Mon','Wed','Fri'])await form.locator('.ritual-days').getByText(d,{exact:true}).click();
   if(kind==='Every…'){await form.getByRole('button',{name:'More days'}).click();await form.getByRole('button',{name:'More days'}).click();}
   await form.getByRole('button',{name:'More times per day'}).click();assert.equal(await form.locator('[name=dailyTarget]').inputValue(),'2');
   assert.ok(await form.locator('.ritual-more').last().evaluate(e=>!e.open));
   assert.equal(await form.evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);
   const button=await form.locator('[data-habit-reminder-pick]').boundingBox();assert.ok(button.y>=0&&button.y+button.height<=height,'Set reminder fits the screen');
   if(kind==='Monthly'){await form.locator('[data-habit-date]').click();await page.locator('[data-calendar-day="2027-01-31"]').click();assert.equal(await form.locator('[name=startDate]').inputValue(),'2027-01-31');}
   await form.getByRole('button',{name:'Add Habit',exact:true}).click();await form.waitFor({state:'hidden'});
   const item=(await read()).find(r=>r.title===title);assert.ok(item);assert.equal(item.frequency,kind==='Every…'?'interval':kind.toLowerCase());
   if(kind==='Every…')assert.equal(item.intervalDays,3);
   if(kind==='Custom')assert.deepEqual(item.days,[0,2,4]);
  }
  console.log(width,'habit creation, legacy frequency/history preservation, recurrence, steppers, reminder visibility and monthly date passed');await page.close();
 }
}finally{await browser.close();}

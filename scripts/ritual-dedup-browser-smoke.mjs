import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(localStorage.getItem('unbound-days-v1'))return;
   const h=(id,title,startDate,frequency='daily')=>({id,title,startDate,frequency,checks:[],...(id.startsWith('water')?{dailyTargets:{[startDate]:8}}:{})});
   const old=h('retired','Retired reading','2026-12-01');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[{...h('water','Drink water','2026-12-10'),checks:['2026-12-20']},{...h('water-older','drink water','2026-12-01'),checks:['2026-12-19']},h('water-third','Water','2026-12-22'),{...h('gym-one','Gym','2026-12-01','custom'),days:[0,2,4]},{...h('gym-alias','Go to the gym.','2026-12-23','custom'),days:[2,4]},h('gym-cardio','Gym cardio','2027-01-01'),old],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[{id:'legacy-deletion',collection:'habits',item:old,time:'2026-12-21T12:00:00Z'}],bookmarks:[]}));
  });
  const enter=async()=>{await page.goto(base);await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();};
  const data=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const daily=page.locator('.daily-rituals:not(.legacy-ritual-geometry)');
  await enter();await daily.waitFor();
  assert.equal(await daily.locator('[data-edit-ritual^=water]').count(),1,'three equivalent Drink water routines display once');
  assert.equal(await daily.locator('.ritual-title[data-edit-ritual^=gym]').count(),1,'gym schedule alternatives display as one activity');
  assert.equal(await daily.locator('.ritual-count').innerText(),'0 of 9');
  assert.equal(await daily.locator('[data-ritual-progress=gym-one]').innerText(),'▥ 0/3 · 0% ›');
  await daily.locator('.ritual-title[data-edit-ritual^=gym]').click();
  await page.locator('#ritual-form').getByText('Choose schedule · one activity',{exact:true}).waitFor();
  await page.locator('[data-choose-ritual-schedule=gym-alias]').click();
  await page.locator('#ritual-form').waitFor({state:'hidden'});
  assert.equal(await daily.locator('[data-edit-ritual=gym-alias]').count(),1,'explicit selection reflected on page');
  assert.ok((await data()).habits.filter(r=>['gym-one','gym-alias'].includes(r.id)).every(r=>r.activityChoice.preferredId==='gym-alias'));
  assert.equal(await daily.locator('[data-edit-ritual=retired]').count(),0,'old receipt prevents resurrection');
  await daily.locator('[data-edit-ritual^=water]').click();let form=page.locator('#ritual-form');await form.getByLabel('Times per scheduled day').fill('6');await form.getByRole('button',{name:'Save Ritual'}).click();await form.waitFor({state:'hidden'});
  const waterids=['water','water-older','water-third'];let stored=(await data()).habits;
  assert.deepEqual(waterids.map(id=>stored.find(x=>x.id===id).startDate),['2026-12-10','2026-12-01','2026-12-22']);
  assert.ok(stored.find(x=>x.id==='water-older').checks.includes('2026-12-19'));
  assert.ok(stored.find(x=>x.id==='water').checks.includes('2026-12-20'));
  assert.equal(stored.find(x=>x.id==='retired').deleted,true);
  const ticks=daily.locator('[data-ritual-complete^=water]');assert.equal(await ticks.count(),6);await ticks.nth(1).click();await daily.getByText('1/6 done',{exact:true}).waitFor();
  await page.reload();await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();await daily.getByText('1/6 done',{exact:true}).waitFor();assert.equal(await daily.locator('[data-edit-ritual^=water]').count(),1);
  await daily.locator('[data-edit-ritual^=water]').click();await form.locator('[data-delete-ritual]').click();await page.locator('#confirm-action').click();
  await daily.locator('[data-edit-ritual^=water]').waitFor({state:'detached'});
  stored=(await data()).habits;assert.ok(waterids.every(id=>stored.find(x=>x.id===id)?.deleted&&stored.find(x=>x.id===id)?.presenceChange?.deleted),'all underlying aliases retired and preserved');
  await page.reload();await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();
  assert.equal(await daily.locator('[data-edit-ritual^=water]').count(),0);assert.equal(await daily.locator('.ritual-title[data-edit-ritual^=gym]').count(),1);assert.equal(await daily.locator('[data-edit-ritual=gym-alias]').count(),1);
  const week=page.locator('[data-view=week]:visible,[data-mobile-view=week]:visible').first();await week.click();await page.locator('.week-period').waitFor();assert.equal(await page.locator('[data-edit-ritual^=water]').count(),0);
  assert.deepEqual(errors,[]);console.log(width+'x'+height+': old duplicate schedules, history, tick, delete and restart preserved; separate routines kept.');await page.close();
 }
}finally{await browser.close();}

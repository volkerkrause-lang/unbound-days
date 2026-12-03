import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',timezoneId:'Europe/London',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-conditional-fixture'))return;
   sessionStorage.setItem('form-conditional-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Date plan',[{id:'existing',type:'note',title:'Existing notes'}]);
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const library=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
  };
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  const open=id=>page.locator(`[data-planner-open="${id}"]`).first().click();
  await page.clock.setFixedTime(new Date('2026-03-29T12:00:00Z'));
  await page.goto(url);await library();await open('sample');
  const canvas=page.locator('[data-custom-page]');
  await page.locator('[data-custom-add="milestone"]').click();
  await page.locator('[data-custom-add="days-since"]').click();
  const tracker=type=>canvas.locator('[data-form-date-tracker="'+type+'"]');
  const mile=tracker('milestone'),since=tracker('days-since');
  const target=mile.locator('input[type="date"]'),start=since.locator('input[type="date"]');
  const completed=mile.getByRole('checkbox',{name:'Mark complete'});
  const assertOutput=async(card,value)=>assert.equal((await card.locator('output').textContent())?.trim(),value);
  await assertOutput(mile,'Choose a target date');
  await assertOutput(since,'Choose a start date');
  await target.fill('2026-03-28');await assertOutput(mile,'1 day overdue');
  await start.fill('2026-03-31');await assertOutput(since,'Starts in 2 days');
  await start.fill('2026-03-28');await assertOutput(since,'1 day elapsed');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await completed.check();await assertOutput(mile,'Completed');
  await page.reload();await library();await open('sample');
  assert.equal(await target.inputValue(),'2026-03-28');
  assert.equal(await start.inputValue(),'2026-03-28');
  assert.equal(await completed.isChecked(),true);
  await completed.uncheck();await target.fill('2026-03-29');await assertOutput(mile,'Due today');
  await target.fill('');await assertOutput(mile,'Choose a target date');
  await start.fill('2026-03-29');await assertOutput(since,'Starts today');
  const saved=await entries(),def=JSON.parse(saved['form:sample:custom-definition']);
  assert.deepEqual(def.components.map(c=>c.type).sort(),['days-since','milestone','note']);
  assert.ok(!JSON.stringify(def).includes('2026-03-29'));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).events.length),0);
  assert.deepEqual(errors,[]);
  console.log(name+': inserted date trackers, verified local dates and reload, no appointment created.');
  await page.close();
 }
}finally{await browser.close();}

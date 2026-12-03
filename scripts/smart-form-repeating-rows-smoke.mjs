import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({timezoneId:'Europe/London',viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00Z'));
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-repeat-table-fixture'))return;
   sessionStorage.setItem('form-repeat-table-fixture','yes');
   const definition={version:1,title:'Visits',components:[{id:'log',type:'table',title:'Visit log',columns:[{id:'visits',type:'text',label:'Visit'},{id:'date',type:'date',label:'Date'}]}]};
   const entries={'form:sample:type':'custom','form:sample:title':'Visits','form:sample:custom-definition':JSON.stringify(definition),'form:sample:custom:log:table:order':'["manual"]','form:sample:custom:log:table:cell:manual:visits':'Keep this visit'};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async(reload=false)=>{
   if(reload)await page.goto(url);
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
   await page.locator('[data-planner-open="sample"]').first().click();
  };
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  const select=page.getByRole('combobox',{name:'Repeat row',exact:true}),rows=page.locator('[data-smart-row]');
  const configure=async value=>{
   await page.locator('.custom-table-repeat summary').click();
   await select.selectOption(value);
  };
  const period=id=>page.locator(`[data-smart-row="repeat-weekly-${id}"]`);
  await open(true);
  await configure('weekly');
  assert.equal(await rows.count(),1);
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await period('2026-11-30').waitFor();
  assert.equal(await period('2026-11-30').locator('input[type=date]').inputValue(),'2026-11-30');
  await period('2026-11-30').locator('input[type=text]').fill('Checked on this visit');
  await open(true);
  assert.equal(await rows.count(),2);
  assert.equal(await period('2026-11-30').locator('input[type=text]').inputValue(),'Checked on this visit');
  await period('2026-11-30').getByRole('button',{name:/Remove row/}).click();
  await open(true);
  assert.equal(await period('2026-11-30').count(),0);
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await open();
  await period('2026-12-21').waitFor();
  assert.equal(await rows.count(),2);
  assert.equal(await period('2026-12-07').count(),0);
  assert.equal(await period('2026-12-14').count(),0);
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await configure('');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'));
  await open(true);
  assert.equal(await rows.count(),2);
  assert.equal(await period('2026-12-28').count(),0);
  const stored=await entries();
  assert.equal(stored['form:sample:custom:log:table:cell:manual:visits'],'Keep this visit');
  assert.equal(stored['form:sample:custom:log:table:recurrence'],undefined);
  assert.deepEqual(errors,[]);
  console.log(name+': opt-in, one row per period, deletion, no backfill, and disabling all passed');
  await page.close();
 }
}finally{await browser.close();}

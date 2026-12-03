import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({timezoneId:'Europe/London',viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-calendar-time-fixture'))return;
   sessionStorage.setItem('form-calendar-time-fixture','yes');
   const definition={version:1,title:'Visits',components:[{id:'visit',type:'milestone',title:'Visit date'},{id:'arrival',type:'time',title:'Arrival time'}]};
   const entries={'form:sample:type':'custom','form:sample:title':'Visits','form:sample:custom-definition':JSON.stringify(definition),'form:sample:custom:visit:value':'2040-12-31'};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
   await page.locator('[data-planner-open="sample"]').first().click();
  };
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const links=page.locator('[data-custom-component="visit"] .custom-form-links');
  const expand=async()=>{if(await links.getAttribute('open')===null)await links.locator('summary').click();};
  const event=page.locator('#event-form'),start=event.locator('[name="time"]'),end=event.locator('[name="endTime"]'),endDate=event.locator('[name="endDate"]');
  const arrival=page.locator('[data-custom-component="arrival"] input[type=time]');
  const choose=label=>links.getByRole('button',{name:label,exact:true}).click();
  const cancel=()=>event.getByRole('button',{name:'Cancel',exact:true}).click();
  await open();await expand();await choose('Add to calendar');
  assert.equal(await start.inputValue(),'');await cancel();
  await expand();await links.getByRole('combobox',{name:'Start time for new events'}).selectOption('arrival');
  await choose('Set a reminder');
  assert.equal(await start.inputValue(),'09:00');
  assert.equal(await event.locator('[name="reminder"]').inputValue(),'1440');await cancel();
  await arrival.fill('23:55');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await expand();await choose('Set a reminder');
  assert.equal(await start.inputValue(),'23:55');
  assert.equal(await end.inputValue(),'00:10');
  assert.equal(await endDate.inputValue(),'2041-01-01');
  assert.equal(await event.locator('[name="reminder"]').inputValue(),'1440');await cancel();
  assert.deepEqual((await notebook()).events,[]);
  await expand();await choose('Add to calendar');
  assert.equal(await start.inputValue(),'23:55');
  assert.equal(await event.locator('[name="destination"]').inputValue(),'local');
  await event.getByRole('button',{name:'Save appointment',exact:true}).click();
  await event.waitFor({state:'hidden'});
  const saved=await notebook();
  assert.equal(saved.events[0].time,'23:55');assert.equal(saved.events[0].endDate,'2041-01-01');
  assert.equal(saved.events[0].endTime,'00:10');assert.equal(saved.events[0].lastDate,'2041-01-01');
  await open();await arrival.fill('15:20');
  await expand();await choose('Open linked event');
  assert.equal(await start.inputValue(),'23:55');await cancel();
  assert.deepEqual((await notebook()).events,saved.events);
  assert.deepEqual(errors,[]);
  console.log(name+': optional time, reminder fallback, midnight draft, cancel, and existing event preservation passed');
  await page.close();
 }
}finally{await browser.close();}

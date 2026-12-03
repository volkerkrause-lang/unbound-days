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
   if(sessionStorage.getItem('form-calendar-date-review-fixture'))return;
   sessionStorage.setItem('form-calendar-date-review-fixture','yes');
   const definition={version:1,presentation:'form',title:'Visits',components:[
    {id:'visit',type:'milestone',title:'Visit date'},{id:'series',type:'date',title:'Repeating review'}
   ]};
   const base='form:sample:custom:';
   const entries={'form:sample:type':'custom','form:sample:title':'Visits','form:sample:custom-definition':JSON.stringify(definition),[base+'visit:value']:'2040-12-31',[base+'visit:calendar-event']:'event-qa',[base+'series:value']:'2040-12-31',[base+'series:calendar-event']:'event-series'};
   const events=[
    {id:'event-qa',title:'Local appointment',date:'2040-12-31',endDate:'2041-01-01',lastDate:'2040-12-31',time:'23:55',endTime:'00:00',notes:'This detail stays',reminder:'30',repeat:'none',category:'work'},
    {id:'event-series',title:'Repeating appointment',date:'2040-12-03',endDate:'2040-12-03',repeat:'weekly',category:'personal'}
   ];
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events,notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
   await page.locator('[data-planner-open="sample"]').first().click();
  };
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const field=id=>page.locator(`[data-custom-component="${id}"]`);
  const details=id=>field(id).locator('.custom-form-links');
  const expand=async id=>{if(await details(id).getAttribute('open')===null)await details(id).locator('summary').click();};
  const input=field('visit').locator('input[type="date"]');
  const review=id=>details(id).getByRole('button',{name:'Review date change',exact:true});
  const modal=page.locator('#modal');
  await open();
  const original=(await notebook()).events;
  await expand('series');assert.equal(await review('series').count(),0);
  await expand('visit');assert.equal(await review('visit').count(),0);
  await input.fill('2041-02-03');await input.blur();
  await expand('visit');await review('visit').click();
  await modal.getByText('31 Dec 2040 23:55 to 1 Jan 2041 00:00',{exact:true}).waitFor();
  await modal.getByText('3 Feb 2041 23:55 to 4 Feb 2041 00:00',{exact:true}).waitFor();
  assert.deepEqual((await notebook()).events,original);
  await modal.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.deepEqual((await notebook()).events,original);
  await expand('visit');await review('visit').click();
  await modal.getByRole('button',{name:'Save date change',exact:true}).click();
  const saved=await notebook();
  assert.deepEqual(saved.events,[{...original[0],date:'2041-02-03',endDate:'2041-02-04',lastDate:'2041-02-03'},original[1]]);
  assert.equal(saved.entries['form:sample:custom:visit:calendar-event'],'event-qa');
  await open();await expand('visit');assert.equal(await review('visit').count(),0);
  await details('visit').getByRole('button',{name:'Open linked event',exact:true}).click();
  assert.equal(await page.locator('#event-form [name=date]').inputValue(),'2041-02-03');
  assert.equal(await page.locator('#event-form [name=notes]').inputValue(),'This detail stays');
  assert.deepEqual(errors,[]);
  console.log(name+': explicit date review, cancellation, duration and original link passed.');
  await page.close();
 }
}finally{await browser.close();}

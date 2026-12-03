import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('record-views-fixture'))return;
   sessionStorage.setItem('record-views-fixture','yes');
   const base='form:trip:custom:records:table';
   const columns=[{id:'title',label:'Item',type:'text'},{id:'cost',label:'Cost',type:'number',aggregate:'sum'},{id:'due',label:'Due',type:'date'},{id:'booked',label:'Booked',type:'date'},{id:'fee',label:'Fee',type:'number'}];
   const entries={'form:trip:type':'custom','form:trip:title':'Trip costs',
    'form:trip:custom-definition':JSON.stringify({version:1,title:'Trip costs',presentation:'form',components:[{id:'records',type:'table',title:'Bookings',columns}]}),
    [base+':order']:'["train","room"]',[base+':cell:train:title']:'Train',[base+':cell:train:cost']:'15',
    [base+':cell:train:due']:'2040-05-04',[base+':cell:train:fee']:'2',[base+':cell:room:fee']:'-1',[base+':cell:room:title']:'Hotel',[base+':cell:room:cost']:'20',[base+':cell:room:booked']:'2040-05-02'};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const sheet=async()=>{
   await page.goto(url);const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();await page.locator('[data-planner-open="trip"]').click();
  };
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  const now=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const mode=label=>page.getByRole('group',{name:'Record view'}).getByRole('button',{name:label,exact:true});
  const total=page.locator('[data-custom-table-total]');
  const groups=()=>page.locator('[data-table-date-group]').evaluateAll(elements=>elements.map(el=>el.dataset.tableDateGroup));
  const hotel=page.locator('[data-smart-row="room"]');
  await sheet();await page.locator('.custom-record-table').waitFor();
  assert.equal(await total.textContent(),'35');
  await mode('Cards').click();
  assert.equal(await page.locator('.custom-record-table').count(),0);
  assert.equal(await page.locator('.custom-table-card').count(),2);
  await page.getByLabel('Cost, row 2',{exact:true}).fill('25');
  assert.equal(await total.textContent(),'40');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await mode('Date agenda').click();
  assert.deepEqual(await groups(),['2040-05-04','']);
  await hotel.getByLabel('Due, row 2',{exact:true}).fill('2040-05-03');
  assert.deepEqual(await groups(),['2040-05-03','2040-05-04']);
  await page.getByLabel('Group by date column').selectOption('booked');
  assert.deepEqual(await groups(),['2040-05-02','']);
  await hotel.getByRole('button',{name:'Remove row 2'}).click();
  assert.equal(await total.textContent(),'15');
  await page.getByRole('button',{name:'Undo row removal'}).click();
  assert.equal(await total.textContent(),'40');
  assert.equal((await entries())['form:trip:custom:records:table:order'],'["train","room"]');
  assert.equal((await now()).events.length,0);
  await sheet();
  assert.equal(await mode('Date agenda').getAttribute('aria-pressed'),'true');
  assert.equal(await page.getByLabel('Group by date column').inputValue(),'booked');
  await mode('Table').click();
  assert.equal(await page.getByLabel('Cost, row 2',{exact:true}).inputValue(),'25');
  assert.equal(await page.getByLabel('Due, row 2',{exact:true}).inputValue(),'2040-05-03');
  assert.equal(await total.textContent(),'40');
  await mode('Chart').click();
  assert.equal(await page.locator('[data-custom-table-cell]').count(),0);
  const stat=name=>page.locator(`[data-chart-stat="${name}"]`);
  assert.equal(await stat('total').textContent(),'40');
  assert.equal(await stat('average').textContent(),'20');
  await page.getByLabel('Chart number column').selectOption('fee');
  assert.equal(await stat('total').textContent(),'1');
  assert.equal(await stat('count').textContent(),'2');
  const minus=page.locator('[data-chart-row="room"]');
  assert.equal(await minus.locator('strong').textContent(),'-1');
  assert.equal(await minus.locator('.custom-chart-track i').getAttribute('style'),'--bar-start:25%;--bar-width:25%');
  await mode('Cards').click();
  await page.getByLabel('Fee, row 2',{exact:true}).fill('-3');
  await mode('Chart').click();
  assert.equal(await stat('total').textContent(),'-1');
  assert.equal(await stat('average').textContent(),'-0.5');
  assert.equal(await page.getByLabel('Chart number column').inputValue(),'fee');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  assert.deepEqual(errors,[]);
  console.log(name+': table/cards/agenda/chart share edits, signed bars and summaries passed');
  await page.close();
 }
}finally{await browser.close();}

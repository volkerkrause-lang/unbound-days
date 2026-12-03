import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('budget-plan-review-fixture'))return;
   sessionStorage.setItem('budget-plan-review-fixture','yes');
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   const item={id:'sample-row',name:'Train tickets',planned:5600,actual:4300,actualEntered:true,frequency:'One-off',dueDate:'2040-05-04'};
   const month={name:'Holiday costs',confirmed:true,mode:'simple',openingBalance:null,categories:[{id:'travel',name:'Travel',kind:'expense',items:[item,{...item,id:'monthly-row',name:'Regular payment',frequency:'Monthly'}]}]};
   const budget={version:1,active:'2040-05',months:{'2040-05':month,'2040-06':{...month,categories:[{...month.categories[0],items:[{...item,planned:9900}]}]}},goals:[],debts:[]};
   const entries={'form:example-budget:type':'household-budget','form:example-budget:title':'Test budget','budget:example-budget:data':JSON.stringify(budget)};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]');
   if(await cover.isVisible())await cover.click();
   await page.locator('[data-section="goals"]').click();
   await page.locator('[data-planner-choice="custom"]').click();
  };
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const rows=async()=>JSON.parse((await notebook()).entries['budget:example-budget:data']);
  const link=page.locator('.custom-budget-link'),chooser=page.locator('#smart-budget-link-form'),modal=page.locator('#modal');
  await open();await page.locator('[data-custom-new]').click();
  await page.locator('[data-custom-add="currency"]').click();
  const field=page.locator('input[data-custom-number]');
  await field.fill('12.50');
  await link.locator('summary').click();
  await link.getByRole('button',{name:'Link a budget entry'}).click();
  await chooser.getByLabel('Budget entry').selectOption({label:'2040-05 · Travel · Train tickets'});
  await chooser.getByRole('button',{name:'Save link'}).click();
  const original=await rows(),review=link.getByRole('button',{name:'Review planned amount',exact:true});
  await review.click();
  await modal.getByText('£56.00',{exact:true}).waitFor();await modal.getByText('£12.50',{exact:true}).waitFor();
  assert.deepEqual(await rows(),original);
  await modal.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.deepEqual(await rows(),original);
  await page.getByLabel('Currency unit').selectOption('EUR');
  assert.equal(await review.count(),0);
  await page.getByLabel('Currency unit').selectOption('GBP');
  await review.click();await modal.getByRole('button',{name:'Save planned amount',exact:true}).click();
  await link.getByText('£12.50',{exact:true}).waitFor();
  const after=await rows();
  assert.deepEqual(after.months['2040-05'].categories[0].items,[{...original.months['2040-05'].categories[0].items[0],planned:1250},original.months['2040-05'].categories[0].items[1]]);
  assert.deepEqual(after.months['2040-06'],original.months['2040-06']);
  const id=Object.keys((await notebook()).entries).find(key=>key.endsWith(':budget-row')).split(':')[1];
  await open();await page.locator(`[data-planner-open="${id}"]`).first().click();
  await link.getByText('£12.50',{exact:true}).waitFor();
  await link.getByText('£43.00',{exact:true}).waitFor();
  await link.getByRole('button',{name:'Change budget link'}).click();
  await chooser.getByLabel('Budget entry').selectOption({label:'2040-05 · Travel · Regular payment'});
  await chooser.getByRole('button',{name:'Save link'}).click();
  assert.equal(await review.count(),0);
  assert.deepEqual(errors,[]);
  console.log(name+': explicit planned amount, cancel, scope, actuals and recurring guard passed.');
  await page.close();
 }
}finally{await browser.close();}

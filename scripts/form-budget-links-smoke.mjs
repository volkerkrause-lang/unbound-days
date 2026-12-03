import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('budget-link-fixture'))return;
   sessionStorage.setItem('budget-link-fixture','yes');
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   const item={id:'sample-row',name:'Train tickets',planned:5600,actual:4300,actualEntered:true,frequency:'One-off',dueDate:'2040-05-04'};
   const month={name:'Holiday costs',confirmed:true,mode:'simple',openingBalance:null,categories:[{id:'travel',name:'Travel',kind:'expense',items:[item]}]};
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
  const link=page.locator('.custom-budget-link'),dialog=page.locator('#smart-budget-link-form');
  await open();await page.locator('[data-custom-new]').click();
  await page.locator('[data-custom-add="currency"]').click();
  await page.locator('input[data-custom-number]').fill('12.5');
  const initial=await rows();
  await link.locator('summary').click();
  await link.getByRole('button',{name:'Link a budget entry'}).click();
  await dialog.getByRole('button',{name:'Cancel'}).click();
  assert.equal(Object.keys((await notebook()).entries).filter(k=>k.endsWith(':budget-row')).length,0);
  await link.getByRole('button',{name:'Link a budget entry'}).click();
  await dialog.getByLabel('Budget entry').selectOption({label:'2040-05 · Travel · Train tickets'});
  await dialog.getByRole('button',{name:'Save link'}).click();
  await link.getByText('£56.00',{exact:true}).waitFor();
  await link.getByText('£43.00',{exact:true}).waitFor();
  assert.deepEqual(await rows(),initial);
  const originalForm=Object.keys((await notebook()).entries).find(k=>k.endsWith(':budget-row')).split(':')[1];
  const reopen=async()=>{await open();await page.locator(`[data-planner-open="${originalForm}"]`).first().click();};
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await link.getByRole('button',{name:'Open Budget Planner'}).click();
  await page.getByRole('heading',{name:'Budget Planner',exact:true}).waitFor();
  const amount=page.locator('[data-budget-field="planned"][data-budget-item="sample-row"]');
  await amount.fill('64.50');await amount.blur();
  assert.equal((await rows()).months['2040-05'].categories[0].items[0].planned,6450);
  await reopen();await link.getByText('£64.50',{exact:true}).waitFor();
  assert.equal(await page.locator('input[data-custom-number]').inputValue(),'12.5');
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await page.locator('[data-custom-form-duplicate]').click();
  assert.equal(await link.getByRole('button',{name:'Open Budget Planner'}).count(),0);
  await reopen();await link.getByRole('button',{name:'Unlink budget entry'}).click();
  assert.equal((await rows()).months['2040-05'].categories[0].items[0].planned,6450);
  assert.equal(Object.keys((await notebook()).entries).filter(k=>k.endsWith(':budget-row')).length,0);
  assert.deepEqual(errors,[]);
  console.log(name+': existing budget link, cancellation, source edit, reload, independent copy and unlink passed');
  await page.close();
 }
}finally{await browser.close();}

import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[390,844],[820,1180],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,serviceWorkers:'block',reducedMotion:'reduce',ignoreHTTPSErrors:!!proxy});
  await page.clock.setFixedTime(new Date('2026-12-04T12:00:00Z'));
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('forecast-reconciliation'))return;
   sessionStorage.setItem('forecast-reconciliation','yes');
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   const bill=(id,name,planned,extra={})=>({id,name,planned,fixed:true,frequency:'Monthly',...extra});
   const month=(name,openingBalance,costs)=>({name,openingBalance,view:'cashflow',confirmed:true,categories:[
    {id:'income',name:'Income',kind:'income',items:[bill('salary','Test salary',220000)]},
    {id:'bills',name:'Bills',kind:'expense',items:costs}
   ]});
   const months={
    '2026-11':month('November',220000,[bill('net','Broadband',4500,{dueDay:9}),bill('power','Power',7500),bill('same-day','Payday bill',10000,{paymentTiming:'payday'})]),
    '2026-12':month('December',null,[bill('net-dec','Broadband',4500,{recurringId:'net'}),bill('power-dec','Power',7500,{recurringId:'power',dueDay:11}),bill('loan-dec','Loan',8500),bill('card-dec','Card',2000,{dueDay:13})])
   };
   const entries={'form:sample:type':'household-budget','form:sample:title':'Sample budget','budget:sample:data':JSON.stringify({version:1,active:'2026-11',paydayMode:'last-working-day',months,goals:[],debts:[]})};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],ink:{},trash:[],bookmarks:[],settings:{cover:0},entries}));
  });
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action=open]'),planning=page.locator('.section-tabs [data-section=goals]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice=forms]').click();
   await page.locator('[data-planner-open=sample]').first().click();
  };
  await open();
  const status=page.locator('[data-budget-cycle-balance]'),lookup=page.getByLabel('Check the balance on a date');
  assert.equal(await lookup.inputValue(),'2026-12-04');
  assert.equal(await status.textContent(),'£4,300.00');
  const timing=page.getByLabel('Starting balance includes payday income?');
  await timing.selectOption('after-income');
  assert.equal(await status.textContent(),'£2,100.00');
  assert.equal(await page.locator('.budget-cashflow-income strong').textContent(),'£2,200.00');
  assert.equal(await page.getByText('Included in starting balance',{exact:true}).count(),1);
  const warnings=page.locator('.budget-cashflow-warning');
  assert.match(await warnings.textContent(),/1 entry has no usual payment day/);
  assert.match(await warnings.textContent(),/Loan.*December 2026 budget/);
  const day=page.getByRole('spinbutton',{name:'Payment day for Loan in December 2026',exact:true});
  await day.fill('12');await day.blur();
  assert.equal(await warnings.count(),0);
  await lookup.fill('2026-12-30');
  if(await status.textContent()!=='£1,875.00')await lookup.dispatchEvent('change');
  assert.equal(await status.textContent(),'£1,875.00');
  assert.equal(await page.locator('[data-budget-cycle-deducted]').textContent(),'£325.00 in scheduled expenses through this date');
  assert.equal(await page.locator('[data-budget-cycle-remaining]').textContent(),'£0.00');
  const budget=await page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['budget:sample:data']));
  assert.equal(budget.months['2026-12'].categories[1].items.find(i=>i.id==='loan-dec').dueDay,12);
  assert.equal(budget.months['2026-12'].categories[1].items.find(i=>i.id==='net-dec').dueDay,undefined);
  await open();assert.equal(await timing.inputValue(),'after-income');
  assert.equal(await warnings.count(),0);
  assert.deepEqual(errors,[]);
  console.log(`${width}px: November income counted once; December bills deducted and exact-month changes survive reload.`);
  await page.close();
 }
}finally{await browser.close();}

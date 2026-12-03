import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const origin=new URL(url).origin;
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('budget-payday-fixture'))return;
   sessionStorage.setItem('budget-payday-fixture','yes');
   const month=(name,openingBalance,categories)=>({name,confirmed:true,openingBalance,mode:'simple',categories});
   const expense=(id,name,items)=>({id,name,kind:'expense',items});
   const bill=(id,name,planned,dueDay,fixed=true)=>({id,name,planned,dueDay,fixed,frequency:'Monthly'});
   const budget={version:1,active:'2027-02',months:{
    '2027-02':month('February costs',null,[{id:'income',name:'Income',kind:'income',items:[{id:'salary',name:'Salary',planned:250000,frequency:'Monthly'}]},expense('bills','Fixed costs',[bill('loan','Example loan',10000,28),bill('other','Another bill',1000,5)])]),
    '2027-03':month('March costs',null,[{id:'income',name:'Income',kind:'income',items:[{id:'salary-next',name:'Salary',planned:250000,frequency:'Monthly'}]},expense('bills','Fixed costs',[bill('rent','Rent',70000,5),bill('card','Credit card',25000,20)]),expense('flex','One-off costs',[bill('dentist','Appointment',7500,22,false)])]),
    '2027-05':month('May costs',null,[{id:'income',name:'Income',kind:'income',items:[{id:'salary-may',name:'Salary',planned:250000,frequency:'Monthly'}]}]),
    '2027-06':month('June costs',null,[{id:'income',name:'Income',kind:'income',items:[{id:'salary-june',name:'Salary',planned:250000,frequency:'Monthly'}]}])
   },goals:[],debts:[]};
   const entries={'form:qa:type':'household-budget','form:qa:title':'Sample budget','budget:qa:data':JSON.stringify(budget)};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const budget=()=>page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['budget:qa:data']));
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]');await cover.or(page.locator('.section-tabs [data-section="goals"]')).first().waitFor();if(await cover.isVisible())await cover.click();
   await page.locator('[data-section="goals"]').click();
   await page.locator('[data-planner-choice="forms"]').click();
   await page.locator('[data-planner-open="qa"]').first().click();
  };
  await open();
  const setup=page.locator('[data-budget-action="add-row-debt"][data-budget-item="loan"]'),form=page.locator('#budget-debt-form');
  const amount=page.locator('[data-budget-field="planned"][data-budget-item="loan"]');
  await setup.click();
  assert.equal(await form.locator('[name="name"]').inputValue(),'Example loan');
  await form.locator('[name="balance"]').fill('400');
  await form.locator('[name="balanceDate"]').fill('2027-02-15');
  await form.locator('[name="nextPaymentDate"]').fill('2027-02-28');
  await form.getByRole('button',{name:'Save debt',exact:true}).click();
  const inline=page.locator('[data-budget-row-debt-summary="loan"]');
  assert.match(await inline.textContent(),/£400.00 as of 15 Feb 2027.*Estimated payoff:.*4 payments/);
  assert.equal(await amount.inputValue(),'100.00');
  const saved=await budget();assert.equal(saved.debts.length,1);
  assert.deepEqual(saved.months['2027-02'].categories[1].items.map(i=>i.id),['loan','other']);
  await page.locator('.budget-view-menu summary').click();
  await page.locator('[data-budget-view="cashflow"]').click();
  await page.getByLabel('Payday schedule').selectOption('last-weekday');
  const heading=page.locator('.budget-cashflow-heading h3');
  assert.match(await heading.textContent(),/26 Feb.*30 Mar/);
  const forecast=page.locator('[data-budget-cycle-balance]');
  assert.equal(await forecast.textContent(),'Not available');
  const start=page.getByRole('spinbutton',{name:'Starting balance before payday'});
  await start.fill('100');await start.blur();
  const on=page.getByLabel('Check the balance on a date');
  await on.fill('2027-03-10');await on.dispatchEvent('change');
  assert.equal(await forecast.textContent(),'£1,800.00');
  assert.equal(await page.locator('[data-budget-cycle-remaining]').textContent(),'£325.00');
  await on.fill('2027-03-22');await on.dispatchEvent('change');
  assert.equal(await forecast.textContent(),'£1,475.00');
  assert.equal(await page.locator('[data-budget-cycle-end]').textContent(),'£1,475.00');
  const cycle=await budget();assert.equal(cycle.paydayMode,'last-weekday');
  assert.deepEqual(cycle.months['2027-03'],saved.months['2027-03'],'forecast does not change the subsequent month');
  await open();assert.equal(await page.getByLabel('Payday schedule').inputValue(),'last-weekday');
  assert.equal(await page.locator('[data-budget-cycle-end]').textContent(),'£1,475.00');
  await page.getByText('Manage Budget',{exact:true}).click();
  const monthSelector=page.locator('input[data-budget-active-month]');
  await monthSelector.fill('2027-05');
  if((await budget()).active!=='2027-05')await monthSelector.dispatchEvent('change');
  assert.equal((await budget()).active,'2027-05');
  await page.locator('.budget-view-menu summary').click();
  await page.locator('[data-budget-view="cashflow"]').click();
  assert.match(await heading.textContent(),/31 May.*29 Jun/);
  await page.getByLabel('Payday schedule').selectOption('last-working-day');
  assert.match(await heading.textContent(),/28 May.*29 Jun/);
  await open();assert.equal(await page.getByLabel('Payday schedule').inputValue(),'last-working-day');
  assert.match(await heading.textContent(),/28 May.*29 Jun/);
  assert.deepEqual(errors,[]);
  console.log(name+': exact-row debt without duplication, weekday/England bank-holiday pay cycle and date-balance forecast passed');
  await page.close();
 }
} finally {await browser.close();}

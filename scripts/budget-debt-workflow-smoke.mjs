import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const origin=new URL(url).origin;
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('debt-workflow-fixture'))return;
   sessionStorage.setItem('debt-workflow-fixture','yes');
   const savedRows=[{id:'ordinary',name:'Preserve me',planned:3700,frequency:'Monthly'}];
   const budget={version:1,active:'2040-05',months:{'2040-05':{name:'Sample budget',confirmed:true,mode:'simple',categories:[
    {id:'visible',name:'Regular costs',kind:'expense',items:savedRows},
    {id:'archived',name:'Old costs',kind:'expense',archived:true,items:[{id:'historic',name:'Historic sample',planned:7}]}
   ]}},goals:[],debts:[]};
   const entries={'form:qa:type':'household-budget','form:qa:title':'Sample budget','budget:qa:data':JSON.stringify(budget)};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const budget=()=>page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['budget:qa:data']));
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]');if(await cover.isVisible())await cover.click();
   await page.locator('[data-section="goals"]').click();
   await page.locator('[data-planner-choice="forms"]').click();
   await page.locator('[data-planner-open="qa"]').first().click();
  };
  await open();
  const link=page.locator('[data-budget-action="debt-shortcut"]'),form=page.locator('#budget-debt-form');
  assert.equal(await page.locator('[data-budget-action="archive-category"]').count(),0);
  const initial=(await budget()).months['2040-05'].categories;
  assert.equal(initial[1].archived,true);
  assert.equal(await link.textContent(),'Debt & Repayments');await link.click();
  const newDebt=page.getByRole('button',{name:'+ Add debt',exact:true});
  await newDebt.click();
  const preview=form.locator('[data-debt-payoff-preview]');
  await form.locator('[name="name"]').fill('Synthetic debt');
  assert.deepEqual(await form.locator('[name="category"] option').allTextContents(),['Personal loan','Credit card','Tax repayment','Family loan','Interest-free arrangement','Other']);
  await form.locator('[name="category"]').selectOption({label:'Credit card'});
  await form.locator('[name="balance"]').fill('1200.00');
  await form.locator('[name="balanceDate"]').fill('2040-05-01');
  await form.locator('[name="nextPaymentDate"]').fill('2040-06-01');
  await form.locator('[name="repayment"]').fill('300.00');
  await preview.getByText('Estimated payoff: 4 payments · September 2040 · £0.00 estimated interest.',{exact:true}).waitFor();
  await form.locator('[name="annualRate"]').fill('12');
  await preview.getByText(/Estimated payoff: 5 payments/).waitFor();
  assert.equal((await budget()).debts.length,0);
  await form.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal((await budget()).debts.length,0);
  await newDebt.click();
  await form.locator('[name="name"]').fill('Synthetic debt');
  await form.locator('[name="category"]').selectOption({label:'Credit card'});
  await form.locator('[name="balance"]').fill('1200.00');
  await form.locator('[name="balanceDate"]').fill('2040-05-01');
  await form.locator('[name="nextPaymentDate"]').fill('2040-06-01');
  await form.locator('[name="repayment"]').fill('300.00');
  await form.getByRole('button',{name:'Save debt',exact:true}).click();
  const card=page.locator('.debt-card');
  await card.getByText(/4 payments/).first().waitFor();
  const saved=await budget();assert.equal(saved.debts.length,1);assert.equal(saved.debts[0].currentBalance,120000);
  assert.deepEqual(saved.months['2040-05'].categories,initial);
  await open();
  if(!await card.isVisible())await link.click();
  assert.equal(await card.getByRole('textbox',{name:'Debt or creditor name'}).inputValue(),'Synthetic debt');
  await link.click();assert.equal(await page.locator('[data-budget-action="archive-category"]').count(),0);
  assert.deepEqual(errors,[]);
  console.log(name+': debt shortcut, preview, cancellation, saved payoff and preserved categories passed');
  await page.close();
 }
} finally {await browser.close();}

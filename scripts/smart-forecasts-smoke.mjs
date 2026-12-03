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
   if(sessionStorage.getItem('forecasts-fixture'))return;
   sessionStorage.setItem('forecasts-fixture','yes');
   const components=[...Object.entries({saved:'Saved already',target:'Target amount',monthly:'Monthly deposit',debt:'Remaining balance',payment:'Regular payment'}).map(([id,title])=>({id,title,type:'currency'})),{id:'rate',type:'percentage',title:'Annual rate'},{id:'saving-calc',type:'calculation',title:'Savings estimate'},{id:'debt-calc',type:'calculation',title:'Debt estimate'}];
   const entries={'form:money:type':'custom','form:money:title':'Sample forecasts','form:money:custom-definition':JSON.stringify({version:1,title:'Sample forecasts',components})};
   for(const [id,value] of Object.entries({saved:'200',target:'1000',monthly:'200',debt:'1200',payment:'300',rate:'12'}))entries['form:money:custom:'+id+':value']=value;
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   await page.goto(url);const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();await page.locator('[data-planner-open="money"]').click();
  };
  await open();
  const savings=page.locator('[data-custom-component="saving-calc"]'),debt=page.locator('[data-custom-component="debt-calc"]');
  const result=block=>block.locator('[data-custom-result]').textContent();
  await savings.getByLabel('Operation').selectOption('monthsToSave');
  await savings.getByLabel('Already saved').selectOption('saved');
  await savings.getByLabel('Savings target').selectOption('target');
  await savings.getByLabel('Monthly contribution').selectOption('monthly');
  assert.equal(await result(savings),'4');
  await debt.getByLabel('Operation').selectOption('monthsToRepay');
  await debt.getByLabel('Outstanding debt').selectOption('debt');
  await debt.getByLabel('Monthly repayment').selectOption('payment');
  assert.equal(await result(debt),'4');
  await debt.getByLabel('Annual interest rate (optional)').selectOption('rate');
  assert.equal(await result(debt),'5');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await page.locator('[data-entry="form:money:custom:monthly:value"]').fill('400');
  assert.equal(await result(savings),'2');
  await page.locator('[data-entry="form:money:custom:payment:value"]').fill('10');
  assert.equal(await result(debt),'The payment does not cover the estimated interest.');
  await page.locator('[data-entry="form:money:custom:payment:value"]').fill('300');
  await open();
  assert.equal(await result(savings),'2');
  assert.equal(await result(debt),'5');
  assert.deepEqual(errors,[]);
  console.log(name+': visual savings and debt duration, optional APR, live calculations and reload passed');
  await page.close();
 }
}finally{await browser.close();}

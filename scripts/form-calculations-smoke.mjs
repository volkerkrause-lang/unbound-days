import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('forms-calc-fixture'))return;
   sessionStorage.setItem('forms-calc-fixture','yes');
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]');
   if(await cover.isVisible())await cover.click();
   await page.locator('[data-section="goals"]').click();
   await page.locator('[data-planner-choice="custom"]').click();
  };
  await open();await page.locator('[data-custom-new]').click();
  for(const type of ['currency','number','percentage','calculation'])await page.locator(`[data-custom-add="${type}"]`).click();
  const components=page.locator('[data-custom-component]');
  const [cost,qty,pct,resultId]=await components.evaluateAll(list=>list.map(el=>el.dataset.customComponent));
  const numeric=id=>page.locator(`[data-custom-component="${id}"] [data-custom-number]`);
  const operands=page.locator(`[data-custom-component="${resultId}"]`);
  const result=page.locator('[data-custom-result]');
  await operands.getByLabel('First field',{exact:true}).selectOption(cost);
  await operands.getByLabel('Second field',{exact:true}).selectOption(qty);
  await operands.getByLabel('Operation',{exact:true}).selectOption('multiply');
  assert.match(await result.textContent(),/Fill in/);
  await numeric(cost).fill('12.50');await numeric(qty).fill('3');await numeric(pct).fill('10');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await result.textContent(),'37.5');
  await numeric(qty).fill('4');
  assert.equal(await result.textContent(),'50');
  await open();await page.locator('[data-planner-open]').first().click();
  assert.equal(await numeric(cost).inputValue(),'12.50');
  assert.equal(await result.textContent(),'50');
  assert.equal(await page.locator('[data-custom-formula]').count(),0);
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await operands.getByLabel('First field',{exact:true}).selectOption(pct);
  await operands.getByLabel('Second field',{exact:true}).selectOption(cost);
  await operands.getByLabel('Operation',{exact:true}).selectOption('percentOf');
  assert.equal(await result.textContent(),'1.25');
  await operands.getByLabel('Operation',{exact:true}).selectOption('divide');
  await numeric(cost).fill('0');
  assert.match(await result.textContent(),/divide by zero/);
  await page.locator(`[data-custom-remove="${cost}"]`).click();
  assert.match(await result.textContent(),/was removed/);
  await page.locator('[data-custom-undo]').click();
  assert.match(await result.textContent(),/divide by zero/);
  const raw=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  assert.equal(Object.keys(raw).filter(k=>k.endsWith(':custom:'+resultId+':value')).length,0);
  assert.deepEqual(errors,[]);
  console.log(name+': numeric answers, live result, reload, percentage, validation and undo passed');
  await page.close();
 }
}finally{await browser.close();}

import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('budget-amount-fixture'))return;
   sessionStorage.setItem('budget-amount-fixture','yes');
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
   await cover.or(page.locator('.section-tabs [data-section="goals"]')).first().waitFor();
   if(await cover.isVisible())await cover.click();
   await page.locator('[data-section="goals"]').click();
   await page.locator('[data-planner-choice="custom"]').click();
  };
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const rows=async()=>JSON.parse((await notebook()).entries['budget:example-budget:data']);
  const dialog=page.locator('#smart-budget-link-form');
  await open();await page.locator('[data-custom-new]').click();
  await page.locator('[data-custom-add="reference-budget"]').click();
  await page.locator('[data-custom-add="number"]').click();
  await page.locator('[data-custom-add="calculation"]').click();
  const initial=await rows(),output=page.locator('[data-form-budget-value]'),calc=page.locator('[data-custom-result]');
  await page.getByRole('button',{name:'Link a budget entry',exact:true}).click();
  await dialog.getByLabel('Budget entry').selectOption({label:'2040-05 · Travel · Train tickets'});
  await dialog.getByRole('button',{name:'Save link'}).click();
  assert.equal(await output.textContent(),'£56.00');
  await page.locator('input[data-custom-number]').fill('12.5');
  const data=(await notebook()).entries,link=Object.keys(data).find(k=>k.endsWith(':budget-row'));
  const form=link.split(':')[1],ref=link.split(':')[3],components=JSON.parse(data[`form:${form}:custom-definition`]).components;
  await page.getByRole('combobox',{name:'First field',exact:true}).selectOption(ref);
  await page.getByRole('combobox',{name:'Second field',exact:true}).selectOption(components.find(c=>c.type==='number').id);
  assert.equal(await calc.textContent(),'68.5');
  await page.getByLabel('Budget amount to read').selectOption('actual');
  assert.equal(await output.textContent(),'£43.00');
  assert.equal(await calc.textContent(),'55.5');
  assert.deepEqual(await rows(),initial,'linking and calculating do not write to budget');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  const reopen=async()=>{await open();await page.locator(`[data-planner-open="${form}"]`).first().click();};
  const budget=async()=>{await page.getByRole('button',{name:'Open Budget Planner',exact:true}).click();await page.getByRole('heading',{name:'Budget Planner',exact:true}).waitFor();};
  await budget();
  const planned=page.locator('[data-budget-field="planned"][data-budget-item="sample-row"]');
  await planned.fill('64.50');await planned.blur();
  await reopen();
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await page.getByLabel('Budget amount to read').selectOption('planned');
  assert.equal(await output.textContent(),'£64.50');assert.equal(await calc.textContent(),'77');
  await page.getByLabel('Budget amount to read').selectOption('actual');
  const fixtureActual=value=>page.evaluate(value=>{
   const key='unbound-days-v1',notebook=JSON.parse(localStorage.getItem(key)),budgetKey='budget:example-budget:data';
   const budget=JSON.parse(notebook.entries[budgetKey]),row=budget.months['2040-05'].categories[0].items[0];
   row.actual=value;row.actualEntered=value!==null;
   notebook.entries[budgetKey]=JSON.stringify(budget);localStorage.setItem(key,JSON.stringify(notebook));
  },value);
  // The current Budget screen exposes planned edits, but not an Actual input.
  // Seed the two Actual states in the synthetic local notebook; never user data.
  await fixtureActual(0);
  await reopen();assert.equal(await output.textContent(),'£0.00');assert.equal(await calc.textContent(),'12.5');
  await fixtureActual(null);
  await reopen();assert.equal(await output.textContent(),'No actual amount entered.');assert.equal(await calc.textContent(),'No actual amount entered.');
  await budget();await page.locator('[data-budget-entry="sample-row"] .budget-entry-toggle').click();await page.locator('[data-budget-action="remove"][data-budget-item="sample-row"]').click();
  await reopen();
  assert.equal(await output.textContent(),'Link an available budget entry.');
  assert.equal(await calc.textContent(),'Link an available budget entry.');
  assert.equal((await rows()).months['2040-06'].categories[0].items[0].planned,9900,'does not fall through to the same row ID in another month');
  assert.deepEqual(errors,[]);
  console.log(name+': linked amount and calculation persisted; actual zero, blank and deletion verified.');
  await page.close();
 }
}finally{await browser.close();}

import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[390,844],[820,1180],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,serviceWorkers:'block',reducedMotion:'reduce',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const origin=new URL(url).origin;
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('pin-test'))return;
   sessionStorage.setItem('pin-test','1');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],ink:{},trash:[],bookmarks:[],settings:{cover:0},entries:{
    'form:qa:type':'custom','form:qa:title':'My test form','form:qa:saved-sheet':'yes',
    'form:budget:type':'household-budget','form:budget:title':'My budget','form:budget:saved-sheet':'yes'
   }}));
  });
  await page.goto(url);await page.locator('[data-action=open]').click();
  const nav=()=>page.locator('.section-tabs');
  const launch=async()=>{
   await nav().locator('[data-section=goals]').click();
   await page.locator('[data-planner-choice=forms]').click();
   const back=page.locator('[data-planner-categories]');if(await back.isVisible())await back.click();
  };
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  await launch();
  const manage=page.locator('[data-planner-manage]');
  if(await manage.isVisible())await manage.click();
  else {
   const toggle=page.locator('[data-planner-manage]');
   if(await toggle.count())await toggle.first().click();
  }
  const budgetCard=page.locator('.planner-record-card[data-planner-record=budget]');
  await budgetCard.locator('[data-planner-pin=budget]').click();
  await nav().locator('[data-nav-tab-id="form:budget"]').click();
  const budgetPin=page.locator('.budget-quick-actions .tab-pin-action');
  await budgetPin.getByText('Unpin tab',{exact:true}).waitFor();
  const glyph=await budgetPin.locator('path').first().getAttribute('d');
  await budgetPin.click();
  await budgetPin.getByText('Pin to tabs',{exact:true}).waitFor();
  assert.equal(await nav().locator('[data-nav-tab-id="form:budget"]').count(),0);
  assert.equal((await stored()).entries['form:budget:title'],'My budget');
  const pin=page.locator('.book-head .tab-pin-action');
  await nav().locator('[data-section=goals]').click();
  await page.locator('[data-planner-choice=custom]').click();
  const custom=page.locator('.planner-record-card[data-planner-record=qa]');
  await custom.locator('[data-planner-open=qa]').click();
  assert.equal(await pin.locator('path').first().getAttribute('d'),glyph);
  await pin.click();await nav().locator('[data-nav-tab-id="form:qa"]').waitFor();
  await pin.click();assert.equal(await nav().locator('[data-nav-tab-id="form:qa"]').count(),0);
  assert.equal((await stored()).entries['form:qa:title'],'My test form');
  for(const [category,tool] of [['travel','travel'],['cooking','meals']]){
   await launch();
   await page.locator(`[data-planner-category=${category}]`).click();
   await page.locator(`.page-content [data-planner-choice=${tool}]`).click();
   assert.equal(await pin.locator('path').first().getAttribute('d'),glyph);
   await pin.click();
   const toolTab=nav().locator(`[data-nav-tab-id="tool:${tool}"]`);
   await toolTab.waitFor();
   await nav().locator('[data-section=calendar]').click();
   await toolTab.click();
   assert.equal(await toolTab.getAttribute('aria-current'),'page');
   assert.equal(await pin.getAttribute('aria-pressed'),'true');
   await pin.click();assert.equal(await toolTab.count(),0);
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
  assert.deepEqual(errors,[]);
  console.log(`${width}px: same pin for saved, custom, budget, travel and meal tools; unpin retains forms`);
  await page.close();
 }
}finally{await browser.close();}

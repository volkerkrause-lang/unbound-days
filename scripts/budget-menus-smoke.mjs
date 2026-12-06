import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[320,680],[360,800],[430,932],[820,1180],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,serviceWorkers:'block',reducedMotion:'reduce',ignoreHTTPSErrors:!!proxy,acceptDownloads:true});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const origin=new URL(url).origin;
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   const current=new Date();
   const active=`${current.getFullYear()}-${String(current.getMonth()+1).padStart(2,'0')}`;
   const month={name:'Test budget',confirmed:true,mode:'simple',categories:[
    {id:'income',name:'Income',kind:'income',items:[{id:'salary',name:'Sample salary',planned:220000}]},
    {id:'bills',name:'Fixed costs',kind:'expense',items:[{id:'rent',name:'Sample bill',planned:95000,fixed:true}]}
   ]};
   const entries={'form:qa:type':'household-budget','form:qa:title':'Sample budget','budget:qa:data':JSON.stringify({version:1,active,months:{[active]:month},goals:[],debts:[]})};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],ink:{},trash:[],bookmarks:[],settings:{cover:0},entries}));
  });
  await page.goto(url);
  const cover=page.locator('[data-action=open]'),planning=page.locator('.section-tabs [data-section=goals]');
  await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
  await planning.click();await page.locator('[data-planner-choice=forms]').click();
  await page.locator('[data-planner-open=qa]').first().click();
  const views=page.locator('.budget-view-menu'),manage=page.locator('.budget-manage-menu'),figure=page.locator('.budget-summary');
  await figure.waitFor();
  const pin=page.locator('.budget-heading-controls .tab-pin-action'),monthSelector=page.getByLabel('Budget month',{exact:true});
  assert.equal(await page.locator('.budget-quick-actions .tab-pin-action').count(),0);
  const p=await pin.boundingBox(),m=await monthSelector.boundingBox();
  assert.ok(p.width>=44&&p.height>=44&&p.x>m.x&&Math.abs(p.y+p.height/2-m.y-m.height/2)<3,'icon is beside the month selector with a touch-sized target');
  assert.equal(await pin.locator('.form-action-label').isVisible(),false);
  await pin.click();assert.equal(await pin.getAttribute('aria-label'),'Unpin tab');
  assert.equal(await pin.evaluate(node=>document.activeElement===node),true);
  await pin.click();assert.equal(await pin.getAttribute('aria-label'),'Pin to tabs');
  assert.equal(await page.locator('.budget-heading-controls').evaluate(node=>node.scrollWidth<=node.clientWidth+1),true);

  assert.deepEqual(await figure.locator('strong').allTextContents(),['£2,200.00','£950.00','£1,250.00']);
  assert.ok((await figure.boundingBox()).y<(await views.boundingBox()).y);
  await views.locator('summary').focus();await page.keyboard.press('Enter');
  const buttons=views.getByRole('button');
  assert.deepEqual((await buttons.allTextContents()).map(t=>t.trim()),['Budget','Cash flow','Breakdown','Trends','Payments','Debt & repayments']);
  assert.equal(await buttons.locator('.budget-menu-glyph svg').count(),6);
  assert.equal(await views.locator('[aria-pressed=true] .budget-menu-current svg').count(),1);
  for(const [id,panel] of [['cashflow','.budget-cashflow'],['breakdown','.budget-breakdown'],['trends','.budget-trends'],['payments','.budget-payments'],['debts','.debt-overview'],['simple','.budget-plan-section--income']]){
   if(await views.getAttribute('open')===null)await views.locator('summary').click();
   await views.locator(`[data-budget-view=${id}]`).click();
   await page.locator(panel).first().waitFor();
  }
  await views.locator('summary').click();await manage.locator('summary').click();
  assert.equal(await views.getAttribute('open'),null);
  assert.equal(await manage.getByRole('button').locator('.budget-menu-glyph svg').count(),9);
  assert.deepEqual(await manage.getByRole('heading').allTextContents(),['Organise','Tools & export']);
  assert.equal(await manage.locator('.budget-menu-footer').getByRole('button',{name:'Delete form',exact:true}).isVisible(),true);
  assert.equal(await manage.locator('[data-budget-save-state]').isVisible(),true);
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.budget-menu')].every(el=>el.scrollWidth<=el.clientWidth+1)),true);
  await manage.getByRole('button',{name:'What-if calculator',exact:true}).click();
  await page.getByRole('heading',{name:/what-if/i}).waitFor();
  await page.locator('#modal [aria-label=Close]').click();
  if(await manage.getAttribute('open')===null)await manage.locator('summary').click();
  const dl=page.waitForEvent('download');
  await manage.getByRole('button',{name:'Export CSV',exact:true}).click();
  assert.match((await dl).suggestedFilename(),/\.csv$/);
  await manage.getByRole('button',{name:'Delete form',exact:true}).click();
  await page.getByRole('heading',{name:'Delete form?',exact:true}).waitFor();
  await page.locator('#modal').getByRole('button',{name:'Cancel',exact:true}).click();
  await figure.waitFor();
  assert.deepEqual(errors,[]);
  console.log(`${width}px: six view icons, active marker, management grouping, calculator and CSV pass.`);
  if(process.env.BUDGET_MENU_SNAPSHOT&&width===360){await views.locator('summary').click();await page.locator('.budget-secondary-controls').screenshot({path:process.env.BUDGET_MENU_SNAPSHOT});}
  await page.close();
 }
}finally{await browser.close();}

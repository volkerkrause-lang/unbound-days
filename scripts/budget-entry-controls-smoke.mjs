import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[360,800],[390,844],[820,1180],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,serviceWorkers:'block',reducedMotion:'reduce',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const origin=new URL(url).origin;await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('budget-entry-controls-fixture'))return;
   sessionStorage.setItem('budget-entry-controls-fixture','yes');
   const active='2026-11',row=(id,name,amount)=>({id,name,planned:amount,fixed:true,dueDay:18,dueDate:'2026-11-18',frequency:'Monthly'});
   const month={name:'Test budget',confirmed:true,mode:'simple',categories:[
    {id:'income',name:'Income',kind:'income',items:[{id:'salary',name:'Salary',planned:220000}]},
    {id:'running',name:'Running costs',kind:'expense',items:[row('rent','Rent',95000),row('phone','Phone',4500)]},
    {id:'flex',name:'Other',kind:'expense',items:[]},
    {id:'fixed',name:'Fixed commitments',kind:'expense',items:[row('loan','Loan',5000)]}
   ]};
   const entries={'form:qa:type':'household-budget','form:qa:title':'Sample budget','budget:qa:data':JSON.stringify({version:1,active,months:{[active]:month},goals:[],debts:[]})};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],ink:{},trash:[],bookmarks:[],settings:{cover:0},entries}));
  });
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action=open]'),planning=page.locator('.section-tabs [data-section=goals]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice=forms]').click();
   await page.locator('[data-planner-open=qa]').first().click();
  };
  const read=()=>page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['budget:qa:data']));
  await open();
  const rent=page.locator('[data-budget-entry=rent]'),toggle=rent.getByRole('button',{name:'Options for Rent'});
  const timing=rent.getByLabel('Payment timing',{exact:true});
  assert.equal(await rent.getByRole('spinbutton',{name:'Planned amount'}).inputValue(),'950.00');
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.equal(await timing.isVisible(),false);
  assert.equal(await page.locator('.budget-category [data-budget-action^=category-]').count(),0);
  assert.equal(await page.locator('.budget-category [data-budget-action=calendar-item]').count(),0);
  const before=await read();await toggle.click();assert.deepEqual(await read(),before);
  assert.equal(await timing.isVisible(),true);assert.equal(await timing.inputValue(),'day');
  assert.equal(await rent.getByRole('button',{name:'Move to another category'}).locator('small').textContent(),'Move');
  assert.equal(await rent.getByRole('button',{name:'Delete entry'}).locator('svg').count(),1);
  await timing.selectOption('payday');
  assert.equal(await toggle.getAttribute('aria-expanded'),'true');
  assert.equal(await timing.inputValue(),'payday');
  await rent.getByRole('button',{name:'Move entry down'}).click();
  let cats=(await read()).months['2026-11'].categories;
  assert.deepEqual(cats.find(c=>c.id==='running').items.map(x=>x.id),['phone','rent']);
  page.once('dialog',d=>d.accept('Fixed commitments'));
  await rent.getByRole('button',{name:'Move to another category'}).click();
  cats=(await read()).months['2026-11'].categories;assert.equal(cats.find(c=>c.id==='fixed').items.at(-1).id,'rent');
  await rent.getByRole('button',{name:'Delete entry'}).click();await rent.waitFor({state:'detached'});
  await page.getByRole('button',{name:'Undo',exact:true}).click();await rent.waitFor();
  await page.locator('.budget-manage-menu summary').click();
  await page.getByRole('button',{name:'Reorder categories'}).click();
  const sorter=page.locator('#modal');await sorter.getByRole('button',{name:'Move category Fixed commitments up'}).click();
  cats=(await read()).months['2026-11'].categories;assert.deepEqual(cats.map(c=>c.id),['income','fixed','flex','running']);
  await sorter.getByRole('button',{name:'Close',exact:true}).click();
  await open();
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  await toggle.click();assert.equal(await timing.inputValue(),'payday');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
  assert.deepEqual(errors,[]);
  console.log(`${width}px: compact entry rows, timing persistence, entry moves, delete/undo and separate category order passed`);
  await page.close();
 }
}finally{await browser.close();}

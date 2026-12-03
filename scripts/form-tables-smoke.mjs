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
   if(sessionStorage.getItem('forms-tables-fixture'))return;
   sessionStorage.setItem('forms-tables-fixture','yes');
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
  await page.locator('[data-custom-add="table"]').click();
  assert.equal(await page.locator('[data-smart-row]').count(),0);
  await page.locator('.custom-table-design summary').click();
  await page.getByRole('button',{name:'+ Add column',exact:true}).click();
  await page.getByLabel('Column name',{exact:true}).last().fill('Due');
  await page.getByLabel('Column type',{exact:true}).last().selectOption('date');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await page.locator('.custom-table-design').count(),0);
  for(let i=0;i<2;i++)await page.getByRole('button',{name:'+ Add row',exact:true}).click();
  await page.getByLabel('Item, row 1',{exact:true}).fill('test-case A');
  await page.getByLabel('Item, row 2',{exact:true}).fill('test-case B');
  await page.getByLabel('Due, row 1',{exact:true}).fill('2040-05-04');
  await page.getByLabel('Amount, row 1',{exact:true}).fill('10.25');
  await page.getByLabel('Amount, row 2',{exact:true}).fill('2.25');
  const total=page.locator('[data-custom-table-total]');
  assert.equal(await total.textContent(),'12.5');
  await page.getByRole('button',{name:'Move row 2 up',exact:true}).click();
  assert.equal(await page.getByLabel('Item, row 1',{exact:true}).inputValue(),'test-case B');
  assert.equal(await total.textContent(),'12.5');
  await page.getByRole('button',{name:'Remove row 1',exact:true}).click();
  assert.equal(await total.textContent(),'10.25');
  await page.getByRole('button',{name:'Undo row removal',exact:true}).click();
  assert.equal(await total.textContent(),'12.5');
  await page.getByRole('button',{name:'Remove row 1',exact:true}).click();
  await open();await page.locator('[data-planner-open]').first().click();
  assert.equal(await page.locator('[data-smart-row]').count(),1);
  assert.equal(await page.getByLabel('Item, row 1',{exact:true}).inputValue(),'test-case A');
  assert.equal(await page.getByLabel('Due, row 1',{exact:true}).inputValue(),'2040-05-04');
  assert.equal(await total.textContent(),'10.25');
  const all=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  assert.ok(Object.keys(all).some(k=>k.endsWith(':custom-definition')&&!all[k].includes('test-case A')));
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await page.locator('.custom-table-design summary').click();
  await page.locator('[data-table-column-design]').last().getByRole('button',{name:'Hide column',exact:true}).click();
  assert.equal(await page.getByLabel('Due, row 1',{exact:true}).count(),0);
  await page.getByRole('button',{name:'Restore column',exact:true}).click();
  assert.equal(await page.getByLabel('Due, row 1',{exact:true}).inputValue(),'2040-05-04');
  assert.deepEqual(errors,[]);
  console.log(name+': table editing, row order, undo, reload, hidden-column recovery and live total passed');
  await page.close();
 }
}finally{await browser.close();}

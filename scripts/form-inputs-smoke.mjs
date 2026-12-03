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
   if(sessionStorage.getItem('forms-inputs-fixture'))return;
   sessionStorage.setItem('forms-inputs-fixture','yes');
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
  const types=['short-text','checkbox','date','time','dropdown','status','multiple-choice','slider','currency','percentage'];
  for(const type of types)await page.locator(`[data-custom-add="${type}"]`).click();
  const ids=await page.locator('[data-custom-component]').evaluateAll(list=>list.map(el=>el.dataset.customComponent));
  const field=type=>page.locator(`[data-custom-component="${ids[types.indexOf(type)]}"]`);
  const input=type=>field(type).locator('[data-entry]').first();
  await input('short-text').fill('ref-aBc');
  await field('checkbox').locator('input[type=checkbox]').check();
  await input('date').fill('2040-05-04');
  await input('time').fill('17:30');
  assert.equal(await field('date').locator('[data-custom-countdown]').count(),0,'countdown is optional');
  await field('date').locator('.custom-input-suggestion summary').click();
  await field('date').getByRole('button',{name:'Show days remaining'}).click();
  const dropdown=field('dropdown');
  await input('dropdown').selectOption({label:'Option 1'});
  await dropdown.locator('.custom-option-editor summary').click();
  await dropdown.getByRole('textbox',{name:'Option label'}).first().fill('Project A');
  await dropdown.getByRole('button',{name:'+ Add option',exact:true}).click();
  assert.equal(await dropdown.getByRole('textbox',{name:'Option label'}).count(),3);
  assert.equal(await input('dropdown').locator('option:checked').textContent(),'Project A');
  await input('status').selectOption({label:'In progress'});
  await field('multiple-choice').getByRole('checkbox',{name:'Option 2'}).check();
  await input('slider').fill('65');
  await input('currency').fill('40');
  await input('percentage').fill('5');
  assert.equal(await page.locator('[data-custom-result]').count(),0,'no suggestions execute automatically');
  await field('currency').locator('.custom-input-suggestion summary').click();
  await field('currency').locator('[data-custom-percent-hint]').click();
  assert.equal(await page.locator('[data-custom-result]').textContent(),'2');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await open();await page.locator('[data-planner-open]').first().click();
  assert.equal(await input('short-text').inputValue(),'ref-aBc');
  assert.equal(await field('checkbox').locator('input[type=checkbox]').isChecked(),true);
  assert.equal(await input('date').inputValue(),'2040-05-04');
  assert.match(await field('date').locator('[data-custom-countdown]').textContent(),/remaining/);
  assert.equal(await input('time').inputValue(),'17:30');
  assert.equal(await input('dropdown').locator('option:checked').textContent(),'Project A');
  assert.equal(await input('status').locator('option:checked').textContent(),'In progress');
  assert.equal(await field('multiple-choice').getByRole('checkbox',{name:'Option 2'}).isChecked(),true);
  assert.equal(await field('slider').locator('output').textContent(),'65');
  assert.equal(await page.locator('[data-custom-percent-hint], [data-custom-date-hint], .custom-option-editor').count(),0);
  assert.equal(await page.locator('[data-custom-result]').textContent(),'2');
  assert.deepEqual(errors,[]);
  console.log(name+': practical answers, optional countdown and linked percentage persisted');
  await page.close();
 }
}finally{await browser.close();}

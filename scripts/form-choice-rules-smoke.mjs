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
  for(const type of ['multiple-choice','note','note'])await page.locator(`[data-custom-add="${type}"]`).click();
  const fields=page.locator('[data-custom-page] [data-custom-component]');
  const ids=await fields.evaluateAll(list=>list.map(el=>el.dataset.customComponent));
  const field=i=>page.locator(`[data-custom-component="${ids[i]}"]`);
  const source=field(0),draft=field(1),destination=field(2);
  await draft.getByLabel('Component heading').fill('First notes');
  await destination.getByLabel('Component heading').fill('Travel notes');
  await source.getByLabel('Component heading').fill('Transport');
  await source.getByRole('textbox',{name:'Option 1 label'}).fill('Train');
  await source.getByRole('textbox',{name:'Option 2 label'}).fill('Car');
  await source.getByRole('button',{name:'+ Add option'}).click();
  const third=source.getByRole('textbox',{name:'Option 3 label'});
  assert.equal(await third.evaluate(el=>el===document.activeElement),true);
  await third.fill('Bike');

  await draft.locator('.custom-field-settings > summary').click();
  await draft.locator('.custom-rule-editor > summary').click();
  await draft.getByLabel('Rule source').selectOption({label:'Transport'});
  const options=draft.getByLabel('Rule comparison');
  assert.deepEqual(await options.locator('option').allTextContents(),['Choose an option','Train','Car','Bike']);
  await options.selectOption({label:'Bike'});
  await draft.getByLabel('Rule condition').selectOption({label:'is selected'});
  assert.equal(await options.locator('option:checked').textContent(),'Bike');
  await draft.getByLabel('Rule target').selectOption({label:'Travel notes'});
  await destination.getByLabel('Rule action').selectOption('show');
  assert.match(await destination.locator('.custom-rule-description').textContent(),/Bike.*is selected.*Transport/);

  await page.getByRole('button',{name:'Use',exact:true}).click();
  const bicycle=source.getByRole('checkbox',{name:'Bike'}),train=source.getByRole('checkbox',{name:'Train'});
  assert.equal(await destination.isVisible(),false);
  assert.equal(await draft.isVisible(),true);
  await train.check();assert.equal(await destination.isVisible(),false);
  await bicycle.check();assert.equal(await destination.isVisible(),true);
  await bicycle.uncheck();assert.equal(await destination.isVisible(),false);
  await bicycle.check();
  await open();await page.locator('[data-planner-open]').first().click();
  assert.equal(await train.isChecked(),true);
  assert.equal(await bicycle.isChecked(),true);
  assert.equal(await destination.isVisible(),true);
  assert.equal(await source.getByRole('textbox',{name:'Option 1 label'}).count(),0);
  assert.deepEqual(errors,[]);
  console.log(name+': inline choices, selected option rules, target and reload passed');
  await page.close();
 }
}finally{await browser.close();}

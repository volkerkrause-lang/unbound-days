import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:name!=='desktop',serviceWorkers:'block',reducedMotion:'reduce',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('forms-rules-fixture'))return;
   sessionStorage.setItem('forms-rules-fixture','yes');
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
  for(const type of ['checkbox','short-text','number','note'])await page.locator(`[data-custom-add="${type}"]`).click();
  const [checkId,textId,numId,noteId]=await page.locator('[data-custom-component]').evaluateAll(list=>list.map(el=>el.dataset.customComponent));
  const field=id=>page.locator(`[data-custom-component="${id}"]`);
  const check=field(checkId).getByRole('checkbox'),text=field(textId),number=field(numId).locator('[data-custom-number]'),note=field(noteId);
  await field(checkId).locator('.custom-input-suggestion summary').click();
  await field(checkId).getByRole('button',{name:'Add linked progress bar'}).click();
  const progress=page.locator('[data-custom-linked-progress] output');
  assert.equal(await progress.textContent(),'0%');
  assert.equal(await text.getByText('Conditional behaviour').isVisible(),false);
  for(const [target,source,condition,action] of [[text,checkId,'checked','show'],[note,numId,'above','highlight']]){
   await target.locator('.custom-field-settings > summary').click();
   await target.locator('.custom-rule-editor > summary').click();
   assert.ok(await target.getByText('For example, tick',{exact:false}).isVisible());
   assert.equal(await target.getByLabel('Rule condition',{exact:true}).isEnabled(),false);
   await target.getByLabel('Rule source',{exact:true}).selectOption(source);
   await target.getByLabel('Rule condition',{exact:true}).selectOption(condition);
   if(condition==='above'){const comparison=target.getByLabel('Rule comparison',{exact:true});await comparison.fill('5');await comparison.blur();}
   await target.getByLabel('Rule action',{exact:true}).selectOption(action);
   assert.match(await target.locator('.custom-rule-description').textContent(),/If .* (show|highlight) this component\./);
   assert.ok(await target.getByText('Rule set',{exact:true}).isVisible());
  }
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await text.isVisible(),false);
  await check.check();
  assert.equal(await text.isVisible(),true);
  await text.locator('[data-entry]').fill('keep the earlier answer');
  assert.equal(await progress.textContent(),'100%');
  await number.fill('7');
  assert.equal(await note.evaluate(el=>el.classList.contains('custom-rule-highlight')),true);
  await check.uncheck();
  assert.equal(await text.isVisible(),false);
  await open();await page.locator('[data-planner-open]').first().click();
  assert.equal(await text.isVisible(),false);
  assert.equal(await progress.textContent(),'0%');
  await check.check();
  assert.equal(await text.locator('[data-entry]').inputValue(),'keep the earlier answer');
  await number.fill('3');
  assert.equal(await note.evaluate(el=>el.classList.contains('custom-rule-highlight')),false);
  assert.equal(await page.locator('.custom-rule-editor').count(),0);
  assert.deepEqual(errors,[]);
  console.log(name+': conditional visibility, saved hidden answer, numeric highlighting and progress passed');
  await page.close();
 }
}finally{await browser.close();}

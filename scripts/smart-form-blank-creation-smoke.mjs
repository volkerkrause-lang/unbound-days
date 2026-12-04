import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-starter-fixture'))return;
   sessionStorage.setItem('form-starter-fixture','yes');
   const entries={
    'form:existing:type':'custom',
    'form:existing:title':'Weekly Review',
    'form:existing:saved-sheet':'yes',
    'form:existing:custom-definition':JSON.stringify({version:1,title:'Weekly Review',presentation:'form',components:[{id:'part-1',type:'note',title:'What went well?'}]}),
    'form:existing:custom:part-1:value':'A saved answer'
   };
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const library=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
  };
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  const open=id=>page.locator(`[data-planner-open="${id}"]`).first().click();
  await page.goto(url);await library();
  assert.equal(await page.getByText('Start from a layout',{exact:true}).count(),0);
  assert.equal(await page.locator('[data-custom-starter]').count(),0);
  const definitions=async()=>Object.keys(await entries()).filter(key=>key.endsWith(':custom-definition'));
  assert.deepEqual(await definitions(),['form:existing:custom-definition']);
  await page.getByRole('button',{name:'+ New custom form',exact:true}).click();
  const canvas=page.locator('[data-custom-page]');
  await canvas.waitFor();
  const newKey=(await definitions()).find(key=>key!=='form:existing:custom-definition');
  assert.ok(newKey);
  assert.deepEqual(JSON.parse((await entries())[newKey]).components,[]);
  await page.locator('[data-custom-add="note"]').click();
  assert.equal(JSON.parse((await entries())[newKey]).components[0].type,'note');
  await page.reload();await library();await open(newKey.split(':')[1]);
  assert.equal(await canvas.locator('textarea.custom-note').count(),1);
  await page.reload();await library();await open('existing');
  assert.ok(await canvas.getByText('What went well?',{exact:true}).first().isVisible());
  assert.ok(await canvas.getByText('A saved answer',{exact:true}).count()||await canvas.locator('textarea.custom-note').first().inputValue()==='A saved answer');
  assert.deepEqual(errors,[]);
  console.log(name+': blank creation, adding a field, and saved form compatibility passed.');
  await page.close();
 }
}finally{await browser.close();}

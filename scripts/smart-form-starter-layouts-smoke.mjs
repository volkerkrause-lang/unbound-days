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
   const entries={};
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
  const gallery=page.locator('.custom-starters');
  const definitions=async()=>Object.keys(await entries()).filter(key=>key.endsWith(':custom-definition'));
  assert.equal((await definitions()).length,0);
  await gallery.locator('summary').click();
  assert.equal(await gallery.locator('[data-custom-starter]').count(),14);
  assert.equal((await definitions()).length,0);
  await gallery.getByRole('button',{name:'Use Subscription Manager layout',exact:true}).click();
  let saved=await definitions();assert.equal(saved.length,1);
  const original=saved[0].split(':')[1];
  let canvas=page.locator('[data-custom-page]');
  await canvas.getByRole('heading',{name:'Subscription Manager',exact:true}).waitFor();
  await canvas.getByRole('button',{name:'+ Add row',exact:true}).click();
  await canvas.getByRole('spinbutton',{name:'Monthly equivalent, row 1',exact:true}).fill('10');
  assert.equal(await canvas.locator('[data-custom-result]').textContent(),'120');
  await page.reload();await library();await open(original);
  assert.equal(await canvas.locator('[data-custom-result]').textContent(),'120');
  await page.reload();await library();
  await gallery.locator('summary').click();
  await gallery.getByRole('button',{name:'Use Subscription Manager layout',exact:true}).click();
  saved=await definitions();assert.equal(saved.length,2);
  assert.equal(await canvas.locator('input[data-custom-table-cell]').count(),0);
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await page.locator('[data-custom-add="note"]').click();
  assert.equal(await canvas.locator('textarea.custom-note').count(),1);
  await page.reload();await library();await open(original);
  assert.equal(await canvas.locator('textarea.custom-note').count(),0);
  assert.equal(await canvas.locator('[data-custom-result]').textContent(),'120');
  assert.deepEqual(errors,[]);
  console.log(name+': no-write browsing, separate copies, editable layout and recalculation passed.');
  await page.close();
 }
}finally{await browser.close();}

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
  for(const type of ['short-text','note','formatted-note'])await page.locator(`[data-custom-add="${type}"]`).click();
  const fields=page.locator('[data-custom-page] [data-custom-component]');
  const short=fields.nth(0).getByRole('textbox',{name:'Short answer',exact:true});
  const note=fields.nth(1).locator('textarea');
  const rich=fields.nth(2).getByRole('textbox',{name:'Formatted note text'});
  for(const area of [short,note,rich]){
   const richText=area===rich;
   await area.focus();
   assert.equal(await area.getAttribute('autocapitalize'),'sentences');
   assert.equal(await area.evaluate(el=>getComputedStyle(el).textIndent),'0px');
   await page.keyboard.insertText(' ');
   await page.keyboard.insertText('hello. ');
   await page.keyboard.insertText('there! ');
   await page.keyboard.insertText('another  line');
   const read=()=>richText?area.textContent():area.inputValue();
   assert.equal(await read(),'Hello. There! Another  line');
  }
  const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  assert.equal(Object.values(data).filter(value=>value==='Hello. There! Another  line').length,2);
  assert.ok(Object.values(data).some(value=>String(value).startsWith('unbound-rich-note:v1:')&&value.includes('Hello. There! Another  line')));
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await open();await page.locator('[data-planner-open]').first().click();
  assert.equal(await short.inputValue(),'Hello. There! Another  line');
  assert.equal(await note.inputValue(),'Hello. There! Another  line');
  assert.equal(await fields.nth(2).locator('[data-formatted-note-preview]').textContent(),'Hello. There! Another  line');
  assert.deepEqual(errors,[]);
  console.log(name+': capital starts, no leading spaces, internal spacing and reload passed');
  await page.close();
 }
}finally{await browser.close();}

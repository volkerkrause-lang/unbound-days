import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},permissions:['clipboard-read','clipboard-write'],serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
 page.setDefaultTimeout(13500);
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await page.addInitScript(()=>{
  const key='unbound-days-v1';
  localStorage.setItem(key+'-backup-onboarding','deferred');
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{existing:'Keep this entry'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  const set=Storage.prototype.setItem,put=IDBObjectStore.prototype.put;
  Storage.prototype.setItem=function(k,v){
   if(this===localStorage&&k===key&&sessionStorage.getItem('blockNotebookCache'))throw new DOMException('Full','QuotaExceededError');
   return set.call(this,k,v);
  };
  IDBObjectStore.prototype.put=function(value,key){
   if(key==='latest'&&window.blockNotebookRecovery)throw new DOMException('Full','QuotaExceededError');
   return put.call(this,value,key);
  };
 });
 await page.goto(url);
 const sheet=page.locator('[data-learning-sheet]'),button=name=>sheet.getByRole('button',{name,exact:true});
 const open=async()=>{
  const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
  await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();await planning.click();
  await page.getByText('Choose Your Planning Tool',{exact:true}).click();await page.locator('[data-planner-category="learning"]').click();await page.locator('[data-planner-choice="learning"]').click();
 };
 const copy=async value=>page.evaluate(text=>navigator.clipboard.writeText(text),value);
 const readMirror=async()=>page.evaluate(async()=>{const {readMirror}=await import('/storage.js');return (await readMirror('unbound-days-v1'))?.entries||{};});
 const count=(data,prefix)=>Object.keys(data).filter(k=>k.startsWith('learning:'+prefix+':')).length;
 await open();
 await page.evaluate(()=>sessionStorage.setItem('blockNotebookCache','1'));
 await button('Create new flashcards with the help of AI').click();
 await copy('Front\tBack\nWill this save despite full browser cache?\tYes, in recovery storage.');
 await button('Paste').click();
 if(process.env.EXPECT_ORIGINAL_FLASHCARD_FAILURE==='1'){
  await sheet.locator('[data-learning-paste-status]').getByText('Not saved. Your notebook storage needs attention.',{exact:true}).waitFor();
  console.log('Reproduced the original storage error when the browser cache rejects a notebook write.');
  process.exitCode=0;
 }else{
 await sheet.getByRole('heading',{name:'Imported flashcards',exact:true}).waitFor();
 assert.equal(count(await readMirror(),'card'),1);
 assert.equal(count(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries),'card'),0);
 assert.equal((await readMirror()).existing,'Keep this entry');
 await page.reload();await open();
 await button('My decks Find and organise your cards').click();
 await sheet.getByText('Imported flashcards',{exact:true}).waitFor();
 await button('Open deck').click();
 await sheet.getByText('Will this save despite full browser cache?',{exact:true}).waitFor();
 await button('‹ My decks').click();
 await button('Back to Flashcard Studio').click();
 await button('Create new flashcards with the help of AI').click();
 await page.evaluate(()=>{window.blockNotebookRecovery=true;});
 const unsaved='Front\tBack\nDoes a double storage failure create a phantom deck?\tNo.';
 await copy(unsaved);
 await button('Paste').click();
 await button('Retry save').waitFor();
 assert.equal(await sheet.getByLabel('Paste flashcards here').inputValue(),unsaved);
 assert.equal(count(await readMirror(),'deck'),1);
 assert.equal(count(await readMirror(),'card'),1);
 await page.evaluate(()=>{window.blockNotebookRecovery=false;});
 await button('Retry save').click();
 await sheet.getByRole('heading',{name:'Imported flashcards 2',exact:true}).waitFor();
 assert.equal(count(await readMirror(),'deck'),2);
 assert.equal(count(await readMirror(),'card'),2);
 assert.equal((await readMirror()).existing,'Keep this entry');
 console.log('Flashcard storage: browser cache full, verified recovery save, reload, two-store refusal, retry without recopying, and no duplicate deck passed.');
 }
}finally{await browser.close();}

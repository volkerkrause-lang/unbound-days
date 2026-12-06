import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const viewport of [{width:390,height:844},{width:1366,height:1024}]){
  const page=await browser.newPage({viewport,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  page.setDefaultTimeout(13000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
   Object.defineProperty(navigator,'clipboard',{value:{
    readText:async()=>{if(window.clipboardDenied)throw new DOMException('Denied','NotAllowedError');return window.clipboardTest||'';},
    writeText:async value=>{window.clipboardTest=value;}
   },configurable:true});
  });
  await page.goto(url);
  const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
  await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();await planning.click();
  await page.getByText('Choose Your Planning Tool',{exact:true}).click();await page.locator('[data-planner-category="growth"]').click();await page.locator('[data-planner-choice="learning"]').click();
  const sheet=page.locator('[data-learning-sheet]'),button=name=>sheet.getByRole('button',{name,exact:true});
  await button('Create new flashcards with the help of AI').click();
  await button('Copy AI prompt').click();await button('Paste from clipboard').click();
  await sheet.getByRole('status').filter({hasText:'You copied the AI instructions'}).waitFor();
  await page.evaluate(()=>{window.clipboardDenied=true;});await button('Paste from clipboard').click();
  await sheet.getByRole('status').filter({hasText:'didn’t allow clipboard access'}).waitFor();
  const box=sheet.getByLabel('Paste flashcards here');
  assert.equal(await box.evaluate(el=>document.activeElement===el),true);
  const sample='Front\tBack\nBonjour\tHello';
  await page.evaluate(value=>{window.clipboardDenied=false;window.clipboardTest=value;},sample);
  await button('Paste from clipboard').click();await sheet.getByText('Bonjour → Hello',{exact:true}).waitFor();
  const count=await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('unbound-days-v1')).entries).filter(k=>k.startsWith('learning:card:')).length);
  assert.equal(count,0);
  await button('Confirm import').click();await sheet.getByText('Bonjour',{exact:true}).waitFor();
  console.log('Clipboard preview, permission fallback and confirmed save passed at',viewport.width);
  await page.close();
 }
}finally{await browser.close();}

import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await page.addInitScript(()=>{
  const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');
  if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:1,events:[],tasks:[],notes:[],collections:[],habits:[],entries:{existing:'Keep this writing'},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[],selectedCalendars:[],ink:'#313a41'}}));
  const set=Storage.prototype.setItem,put=IDBObjectStore.prototype.put;
  Storage.prototype.setItem=function(key,value){
   if(this===localStorage&&key===k)throw new DOMException('Full','QuotaExceededError');
   return set.call(this,key,value);
  };
  IDBObjectStore.prototype.put=function(value,key){
   if(key==='latest'&&window.blockPinRecovery)throw new DOMException('Full','QuotaExceededError');
   return put.call(this,value,key);
  };
 });
 await page.goto(url);
 const cover=page.locator('[data-action=open]'),planning=page.locator('.section-tabs [data-section=goals]');
 const show=async id=>{
  await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.tap();
  await planning.tap();await page.locator('[data-planner-choice=forms]').tap();await page.locator(`#planner-catalogue [data-planner-category="${id}"]`).tap();
 };
 const button=name=>page.getByRole('button',{name,exact:true});
 const tab=id=>page.locator(`.section-tabs [data-nav-tab-id="tool:${id}"]`);
 const read=()=>page.evaluate(async()=>(await import('/storage.js')).readMirror('unbound-days-v1'));
 await show('learning');await button('Pin to tabs: Flashcard Studio').tap();
 if(process.env.EXPECT_ORIGINAL_PIN_FAILURE==='1'){
  await page.waitForFunction(async()=>(await (await import('/storage.js')).readMirror('unbound-days-v1'))?.settings?.plannerToolTabs?.learning==='visible');
  assert.equal(await tab('learning').count(),0,'original builds silently roll back their tab even when the recovery write succeeded');
  console.log('Reproduced: tap failed to display tab although recovery storage accepted the write.');
 }else{
  await tab('learning').waitFor();assert.equal((await read()).settings.plannerToolTabs.learning,'visible');
  await page.reload();await show('learning');await tab('learning').waitFor();
  await button('Unpin tab: Flashcard Studio').tap();await tab('learning').waitFor({state:'detached'});
  await button('Back to Categories').tap();await page.locator('#planner-catalogue [data-planner-category=surveys]').tap();
  await button('Pin to tabs: Surveys').tap();await tab('surveys').waitFor();
  await button('Back to Categories').tap();await page.locator('#planner-catalogue [data-planner-category=travel]').tap();
  await page.evaluate(()=>{window.blockPinRecovery=true;});
  await button('Pin to tabs: Packing List').tap();
  await page.locator('#toast').getByText('Could not save the tab. Your notebook content is unchanged.',{exact:true}).waitFor();
  assert.equal(await tab('pack-go').count(),0);
  await page.evaluate(()=>{window.blockPinRecovery=false;});
  await button('Pin to tabs: Packing List').tap();await tab('pack-go').waitFor();
  assert.equal((await read()).entries.existing,'Keep this writing');
  console.log('Phone taps, recovery-only save, reload, unpin, double storage refusal and retry verified.');
 }
}finally{await browser.close();}

import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[1366,1024],[1180,820],[820,1180],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<1200,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('survey-tab-fixture'))return;
   sessionStorage.setItem('survey-tab-fixture','yes');
   const entries={'form:qa:type':'household-budget','form:qa:title':'Test budget','form:qa:pinned':'yes'};
   const settings={cover:0,favorites:[],navigationOrder:['calendar','form:qa','goals','tasks','launchpad'],customTabs:[{formKey:'qa',id:'qa-tab',label:'Test budget'}]};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings,trash:[],bookmarks:[]}));
  });
  const tab=id=>page.locator(`.section-tabs [data-nav-tab-id="${id}"]`);
  const survey=tab('tool:surveys'),manage=page.getByRole('button',{name:'Manage notebook tabs'});
  const row=page.locator('[data-nav-manager-id="tool:surveys"]');
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]');
   await cover.or(tab('calendar')).first().waitFor();
   if(await cover.isVisible())await cover.click();
   await tab('calendar').waitFor();
  };
  const local=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  await open();
  const original=(await local()).entries;
  assert.equal(await survey.count(),0);
  await manage.click();
  await page.getByRole('button',{name:'Pin to tabs: Surveys',exact:true}).click();
  await row.getByRole('button',{name:'Move Surveys earlier'}).click();
  await page.getByRole('button',{name:'Done',exact:true}).click();
  await survey.waitFor();
  await survey.press('Alt+Shift+ArrowLeft');
  const pinned=(await local()).settings.navigationOrder;
  assert.equal(pinned.indexOf('tool:surveys'),3);
  await open();
  await manage.click();
  await row.getByRole('button',{name:'Options for Surveys',exact:true}).click();
  await row.getByRole('button',{name:'Hide tab',exact:true}).click();
  assert.equal(await survey.count(),0);
  assert.deepEqual((await local()).settings.navigationOrder,pinned);
  await row.getByRole('button',{name:'Options for Surveys',exact:true}).click();
  await row.getByRole('button',{name:'Restore tab',exact:true}).click();
  await page.getByRole('button',{name:'Done',exact:true}).click();
  await survey.click();
  await page.getByRole('heading',{name:'Survey Studio',exact:true}).waitFor();
  await page.getByRole('link',{name:'Back to Planning Tools'}).click();
  const cover=page.locator('[data-action="open"]');
  await cover.or(manage).first().waitFor();
  if(await cover.isVisible())await cover.click();
  await manage.click();
  await row.getByRole('button',{name:'Options for Surveys',exact:true}).click();
  await row.getByRole('button',{name:/^Unpin tab:/}).click();
  assert.equal(await survey.count(),0);
  const state=await local();
  assert.equal(state.settings.surveyTab,undefined);
  assert.deepEqual(state.entries,original);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('Optional Surveys tab, reorder, hide/restore, open, unpin and saved data passed on four layouts.');
}finally{await browser.close();}

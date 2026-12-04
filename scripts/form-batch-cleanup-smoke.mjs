import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try {
 for (const [width,height] of [[1366,1024],[1180,820],[820,1180],[390,844]]) {
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<1200,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('batch-form-fixture'))return;
   sessionStorage.setItem('batch-form-fixture','yes');
   const entries={};
   for(const [key,title,type,archived,pinned] of [
    ['older-a','Older A','gym',false,true],['older-b','Older B','gym',false,false],['other','Recently used','gym',false,false],
    ['archive-a','Archive A','gym',true,false],['archive-b','Archive B','gym',true,false],
    ['custom-a','Custom A','custom',false,false],['custom-b','Custom B','custom',false,false],
    ['custom-old','Custom Archive','custom',true,false]]){
    const prefix='form:'+key+':';
    entries[prefix+'type']=type;entries[prefix+'title']=title;entries[prefix+'saved-sheet']='yes';
    entries[prefix+'legacy-value']='Keep '+title;
    if(archived)entries[prefix+'archived']='yes';
    if(pinned)entries[prefix+'pinned']='yes';
   }
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[],customTabs:[{id:'mytab',formKey:'older-a',label:'Older A'}]},trash:[],bookmarks:[]}));
  });
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const open=async mode=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();
   await page.locator('[data-planner-choice="'+mode+'"]').click();
   if(mode==='forms')await page.locator('[data-planner-manage]').first().click();
  };
  const select=id=>page.locator('[data-planner-bulk-select="'+id+'"]');
  const active=page.locator('[data-planner-batch="active"]'),archive=page.locator('[data-planner-batch="archived"]');
  const modal=page.locator('#modal'),confirm=page.locator('#confirm-action');
  const click=(root,name)=>root.getByRole('button',{name,exact:true}).click();
  await open('forms');
  assert.equal(await select('older-a').isVisible(),false);
  await click(active,'Select forms');
  await page.getByRole('searchbox',{name:'Search saved forms'}).fill('Older');
  await click(active,'Select all shown');
  assert.equal(await select('older-b').isChecked(),true);
  assert.equal(await select('other').isChecked(),false);
  await click(active,'Archive selected');
  await modal.getByText('This will remove 1 linked notebook tab.',{exact:false}).waitFor();
  await click(modal,'Cancel');
  assert.equal((await notebook()).settings.customTabs.length,1);
  await click(active,'Archive selected');await confirm.click();
  let saved=await notebook();
  assert.equal(saved.entries['form:older-a:archived'],'yes');
  assert.equal(saved.entries['form:older-b:archived'],'yes');
  assert.equal(saved.entries['form:other:archived'],undefined);
  assert.equal(saved.settings.customTabs.length,0);
  await click(archive,'Restore Archive B');
  assert.equal((await notebook()).entries['form:archive-b:archived'],'no');
  await page.getByText('Archived forms (3)',{exact:true}).click();
  await click(archive,'Select forms');await select('older-b').check();
  await click(archive,'Delete selected');await confirm.click();
  saved=await notebook();
  assert.equal(saved.entries['form:older-b:deleted'],'yes');
  assert.equal(saved.entries['form:archive-a:deleted'],undefined);
  await click(archive,'Delete all archived');await confirm.click();
  saved=await notebook();
  assert.equal(saved.entries['form:older-a:deleted'],'yes');
  assert.equal(saved.entries['form:archive-a:deleted'],'yes');
  assert.equal(saved.entries['form:archive-b:deleted'],undefined);
  assert.equal(saved.entries['form:custom-old:deleted'],undefined);
  assert.equal(saved.entries['form:older-a:legacy-value'],'Keep Older A');
  await open('forms');
  assert.equal(await archive.count(),0);
  assert.equal(await select('archive-b').count(),1);
  await open('custom');
  await click(active,'Select forms');await click(active,'Select all shown');
  await click(active,'Archive selected');await confirm.click();
  await click(archive,'Delete all archived');await confirm.click();
  saved=await notebook();
  assert.equal(saved.entries['form:custom-a:deleted'],'yes');
  assert.equal(saved.entries['form:custom-b:deleted'],'yes');
  assert.equal(saved.entries['form:custom-old:deleted'],'yes');
  assert.equal(saved.entries['form:other:deleted'],undefined);
  await open('custom');
  assert.equal(await page.locator('[data-planner-record]').count(),0);
  assert.deepEqual(errors,[]);
  console.log(width+'×'+height+': scoped bulk archive, restore, review and deletion survive reopening');
  await page.close();
 }
} finally{await browser.close();}

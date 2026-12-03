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
   if(sessionStorage.getItem('form-record-checklist-fixture'))return;
   sessionStorage.setItem('form-record-checklist-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example board',[{id:'work',type:'table',title:'Work items',columns:[{id:'name',type:'text',label:'Item'},{id:'phase',type:'status',label:'Stage'},{id:'amount',type:'number',label:'Amount',aggregate:'sum'}]}]);
   const base='form:sample:custom:work:table';
   Object.assign(entries,{[base+':order']:JSON.stringify(['r1','r2']),[base+':cell:r1:name']:'Plan trip',[base+':cell:r2:name']:'Check tickets',[base+':cell:r1:phase']:'Needs a call',[base+':cell:r2:phase']:'todo',[base+':cell:r1:amount']:'5',[base+':cell:r2:amount']:'11'});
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
  await page.goto(url);await library();await open('sample');
  const canvas=page.locator('[data-custom-page]'),selector=label=>canvas.getByRole('button',{name:label,exact:true});
  const base='form:sample:custom:work:table';
  const one=canvas.getByRole('checkbox',{name:'Plan trip',exact:true}),two=canvas.getByRole('checkbox',{name:'Check tickets',exact:true});
  const filter=canvas.getByRole('checkbox',{name:'Open only',exact:true});
  await selector('Checklist').click();
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await one.isChecked(),false);
  assert.equal((await entries())[base+':cell:r1:phase'],'Needs a call');
  await one.check();
  assert.ok(await canvas.getByText('1 of 2 complete',{exact:true}).isVisible());
  assert.equal((await entries())[base+':cell:r1:phase'],'done');
  assert.equal(await one.evaluate(el=>el===document.activeElement),true);
  await filter.check();
  assert.equal(await one.count(),0);assert.equal(await two.isChecked(),false);
  assert.equal(await canvas.locator('[data-custom-table-total]').textContent(),'16');
  await two.click();
  assert.equal(await two.count(),0);assert.ok(await canvas.getByText('No open records.').isVisible());
  assert.equal(await filter.evaluate(el=>el===document.activeElement),true);
  await page.reload();await library();await open('sample');
  assert.equal(await filter.isChecked(),true);
  assert.ok(await canvas.getByText('2 of 2 complete',{exact:true}).isVisible());
  await filter.uncheck();
  await one.uncheck();
  assert.equal((await entries())[base+':cell:r1:phase'],'todo');
  await selector('Status board').click();
  assert.equal(await canvas.locator('[data-status-lane="todo"] [data-smart-row="r1"]').count(),1);
  assert.equal(await canvas.locator('[data-status-lane="done"] [data-smart-row="r2"]').count(),1);
  await selector('Checklist').click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': record checklist, open filter, board consistency and reload passed');
 }
}finally{await browser.close();}

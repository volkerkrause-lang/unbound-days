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
   if(sessionStorage.getItem('form-board-fixture'))return;
   sessionStorage.setItem('form-board-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example board',[{id:'work',type:'table',title:'Work items',columns:[{id:'name',type:'text',label:'Item'},{id:'phase',type:'text',label:'Stage'},{id:'amount',type:'number',label:'Amount',aggregate:'sum'}]}]);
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
  const column=canvas.locator('[data-table-column-design="phase"]'),row1=canvas.locator('[data-smart-row="r1"]');
  const base='form:sample:custom:work:table',value=()=>entries().then(all=>all[base+':cell:r1:phase']);
  const lane=name=>canvas.locator(`[data-status-lane="${name}"]`);
  assert.equal(await selector('Status board').count(),0);
  await canvas.getByText('Edit columns',{exact:true}).click();
  await column.getByLabel('Column type',{exact:true}).selectOption('status');
  await selector('Status board').click();
  assert.equal(await lane('unassigned').locator('[data-smart-row="r1"]').count(),1);
  assert.equal(await lane('todo').locator('[data-smart-row="r2"]').count(),1);
  assert.equal(await value(),'Needs a call','a legacy value is preserved until deliberately replaced');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  const status=row1.getByRole('combobox',{name:'Stage, row 1'});
  assert.equal(await status.inputValue(),'Needs a call');
  await status.focus();
  await status.selectOption('doing');
  assert.equal(await lane('doing').locator('[data-smart-row="r1"]').count(),1);
  assert.equal(await status.evaluate(el=>el===document.activeElement),true);
  await status.selectOption('done');
  assert.equal(await lane('done').locator('[data-smart-row="r1"]').count(),1);
  await row1.getByRole('spinbutton',{name:'Amount, row 1'}).fill('7');
  assert.equal(await canvas.locator('[data-custom-table-total]').textContent(),'18');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.reload();await library();await open('sample');
  assert.equal(await lane('done').locator('[data-smart-row="r1"]').count(),1);
  assert.equal(await row1.getByRole('spinbutton',{name:'Amount, row 1'}).inputValue(),'7');
  await selector('Table').click();
  assert.equal(await row1.getByRole('combobox',{name:'Stage, row 1'}).inputValue(),'done');
  await selector('Status board').click();
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await canvas.getByText('Edit columns',{exact:true}).click();
  await column.getByRole('button',{name:'Hide column',exact:true}).click();
  assert.equal(await selector('Status board').count(),0);
  assert.equal(await selector('Table').getAttribute('aria-pressed'),'true');
  assert.equal(await value(),'done');
  await column.getByRole('button',{name:'Restore column',exact:true}).click();
  assert.equal(await value(),'done');
  assert.equal(await lane('done').locator('[data-smart-row="r1"]').count(),1);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': status lanes, shared rows, safe fallback, and reload passed');
 }
}finally{await browser.close();}

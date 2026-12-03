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
   if(sessionStorage.getItem('form-running-fixture'))return;
   sessionStorage.setItem('form-running-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example calendar',[{id:'work',type:'table',title:'Work items',columns:[{id:'name',type:'text',label:'Item'},{id:'date',type:'date',label:'Due date'},{id:'stage',type:'status',label:'Stage'},{id:'amount',type:'number',label:'Amount',aggregate:'sum'}]}]);
   const base='form:sample:custom:work:table';
   Object.assign(entries,{[base+':order']:JSON.stringify(['r1','r2','r3']),[base+':cell:r1:name']:'Plan trip',[base+':cell:r2:name']:'Check tickets',[base+':cell:r3:name']:'Call hotel',[base+':cell:r1:date']:'2028-02-29',[base+':cell:r3:date']:'2028-03-01',[base+':cell:r1:stage']:'done',[base+':cell:r3:stage']:'doing',[base+':cell:r1:amount']:'5',[base+':cell:r2:amount']:'11',[base+':cell:r3:amount']:'-2'});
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
  const canvas=page.locator('[data-custom-page]'),selector=name=>canvas.getByRole('button',{name,exact:true});
  const row=id=>canvas.locator(`[data-smart-row="${id}"]`),total=id=>row(id).locator('[data-table-running-total]');
  const base='form:sample:custom:work:table';
  assert.equal(await total('r1').count(),0);
  await canvas.getByText('Edit columns',{exact:true}).click();
  const setting=canvas.locator('[data-table-column-design="amount"]').getByRole('checkbox',{name:'Running total'});
  await setting.check();
  assert.equal(await total('r1').textContent(),'5');
  assert.equal(await total('r2').textContent(),'16');assert.equal(await total('r3').textContent(),'14');
  assert.equal(await canvas.locator('[data-custom-table-total]').textContent(),'14');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  const input=row('r2').getByRole('spinbutton',{name:'Amount, row 2'});
  await input.fill('6');
  assert.equal(await input.evaluate(el=>el===document.activeElement),true);
  assert.equal(await total('r3').textContent(),'9');
  await row('r3').getByRole('button',{name:'Move row 3 up',exact:true}).click();
  assert.equal(await total('r3').textContent(),'3');assert.equal(await total('r2').textContent(),'9');
  await row('r1').getByRole('button',{name:'Remove row 1',exact:true}).click();
  assert.equal(await total('r3').textContent(),'-2');assert.equal(await total('r2').textContent(),'4');
  await selector('Undo row removal').click();
  assert.equal(await total('r2').textContent(),'9');
  await selector('Cards').click();
  assert.equal(await total('r3').textContent(),'3');
  await page.reload();await library();await open('sample');
  assert.equal(await total('r2').textContent(),'9');
  const saved=await entries();
  assert.deepEqual(JSON.parse(saved[base+':order']),['r1','r3','r2']);
  assert.equal(saved[base+':cell:r3:amount'],'-2');
  assert.equal(Object.keys(saved).some(key=>key.includes('running-total')),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': live running totals, order, delete/undo and reload passed');
 }
}finally{await browser.close();}

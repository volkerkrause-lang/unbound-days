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
   if(sessionStorage.getItem('form-dashboard-fixture'))return;
   sessionStorage.setItem('form-dashboard-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example calendar',[{id:'work',type:'table',title:'Work items',columns:[{id:'name',type:'text',label:'Item'},{id:'date',type:'date',label:'Due date'},{id:'stage',type:'status',label:'Stage'},{id:'amount',type:'number',label:'Amount',aggregate:'sum'}]}]);
   const base='form:sample:custom:work:table';
   Object.assign(entries,{[base+':order']:JSON.stringify(['r1','r2','r3']),[base+':cell:r1:name']:'Plan trip',[base+':cell:r2:name']:'Check tickets',[base+':cell:r3:name']:'Call hotel',[base+':cell:r1:date']:'2028-02-29',[base+':cell:r3:date']:'2028-03-01',[base+':cell:r1:stage']:'done',[base+':cell:r3:stage']:'doing',[base+':cell:r1:amount']:'5',[base+':cell:r2:amount']:'11'});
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
  const dashboard=canvas.locator('[data-smart-dashboard]'),stat=id=>dashboard.locator(`[data-dashboard-stat="${id}"]`);
  const row=id=>canvas.locator(`[data-smart-row="${id}"]`),base='form:sample:custom:work:table';
  await selector('Dashboard').click();
  assert.equal(await stat('count').textContent(),'3');
  assert.equal(await stat('completed').textContent(),'1 of 3');
  assert.equal(await stat('completion').textContent(),'33%');
  assert.equal(await stat('dated').textContent(),'2');assert.equal(await stat('undated').textContent(),'1');
  assert.equal(await stat('numeric-amount').textContent(),'16');
  assert.equal(await dashboard.locator('input,button').count(),0);
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await selector('Table').click();
  await row('r3').getByRole('combobox',{name:'Stage, row 3'}).selectOption('done');
  await row('r2').getByRole('spinbutton',{name:'Amount, row 2'}).fill('23');
  await row('r2').getByRole('button',{name:'Remove row 2',exact:true}).click();
  assert.equal(await row('r2').count(),0);
  await selector('Dashboard').click();
  assert.equal(await stat('count').textContent(),'2');assert.equal(await stat('completed').textContent(),'2 of 2');
  assert.equal(await stat('completion').textContent(),'100%');assert.equal(await stat('undated').textContent(),'0');
  assert.equal(await stat('numeric-amount').textContent(),'5');
  await page.reload();await library();await open('sample');
  assert.equal(await selector('Dashboard').getAttribute('aria-pressed'),'true');
  assert.equal(await stat('completed').textContent(),'2 of 2');
  const state=await entries();
  assert.equal(state[base+':removed:r2'],'yes');
  assert.deepEqual(JSON.parse(state[base+':order']),['r1','r2','r3']);
  assert.equal(Object.keys(state).some(key=>key.includes(':dashboard')),false,'summary is not stored as a second copy');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': dashboard reflects the same records, totals, removals and reload');
 }
}finally{await browser.close();}

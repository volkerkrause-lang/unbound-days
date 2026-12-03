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
   if(sessionStorage.getItem('form-calendar-fixture'))return;
   sessionStorage.setItem('form-calendar-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example calendar',[{id:'work',type:'table',title:'Work items',columns:[{id:'name',type:'text',label:'Item'},{id:'date',type:'date',label:'Due date'},{id:'amount',type:'number',label:'Amount',aggregate:'sum'}]}]);
   const base='form:sample:custom:work:table';
   Object.assign(entries,{[base+':order']:JSON.stringify(['r1','r2','r3']),[base+':cell:r1:name']:'Plan trip',[base+':cell:r2:name']:'Check tickets',[base+':cell:r3:name']:'Call hotel',[base+':cell:r1:date']:'2028-02-29',[base+':cell:r3:date']:'2028-03-01',[base+':cell:r1:amount']:'5',[base+':cell:r2:amount']:'11'});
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
  const cal=canvas.locator('[data-table-calendar]'),month=cal.locator('input[type=month]');
  const day=date=>cal.locator(`[data-table-calendar-focus="${date}"]`),row=id=>canvas.locator(`[data-smart-row="${id}"]`);
  const base='form:sample:custom:work:table';
  await selector('Calendar').click();
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await month.inputValue(),'2028-02');
  assert.equal(await day('2028-02-29').getAttribute('aria-label'),'Tuesday, 29 February 2028, 1 record');
  assert.equal(await row('r1').getByRole('textbox',{name:'Item, row 1'}).inputValue(),'Plan trip');
  await cal.getByRole('button',{name:'No date set, 1 record',exact:true}).click();
  assert.equal(await row('r2').count(),1);
  assert.equal(await row('r1').count(),0);
  const pendingDate=row('r2').locator('input[type=date]');
  await pendingDate.fill('2028-02-29');
  assert.equal(await row('r2').count(),0);
  await day('2028-02-29').click();
  assert.equal(await day('2028-02-29').getAttribute('aria-label'),'Tuesday, 29 February 2028, 2 records');
  assert.equal(await row('r2').locator('input[type=date]').inputValue(),'2028-02-29');
  assert.equal(await canvas.locator('[data-custom-table-total]').textContent(),'16');
  await cal.getByRole('button',{name:'Next month',exact:true}).click();
  assert.equal(await month.inputValue(),'2028-03');
  assert.equal(await row('r3').count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.reload();await library();await open('sample');
  assert.equal(await month.inputValue(),'2028-03');
  await month.fill('2028-02');
  assert.equal(await row('r2').count(),1);
  await selector('Table').click();
  assert.equal(await row('r2').locator('input[type=date]').inputValue(),'2028-02-29');
  const notebook=await entries();
  assert.equal(notebook[base+':cell:r2:date'],'2028-02-29');
  assert.deepEqual(JSON.parse(notebook[base+':order']),['r1','r2','r3']);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).events.length),0);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': monthly navigation, undated records, shared dates and reload passed');
 }
}finally{await browser.close();}

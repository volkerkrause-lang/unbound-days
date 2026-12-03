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
   if(sessionStorage.getItem('form-fieldsummary-fixture'))return;
   sessionStorage.setItem('form-fieldsummary-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Summary plan',[{id:'a',type:'number',title:'First amount'},{id:'b',type:'number',title:'Second amount'},{id:'c',type:'number',title:'Optional amount'},{id:'result',type:'calculation',title:'Summary result'}]);
   const base='form:sample:custom:';
   Object.assign(entries,{[base+'a:value']:'8',[base+'b:value']:'0'});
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
  const canvas=page.locator('[data-custom-page]'),calc=canvas.locator('[data-custom-component="result"]'),result=calc.locator('[data-custom-result]');
  const operation=calc.getByRole('combobox',{name:'Operation',exact:true});
  const value=title=>calc.getByRole('checkbox',{name:title,exact:true});
  await operation.selectOption('sum');
  assert.equal(await result.textContent(),'Choose the fields to summarise.');
  for(const title of ['First amount','Second amount','Optional amount'])await value(title).check();
  assert.equal(await result.textContent(),'8');
  await operation.selectOption('average');assert.equal(await result.textContent(),'4');
  await operation.selectOption('min');assert.equal(await result.textContent(),'0');
  await operation.selectOption('max');assert.equal(await result.textContent(),'8');
  await operation.selectOption('count');assert.equal(await result.textContent(),'2');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await calc.getByRole('checkbox').count(),0);
  await canvas.locator('[data-custom-component="c"] input[data-custom-number]').fill('5');
  assert.equal(await result.textContent(),'3');
  await page.reload();await library();await open('sample');
  assert.equal(await result.textContent(),'3');
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await value('Second amount').uncheck();
  assert.equal(await result.textContent(),'2');
  await operation.selectOption('sum');assert.equal(await result.textContent(),'13');
  const stored=await entries(),formula=JSON.parse(stored['form:sample:custom-definition']).components.at(-1).formula;
  assert.deepEqual(formula,{op:'sum',sources:['a','c']});
  assert.equal(stored['form:sample:custom:result:value'],undefined);
  assert.deepEqual(errors,[]);
  console.log(name+': all summaries, blank vs zero, switching, editing and reload passed.');
  await page.close();
 }
}finally{await browser.close();}

import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-goal-fixture'))return;
   sessionStorage.setItem('form-goal-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example page',[{id:'n1',type:'number',title:'First number'}]);
   entries['form:sample:custom:n1:value']='17';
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
  const canvas=page.locator('[data-custom-page]');
  await page.getByRole('button',{name:/Goal tracker/}).click();
  const current=canvas.getByRole('spinbutton',{name:'Current amount for Goal tracker'});
  const target=canvas.getByRole('spinbutton',{name:'Target amount for Goal tracker'});
  const tracker=canvas.locator('[data-form-goal-tracker]'),bar=tracker.locator('progress'),label=tracker.locator('[data-form-goal-status]');
  assert.equal(await bar.isVisible(),false);
  assert.equal(await label.textContent(),'Set a target to see your progress.');
  await target.fill('15');
  assert.equal(await label.textContent(),'0% · 15 remaining');
  await current.fill('6');
  assert.equal(await label.textContent(),'40% · 9 remaining');
  assert.equal(await bar.evaluate(el=>el.value),40);
  assert.equal(await current.evaluate(el=>el===document.activeElement),true);
  await current.fill('17');
  assert.equal(await label.textContent(),'Goal reached · 100%');
  await target.fill('0');
  assert.equal(await bar.isVisible(),false);
  assert.equal(await label.textContent(),'Enter a target greater than zero.');
  await target.fill('40');
  await current.fill('10');
  const goalId=await tracker.getAttribute('data-form-goal-tracker');
  const numeric=canvas.locator('[data-custom-component="n1"]');
  await page.locator('[data-custom-add="note"]').click();
  const note=canvas.locator('[data-custom-component]').filter({has:page.locator('.custom-note')});
  const setRule=async(field,condition,action)=>{
   await field.locator('.custom-field-settings > summary').click();
   await field.locator('.custom-rule-editor > summary').click();
   await field.getByLabel('Rule source',{exact:true}).selectOption(goalId);
   await field.getByLabel('Rule condition',{exact:true}).selectOption(condition);
   await field.getByLabel('Rule action',{exact:true}).selectOption(action);
  };
  await setRule(note,'goalReached','show');
  await setRule(numeric,'goalBelow','highlight');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await label.textContent(),'25% · 30 remaining');
  assert.equal(await current.isEditable(),true);
  await current.fill('15');
  assert.equal(await bar.evaluate(el=>el.value),38);
  assert.equal(await note.isVisible(),false);
  assert.equal(await numeric.evaluate(el=>el.classList.contains('custom-rule-highlight')),true);
  await current.fill('40');
  assert.equal(await note.isVisible(),true);
  assert.equal(await numeric.evaluate(el=>el.classList.contains('custom-rule-highlight')),false);
  await note.locator('textarea').fill('Goal reached: saved follow-up');
  await target.fill('45');
  assert.equal(await note.isVisible(),false);
  await target.fill('40');
  await current.fill('15');
  assert.equal(await note.isVisible(),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.reload();await library();await open('sample');
  assert.equal(await current.inputValue(),'15');
  assert.equal(await target.inputValue(),'40');
  assert.equal(await label.textContent(),'38% · 25 remaining');
  assert.equal(await canvas.getByRole('spinbutton',{name:'First number'}).inputValue(),'17');
  assert.equal(Object.entries(await entries()).filter(([key])=>/:goal-(current|target)$/.test(key)).length,2);
  assert.equal(await note.isVisible(),false);
  assert.equal(await numeric.evaluate(el=>el.classList.contains('custom-rule-highlight')),true);
  await current.fill('52');
  assert.equal(await note.locator('textarea').inputValue(),'Goal reached: saved follow-up');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': goal progress, exact-target reveal, below-target highlighting and preserved answers passed');
 }
}finally{await browser.close();}

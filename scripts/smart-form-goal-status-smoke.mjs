import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',timezoneId:'Europe/London',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-conditional-fixture'))return;
   sessionStorage.setItem('form-conditional-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Project progress',[
    {id:'goal',type:'goal-tracker',title:'Savings goal'},
    {id:'other',type:'checkbox',title:'Other checkbox'},
    {id:'stage',type:'status',title:'Project stage',items:[{id:'waiting',label:'Waiting'},{id:'done',label:'Done'}]}
   ]);
   entries['form:sample:custom:stage:value']='waiting';
   entries['form:sample:custom:goal:goal-target']='100';
   entries['form:sample:custom:goal:goal-current']='50';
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
  await page.clock.setFixedTime(new Date('2026-03-29T12:00:00Z'));
  await page.goto(url);await library();await open('sample');
  const block=id=>page.locator(`[data-custom-component="${id}"]`);
  const stage=block('stage').getByRole('combobox',{name:'Project stage',exact:true});
  const current=block('goal').getByRole('spinbutton',{name:'Current amount for Savings goal'});
  const target=block('goal').getByRole('spinbutton',{name:'Target amount for Savings goal'});
  const configure=async id=>{
   const details=block(id).locator('.custom-status-action');
   if(await details.getAttribute('open')===null)await details.locator('summary').click();
   await details.getByRole('combobox',{name:'Status field to change'}).selectOption('stage');
   await details.getByRole('combobox',{name:'Status to set'}).selectOption('done');
   return details;
  };
  const commit=async(control,value)=>{await control.fill(value);await control.blur();};
  const enable=async details=>details.getByRole('button',{name:'Enable status rule'}).click();
  const details=await configure('goal');
  await enable(details);
  await commit(current,'101');assert.equal(await stage.inputValue(),'waiting','Design edits do not trigger');
  await commit(current,'50');
  const competing=await configure('other');
  assert.equal(await competing.getByRole('button',{name:'Enable status rule'}).isDisabled(),true);
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await current.fill('100');assert.equal(await stage.inputValue(),'waiting','Typing alone does not trigger');
  await commit(current,'99');assert.equal(await stage.inputValue(),'waiting');
  await commit(current,'100');assert.equal(await stage.inputValue(),'done');
  await commit(current,'50');assert.equal(await stage.inputValue(),'done','Lowering does not revert a status');
  await stage.selectOption('waiting');
  await commit(target,'40');assert.equal(await stage.inputValue(),'waiting','Editing the target does not apply the action');
  await commit(current,'60');assert.equal(await stage.inputValue(),'waiting','An already-reached goal does not reapply the status automatically');
  await page.reload();await library();await open('sample');
  assert.equal(await stage.inputValue(),'waiting','Opening does not apply an older goal');
  await commit(current,'30');await commit(current,'41');assert.equal(await stage.inputValue(),'done');
  assert.equal((await entries())['form:sample:custom:stage:value'],'done');
  assert.deepEqual(errors,[]);
  console.log(name+': opt-in, committed crossing only, conflicting checkbox, and no reversal passed.');
  await page.close();
 }
}finally{await browser.close();}

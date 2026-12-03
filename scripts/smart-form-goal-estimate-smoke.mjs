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
   if(sessionStorage.getItem('form-goal-estimate-fixture'))return;
   sessionStorage.setItem('form-goal-estimate-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example page',[{id:'g',type:'goal-tracker',title:'Savings goal'}]);
   entries['form:sample:custom:g:goal-current']='10';
   entries['form:sample:custom:g:goal-target']='130';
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
  const tracker=page.locator('[data-form-goal-tracker="g"]');
  const current=tracker.getByRole('spinbutton',{name:'Current amount for Savings goal'});
  const details=tracker.locator('.custom-goal-forecast'),output=tracker.locator('[data-form-goal-estimate]');
  const contribution=tracker.getByRole('spinbutton',{name:'Monthly contribution for Savings goal'});
  const date=tracker.getByLabel('First contribution date for Savings goal',{exact:true});
  assert.equal(await details.getAttribute('open'),null);
  await details.locator('summary').click();
  assert.match(await output.textContent(),/Enter a monthly contribution/);
  await contribution.fill('40');await date.fill('2027-01-31');
  assert.equal(await output.textContent(),'Estimated 31 Mar 2027 · 3 contributions');
  await date.fill('2028-01-31');await current.fill('50');
  assert.equal(await output.textContent(),'Estimated 29 Feb 2028 · 2 contributions');
  await contribution.fill('0');assert.match(await output.textContent(),/greater than zero/);
  await contribution.fill('40');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await page.reload();await library();await open('sample');
  assert.equal(await contribution.inputValue(),'40');
  assert.equal(await date.inputValue(),'2028-01-31');
  assert.equal(await output.textContent(),'Estimated 29 Feb 2028 · 2 contributions');
  await current.fill('130');assert.equal(await output.textContent(),'Goal already reached.');
  assert.equal(await tracker.locator('[data-form-goal-status]').textContent(),'Goal reached · 100%');
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.deepEqual(state.events,[]);assert.deepEqual(state.tasks,[]);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log(name+': optional goal estimate, leap month, invalid input, reload and no calendar or task writes passed.');
  await page.close();
 }
}finally{await browser.close();}

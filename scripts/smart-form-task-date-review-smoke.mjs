import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({timezoneId:'Europe/London',viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-task-date-review-fixture'))return;
   sessionStorage.setItem('form-task-date-review-fixture','yes');
   const definition={version:1,presentation:'form',title:'Visits',components:[
    {id:'visit',type:'milestone',title:'Visit date'},{id:'completed',type:'date',title:'Completed task'},{id:'google',type:'deadline',title:'Google task'}
   ]};
   const base='form:sample:custom:';
   const entries={'form:sample:type':'custom','form:sample:title':'Visits','form:sample:custom-definition':JSON.stringify(definition),
    [base+'visit:value']:'2040-12-31',[base+'visit:task']:'local-qa',[base+'completed:value']:'2040-12-31',[base+'completed:task']:'done-qa',[base+'google:value']:'2040-12-31',[base+'google:task']:'remote-qa'};
   const tasks=[
    {id:'local-qa',title:'Local appointment follow-up',listId:'local',time:'23:55',notes:'Keep my notes',priority:'urgent',done:false},
    {id:'done-qa',title:'Completed appointment',date:'2040-12-03',listId:'local',done:true},
    {id:'remote-qa',title:'Google appointment',date:'2040-12-03',googleTask:{account:'synthetic',list:'remote',id:'r-1'},listId:'gt:remote',done:false}
   ];
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks,events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
   await page.locator('[data-planner-open="sample"]').first().click();
  };
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const field=id=>page.locator(`[data-custom-component="${id}"]`);
  const details=id=>field(id).locator('.custom-form-links');
  const expand=async id=>{if(await details(id).getAttribute('open')===null)await details(id).locator('summary').click();};
  const review=id=>details(id).getByRole('button',{name:'Review task due date',exact:true});
  const modal=page.locator('#modal'),dateInput=field('visit').locator('input[type=date]');
  await open();const original=(await notebook()).tasks;
  for(const id of ['completed','google']){await expand(id);assert.equal(await review(id).count(),0);}
  await dateInput.fill('2041-02-03');await dateInput.blur();
  await expand('visit');await review('visit').click();
  await modal.getByText('No date set',{exact:true}).waitFor();
  await modal.getByText('3 Feb 2041',{exact:true}).waitFor();
  assert.deepEqual((await notebook()).tasks,original);
  await modal.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.deepEqual((await notebook()).tasks,original);
  await expand('visit');await review('visit').click();
  await modal.getByRole('button',{name:'Save date change',exact:true}).click();
  const saved=await notebook();
  assert.deepEqual(saved.tasks,[{...original[0],date:'2041-02-03'},...original.slice(1)]);
  assert.equal(saved.entries['form:sample:custom:visit:task'],'local-qa');
  await open();await expand('visit');assert.equal(await review('visit').count(),0);
  await details('visit').getByRole('button',{name:'Open linked task',exact:true}).click();
  assert.equal(await page.locator('#task-form [name=date]').inputValue(),'2041-02-03');
  assert.equal(await page.locator('#task-form [name=notes]').inputValue(),'Keep my notes');
  assert.deepEqual(errors,[]);
  console.log(name+': explicit due-date review, cancel, preserved fields and exclusion of Google/completed tasks passed.');
  await page.close();
 }
}finally{await browser.close();}

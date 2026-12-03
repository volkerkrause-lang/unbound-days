import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('checkbox-rule-fixture'))return;
   sessionStorage.setItem('checkbox-rule-fixture','yes');
   const entries={'form:demo:type':'custom','form:demo:title':'Example form',
    'form:demo:custom-definition':JSON.stringify({version:1,title:'Example form',components:[{id:'local-check',type:'checkbox',title:'Book venue'},{id:'remote-check',type:'checkbox',title:'Google example'}]}),
    'form:demo:custom:local-check:task':'local-job','form:demo:custom:remote-check:task':'remote-job',
    'form:demo:custom:remote-check:task-action':'remote-job'};
   const tasks=[{id:'local-job',title:'Book venue',listId:'local',done:false},{id:'other-job',title:'Unrelated',listId:'local',done:false},{id:'remote-job',title:'Example remote',listId:'gt:test',done:false,googleTask:{account:'fake',list:'test',id:'remote'}}];
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks,events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const job=async id=>(await notebook()).tasks.find(task=>task.id===id);
  const library=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
  };
  const expand=async details=>{if(await details.getAttribute('open')===null)await details.locator('summary').click();};
  await page.goto(url);await library();
  await page.locator('[data-planner-open="demo"]').click();
  const local=page.locator('[data-custom-component="local-check"]'),remote=page.locator('[data-custom-component="remote-check"]');
  const checkbox=local.getByRole('checkbox'),localLinks=local.locator('.custom-form-links');
  await checkbox.check();assert.equal((await job('local-job')).done,false);
  await expand(localLinks);await local.getByRole('button',{name:'Enable linked task completion'}).click();
  assert.equal((await job('local-job')).done,false);
  await checkbox.uncheck();assert.equal((await job('local-job')).done,false);
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await checkbox.check();assert.equal((await job('local-job')).done,true);
  assert.equal((await job('other-job')).done,false);
  assert.equal((await notebook()).tasks.length,3);
  await checkbox.uncheck();assert.equal((await job('local-job')).done,true);
  await remote.getByRole('checkbox').check();assert.equal((await job('remote-job')).done,false);
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await page.locator('[data-custom-form-duplicate]').click();
  const saved=await notebook();
  assert.deepEqual(Object.keys(saved.entries).filter(key=>key.endsWith(':task-action')).sort(),['form:demo:custom:local-check:task-action','form:demo:custom:remote-check:task-action']);
  await library();await page.locator('[data-planner-open="demo"]').click();
  await expand(localLinks);
  await local.getByRole('button',{name:'Unlink task'}).click();
  assert.equal((await notebook()).entries['form:demo:custom:local-check:task-action'],undefined);
  assert.equal((await job('local-job')).done,true);
  assert.deepEqual(errors,[]);
  console.log(name+': explicit opt-in, one-way completion, Google guard and no copied action passed');
  await page.close();
 }
}finally{await browser.close();}

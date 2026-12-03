import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('notebook-reminders-fixture'))return;
   sessionStorage.setItem('notebook-reminders-fixture','yes');
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   const events=[{id:'event-qa',title:'Existing appointment',date:'2040-05-05',endDate:'2040-05-05',allDay:true,repeat:'none',category:'personal'}];
   const tasks=[{id:'task-qa',title:'Existing task',date:'2040-05-06',listId:'local',done:false},{id:'hidden-task',title:'Do not show',listId:'local',deleted:true,taskSyncUncertain:true}];
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events,tasks,notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const openRoot=async(reload=false)=>{
   if(reload){
    await page.goto(url);
    const cover=page.locator('[data-action="open"]');
    await cover.or(page.locator('.section-tabs [data-section="goals"]')).first().waitFor();
    if(await cover.isVisible())await cover.click();
   }
   await page.locator('.section-tabs [data-section="goals"]').click();
  };
  const panel=page.getByRole('region',{name:'Notebook reminders',exact:true});
  const details=page.locator('.custom-notebook-reminder').first();
  const expand=async()=>{if(await details.getAttribute('open')===null)await details.locator('summary').click();};
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  await openRoot(true);
  const initial=await read();
  await page.locator('[data-planner-choice="custom"]').click();
  await page.locator('[data-custom-new]').click();
  await page.locator('[data-custom-add="milestone"]').click();
  const input=page.locator('[data-form-date-tracker="milestone"] input[type="date"]');
  const tomorrow=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+1);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');});
  await input.fill(tomorrow);
  await openRoot();
  assert.equal(await panel.count(),0);
  await page.locator('[data-planner-choice="custom"]').click();
  await page.locator('[data-planner-open]').first().click();
  await expand();
  const select=details.getByRole('combobox');
  assert.equal(await select.inputValue(),'');
  await select.selectOption('7-days');
  await openRoot(true);
  await panel.waitFor();
  assert.match(await panel.innerText(),/1 day remaining/);
  assert.match(await panel.innerText(),/No push notifications/);
  assert.equal(await panel.locator('time').getAttribute('datetime'),tomorrow);
  await panel.locator('button').first().click();
  assert.equal(await input.inputValue(),tomorrow);
  await page.getByRole('checkbox',{name:'Mark complete',exact:true}).check();
  await openRoot();
  assert.equal(await panel.count(),0);
  await page.locator('[data-planner-choice="custom"]').click();
  await page.locator('[data-planner-open]').first().click();
  await page.getByRole('checkbox',{name:'Mark complete',exact:true}).uncheck();
  await expand();
  await select.selectOption('');
  await openRoot(true);
  assert.equal(await panel.count(),0);
  const after=await read();
  assert.deepEqual(after.events,initial.events);assert.deepEqual(after.tasks,initial.tasks);
  assert.deepEqual(errors,[]);
  console.log(name+': opted in, reopened the reminder, completed and opted out without changing Calendar or To-Do');
  await page.close();
 }
}finally{await browser.close();}

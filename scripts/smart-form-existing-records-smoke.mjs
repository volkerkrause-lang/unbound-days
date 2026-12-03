import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('existing-links-fixture'))return;
   sessionStorage.setItem('existing-links-fixture','yes');
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   const events=[{id:'event-qa',title:'Existing appointment',date:'2040-05-05',endDate:'2040-05-05',allDay:true,repeat:'none',category:'personal'}];
   const tasks=[{id:'task-qa',title:'Existing task',date:'2040-05-06',listId:'local',done:false},{id:'hidden-task',title:'Do not show',listId:'local',deleted:true,taskSyncUncertain:true}];
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events,tasks,notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]');
   await cover.or(page.locator('.section-tabs [data-section="goals"]')).first().waitFor();
   if(await cover.isVisible())await cover.click();
   await page.locator('[data-section="goals"]').click();
   await page.locator('[data-planner-choice="custom"]').click();
  };
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const links=page.locator('.custom-form-links'),expand=async()=>{if(!await links.getAttribute('open').then(x=>x!==null))await links.locator('summary').click();};
  const picker=page.locator('#form-existing-record');
  await open();await page.locator('[data-custom-new]').click();
  await page.locator('[data-custom-add="milestone"]').click();
  const initial=await notebook();
  await expand();await links.getByRole('button',{name:'Link an existing event',exact:true}).click();
  await picker.getByRole('searchbox',{name:'Find a record'}).fill('no match');
  assert.match(await picker.locator('[data-record-count]').textContent(),/No matching/);
  await picker.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal(Object.keys((await notebook()).entries).some(k=>k.endsWith(':calendar-event')),false);
  await expand();await links.getByRole('button',{name:'Link an existing event',exact:true}).click();
  await picker.getByRole('searchbox',{name:'Find a record'}).fill('2040-05-05');
  await picker.getByRole('combobox',{name:'Calendar event'}).selectOption('event-qa');
  await picker.getByRole('button',{name:'Save link',exact:true}).click();
  await expand();await links.getByRole('button',{name:'Link an existing task',exact:true}).click();
  assert.equal(await picker.locator('option[value="hidden-task"]').count(),0);
  await picker.getByRole('combobox',{name:'To-Do task'}).selectOption('task-qa');
  await picker.getByRole('button',{name:'Save link',exact:true}).click();
  let stored=await notebook();
  assert.deepEqual(stored.events,initial.events);assert.deepEqual(stored.tasks,initial.tasks);
  const key=Object.keys(stored.entries).find(k=>k.endsWith(':calendar-event')),form=key.split(':')[1];
  assert.equal(stored.entries[key],'event-qa');assert.equal(stored.entries[key.replace(':calendar-event',':task')],'task-qa');
  await open();await page.locator(`[data-planner-open="${form}"]`).first().click();
  await expand();await links.getByRole('button',{name:'Open linked event',exact:true}).click();
  assert.equal(await page.locator('#event-form').getAttribute('data-id'),'event-qa');
  await page.locator('#event-form').getByRole('button',{name:'Cancel',exact:true}).click();
  await expand();await links.getByRole('button',{name:'Open linked task',exact:true}).click();
  assert.equal(await page.locator('#task-form').getAttribute('data-id'),'task-qa');
  await page.keyboard.press('Escape');
  await expand();await links.getByRole('button',{name:'Unlink event',exact:true}).click();
  await expand();await links.getByRole('button',{name:'Unlink task',exact:true}).click();
  stored=await notebook();
  assert.deepEqual(stored.events,initial.events);assert.deepEqual(stored.tasks,initial.tasks);
  assert.equal(stored.entries[key],undefined);assert.equal(stored.entries[key.replace(':calendar-event',':task')],undefined);
  assert.deepEqual(errors,[]);
  console.log(name+': found, linked, reopened and unlinked existing records without writing originals');
  await page.close();
 }
}finally{await browser.close();}

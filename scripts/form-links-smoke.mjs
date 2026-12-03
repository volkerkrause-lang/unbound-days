import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('forms-links-fixture'))return;
   sessionStorage.setItem('forms-links-fixture','yes');
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]');
   if(await cover.isVisible())await cover.click();
   await page.locator('[data-section="goals"]').click();
   await page.locator('[data-planner-choice="custom"]').click();
  };
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const links=page.locator('.custom-form-links'),expand=async()=>{if(!await links.getAttribute('open').then(x=>x!==null))await links.locator('summary').click();};
  const event=page.locator('#event-form'),task=page.locator('#task-form');
  await open();await page.locator('[data-custom-new]').click();
  await page.locator('[data-custom-add="date"]').click();
  await page.locator('.custom-date-input [data-entry]').fill('2040-05-04');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await expand();await links.getByRole('button',{name:'Add to calendar'}).click();
  assert.equal(await event.locator('[name="destination"]').inputValue(),'local');
  assert.equal(await event.locator('[name="date"]').inputValue(),'2040-05-04');
  await event.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal((await notebook()).events.length,0);
  await expand();await links.getByRole('button',{name:'Add to calendar'}).click();
  await event.locator('[name="title"]').fill('Test appointment');
  await event.getByRole('button',{name:'Save appointment',exact:true}).click();
  let saved=await notebook();assert.equal(saved.events.length,1);
  const eventId=saved.events[0].id;
  await expand();await links.getByRole('button',{name:'Create a task',exact:true}).click();
  assert.equal(await task.locator('[name="listId"]').inputValue(),'local');
  assert.equal(await task.locator('[name="date"]').inputValue(),'2040-05-04');
  await task.locator('[name="title"]').fill('Test task');
  await task.getByRole('button',{name:'Save task',exact:true}).click();
  saved=await notebook();assert.equal(saved.tasks.length,1);
  const taskId=saved.tasks[0].id;
  const originalForm=Object.keys(saved.entries).find(key=>key.endsWith(':calendar-event')).split(':')[1];
  await open();await page.locator('[data-planner-open]').first().click();
  await expand();await links.getByRole('button',{name:'Open linked event'}).click();
  assert.equal(await event.getAttribute('data-id'),eventId);
  await event.getByRole('button',{name:'Cancel',exact:true}).click();
  await expand();await links.getByRole('button',{name:'Open linked task'}).click();
  assert.equal(await task.getAttribute('data-id'),taskId);
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await page.locator('[data-custom-form-duplicate]').click();
  await expand();assert.equal(await links.getByRole('button',{name:'Open linked task'}).count(),0);
  assert.equal(await links.getByRole('button',{name:'Open linked event'}).count(),0);
  assert.equal(await page.locator('.custom-date-input [data-entry]').inputValue(),'2040-05-04');
  assert.equal((await notebook()).tasks.length,1);
  assert.equal((await notebook()).events.length,1);
  await open();await page.locator(`[data-planner-open="${originalForm}"]`).first().click();
  await expand();await links.getByRole('button',{name:'Unlink event',exact:true}).click();
  await expand();await links.getByRole('button',{name:'Unlink task',exact:true}).click();
  saved=await notebook();
  assert.equal(saved.events[0].id,eventId);
  assert.equal(saved.tasks[0].id,taskId);
  assert.equal(Object.keys(saved.entries).filter(key=>key.endsWith(':calendar-event')||key.endsWith(':task')).length,0);
  assert.deepEqual(errors,[]);
  console.log(name+': opt-in Calendar and To-Do links, cancellation, reopen and independent copy passed');
  await page.close();
 }
}finally{await browser.close();}

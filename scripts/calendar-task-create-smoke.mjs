import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try {
 for(const [name,width,height,touch] of [['desktop',1366,1024,false],['tablet',820,1180,true],['phone',390,844,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
  const title='Calendar task on the selected date';
  const row=page.locator('.day-spread .task-row').filter({hasText:title});
  const day=async()=>{
   await page.locator('[data-action="open"]').click();
   await page.locator('.bookmark-today').click();
   await page.locator('[data-action="next"]').click();
  };
  const saved=()=>page.evaluate(title=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.filter(task=>task.title===title),title);
  await page.goto(url);await day();
  await page.locator('.day-spread [data-action="add-task"]').click();
  const form=page.locator('#task-form'),date=form.locator('[name="date"]');
  const tomorrow=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+1);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');});
  assert.equal(await date.inputValue(),tomorrow,'Calendar + Task must default to the selected day');
  assert.equal(await date.getAttribute('required'),'');
  await form.locator('[name="title"]').fill(title);
  await form.getByRole('button',{name:'Save task'}).click();
  await row.waitFor();assert.equal(await row.count(),1);
  const [task]=await saved();assert.equal(task.date,tomorrow);assert.equal((await saved()).length,1);
  await page.locator('.section-tabs [data-section="tasks"]').click();
  await page.getByRole('button',{name:'Edit '+title,exact:true}).waitFor();
  await page.reload();await day();await row.waitFor();
  assert.equal((await saved())[0].id,task.id);
  await row.getByRole('checkbox').check();assert.equal((await saved())[0].done,true);
  await page.locator('[data-action="prev"]').click();
  assert.equal(await row.count(),0);
  assert.deepEqual(errors,[]);
  console.log(name+': selected date defaults, one task appears in both views, reload and completion passed.');
  await page.close();
 }
}finally{await browser.close();}

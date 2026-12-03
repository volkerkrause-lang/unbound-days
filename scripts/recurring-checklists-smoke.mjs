import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},timezoneId:'UTC',reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.install({time:new Date('2040-05-04T23:57:00Z')});
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('recurring-checklist-fixture'))return;
   sessionStorage.setItem('recurring-checklist-fixture','yes');
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   await page.goto(url);const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
  };
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  const expand=async locator=>{if(await locator.getAttribute('open')===null)await locator.locator('summary').click();};
  await open();await page.locator('[data-custom-new]').click();
  await page.locator('[data-custom-add="checklist"]').click();
  const check=page.getByRole('button',{name:'First item',exact:true}),status=page.locator('[data-checklist-status]'),linked=page.locator('[data-custom-linked-progress] output');
  await check.click();
  assert.equal(await check.getAttribute('aria-pressed'),'true');
  const classic=Object.keys(await entries()).find(key=>key.includes(':checked-'));
  const formKey=classic.split(':')[1];
  const repeat=page.getByLabel('Checklist repeat');
  await expand(page.locator('details').filter({has:repeat}));
  await repeat.selectOption('daily');
  assert.equal(await status.getAttribute('data-checklist-period'),'daily:2040-05-04');
  assert.equal(await check.getAttribute('aria-pressed'),'false');
  const hint=page.locator('[data-custom-progress-hint]');
  await expand(page.locator('details').filter({has:hint}));await hint.click();
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await check.click();
  assert.equal(await linked.textContent(),'100%');
  const before=await entries(),dayOne=Object.keys(before).find(key=>key.includes('checklist-period:daily:2040-05-04'));
  assert.equal(before[classic],'yes');assert.equal(before[dayOne],'yes');
  await page.clock.fastForward(181000);
  assert.equal(await status.getAttribute('data-checklist-period'),'daily:2040-05-05');
  assert.equal(await check.getAttribute('aria-pressed'),'false');
  assert.equal(await linked.textContent(),'0%');
  assert.deepEqual(await entries(),before);
  await check.click();assert.equal(await linked.textContent(),'100%');
  await open();await page.locator(`[data-planner-open="${formKey}"]`).first().click();
  assert.equal(await check.getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await expand(page.locator('details').filter({has:repeat}));await repeat.selectOption('weekly');
  assert.match(await status.getAttribute('data-checklist-period'),/^weekly:/);
  assert.equal(await check.getAttribute('aria-pressed'),'false');
  await repeat.selectOption('monthly');
  assert.equal(await status.getAttribute('data-checklist-period'),'monthly:2040-05-01');
  await repeat.selectOption('');
  assert.equal(await check.getAttribute('aria-pressed'),'true');
  assert.equal((await entries())[dayOne],'yes');
  assert.deepEqual(errors,[]);
  console.log(name+': opted-in cadence, midnight rollover, linked progress and original ticks passed');
  await page.close();
 }
}finally{await browser.close();}

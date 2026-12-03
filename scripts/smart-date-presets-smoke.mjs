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
  await page.clock.install({time:new Date('2040-05-03T08:57:00Z')});
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const openDetail=async links=>{if(await links.getAttribute('open')===null)await links.locator('summary').click();};
  await page.goto(url);
  const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
  await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
  await planning.click();await page.locator('[data-planner-choice="custom"]').click();await page.locator('[data-custom-new]').click();
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const event=page.locator('#event-form');
  await page.locator('[data-custom-add="date"]').click();
  const dateLinks=page.locator('.custom-form-links').first();
  await openDetail(dateLinks);
  const reminder=dateLinks.getByRole('button',{name:'Set a reminder',exact:true});
  assert.equal(await reminder.isDisabled(),true);
  await page.locator('.custom-date-input [data-entry]').fill('2040-05-04');
  await reminder.click();
  assert.equal(await event.locator('[name=reminder]').inputValue(),'1440');
  assert.equal(await event.locator('[name=time]').inputValue(),'09:00');
  assert.equal(await event.locator('[name=destination]').inputValue(),'local');
  await event.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal((await notebook()).events.length,0);
  await openDetail(dateLinks);await reminder.click();
  await event.locator('[name=title]').fill('Synthetic anniversary');
  await event.getByRole('button',{name:'Save appointment',exact:true}).click();
  const original=(await notebook()).events[0];assert.equal(original.reminder,'1440');
  await page.clock.fastForward(181000);
  await page.locator('#toast').getByText('Reminder: Synthetic anniversary',{exact:false}).waitFor();
  await openDetail(dateLinks);
  assert.equal(await dateLinks.getByRole('button',{name:'Set a reminder',exact:true}).count(),0);
  await dateLinks.getByRole('button',{name:'Open linked event',exact:true}).click();
  assert.equal(await event.getAttribute('data-id'),original.id);
  await event.getByRole('button',{name:'Cancel',exact:true}).click();
  await page.locator('[data-custom-add="deadline"]').click();
  await page.locator('.custom-deadline [data-entry]').fill('2040-07-01');
  const deadlineLinks=page.locator('.custom-form-links').last();
  await openDetail(deadlineLinks);
  await deadlineLinks.getByRole('button',{name:'Repeat annually',exact:true}).click();
  assert.equal(await event.locator('[name=repeat]').inputValue(),'yearly');
  assert.equal(await event.locator('[name=time]').inputValue(),'');
  await event.getByRole('button',{name:'Save appointment',exact:true}).click();
  const events=(await notebook()).events;assert.equal(events.length,2);
  assert.ok(events.some(e=>e.date==='2040-07-01'&&e.repeat==='yearly'));
  assert.deepEqual(errors,[]);
  console.log(name+': optional reminders, day-before delivery, no duplicate links and yearly Calendar preset passed');
  await page.close();
 }
}finally{await browser.close();}

import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../_site/',import.meta.url));
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4211/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 for(const [name,width,height,touch] of [['phone',390,844,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==new URL(url).origin)return r.abort();
   if(!process.env.RITUAL_TEST_LOCAL_FILES)return r.continue();
   const file=path.resolve(root,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));
   if(!file.startsWith(root))return r.abort();
   const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
   try{return await r.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{return r.fulfill({status:404,body:'Not found'})}
  });
  await page.clock.setFixedTime(new Date('2026-12-21T12:00:00Z'));
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(localStorage.getItem('unbound-days-v1'))return;
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[{id:'task-one',title:'Prepare gifts',date:'',done:false,listId:'local'},{id:'task-done',title:'Write card',date:'2026-12-21',done:true,completedOn:'2026-12-21',listId:'local'}],events:[{id:'event-one',title:'Family dinner',date:'2026-12-23',lastDate:'2026-12-23',time:'18:00',endTime:'20:00',category:'personal'}],notes:[],habits:[{id:'water',title:'Drink water',frequency:'daily',startDate:'2026-12-21',checks:['2026-12-21'],dailyTargets:{'2026-12-21':2}}],entries:{'day:2026-12-21:priority:1':'Take a walk','day:2026-12-21:priority:1:done':'true'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const enter=async()=>{await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();await page.locator('.day-spread').waitFor()};
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const sheet=page.locator('[data-week-ritual-sheet]');
  await page.goto(url);await enter();
  const daily=page.locator('.daily-rituals:not(.legacy-ritual-geometry)');
  assert.ok(await daily.getByRole('button',{name:'View ritual progress'}).isVisible());
  await daily.getByRole('button',{name:'View progress for Drink water'}).click();
  await page.locator('.ritual-spotlight').getByText('Drink water',{exact:true}).waitFor();
  await page.locator('.ritual-insight-stats').getByText('50%',{exact:true}).waitFor();
  await page.screenshot({path:'/tmp/weekly-progress-'+name+'.png'});
  await page.locator('#modal button[data-action="close-modal"]').last().click();
  await page.locator('[data-action="open-week-ritual"]').click();
  await sheet.getByText('Family dinner',{exact:true}).waitFor();
  await page.screenshot({path:'/tmp/weekly-open-'+name+'.png'});
  await sheet.locator('summary').filter({hasText:'Undated tasks'}).click();
  await sheet.getByLabel('Choose date for Prepare gifts').selectOption('2026-12-23');
  await sheet.getByRole('button',{name:'Schedule Prepare gifts'}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.find(t=>t.id==='task-one').date==='2026-12-23');
  await sheet.getByLabel('What would make this a good week?').fill('Make time for family');
  await sheet.getByLabel('Close the week on').selectOption('sunday');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).settings.weekReviewDay==='sunday');
  await sheet.getByRole('button',{name:'Begin my week'}).click();
  await sheet.waitFor({state:'hidden'});
  assert.equal((await stored()).entries['week:2026-12-21:ritual-opened'],'true');
  assert.equal((await stored()).entries['week:2026-12-21:ritual-focus'],'Make time for family');
  await page.locator('[data-view="week"]:visible,[data-mobile-view="week"]:visible').first().click();
  await page.locator('.week-period').waitFor();
  await page.locator('.week-period [data-date="2026-12-25"]').first().click();
  assert.equal(await page.locator('[data-action="close-week-ritual"]').count(),0);
  await page.locator('[data-view="week"]:visible,[data-mobile-view="week"]:visible').first().click();
  await page.locator('.week-period [data-date="2026-12-27"]').first().click();
  await page.locator('[data-action="close-week-ritual"]').click();
  await sheet.getByText('Making things happen',{exact:true}).waitFor();
  await sheet.getByText('Focused on what matters',{exact:true}).waitFor();
  await sheet.getByText('Small steps add up',{exact:true}).waitFor();
  await sheet.getByText('50%',{exact:true}).waitFor();
  await page.screenshot({path:'/tmp/weekly-close-'+name+'.png'});
  assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  await sheet.getByLabel('Something you are pleased with…').fill('Finished a card');
  await sheet.getByLabel('One small change for next week…').fill('Plan ahead');
  await sheet.getByRole('button',{name:'Finish my week'}).click();
  await sheet.waitFor({state:'hidden'});
  assert.equal((await stored()).entries['week:2026-12-21:ritual-closed'],'true');
  assert.equal((await stored()).entries['week:2026-12-21:ritual-reflection'],'Finished a card');
  assert.equal((await stored()).entries['week:2026-12-21:ritual-next'],'Plan ahead');
  await page.reload();await enter();await page.locator('[data-action="open-week-ritual"]').click();
  assert.equal(await sheet.getByLabel('What would make this a good week?').inputValue(),'Make time for family');
  assert.equal(await sheet.getByLabel('Close the week on').inputValue(),'sunday');
  assert.deepEqual(errors,[]);
  await page.close();console.log(name,'passed');
 }
}finally{await browser.close()}

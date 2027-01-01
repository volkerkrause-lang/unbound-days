import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../_site/',import.meta.url));
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4210/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,touch] of [['phone',390,844,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==new URL(url).origin)return r.abort();
   if(!process.env.RITUAL_TEST_LOCAL_FILES)return r.continue();
   const file=path.resolve(root,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));
   if(!file.startsWith(root))return r.abort();
   const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
   try{return await r.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{return r.fulfill({status:404,body:'Not found'})}
  });
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(localStorage.getItem('unbound-days-v1'))return;
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[{id:'water',title:'Drink water',frequency:'daily',startDate:'2026-12-22',checks:['2026-12-22']}],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const enter=async()=>{await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();await page.locator('.day-spread').waitFor()};
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const daily=page.locator('.daily-rituals:not(.legacy-ritual-geometry)');
  await page.goto(url);await enter();
  await daily.locator('[data-edit-ritual="water"]').click();
  const form=page.locator('#ritual-form');
  await form.getByLabel('Times per scheduled day').fill('6');
  await page.screenshot({path:'/tmp/ritual-form-'+name+'.png'});
  await form.getByRole('button',{name:'Save Habit'}).click();
  await form.waitFor({state:'hidden'});
  const ticks=daily.locator('[data-ritual-complete="water"]');
  assert.equal(await ticks.count(),6);
  await ticks.nth(1).click();await ticks.nth(3).click();
  await daily.getByText('2/6 done',{exact:true}).waitFor();
  assert.equal(await ticks.nth(1).getAttribute('aria-pressed'),'true');
  assert.equal(await ticks.nth(0).getAttribute('aria-pressed'),'false');
  await page.screenshot({path:'/tmp/ritual-day-'+name+'.png'});
  await daily.getByRole('button',{name:'Add a Habit'}).click();
  await form.locator('[name=title]').fill('Water plants');
  await form.getByText('Every…',{exact:true}).click();
  await form.getByLabel('Days between habit occurrences').fill('3');
  await form.getByRole('button',{name:'Add Habit',exact:true}).click();
  await daily.getByText('Water plants',{exact:true}).waitFor();
  const added=(await stored()).habits.find(h=>h.title==='Water plants');
  assert.equal(added.intervalDays,3);
  assert.equal(added.frequency,'interval');
  assert.ok((await stored()).habits.find(h=>h.id==='water').checks.includes('2026-12-22'));
  await page.reload();await enter();
  await daily.getByText('2/6 done',{exact:true}).waitFor();
  await daily.locator('[data-ritual-complete="water"][data-ritual-slot="2"]').click();
  await daily.getByText('1/6 done',{exact:true}).waitFor();
  const week=page.locator('[data-view="week"]:visible, [data-mobile-view="week"]:visible').first();
  await week.click();await page.locator('.week-period').waitFor();
  assert.equal(await page.locator('[data-ritual-complete="water"][data-ritual-day="2026-12-23"]').count(),6);
  assert.equal(await page.locator('[data-ritual-complete="'+added.id+'"]').count(),2);
  await page.locator('[data-week-rituals="2026-12-24"] > summary').click();
  await page.locator('[data-ritual-complete="water"][data-ritual-day="2026-12-24"][data-ritual-slot="1"]').click();
  assert.equal(await page.locator('[data-ritual-complete="water"][data-ritual-day="2026-12-24"][data-ritual-slot="1"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-ritual-complete="water"][data-ritual-day="2026-12-23"][data-ritual-slot="1"]').getAttribute('aria-pressed'),'false');
  assert.deepEqual(errors,[]);
  console.log(name,'passed');
  await page.close();
 }
}finally{await browser.close()}

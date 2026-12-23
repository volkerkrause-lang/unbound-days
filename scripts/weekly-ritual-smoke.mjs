import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../_site/',import.meta.url));
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4212/';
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
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(localStorage.getItem('unbound-days-v1'))return;
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[{id:'reminder',title:'Call dentist',date:'2026-12-23',time:'14:30',source:'notebook-reminder',category:'personal'},{id:'christmas',title:'Christmas',date:'2026-12-25',lastDate:'2026-12-26',category:'personal'},{id:'birthday',title:'Birthday',date:'2026-01-10',repeat:'yearly',category:'family'},{id:'weekend',title:'Cinema trip',date:'2026-12-27',time:'20:00',category:'personal'}],notes:[],habits:[{id:'water',title:'Drink water',frequency:'daily',startDate:'2026-12-21',checks:[]}],entries:{'week:2026-12-21:ritual-focus':'Keep this previous note'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const enter=async()=>{await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();await page.locator('.day-spread').waitFor()};
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const sheet=page.locator('[data-day-ritual-sheet]');
  const look=sheet.locator('.appointment-lookahead');
  await page.goto(url);await enter();
  assert.equal(await page.locator('[data-action="open-week-ritual"],[data-action="close-week-ritual"]').count(),0);
  assert.equal(await page.locator('.day-countdown-strip').count(),0);
  await page.locator('[data-action="open-day-ritual"]').click();
  assert.equal(await sheet.locator('[data-ritual-weather],[data-ritual-strip-toggle=weather],.ritual-weather-location').count(),0);
  await sheet.locator('.ritual-agenda-line').filter({hasText:'Reminder: Call dentist'}).waitFor();
  await sheet.getByText('0 appointments · 1 reminder',{exact:true}).waitFor();
  assert.ok(await sheet.locator('.ritual-extra-strip').getByText('Habits',{exact:true}).isVisible());
  await look.getByText('Next 7 days · 2 appointments',{exact:true}).waitFor();
  await look.locator('summary').first().click();
  await look.getByRole('button',{name:'Pin Christmas as countdown'}).click();
  await look.getByRole('button',{name:'Unpin Christmas as countdown'}).waitFor();
  await look.getByRole('button',{name:'Month',exact:true}).click();
  await look.getByText('Next 30 days · 3 appointments',{exact:true}).waitFor();
  await look.getByRole('button',{name:'Pin Birthday as countdown'}).click();
  await look.getByRole('button',{name:'Unpin Birthday as countdown'}).waitFor();
  await page.screenshot({path:'/tmp/countdown-lookahead-'+name+'.png'});
  await look.getByRole('button',{name:'Custom',exact:true}).click();
  await look.getByLabel('Look ahead from').fill('2027-01-01');
  await look.getByLabel('Look ahead to').fill('2027-01-15');
  await look.getByRole('button',{name:'Show',exact:true}).click();
  await look.getByText('Selected dates · 1 appointment',{exact:true}).waitFor();
  assert.equal(await look.getByRole('button',{name:'Unpin Christmas as countdown'}).count(),0);
  await sheet.getByRole('button',{name:'Back to calendar'}).click();
  const strip=page.locator('.day-countdown-strip');
  await strip.getByText('Christmas',{exact:true}).waitFor();
  assert.equal(await strip.locator('.day-countdown-card').count(),2);
  assert.match(await strip.locator('.day-countdown-card').filter({hasText:'Christmas'}).innerText(),/2\s+days/);
  assert.match(await strip.locator('.day-countdown-card').filter({hasText:'Birthday'}).innerText(),/18\s+days/);
  assert.ok(await strip.evaluate(el=>el.getBoundingClientRect().right<=innerWidth+2));
  await page.screenshot({path:'/tmp/countdown-day-'+name+'.png'});
  assert.equal(Object.keys((await stored()).entries).filter(k=>k.startsWith('countdown:v1:')).length,2);
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await page.reload();await enter();
  assert.match(await strip.locator('.day-countdown-card').filter({hasText:'Christmas'}).innerText(),/1\s+day/);
  await strip.getByRole('button',{name:'Unpin Christmas'}).click();
  await strip.getByText('Christmas',{exact:true}).waitFor({state:'detached'});
  assert.equal((await stored()).entries['week:2026-12-21:ritual-focus'],'Keep this previous note');
  assert.equal((await stored()).events.length,4);
  await page.locator('[data-view="week"]:visible,[data-mobile-view="week"]:visible').first().click();
  await page.locator('.week-period').waitFor();
  assert.equal(await page.locator('[data-action="open-week-ritual"],[data-action="close-week-ritual"]').count(),0);
  assert.deepEqual(errors,[]);
  await page.close();console.log(name,'passed');
 }
}finally{await browser.close()}

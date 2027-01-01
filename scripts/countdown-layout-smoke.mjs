// Verify the actual Day page with a synthetic notebook (never an account).
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../_site/',import.meta.url)),url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const key='unbound-days-v1',day='2026-12-23';
const events=[
 ['Christmas','2026-12-25'],['Collect luggage','2026-12-24'],['Birthday dinner','2026-12-26'],['Theatre tickets','2026-12-27'],['Train to Cambridge','2026-12-28'],
 ['Coffee with friends','2026-12-29'],['A very long appointment name that must remain fully readable instead of disappearing off the edge','2026-12-30'],['New Year','2027-01-01'],['Holiday','2027-01-03'],['Concert','2027-01-04']
].map(([title,date],i)=>({id:'pin-'+i,title,date,category:'personal'}));
const pins=Object.fromEntries(events.slice(0,5).map(e=>['countdown:v1:'+e.id,JSON.stringify({id:e.id,title:e.title,date:e.date,recurring:false,external:false})]));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,touch] of [['small-phone',320,720,true],['phone',390,844,true],['phone-landscape',844,390,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!==new URL(url).origin)return r.abort();
   if(!process.env.RITUAL_TEST_LOCAL_FILES)return r.continue();
   const file=path.resolve(root,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));
   if(!file.startsWith(root))return r.abort();
   const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
   try{return await r.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{return r.fulfill({status:404,body:'Not found'})}
  });
  await page.clock.setFixedTime(new Date(day+'T12:00:00Z'));
  await page.addInitScript(({key,events,pins})=>{
   localStorage.setItem(key+'-backup-onboarding','deferred');
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,tasks:[],events,notes:[],habits:[],entries:{...pins,keep:'Untouched'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  },{key,events,pins});
  const enter=async()=>{await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();await page.locator('.day-spread').waitFor()};
  const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.goto(url);await enter();
  const strip=page.locator('.day-countdown-strip'),cards=strip.locator('.day-countdown-card'),summary=strip.locator(':scope > summary');
  const check=async count=>{
   assert.equal(await cards.count(),count);assert.equal(await strip.locator('.countdown-more').count(),0);
   assert.equal(await strip.locator(':scope > .day-countdown-grid').count(),1);
   assert.equal(await summary.locator('.countdown-count').innerText(),String(count));
   assert.doesNotMatch(await strip.innerText(),/saved date|more countdown/i);
   const size=await strip.evaluate(el=>{
    const grid=el.querySelector('.day-countdown-grid'),rect=el.getBoundingClientRect(),rows=[...grid.querySelectorAll('.day-countdown-card')];
    return {height:rect.height,width:rect.width,columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,gridHeight:grid.clientHeight,scrollHeight:grid.scrollHeight,overflow:getComputedStyle(grid).overflowY,cardHeights:rows.map(c=>c.getBoundingClientRect().height),visible:rows.every(c=>!!c.getBoundingClientRect().height),fits:rows.every(c=>c.scrollWidth<=c.clientWidth+1)&&grid.scrollWidth<=grid.clientWidth+1&&rect.right<=innerWidth+1,dates:rows.map(c=>c.querySelector('time')?.dateTime)};
   });
   assert.ok(size.visible&&size.fits,JSON.stringify(size));
   assert.ok(size.scrollHeight<=size.gridHeight+1&&size.overflow==='visible',JSON.stringify(size));
   assert.deepEqual(size.dates,[...size.dates].sort(),'Chronological order');
   return size;
  };
  assert.equal(await strip.evaluate(e=>e.open),false);await summary.locator("strong").click();
  const five=await check(5);assert.ok(five.cardHeights.every(h=>h<=49),JSON.stringify(five));
  if(name==='phone')assert.ok(five.height<=205,JSON.stringify(five));
  if(width>=834)assert.ok(five.columns>=2,JSON.stringify(five));
  await strip.screenshot({path:'/tmp/rb-compact-countdown-'+name+'.png'});
  await summary.locator('strong').click();assert.equal(await strip.evaluate(e=>e.open),false);assert.equal(await cards.first().isVisible(),false);
  await page.reload();await enter();assert.equal(await strip.evaluate(e=>e.open),false);
  await summary.locator('strong').click();await check(5);
  // Add five new pins via Lookahead rather than editing the saved notebook.
  await page.locator('[data-action="open-day-ritual"]').click();
  const sheet=page.locator('[data-day-ritual-sheet]'),look=sheet.locator('.appointment-lookahead');if(!await look.evaluate(el=>el.open))await look.locator('summary').first().click();
  await look.getByRole('button',{name:'Month',exact:true}).click();
  for(const e of events.slice(5)){await look.getByRole('button',{name:'Pin '+e.title+' as countdown',exact:true}).click();await look.getByRole('button',{name:'Unpin '+e.title+' as countdown',exact:true}).waitFor()}
  await sheet.getByRole('button',{name:'Back to calendar'}).click();
  const ten=await check(10);assert.ok(ten.height>five.height,'The section grows with pins instead of clipping them');
  const first=cards.first();assert.match(await first.locator('.countdown-number').innerText(),/1\s+day/);
  await page.getByRole('button',{name:'Next day',exact:true}).click();assert.match(await first.locator('.countdown-number').innerText(),/On this day/);
  await page.getByRole('button',{name:'Previous day',exact:true}).click();assert.match(await first.locator('.countdown-number').innerText(),/1\s+day/);
  await strip.getByRole('button',{name:'Unpin Concert',exact:true}).click();await strip.getByText('Concert',{exact:true}).waitFor({state:'detached'});await check(9);
  const data=await stored();assert.equal(data.entries.keep,'Untouched');assert.equal(data.events.length,10);
  assert.equal(Object.keys(data.entries).filter(k=>k.startsWith('countdown:v1:')&&data.entries[k]).length,9);
  for(const [k,v] of Object.entries(pins))assert.equal(data.entries[k],v,'Existing countdown records are unchanged');
  assert.deepEqual(errors,[]);
  console.log(name,'five pins:',Math.round(five.height)+'px; '+five.columns+' columns; ten pins:',Math.round(ten.height)+'px; ordering, pinning, unpinning and persistence passed');
  await page.close();
 }
}finally{await browser.close()}

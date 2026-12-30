// Isolated staging checks: synthetic notebook only, no signed-in account.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try {
 for(const [name,width,height,touch] of [['desktop',1440,1000,false],['ipad-landscape',1194,834,true],['ipad-portrait',834,1194,true],['mobile',390,844,true]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',ignoreHTTPSErrors:!!proxy,serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.goto(url);
  await page.locator('[data-action="open"]').click();
  await page.locator('.bookmark-today').click();
  await page.locator('[data-action=toggle-day-priorities][aria-expanded=false]').click();
  await page.getByLabel('Priority 1',{exact:true}).fill('Responsive writing');
  assert.equal(await page.locator('[data-action="highlight-toggle"]').count(),0);
  const weekView=page.locator('[data-mobile-view="week"]:visible,[data-view="week"]:visible').first();
  await weekView.click();
  const picker=page.locator('#calendar-highlight-picker'),toggle=page.locator('[data-action="highlight-toggle"]');
  assert.equal(await picker.isVisible(),false);
  assert.ok((await page.locator('.calendar-highlight-tools').boundingBox()).height<60);
  await toggle.click();assert.equal(await picker.isVisible(),true);
  await page.getByRole('button',{name:'Sage highlight',exact:true}).click();
  assert.equal(await picker.isVisible(),false);assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  const box=await page.locator('#calendar-highlight-canvas').boundingBox();
  await page.mouse.move(box.x+25,box.y+45);await page.mouse.down();await page.mouse.move(box.x+110,box.y+45,{steps:8});await page.mouse.up();
  await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  await toggle.click();await page.keyboard.press('Escape');assert.equal(await picker.isVisible(),false);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const key=Object.keys(saved.ink).find(k=>k.startsWith('calendar-highlight:week:'));
  assert.equal(saved.ink[key].at(-1).color,'#91a58f');
  await page.reload();
  await page.locator('[data-action="open"]').click();
  await page.locator('.bookmark-today').click();
  assert.equal(await page.getByLabel('Priority 1',{exact:true}).inputValue(),'Responsive writing');
  await weekView.click();
  // Ink reload is painted on requestAnimationFrame after the canvas is sized.
  // Wait for the actual pixels (not a fixed sleep); still fail if ink never returns.
  await page.waitForFunction(()=>{
   const c=document.querySelector('#calendar-highlight-canvas');
   if(!c?.width||!c?.height)return false;
   const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   for(let i=3;i<pixels.length;i+=4)if(pixels[i]>0)return true;
   return false;
  },undefined,{timeout:5000});
  const restored=await page.evaluate(k=>JSON.parse(localStorage.getItem('unbound-days-v1')).ink[k],key);
  assert.deepEqual(restored,saved.ink[key],'Reload preserves the original saved stroke');
  // Populate the isolated notebook through its existing storage schema.
  await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('unbound-days-v1')),d=new Date(),date=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;s.events=Array.from({length:5},(_,i)=>({id:'responsive-'+i,date,title:i?'Long appointment '+ 'Unbroken'.repeat(60):'Short',category:'work',time:'10:00'}));localStorage.setItem('unbound-days-v1',JSON.stringify(s));});
  await page.reload();await page.locator('[data-action="open"]').click();
  await page.locator('.bookmark-today').click();
  await page.locator(width<768?'[data-mobile-view="month"]':'[data-view="month"]').click();
  const chips=page.locator('.calendar-table .entry-chip');assert.equal(await chips.count(),2);
  assert.ok(await chips.evaluateAll(nodes=>nodes.every(n=>{const a=n.getBoundingClientRect(),b=n.closest('td').getBoundingClientRect();return a.left>=b.left&&a.right<=b.right+1&&n.scrollWidth>=n.clientWidth;})));
  assert.equal(await page.locator('.more-count').textContent(),'+3 more');
  assert.equal(await page.locator('.today-button').isVisible(),!touch);
  await page.locator('.day-cell.is-today .more-count').click();assert.ok(await page.locator('.day-spread').isVisible());
  assert.equal(await page.locator('.agenda-item').count(),5);
  await page.locator('[data-action="prev"]').click();await page.locator('.bookmark-today').click();assert.ok(await page.locator('.day-spread').isVisible());
  assert.deepEqual(errors,[]);console.log(`${name}: highlighting/reload, writing, month containment/count, day details and Today navigation passed`);
  await context.close();
 }
}finally{await browser.close();}

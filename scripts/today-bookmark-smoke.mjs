// A fresh guest notebook; real mouse/touch hit testing, not force-click.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4218/';
try{
 for(const [name,width,height,touch] of [['mobile',390,800,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,timezoneId:'Europe/London',serviceWorkers:'block',reducedMotion:'no-preference'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
  await page.clock.setFixedTime(new Date('2026-12-20T18:00:00Z'));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  const ribbon=page.getByRole('button',{name:'Open today',exact:true});
  const tap=async(fraction=.5)=>{
   await ribbon.waitFor();
   const box=await ribbon.boundingBox();
   assert.ok(await ribbon.evaluate(el=>el.offsetWidth>=44),'Today ribbon has an accessible touch target');
   const x=box.x+box.width*fraction,y=box.y+box.height*.65;
   assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('button')?.getAttribute('aria-label'),{x,y}),'Open today');
   if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
   await page.locator('.day-spread').waitFor();
  };
  await tap(.15);
  assert.match(await page.locator('.book-head h1').textContent(),/Sunday,? 20 December/);
  await page.locator('[data-action=prev]').click();
  await page.getByRole('button',{name:'Home — show notebook cover'}).click();
  await tap(.85);
  assert.match(await page.locator('.book-head h1').textContent(),/Sunday,? 20 December/);
  await page.getByRole('button',{name:'Home — show notebook cover'}).click();
  await page.clock.setFixedTime(new Date('2026-12-21T00:01:00Z'));
  await tap();
  assert.match(await page.locator('.book-head h1').textContent(),/Monday,? 21 December/);
  for(const [action,animated] of [['open-day-ritual','.ritual-sun-rays'],['close-day-ritual','.ritual-stars > *']]){
   await page.locator('[data-action="'+action+'"]').click();
   const sheet=page.locator('[data-day-ritual-sheet]'),art=sheet.locator(animated).first();
   await sheet.waitFor();
   const sizes=await sheet.evaluate(el=>{const h=el.querySelector('.ritual-paper-cover').getBoundingClientRect(),a=el.querySelector('.ritual-hero-art').getBoundingClientRect();return {h:h.width,a:a.width,overflow:el.scrollWidth>el.clientWidth+2}});
   assert.ok(sizes.a>=sizes.h-3&&!sizes.overflow);
   assert.notEqual(await art.evaluate(e=>getComputedStyle(e).animationName),'none');
   const transition=await sheet.evaluate(el=>{
    const sample=(selector,start,end,property)=>{
      const node=el.querySelector(selector),animation=node.getAnimations()[0];
      animation.pause();animation.currentTime=start;const before=getComputedStyle(node)[property];
      animation.currentTime=end;const after=getComputedStyle(node)[property];
      animation.currentTime=0;animation.play();return {before,after};
    };
    if(el.classList.contains('morning-sheet'))return {
      near:sample('.ritual-cloud-near',0,3000,'transform'),
      far:sample('.ritual-cloud-far',0,3000,'transform')
    };
    return {
      cloud:sample('.ritual-night-cloud',0,10000,'transform'),
      first:sample('.ritual-window-first',0,5000,'opacity'),
      second:sample('.ritual-window-second',0,9000,'opacity'),
      third:sample('.ritual-window-third',0,13000,'opacity')
    };
   });
   for(const [key,value] of Object.entries(transition)){
    assert.notEqual(value.before,value.after,key+' visibly changes');
    if(['first','second','third'].includes(key))assert.equal(value.after,'0',key+' window goes dark');
   }

   await sheet.locator('.ritual-customise summary').click();
   await sheet.locator('[data-ritual-motion]').uncheck();
   assert.equal(await art.evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
   await sheet.locator('[data-ritual-motion]').check();
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await art.evaluate(e=>getComputedStyle(e).animationName),'none');
   await page.emulateMedia({reducedMotion:'no-preference'});
   await sheet.locator('.ritual-customise summary').click();
   if(name==='mobile'||name==='desktop')await page.screenshot({path:'/tmp/today-'+action+'-'+name+'.png'});
   await sheet.locator('[data-action=close-modal]').click();
  }
  assert.deepEqual(errors,[]);
  console.log(name+': accessible cover taps, current date after midnight, immersive illustration, pause and reduced motion passed');
  await page.close();
 }
}finally{await browser.close();}

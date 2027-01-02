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
  await page.waitForFunction(()=>/Sunday,? 20 December/.test(document.querySelector('.book-head h1')?.textContent||''));
  assert.match(await page.locator('.book-head h1').textContent(),/Sunday,? 20 December/);
  await page.getByRole('button',{name:'Home — show notebook cover'}).click();
  await page.clock.setFixedTime(new Date('2026-12-21T00:01:00Z'));
  await tap();
  assert.match(await page.locator('.book-head h1').textContent(),/Monday,? 21 December/);
  for(const [action,animated] of [['open-day-ritual','.ritual-landscape .ritual-scene-motion'],['close-day-ritual','.ritual-landscape .ritual-scene-motion']]){
   await page.locator('[data-action="'+action+'"]').click();
   const sheet=page.locator('[data-day-ritual-sheet]'),art=sheet.locator(animated).first();
   await sheet.waitFor();
   const sizes=await sheet.evaluate(el=>{const h=el.querySelector('.ritual-paper-cover').getBoundingClientRect(),a=el.querySelector('.ritual-hero-art').getBoundingClientRect();return {h:h.width,a:a.width,overflow:el.scrollWidth>el.clientWidth+2}});
   assert.ok(sizes.a>=sizes.h-3&&!sizes.overflow);
   assert.notEqual(await art.evaluate(e=>getComputedStyle(e).animationName),'none');
   const transition=await sheet.evaluate(el=>{
     const nodes=[...el.querySelectorAll('.ritual-landscape .ritual-scene-motion')];
     return nodes.some(node=>{const anim=node.getAnimations()[0];if(!anim)return false;const duration=anim.effect.getComputedTiming().duration,delay=anim.effect.getTiming().delay||0; if(typeof duration!=='number'||!duration)return false;
       anim.pause();const samples=[.1,.35,.6,.85].map(f=>{anim.currentTime=delay+duration*f;const s=getComputedStyle(node);return s.transform+'|'+s.opacity;});anim.currentTime=0;anim.play();return new Set(samples).size>1;});
   });
   assert.ok(transition,'The seasonal illustration visibly changes over its actual animation cycle.');
  const prefPage=page;
  const changePagePref=async(mode,key,value)=>{
   const sheet=prefPage.locator('[data-day-ritual-sheet]');assert.equal(await sheet.locator('.ritual-customise').count(),0);
   await sheet.locator('[data-action=close-modal]').click();await sheet.waitFor({state:'hidden'});
   await prefPage.locator('.app-bar [data-action=settings]').click();
   const prefs=prefPage.locator('[data-daily-page-settings]');await prefs.locator('summary').click();
   const checkbox=prefs.locator('[data-day-page-mode="'+mode+'"][data-day-page-key="'+key+'"]');
   await checkbox.setChecked(value);
   await prefPage.waitForFunction(({mode,key,value})=>JSON.parse(localStorage.getItem('unbound-days-v1')).settings.dayRitualStrips?.[mode]?.[key]===value,{mode,key,value});
   await checkbox.waitFor();await prefPage.locator('#modal .modal-head [data-action=close-modal]').click();
   await prefPage.locator('.day-ritual-centrepiece [data-action="'+mode+'-day-ritual"]').click();await sheet.waitFor();
  };
   await changePagePref(action.startsWith('open')?'open':'close','motion',false);
   assert.equal(await art.evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
   await changePagePref(action.startsWith('open')?'open':'close','motion',true);
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await art.evaluate(e=>getComputedStyle(e).animationName),'none');
   await page.emulateMedia({reducedMotion:'no-preference'});
   if(name==='mobile'||name==='desktop')await page.screenshot({path:'/tmp/today-'+action+'-'+name+'.png'});
   await sheet.locator('[data-action=close-modal]').click();
  }
  assert.deepEqual(errors,[]);
  console.log(name+': accessible cover taps, current date after midnight, immersive illustration, pause and reduced motion passed');
  await page.close();
 }
}finally{await browser.close();}

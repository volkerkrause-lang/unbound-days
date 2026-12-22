// Synthetic notebooks only; exercise the actual Personalise cover entry point.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[320,640],[390,844],[834,1194],[1440,1024]].filter(([w])=>!process.env.LETTERING_VIEWPORT||w===Number(process.env.LETTERING_VIEWPORT))){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<=700,hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.addInitScript(()=>{const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{sentinel:'intact'},settings:{cover:119,coverYear:2026,owner:'Example',favorites:[],selectedCalendars:[]},ink:{},trash:[],bookmarks:[]}));});
  await page.goto(origin);await page.getByRole('button',{name:'Personalise cover',exact:true}).click();
  const panel=page.locator('.library-options'),summary=panel.locator('summary'),year=panel.locator('[data-cover-text=coverYear]');
  assert.equal(await panel.evaluate(e=>e.open),width>700);
  assert.ok(await summary.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.height>=44}));
  if(width<=700){
   assert.ok(await summary.evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector('.library-stage').getBoundingClientRect().top));
   assert.equal(await year.isVisible(),false,'collapsed means controls are hidden, not the heading');
   if(width===390)await page.screenshot({path:'/tmp/lettering-mobile-closed.png'});
   await summary.tap();
  }
  assert.ok(await year.isVisible());
  await year.selectOption('2027');assert.equal(await panel.evaluate(e=>e.open),true,'changing year keeps disclosure open');
  await panel.locator('[data-cover-text=owner]').fill('My name');
  await panel.locator('[data-cover-text=title]').fill('My title');
  await panel.locator('[data-cover-text=coverInk]').selectOption('#273238');
  assert.equal(await page.locator('.library-book .cover-year').textContent(),'2027');
  assert.equal(await page.locator('.library-book .cover-title').textContent(),'My title');
  if(width===390)await page.screenshot({path:'/tmp/lettering-mobile-open.png'});
  await page.locator('[data-cover-preview="43"]').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).settings.cover===43);
  assert.equal(await page.locator('.library-book').getAttribute('data-cover'),'43');
  assert.equal(await panel.evaluate(e=>e.open),true,'choosing another cover keeps disclosure open');
  await summary.click();assert.equal(await panel.evaluate(e=>e.open),false);
  await summary.click();assert.equal(await panel.evaluate(e=>e.open),true);
  await page.getByRole('button',{name:'Close',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).settings.cover===43);await page.reload();
  await page.locator('.cover-scene > .cover-book[data-cover="43"]').waitFor();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.equal(saved.settings.coverYear,2027);assert.equal(saved.settings.owner,'My name');assert.equal(saved.settings.title,'My title');assert.equal(saved.settings.coverInk,'#273238');assert.equal(saved.entries.sentinel,'intact');
  assert.deepEqual(errors,[]);console.log(width+'px: visible personalisation summary, expand/collapse, preserve edits and reload passed');await page.close();
 }
}finally{await browser.close()}

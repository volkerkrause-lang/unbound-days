import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const origin=new URL(url).origin,KEY='unbound-days-v1';
const privateBudget={version:1,active:'2026-12',months:{'2026-12':{name:'Synthetic saved budget',currency:'GBP',openingBalance:32100,confirmed:true,mode:'simple',categories:[{id:'synthetic-cat',name:'Synthetic category',kind:'income',items:[{id:'synthetic-row',name:'Synthetic saved line',planned:43210,actual:210,fixed:false,frequency:'One-off'}]}],sourceFigures:{income:43210}}},goals:[],debts:[],updatedAt:'2026-12-20T11:00:00Z'};
const privateRaw=JSON.stringify(privateBudget);
const fixture={version:1,events:[],tasks:[],notes:[{id:'test-note',title:'Synthetic local note',text:'Keep this note'}],habits:[],entries:{'form:private:type':'household-budget','form:private:title':'Private budget','budget:private:data':privateRaw,'test-local-writing':'Keep this writing'},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[]}};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[390,844],[834,1194],[1440,1000]]){
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'allow',reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultTimeout(30000);
  page.on('dialog',d=>d.accept());const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname==='/privacy-upgrade-test.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Local upgrade fixture</title>'});return r.continue();});
  // Simulate the previous cache on the same origin, without ever placing
  // real private figures or old personal artwork in the fixture.
  await page.goto(origin+'/privacy-upgrade-test.html');
  await page.evaluate(async ({key,fixture})=>{localStorage.setItem(key,JSON.stringify(fixture));localStorage.setItem(key+'-backup-onboarding','deferred');const cache=await caches.open('unbound-days-v0.4.445');await cache.put('/budget-planner.js?v=0.4.445',new Response('Synthetic obsolete starter only'));},{key:KEY,fixture});
  await page.goto(url);await page.locator('[data-action=open]').first().waitFor();
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.waitForFunction(async()=>!(await caches.keys()).includes('unbound-days-v0.4.445'));
  await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();
  await page.locator('[data-library-saved]>summary').click();await page.locator('[data-planner-open=private]').click();
  await page.locator('.budget-planner').waitFor();assert.equal(await page.locator('[data-budget-field=planned][data-budget-item=synthetic-row]').inputValue(),'432.10');
  const stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
  assert.equal(stored.entries['budget:private:data'],privateRaw);assert.equal(stored.entries['test-local-writing'],'Keep this writing');
  assert.equal(stored.notes.find(n=>n.id==='test-note')?.text,'Keep this note');
  assert.deepEqual(errors,[]);
  console.log(width+'x'+height+' · previous cache retired, saved synthetic budget and local note byte-preserved');
  await context.close();
 }
 // Fresh guest receives neutral zero template only.
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});page.setDefaultTimeout(30000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.addInitScript(key=>localStorage.setItem(key+'-backup-onboarding','deferred'),KEY);
 await page.goto(url);await page.locator('[data-action=open]').first().waitFor();await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('[data-library-open=household-budget]').click();await page.locator('.budget-planner').waitFor();
 const neutral=await page.evaluate(key=>Object.entries(JSON.parse(localStorage.getItem(key)).entries).filter(([k])=>k.startsWith('budget:')&&k.endsWith(':data')).map(([,raw])=>JSON.parse(raw)),KEY);
 assert.ok(neutral.length);for(const data of neutral)for(const m of Object.values(data.months)){assert.equal(m.sourceFigures,null);assert.ok(m.categories.flatMap(c=>c.items).every(i=>i.planned===0&&(!i.actual||i.actual===0)));}
 await page.close();console.log('Fresh mobile budget · generic zero starter only');
}finally{await browser.close();}

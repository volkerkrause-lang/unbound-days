// Isolated test profile, synthetic share URLs and mocked preview endpoint only.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');assert.match(origin.hostname,/^(localhost|127\.0\.0\.1)$/);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'allow'}),page=await context.newPage(),calls=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin.origin)return r.abort();
  if(u.pathname==='/private-preview-fixture')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic privacy fixture</title>'});
  if(u.pathname==='/api/link-preview'){
   const url=u.searchParams.get('url');calls.push(url);assert.equal(r.request().headers().referer,undefined);
   // Deliberately permissive old provider header: the new worker should not
   // cache this even if an intermediary mistakenly permits caching.
   return r.fulfill({json:{url,title:'Mock public article'},headers:{'Cache-Control':'public,max-age=3600'}});
  }
  return r.continue();
 });
 await page.goto(new URL('private-preview-fixture',origin).href);
 await page.evaluate(async()=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');const old=await caches.open('unbound-days-v0.4.460');await old.put('/api/link-preview?url=synthetic-old-private-link',new Response('synthetic obsolete metadata'));});
 await page.goto(origin.href);await page.locator('.app-bar:not([inert])').waitFor();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 for(let n=0;n<60&&await page.evaluate(async()=> (await caches.keys()).includes('unbound-days-v0.4.460'));n++)await page.waitForTimeout(100);
 assert.equal(await page.evaluate(async()=> (await caches.keys()).includes('unbound-days-v0.4.460')),false);
 const publicLink='https://example.org/story?q=ordinary#synthetic-private-anchor',secretLink='https://example.org/document?access_token=synthetic-not-a-credential';
 const result=await page.evaluate(async({publicLink,secretLink})=>{
  const v=[...document.scripts].map(s=>s.src.match(/app\.js\?v=([^&]+)/)?.[1]).find(Boolean);const {fetchLinkPreview}=await import('/link-preview.js?v='+v);
  return {publicPreview:await fetchLinkPreview(publicLink),secretPreview:await fetchLinkPreview(secretLink)};
 },{publicLink,secretLink});
 assert.equal(result.publicPreview.url,publicLink);assert.equal(result.publicPreview.title,'Mock public article');assert.equal(result.secretPreview,null);assert.deepEqual(calls,['https://example.org/story?q=ordinary']);
 const cached=await page.evaluate(async()=>{const found=[];for(const name of await caches.keys()){const c=await caches.open(name);for(const req of await c.keys())if(new URL(req.url).pathname.endsWith('/api/link-preview'))found.push([name,req.url]);}return found;});assert.deepEqual(cached,[]);
 const share=new URL('?saveToIdeas=1&title=Synthetic%20secret%20link&url='+encodeURIComponent(secretLink),origin);await page.goto(share.href);await page.locator('#modal[open] .quick-capture').waitFor();await page.locator('[data-qc-action=save]').click();await page.locator('#modal[open]').waitFor({state:'hidden'});
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));assert.ok(saved.notes.some(n=>n.sharedUrl===secretLink));assert.equal(calls.length,1);assert.deepEqual(errors,[]);
 console.log('Actual browser: obsolete preview cache removed, public metadata preview with no fragment/referrer, sensitive query skipped, original synthetic link saved intact.');await context.close();
}finally{await browser.close();}

// Fresh synthetic guest only; run against a built local copy (never a user account).
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4198/');
assert.match(origin.hostname,/^(localhost|127\.0\.0\.1)$/,'Use the local test server, not production.');
const browser=await chromium.launch({
 headless:true,
 executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,
 args:['--no-sandbox','--disable-dev-shm-usage'],
});
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce',serviceWorkers:'allow'});
 const artworkURLs=new Set(),errors=[];
 context.on('request',request=>{
  const target=new URL(request.url());
  if(target.origin===origin.origin&&/\/assets\/(?:collection\/cover-|cover-\d+|cover-atlas-|.*-(?:luxe|v2)\.webp)/.test(target.pathname))artworkURLs.add(target.pathname+target.search);
 });
 await context.route('**/*',route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
 await context.addInitScript(()=>{
  if(!localStorage.getItem('unbound-days-v1')){
   localStorage.setItem('unbound-days-v1',JSON.stringify({
    version:1,events:[],tasks:[],notes:[],habits:[],collections:[],entries:{'test-writing':'Keep this synthetic writing'},
    settings:{cover:0,coverYear:2030,owner:'Example owner',favorites:[],selectedCalendars:[],ink:'#313a41'},
    ink:{},trash:[],bookmarks:[],
   }));
  }
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
 });
 const page=await context.newPage();
 page.on('pageerror',error=>errors.push(error.message));
 page.setDefaultTimeout(120000);
 await page.goto(origin.href,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.classList.contains('app-ready')&&!document.querySelector('.app-bar').inert);
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
 const defaultCover='assets/cover-00-premium-v3.webp';
 const selected='assets/collection/cover-40.webp?v=4';
 const desk='a_clean_warmly_lit_top_down_angled_overhead_stil.webp';
 async function waitForArtwork(paths){
  // Cache writes happen after the shell gains a controller. Await each
  // asynchronous poll explicitly rather than accepting a truthy Promise.
  for(let i=0;i<120;i++){
   const present=await page.evaluate(async paths=>{
    const art=await caches.open('unbound-days-cover-artwork-v1');
    return (await Promise.all(paths.map(relative=>art.match(new URL(relative,location.href).href)))).every(Boolean);
   },paths);
   if(present)return;
   await page.waitForTimeout(250);
  }
  throw Error('Selected artwork was not cached: '+paths.join(', '));
 }
 await waitForArtwork([defaultCover,desk]);
 const initial=await page.evaluate(async({defaultCover,desk})=>{
  const key=(await caches.keys()).find(name=>/^unbound-days-v\d/.test(name));
  const core=await caches.open(key);
  const art=await caches.open('unbound-days-cover-artwork-v1');
  const names=(await art.keys()).map(request=>new URL(request.url).pathname+new URL(request.url).search);
  const defaultImage=await art.match(new URL(defaultCover,location.href).href);
  const deskImage=await art.match(new URL(desk,location.href).href);
  return {names,defaultType:defaultImage?.headers.get('content-type'),deskType:deskImage?.headers.get('content-type'),coreCovers:(await core.keys()).filter(request=>/\/assets\/(?:collection\/)?cover-.*\.webp/.test(request.url)).length};
 },{defaultCover,desk});
 assert.deepEqual(initial.names.sort(),[new URL(defaultCover,origin).pathname,new URL(desk,origin).pathname].sort());
 assert.equal(initial.defaultType,'image/webp');
 assert.equal(initial.deskType,'image/webp');
 assert.equal(initial.coreCovers,0);
 assert.ok([...artworkURLs].every(path=>path===new URL(defaultCover,origin).pathname),'No other cover can be requested at startup: '+[...artworkURLs].join(', '));
 const front=page.locator('.cover-scene > .cover-book');
 await front.waitFor();
 assert.equal(await front.getAttribute('data-cover'),'0');
 console.log('Real Chromium fresh install: default cover and desk are cached, no gallery artwork requested.');

 await page.getByRole('button',{name:'Personalise cover',exact:true}).click();
 await page.locator('[data-cover-preview="40"]').click();
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await waitForArtwork([selected]);
 assert.equal(await front.getAttribute('data-cover'),'40');
 const actual=await page.evaluate(async relative=>{
  const cache=await caches.open('unbound-days-cover-artwork-v1');
  const response=await cache.match(new URL(relative,location.href).href);
  const blob=await response.blob();
  const decoded=await createImageBitmap(blob);
  const result={width:decoded.width,height:decoded.height,type:blob.type};
  decoded.close();return result;
 },selected);
 assert.equal(actual.type,'image/webp');
 assert.ok(actual.width>500&&actual.height>500);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['test-writing']),'Keep this synthetic writing');
 console.log('Cover 40 selected and its full WebP image cached on demand.');

 await context.setOffline(true);
 await page.setViewportSize({width:834,height:1194}); // iPad portrait-size viewport
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.classList.contains('app-ready')&&!document.querySelector('.app-bar').inert);
 await page.locator('.cover-scene > .cover-book[data-cover="40"]').waitFor();
 const offlineImage=await page.locator('.cover-scene > .cover-book .cover-art').evaluate(async art=>{
  const match=getComputedStyle(art).backgroundImage.match(/url\(["']?(.*?)["']?\)/);
  const image=new Image();image.src=match[1];await image.decode();
  const response=await fetch(match[1]);const blob=await response.blob();
  return {width:image.naturalWidth,height:image.naturalHeight,type:blob.type};
 });
 assert.deepEqual(offlineImage,actual);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['test-writing']),'Keep this synthetic writing');
 await page.locator('[data-action="open"]').click();
 await page.locator('#app').waitFor();
 assert.deepEqual(errors,[]);
 console.log('Offline iPad-size reload: exact cached selected cover decodes, notebook opens and synthetic writing remains intact.');
 await context.close();
}finally{await browser.close();}

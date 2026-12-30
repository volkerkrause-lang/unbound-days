// Run only against two independently built, privacy-checked local artifacts.
// No remote release, real browser profile, auth, personal notebook, or writes to source assets.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
const old=path.resolve(process.env.RINGBOUND_PREVIOUS_SITE||'');
const current=path.resolve('_site');
assert.ok(process.env.RINGBOUND_PREVIOUS_SITE&&old!==current);
const versions=[];
for(const root of [old,current]){
 const version=(await readFile(path.join(root,'sw.js'),'utf8')).match(/CACHE='unbound-days-v(\d+\.\d+\.\d+)'/)?.[1];
 assert.ok(version,'Built release service worker must declare a version');versions.push(version);
}
assert.notEqual(versions[0],versions[1],'Compare distinct verified releases');
let root=current;
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2','.mp3':'audio/mpeg','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));if(!f.startsWith(root+path.sep))throw Error('bad path');const bytes=await readFile(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end('not found');}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const key='unbound-days-v1',ink={'day:2026-12-29:ink':[{tool:'pen',color:'#000000',size:2,points:[{x:.1,y:.2},{x:.3,y:.4}]}]};
const fixture={version:1,events:[],tasks:[{id:'rollback-test-task',title:'Keep synthetic task',date:'2026-12-29',done:false}],notes:[],habits:[],entries:{'test-local-writing':'Keep synthetic note'},ink,trash:[],bookmarks:[],settings:{cover:0,favorites:[]}};
try{
 for(const [width,height] of [[390,844],[834,1194],[1440,1000]]){
  root=old;
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1000,serviceWorkers:'allow',reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.addInitScript(({key,fixture})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(fixture));localStorage.setItem(key+'-backup-onboarding','deferred');},{key,fixture});
  async function versionReady(version){
   await page.locator('.app-bar:not([inert])').waitFor();
   await page.waitForFunction(v=>[...document.scripts].some(s=>s.src.includes('app.js?v='+v)),version);
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   // Await the actual CacheStorage result rather than treating an async page
   // predicate (a Promise) as truthy before the worker has completed activation.
   const ready=()=>page.evaluate(async v=>{const keys=await caches.keys();return !!navigator.serviceWorker.controller&&keys.includes('unbound-days-v'+v)&&!keys.some(k=>/^unbound-days-v\d+\.\d+\.\d+$/.test(k)&&k!=='unbound-days-v'+v);},version);
   for(let n=0;n<450&&!await ready();n++)await page.waitForTimeout(100);
   assert.equal(await ready(),true,'exact release cache is active and obsolete core cache retired');
  }
  async function open(){await page.locator('[data-action="open"]').first().click();const collapsed=page.locator('[data-action=toggle-day-priorities][aria-expanded=false]');if(await collapsed.count())await collapsed.click();await page.getByLabel('Priority 1',{exact:true}).first().waitFor();return page.getByLabel('Priority 1',{exact:true}).first();}
  async function write(value){const field=await open();const entry=await field.getAttribute('data-entry');await field.fill(value);await field.blur();await page.waitForFunction(([key,entry,value])=>JSON.parse(localStorage.getItem(key)).entries[entry]===value,[key,entry,value]);return entry;}
  async function check(value){const f=await open();assert.equal(await f.inputValue(),value);const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);assert.equal(saved.entries['test-local-writing'],'Keep synthetic note');assert.equal(saved.tasks.find(t=>t.id==='rollback-test-task').title,'Keep synthetic task');assert.deepEqual(saved.ink,ink);}
  async function switchTo(next,version){root=next;await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});await page.reload();await versionReady(version);}
  await page.goto(origin);await versionReady(versions[0]);await write('Written before upgrade');
  await switchTo(current,versions[1]);await check('Written before upgrade');const field=page.getByLabel('Priority 1',{exact:true}).first();await field.fill('Written on newer release');await field.blur();
  const entry=await field.getAttribute('data-entry');await page.waitForFunction(([k,e])=>JSON.parse(localStorage.getItem(k)).entries[e]==='Written on newer release',[key,entry]);
  await switchTo(old,versions[0]);await check('Written on newer release');
  await context.setOffline(true);await page.reload();await versionReady(versions[0]);await write('Written offline after rollback');
  await context.setOffline(false);await switchTo(current,versions[1]);await check('Written offline after rollback');
  await context.setOffline(true);await page.reload();await versionReady(versions[1]);await check('Written offline after rollback');
  assert.deepEqual(errors,[]);console.log(width+'x'+height+' · actual previous and current builds upgrade, rollback, offline edit and re-upgrade; task, ink and writing preserved.');await context.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}

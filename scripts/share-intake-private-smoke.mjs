// A real local HTTP server records only synthetic request boundaries. The
// active worker must hand over both old GET and new POST without network data.
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {onRequest as fallback} from '../functions/share-intake.js';
const root=path.resolve('_site'),log=[];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ttf':'font/ttf','.mp3':'audio/mpeg','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');log.push({method:req.method,path:u.pathname,hasPayload:u.searchParams.has('title')||u.searchParams.has('text')||u.searchParams.has('url'),privateReferrer:/synthetic-private|access_token=|ringboundShare/.test(req.headers.referer||'')});
 try{
  if(u.pathname==='/share-intake'){const answer=fallback({request:{method:req.method}});res.writeHead(answer.status,Object.fromEntries(answer.headers));return res.end(await answer.text());}
  if(u.pathname==='/launch-test'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end('<!doctype html><title>Test handover</title><form method="post" action="/share-intake" accept-charset="UTF-8"><input name="title"><input name="text"><input name="url"><button>Share</button></form>');}
  if(u.pathname==='/api/link-preview'){res.writeHead(404,{'Cache-Control':'no-store'});return res.end();}
  const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));if(!f.startsWith(root+path.sep))throw Error('bad path');const bytes=await readFile(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache','Referrer-Policy':'strict-origin'});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const title='Synthetic share title',text='synthetic-private note with £ and emoji 🌱',url='https://example.org/private?access_token=synthetic-private#anchor';
const pair={title,text,url};
try{
 for(const [width,height] of [[390,844],[834,1194],[1440,1000]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1000,reducedMotion:'reduce',serviceWorkers:'allow'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await context.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
  await page.goto(origin);await page.locator('.app-bar:not([inert])').waitFor();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  // Chromium must actually parse the installed manifest without a share-target
  // error, not merely accept syntactically valid JSON in a unit test.
  if(width===390){const cdp=await context.newCDPSession(page);const installed=await cdp.send('Page.getAppManifest');assert.equal(installed.errors.filter(e=>/share.target/i.test(e.message)).length,0);const manifest=JSON.parse(installed.data);assert.equal(manifest.share_target.method,'POST');assert.equal(manifest.share_target.enctype,'application/x-www-form-urlencoded');assert.equal(new URL(manifest.share_target.action,installed.url).pathname,'/share-intake');await cdp.detach();}
  async function verifyAndSave(expected){
   await page.locator('#modal[open] .quick-capture').waitFor();assert.equal(await page.locator('#modal-title').textContent(),'Quick Preview');
   assert.equal(await page.locator('.quick-capture-link a').getAttribute('href'),expected.url);assert.equal(await page.locator('[data-qc-text]').inputValue(),expected.text);
   const address=new URL(page.url());assert.equal(address.hash,'');assert.equal(address.searchParams.has('url'),false);assert.equal(address.searchParams.has('text'),false);
   await page.locator('[data-qc-action=save]').click();await page.locator('#modal[open]').waitFor({state:'hidden'});
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));const note=saved.notes.find(n=>n.sharedUrl===expected.url&&saved.entries['note:'+n.id]===expected.text);assert.ok(note);assert.equal(await page.evaluate(()=>sessionStorage.getItem('unbound-days-v1-save-to-ideas-intake')),null);
  }
  log.length=0;
  // Existing installed GET target: the controlled worker must redirect locally.
  await page.goto(origin+'/?saveToIdeas=1&'+new URLSearchParams(pair));await verifyAndSave(pair);assert(!log.some(x=>x.hasPayload||x.privateReferrer));
  // Some older installed GET targets replace the action query entirely;
  // Android may put its URL into text rather than a separate url field.
  log.length=0;const fromText={title:title+' Android',text:text+' '+url+'-android'};
  await page.goto(origin+'/?'+new URLSearchParams(fromText));await verifyAndSave({...pair,text,url:url+'-android'});assert(!log.some(x=>x.hasPayload||x.privateReferrer));
  // The POST target is a genuine browser form navigation, not a mocked handler.
  await page.goto(origin+'/launch-test');await page.locator('[name=title]').fill(title+' POST');await page.locator('[name=text]').fill(text+' POST');await page.locator('[name=url]').fill(url+'-post');
  log.length=0;await page.getByRole('button',{name:'Share'}).click();await verifyAndSave({...pair,title:title+' POST',text:text+' POST',url:url+'-post'});assert(!log.some(x=>x.path==='/share-intake'||x.hasPayload||x.privateReferrer));
  // Local handover and ordinary draft save still work offline.
  await context.setOffline(true);await page.goto(origin+'/?saveToIdeas=1&'+new URLSearchParams({...pair,text:text+' offline',url:url+'-offline'}));await verifyAndSave({...pair,text:text+' offline',url:url+'-offline'});await context.setOffline(false);
  // POST is also intercepted without connectivity after the form is loaded.
  await page.goto(origin+'/launch-test');await page.locator('[name=title]').fill(title+' offline POST');await page.locator('[name=text]').fill(text+' offline POST');await page.locator('[name=url]').fill(url+'-offline-post');log.length=0;
  await context.setOffline(true);await page.getByRole('button',{name:'Share'}).click();await verifyAndSave({...pair,text:text+' offline POST',url:url+'-offline-post'});await context.setOffline(false);assert(!log.some(x=>x.path==='/share-intake'||x.hasPayload||x.privateReferrer));
  // Oversized fields must fail visibly, never silently truncate a private URL.
  await page.goto(origin+'/launch-test');await page.locator('[name=url]').fill('https://example.org/'+'x'.repeat(4100));await page.getByRole('button',{name:'Share'}).click();await page.getByText('The new share could not be opened. Share again or paste it into Quick Notes.').waitFor();assert.equal(await page.locator('.quick-capture-link a').count(),0);
  const cached=await page.evaluate(async()=>{for(const k of await caches.keys()){for(const r of await (await caches.open(k)).keys()){const u=new URL(r.url);if(u.searchParams.has('title')||u.searchParams.has('text')||u.searchParams.has('url')||u.pathname==='/share-intake')return true;}}return false;});assert.equal(cached,false);assert.deepEqual(errors,[]);
  console.log(width+'x'+height+' · local legacy GET and POST, online/offline handovers saved intact, oversized refused; private payload absent from server requests and shared caches.');await context.close();
 }
 // Older, uncontrolled GET navigation itself still reaches hosting, but
 // static subresources should not repeat the original private URL as Referer.
 const uncontrolled=await browser.newContext({serviceWorkers:'block'}),fallbackPage=await uncontrolled.newPage();await uncontrolled.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 log.length=0;await fallbackPage.goto(origin+'/?'+new URLSearchParams(pair));await fallbackPage.locator('#modal[open] .quick-capture').waitFor();assert.equal(new URL(fallbackPage.url()).searchParams.has('text'),false);assert.equal(log.filter(x=>x.hasPayload).length,1);assert(!log.some(x=>x.privateReferrer));await uncontrolled.close();
 // Without an active worker the fallback does not consume or echo submitted data.
 const response=fallback({request:{method:'POST',get body(){throw Error('body must not be touched');}}});assert.equal(response.status,409);assert.match(response.headers.get('Cache-Control'),/no-store/);assert.match(await response.text(),/Open Ringbound first/);
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}

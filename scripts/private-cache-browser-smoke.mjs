// Real Chromium Service Worker / CacheStorage, only synthetic fixture bytes.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const worker=await readFile(new URL('../_site/sw.js',import.meta.url));
let protectedNow=false;
const server=createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),p=u.pathname;
 const output=(body,type='text/plain',cache='public,max-age=0')=>{res.setHeader('Content-Type',type);res.setHeader('Cache-Control',cache);res.end(body)};
 if(p==='/sw.js')return output(worker,'text/javascript');
 if(p==='/index.html'||p.endsWith('.html')&&p!=='/fixture.html'){res.writeHead(308,{Location:p==='/index.html'?'/':p.slice(0,-5)});return res.end();}
 if(p==='/fixture.html'||p==='/'||['/quick-capture','/surveys','/shared-note','/shared-photo-picker','/microsoft-calendar-return','/onedrive-return'].includes(p))return output('<html><title>Synthetic shell</title><body>Public shell</body></html>','text/html');
 if(p==='/api/private'||p==='/assets/private.json'||p==='/assets/probe.json'&&protectedNow)return output('synthetic protected','application/json','private,no-store');
 if(p==='/assets/vary.json'){res.setHeader('Vary','Authorization, Cookie');return output('synthetic credentials','application/json')}
 if(p==='/assets/redirect.json'){res.writeHead(302,{Location:'/api/private'});return res.end();}
 if(p.startsWith('/assets/')&&p.endsWith('.json'))return output('public fixture','application/json');
 return output('synthetic public core');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [name,width,height] of [['desktop',1440,900],['tablet',834,1194],['mobile',390,844]]){
  protectedNow=false;
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'allow'});
  try{
   const page=await context.newPage();page.setDefaultTimeout(30000);await page.goto(base+'/fixture.html');
   await page.evaluate(async()=>{
    const old=await caches.open('unbound-days-old-fixture');
    await old.put('/api/private',new Response('old synthetic protected'));
    await old.put('/assets/private.json?token=fake',new Response('old synthetic query'));
    const downloads=await caches.open('ringbound-nightfall-media-v1');
    await downloads.put('/assets/nightfall/audio/synthetic.mp3',new Response('preserve offline download'));
    await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;
   });
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   assert.equal(await page.evaluate(async()=> (await caches.keys()).includes('unbound-days-old-fixture')),false);
   const read=path=>page.evaluate(async p=>{try{const r=await fetch(p);return await r.text()}catch{return 'network unavailable'}},path);
   assert.equal(await read('/api/private'),'synthetic protected');
   assert.equal(await read('/assets/private.json'),'synthetic protected');
   assert.equal(await read('/assets/vary.json'),'synthetic credentials');
   assert.equal(await read('/assets/redirect.json'),'synthetic protected');
   assert.equal(await read('/assets/public.json'),'public fixture');
   assert.equal(await read('/assets/probe.json'),'public fixture');
   await page.waitForFunction(async()=>!!await caches.match('/assets/probe.json')&&!!await caches.match('/assets/public.json'));
   protectedNow=true;
   assert.equal(await read('/assets/probe.json'),'synthetic protected');
   await page.waitForFunction(async()=>!await caches.match('/assets/probe.json'));
   assert.deepEqual(await page.evaluate(async()=>Promise.all(['/api/private','/assets/private.json','/assets/vary.json','/assets/redirect.json','/assets/private.json?token=fake'].map(async p=>!!await caches.match(p)))),[false,false,false,false,false]);
   assert.equal(await page.evaluate(async()=>await (await caches.match('/assets/nightfall/audio/synthetic.mp3')).text()),'preserve offline download');
   await context.setOffline(true);
   for(const p of ['/api/private','/assets/private.json','/assets/probe.json','/assets/vary.json','/assets/redirect.json'])assert.equal(await read(p),'network unavailable',p);
   assert.equal(await read('/assets/public.json'),'public fixture');
   // Browser really navigates offline, including Cloudflare-like HTML redirects.
   await page.goto(base+'/?reminderDay=2027-01-14');assert.equal(await page.title(),'Synthetic shell');
   assert.equal(new URL(page.url()).search,'?reminderDay=2027-01-14');
   await page.goto(base+'/quick-capture');assert.equal(await page.title(),'Synthetic shell');
   await page.goto(base+'/shared-photo-picker?use=cover');assert.equal(await page.title(),'Synthetic shell');
   assert.equal(await page.evaluate(async()=>!!await caches.match('/?reminderDay=2027-01-14')),false);
   console.log(name+': actual SW refuses private/redirect/Vary data, preserves public/download bytes and canonical offline launch');
  }finally{await context.close();}
 }
}finally{await browser?.close();server.close();}

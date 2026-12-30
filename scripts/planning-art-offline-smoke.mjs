// Isolated synthetic notebook; verify updated on-demand illustrations offline.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const url=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
assert.match(url.hostname,/^(localhost|127\.0\.0\.1)$/,'Use a local test build only');
const paths={custom:'build-your-own',meditation:'meditation','reading-room':'reading-room','shared-notes':'shared-notes','survey-studio':'survey-studio'};
const expected=Object.fromEntries(Object.entries(paths).map(([id,name])=>[id,createHash('sha256').update(readFileSync(new URL('../assets/planner-art/'+name+'.webp',import.meta.url))).digest('hex')]));
const fixture={version:1,events:[],tasks:[{id:'art-fixture-task',title:'Synthetic task'}],notes:[],habits:[],entries:{'art-fixture':'Keep synthetic text'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]};
const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[390,844],[834,1194],[1440,1000]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:width<1000,serviceWorkers:'allow',reducedMotion:'reduce'});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);
  // Serve a synthetic old cache fixture, never the user's actual storage.
  await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==url.origin)return r.abort();if(u.pathname==='/art-fixture.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Art fixture</title>'});return r.continue();});
  await p.goto(new URL('art-fixture.html',url).href);
  await p.evaluate(async f=>{
   localStorage.setItem('unbound-days-v1',JSON.stringify(f));
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   const old=await caches.open('unbound-days-v0.4.490');
   await old.put(new URL('assets/planner-art/survey-studio.webp',location.href),new Response('obsolete fixture',{headers:{'Content-Type':'image/webp'}}));
  },fixture);
  const open=async()=>{
   await p.locator('[data-action=open]').first().waitFor();await p.locator('[data-action=open]').first().click();
   await p.locator('.section-tabs [data-section=goals]').click();
   await p.locator('.planner-library').waitFor();
  };
  const verify=async()=>{
   for(const [id,name] of Object.entries(paths)){
    const img=p.locator('[data-library-open="'+id+'"] img');
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(e=>e.decode());
    const got=await img.evaluate(async e=>{
     const r=await fetch(e.currentSrc);const buf=await r.arrayBuffer();
     return {src:new URL(e.currentSrc).pathname,digest:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),n=>n.toString(16).padStart(2,'0')).join(''),width:e.naturalWidth,height:e.naturalHeight};
    });
    assert.equal(got.src,'/assets/planner-art/'+name+'.webp');
    assert.equal(got.digest,expected[id],id+' exact image bytes');
    assert.deepEqual([got.width,got.height],[480,480]);
   }
   const data=await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
   assert.equal(data.entries['art-fixture'],'Keep synthetic text');
   assert.ok(data.tasks.some(t=>t.id==='art-fixture-task'));
   assert.deepEqual(errors,[]);
  };
  try{
   await p.goto(url.href,{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
   assert.equal(await p.evaluate(async()=> (await caches.keys()).includes('unbound-days-v0.4.490')),false,'obsolete cache retired');
   await open();await verify();
   // Wait for all five image responses to be written before taking network offline.
   await p.waitForFunction(async names=>{const keys=await caches.keys();const core=keys.find(k=>/^unbound-days-v\d/.test(k));if(!core)return false;const cache=await caches.open(core);const matches=await Promise.all(names.map(n=>cache.match(new URL('assets/planner-art/'+n+'.webp?art=20261230',location.href))));return matches.every(Boolean);},Object.values(paths));
   await c.setOffline(true);
   await p.reload({waitUntil:'domcontentloaded'});await open();await verify();
   console.log(width+'x'+height+': five exact new pictures online and warmed offline; stale cache retired; synthetic writing preserved');
  }finally{await c.close();}
 }
}finally{await b.close();}

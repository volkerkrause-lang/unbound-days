// Isolated browser profiles only. Never use a real notebook account.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const url=new URL(process.env.UNBOUND_TEST_URL||'http://localhost:4173/'),proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
const bad='{"version":1,"notes":[';
const mirror={version:1,events:[],tasks:[],notes:[],entries:{},ink:{},settings:{cover:0,owner:'Recovered example'},savedAt:'2026-12-02T12:00:00Z'};
const user={id:'00000000-0000-4000-8000-000000000043',email:'startup@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-test',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
try{
 for(const [name,width,alternates] of [['desktop',1366,true],['Android phone',390,true],['unreadable',390,false],['signed-in recovery',390,false]]){
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy,acceptDownloads:true});
  const fixture=new URL('/notebook-startup-fixture',url).href;
  const signed=name==='signed-in recovery',key=signed?'unbound-days-v1-account-'+user.id:'unbound-days-v1';
  let opened=0,cloudReads=0,cloudWrites=0;
  await page.route('**/*',route=>{
   const requested=new URL(route.request().url());
   if(requested.href===fixture)return route.fulfill({body:'<!doctype html><title>Fixture</title>',contentType:'text/html'});
   if(requested.origin!==url.origin){
    if(!signed||requested.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
    if(requested.pathname==='/auth/v1/user')return route.fulfill({json:user});
    if(requested.pathname==='/rest/v1/notebooks'&&route.request().method()==='GET'){cloudReads++;return route.fulfill({json:[{data:mirror,revision:6}]});}
    if(requested.pathname.includes('/rest/v1/')&&route.request().method()!=='GET')cloudWrites++;
    return route.fulfill({status:404,json:{message:'Synthetic request not supported'}});
   }
   if(route.request().isNavigationRequest()&&requested.pathname===url.pathname)opened++;
   return route.continue();
  });
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(fixture);
  await page.evaluate(async({bad,backup,key,signed,session})=>{
   localStorage.setItem(key,bad);
   if(signed)localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session));
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!backup)return;
   const request=indexedDB.open('unbound-days-recovery',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('copies');
   const db=await new Promise((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
   await new Promise((resolve,reject)=>{const tx=db.transaction('copies','readwrite');tx.objectStore('copies').put(backup,'latest');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
   db.close();
  },{bad,backup:alternates?mirror:null,key,signed,session});
  // Simulate an installed worker being replaced while this shell is open.
  // No network or cache data is injected into the notebook.
  await page.addInitScript(()=>{
   const serviceWorker=new EventTarget();
   serviceWorker.controller={};
   serviceWorker.register=async()=>new EventTarget();
   // A real ServiceWorkerContainer exposes ready; the recovery test must
   // model the supported API so warmup does not abort startup.
   serviceWorker.ready=Promise.resolve({active:{postMessage(){}}});
   Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:serviceWorker});
   window.swapTestWorker=()=>serviceWorker.dispatchEvent(new Event('controllerchange'));
  });
  await page.goto(url.href);
  await page.waitForFunction(()=>document.body.classList.contains('app-ready')&&!document.querySelector('.app-bar').inert);
  if(alternates){
   const original=await page.locator('#app > *').first().elementHandle();
   await page.evaluate(()=>window.swapTestWorker());
   await page.waitForTimeout(500);
   assert.equal(opened,1,'a worker update does not navigate or restart the notebook');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),bad,'the primary bytes are untouched');
   assert.equal(await original.evaluate(node=>node.isConnected),true,'the existing notebook stays mounted');
   assert.equal(await page.getByRole('button',{name:'Notebook recovery'}).isVisible(),false);
   assert.equal(await page.locator('#save-status').textContent(),'Saved on this device');
   assert.match(await page.locator('#app').textContent(),/Recovered example/);
   const archived=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{const req=indexedDB.open('unbound-days-recovery',1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
    const value=await new Promise((resolve,reject)=>{const req=db.transaction('copies').objectStore('copies').get('unbound-days-v1-unreadable-startup');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});db.close();return value;
   });
   assert.equal(archived,bad);
  }else{
   assert.equal(await page.locator('#save-status').textContent(),'Recovery needed');
   await page.getByRole('button',{name:'Notebook recovery'}).click();
   assert.match(await page.getByRole('dialog').textContent(),/has not been replaced/);
   const downloading=page.waitForEvent('download');
   await page.getByRole('button',{name:'Download unreadable copy'}).click();
   assert.equal((await downloading).suggestedFilename(),'unbound-unreadable-notebook.txt');
   if(signed){
    assert.equal(cloudReads,0,'a broken local copy never automatically starts account sync');
    const saving=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download cloud copy'}).click();
    const file=await saving;
    assert.equal(file.suggestedFilename(),'unbound-cloud-recovery.json');
    const downloaded=JSON.parse(await readFile(await file.path(),'utf8'));
    assert.equal(downloaded.settings.owner,'Recovered example');
    assert.equal(cloudReads,1);assert.equal(cloudWrites,0);
   }
   await page.getByRole('button',{name:'Recent saved copies'}).click();
   // IndexedDB history is read asynchronously; wait for the new recovery view.
   await page.getByRole('dialog').getByText('No saved copies yet.',{exact:true}).waitFor();
   assert.match(await page.getByRole('dialog').textContent(),/No saved copies/);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),bad);
  }
  assert.deepEqual(errors,[]);
  console.log(name+': startup recovery and opening behaviour passed');
  await page.close();
 }
} finally{await browser.close();}

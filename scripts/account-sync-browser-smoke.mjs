// Synthetic browser regression coverage. Every Supabase request is intercepted;
// requests to any other external service are blocked before reaching the network.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const userId='00000000-0000-4000-8000-000000000042';
const storageKey=`unbound-days-v1-account-${userId}`;
const sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const user={id:userId,email:'synthetic-account@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const blank=()=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:[],ink:'#313a41'}});
const writing='Synthetic writing must survive failed sync';
const seed=(entry=writing,base=null)=>({...blank(),tasks:[{id:'synthetic-task',title:writing,date:'2026-10-28',done:false}],entries:{'synthetic-note':entry},...(base?{_cloud:{revision:2,base}}:{})});
const chromiumArgs=process.env.CHROMIUM_EXECUTABLE_PATH?['--no-sandbox','--disable-dev-shm-usage']:[];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:chromiumArgs});
const remoteRows=data=>[{data,revision:3}];
const waitForServer=async()=>{for(let i=0;i<40;i++){try{const r=await fetch(origin);if(r.ok)return;}catch{}await new Promise(r=>setTimeout(r,250));}throw Error(`Preview server did not become ready at ${origin}`);};

async function scenario({name,initialState,read,holdFirstRead=false,holdSecondRead=false,injectUnknown=false,beforeRelease,run}){
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await context.newPage(),errors=[],blockedExternal=[];let reads=0,rpcs=0,releaseFirst,remoteBackup=null;
 const firstGate=new Promise(resolve=>releaseFirst=resolve);
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({sessionKey,session,storageKey,state})=>{localStorage.setItem(sessionKey,JSON.stringify(session));localStorage.setItem(storageKey,JSON.stringify(state));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');}, {sessionKey,session,storageKey,state:initialState});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin===new URL(origin).origin){
   if(injectUnknown&&u.pathname.endsWith('/account-sync.js')){
    const upstream=await route.fetch(),source=await upstream.text();
    // Generated esbuild output may normalise quote style and escape Unicode.
    // Target exactly the same status boundary in both source and delivery form.
    const needles=["busy=true;status('Checking cloud…');",'busy=true;status("Checking cloud\\u2026");','busy=true;status("Checking cloud…");'];
    const needle=needles.find(value=>source.includes(value));
    assert.ok(needle&&source.split(needle).length===2,'Test status injection point must match exactly once in the real sync module');
    return route.fulfill({response:upstream,body:source.replace(needle,"busy=true;status('Future unrecognised sync state');")});
   }
   return route.continue();
  }
  if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co'){blockedExternal.push(u.origin);return route.abort();}
  if(u.pathname==='/auth/v1/user')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(user)});
  if(u.pathname==='/rest/v1/profiles')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({role:'user'})});
  if(u.pathname==='/functions/v1/google-connection')return route.fulfill({status:404,contentType:'application/json',body:'{"message":"synthetic connection unavailable"}'});
  if(u.pathname==='/rest/v1/notebooks'){
   reads++;
   if((holdFirstRead&&reads===1)||(holdSecondRead&&reads===2))await firstGate;
   const response=await read({reads});
   if(remoteBackup&&response.status===200){
    const columns=u.searchParams.get('select');
    const rows=columns==='revision,last_request'?remoteBackup.map(({revision,last_request})=>({revision,last_request})):columns==='revision'?remoteBackup.map(({revision})=>({revision})):remoteBackup;
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(rows)});
   }
   return route.fulfill(response);
  }
  if(u.pathname==='/rest/v1/rpc/save_notebook'){
   rpcs++;
   const request=route.request().postDataJSON(),revision=Number(request.p_expected_revision)+1;remoteBackup=[{data:request.p_data,revision,last_request:request.p_request_id}];
   return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({revision})});
  }
  blockedExternal.push(u.origin+u.pathname);return route.abort();
 });
 try{
  // Install the clock before the module captures its Date.now dependency.
  await page.clock.setFixedTime(new Date());
  await page.goto(origin,{waitUntil:'commit'});
  await page.locator('#account-open').waitFor();
  if(holdFirstRead){if(beforeRelease)await beforeRelease({page,context,counts:()=>({reads,rpcs})});releaseFirst();}
  await page.waitForFunction(()=>!document.querySelector('.app-bar')?.inert);
  await page.locator('#modal').evaluate(dialog=>{if(dialog.open)dialog.close();});
  await page.locator('#account-open').click();
  await page.locator('#modal[open]').waitFor({timeout:5000});
  try{await page.locator('#account-sync-state').waitFor({timeout:8000});}
  catch(e){
   const diagnostic=await page.evaluate(()=>({accountButton:document.querySelector('#account-open')?.textContent,modalText:document.querySelector('#modal')?.innerText?.slice(0,1200),statusPresent:!!document.querySelector('#account-sync-state'),sessionKeys:Object.keys(localStorage).filter(k=>k.includes('auth-token'))}));
   console.error('Account dialog failed to initialise:',JSON.stringify({scenario:name,diagnostic,pageErrors:errors,blockedExternal},null,2));
   await mkdir('test-results',{recursive:true});
   await page.screenshot({path:'test-results/account-dialog-failure.png',fullPage:true});
   throw e;
  }
  await run({page,context,errors,blockedExternal,releaseFirst,counts:()=>({reads,rpcs}),name});
  assert.deepEqual(errors,[],`${name}: no browser runtime errors`);
  assert.deepEqual(blockedExternal,[],`${name}: no request escaped the synthetic/local origins`);
 }finally{await context.close();}
}

await waitForServer();
try{
 await scenario({name:'retry and pending',initialState:seed(),holdFirstRead:true,read:async({reads})=>reads===1||reads===2?{status:500,contentType:'application/json',body:'{"message":"synthetic offline"}'}:{status:200,contentType:'application/json',body:'[]'},run:async({page,releaseFirst,counts})=>{
  const status=page.locator('#account-sync-state');
  await page.getByRole('button',{name:'Try Again'}).waitFor();
  assert.doesNotMatch(await status.innerText(),/Everything is up to date/);
  assert.match(await status.innerText(),/Some changes need attention/);
  const stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
  assert.equal(stored.tasks[0].title,writing);assert.equal(stored.entries['synthetic-note'],writing);
  assert.match(await status.innerText(),/Automatic checks are paused/);
  // Clicking immediately must not generate traffic. Advance time without
  // firing polling timers before retrying the deliberately failed request.
  await page.getByRole('button',{name:'Try Again'}).click();
  assert.equal(counts().reads,1,'manual retry obeys cooldown');
  const allowRetry=async attempts=>{
    await page.waitForFunction(({key,attempts})=>JSON.parse(localStorage.getItem(key+'-cloud-retry-v1')||'null')?.attempts===attempts,{key:storageKey,attempts});
    const at=await page.evaluate(key=>JSON.parse(localStorage.getItem(key+'-cloud-retry-v1')).manualAfter,storageKey);
    await page.clock.setFixedTime(new Date(at+1));
  };
  await allowRetry(1);
  await page.getByRole('button',{name:'Try Again'}).click();
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key+'-cloud-retry-v1')||'null')?.attempts===2,storageKey);
  await page.getByRole('button',{name:'Try Again'}).waitFor();
  assert.equal(counts().reads,2,'each retry performs exactly one request');
  assert.match(await status.innerText(),/Some changes need attention/);
  const stillStored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);assert.equal(stillStored.entries['synthetic-note'],writing);
  await allowRetry(2);
  await page.getByRole('button',{name:'Try Again'}).click();
  await page.getByText('Everything is up to date',{exact:false}).waitFor();
  assert.equal(counts().reads,4,'the confirmed write includes a read-back verification');assert.equal(counts().rpcs,1);
  await page.locator('#account-sync-usage summary').click();
  await page.waitForFunction(()=>document.querySelector('#account-sync-usage-text')?.textContent.includes('1/1 verified by small receipts'));
  assert.match(await status.innerText(),/Everything is up to date/);
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);assert.equal(saved.entries['synthetic-note'],writing);
  console.log('Account browser: checking, repeated failed retry, preserved local writing, successful retry passed');
 }});

 // This scenario tests a conflict in existing writing, not a new dated task.
 // The independent-task sync path deliberately permits additions even during a
 // writing conflict; keep the same existing task on all three copies here.
 const base=blank();base.entries={'synthetic-note':'base writing'};base.tasks=seed().tasks;
 const local=seed(writing,base),remote=blank();remote.entries={'synthetic-note':'remote writing'};remote.tasks=structuredClone(base.tasks);
 await scenario({name:'explicit conflict review',initialState:local,read:async()=>({status:200,contentType:'application/json',body:JSON.stringify(remoteRows(remote))}),run:async({page,counts})=>{
  const status=page.locator('#account-sync-state');
  await page.getByRole('button',{name:'Review Changes'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Review Changes'}).count(),1,'Conflict review control must appear exactly once');
  assert.match(await status.innerText(),/Some changes need attention/);assert.equal(counts().rpcs,0);
  let stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);assert.equal(stored.entries['synthetic-note'],writing);
  await page.locator('#account-conflicts').evaluate(button=>button.click());
  await page.locator('#account-review').waitFor();
  assert.match(await page.locator('#account-review').innerText(),/Synthetic writing must survive failed sync/);
  stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);assert.equal(stored.entries['synthetic-note'],writing,'Writing remains unchanged until a choice is submitted');
  await page.locator('input[name="c0"][value="local"]').check();
  await page.getByRole('button',{name:'Apply choices'}).click();
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).entries['synthetic-note']==='Synthetic writing must survive failed sync',storageKey);
  for(let i=0;i<100&&counts().rpcs<1;i++)await new Promise(resolve=>setTimeout(resolve,50));
  assert.equal(counts().rpcs,1,'explicit local choice is saved through the mocked cloud endpoint');
  console.log('Account browser: conflict review preserves writing until an explicit choice, then keeps chosen writing');
 }});

 // Ordinary automatic reconciliation must also leave newer durable writing intact.
 const clean=seed('base writing',base);
 const newerDurable='Newer durable automatic-sync writing';
 await scenario({name:'automatic sync with newer durable writing',initialState:clean,holdFirstRead:true,read:async()=>({status:200,contentType:'application/json',body:JSON.stringify(remoteRows(remote))}),beforeRelease:async({context})=>{
  const other=await context.newPage();
  await other.route('**/*',r=>new URL(r.request().url()).pathname==='/synthetic-automatic-tab'?r.fulfill({contentType:'text/html',body:'<title>Synthetic competing tab</title>'}):r.abort());
  await other.goto(new URL('/synthetic-automatic-tab',origin).href);
  await other.evaluate(async({key,clean,newerDurable})=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('unbound-days-recovery',1);
   open.onupgradeneeded=()=>open.result.createObjectStore('copies');
   open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{const db=open.result,t=db.transaction('copies','readwrite');
    t.objectStore('copies').put({...clean,savedAt:new Date(Date.now()+60000).toISOString(),entries:{'synthetic-note':newerDurable}},key);
    t.oncomplete=()=>{db.close();resolve();};t.onerror=()=>reject(t.error);};
  }),{key:storageKey,clean,newerDurable});
 },run:async({page,counts})=>{
  await page.waitForFunction(()=>!document.querySelector('#account-sync-state')?.textContent.includes('Checking cloud'));
  await page.waitForTimeout(500);
  const mirror=await page.evaluate(key=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('unbound-days-recovery',1);open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{const db=open.result,r=db.transaction('copies').objectStore('copies').get(key);r.onsuccess=()=>{db.close();resolve(r.result)};r.onerror=()=>reject(r.error)};
  }),storageKey);
  assert.equal(mirror.entries['synthetic-note'],newerDurable,'Automatic reconciliation must never overwrite newer durable writing');
  assert.equal(counts().rpcs,0,'Do not upload stale local writing');
  console.log('Account browser: automatic sync preserves newer durable writing');
 }});

 // Race between a successful preflight read and the transactional replacement.
 await scenario({name:'automatic sync racing a durable save after preflight',initialState:clean,holdFirstRead:true,read:async()=>({status:200,contentType:'application/json',body:JSON.stringify(remoteRows(remote))}),beforeRelease:async({page})=>{
  await page.evaluate(key=>{
   const get=IDBObjectStore.prototype.get,d=Object.getOwnPropertyDescriptor(IDBRequest.prototype,'onsuccess'),held=new WeakSet();
   IDBObjectStore.prototype.get=function(k){const r=get.call(this,k);if(k===key&&this.transaction.mode==='readonly'&&!window.__heldSyncRead){window.__heldSyncRead=true;held.add(r);}return r;};
   Object.defineProperty(IDBRequest.prototype,'onsuccess',{...d,set(callback){if(held.has(this))d.set.call(this,function(event){window.__releaseSyncRead=()=>callback.call(this,event);});else d.set.call(this,callback);}});
  },storageKey);
 },run:async({page,context,counts})=>{
  await page.waitForFunction(()=>typeof window.__releaseSyncRead==='function');
  await page.locator('#modal').evaluate(d=>d.close());
  const other=await context.newPage();
  await other.route('**/*',r=>new URL(r.request().url()).pathname==='/synthetic-race-tab'?r.fulfill({contentType:'text/html',body:'<title>Synthetic competing tab</title>'}):r.abort());
  await other.goto(new URL('/synthetic-race-tab',origin).href);
  await other.evaluate(async({key,clean,newerDurable})=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('unbound-days-recovery',1);
   open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result,t=db.transaction('copies','readwrite');
    t.objectStore('copies').put({...clean,savedAt:new Date(Date.now()+60000).toISOString(),entries:{'synthetic-note':newerDurable}},key);
    t.oncomplete=()=>{db.close();resolve();};t.onerror=()=>reject(t.error);};
  }),{key:storageKey,clean,newerDurable});
  await page.evaluate(()=>window.__releaseSyncRead());
  await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('Reload needed'));
  const mirror=await other.evaluate(key=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('unbound-days-recovery',1);open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{const db=open.result,r=db.transaction('copies').objectStore('copies').get(key);r.onsuccess=()=>{db.close();resolve(r.result)};r.onerror=()=>reject(r.error)};
  }),storageKey);
  assert.equal(mirror.entries['synthetic-note'],newerDurable,'Transactional guard protects a newer durable save after preflight');
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
  assert.equal(saved.entries['synthetic-note'],'base writing','Do not replace the legacy cache before the durable guard succeeds');
  assert.equal(counts().rpcs,0);
  console.log('Account browser: a competing durable save after preflight blocks automatic sync and preserves the cache');
 }});

 // A different device/browser tab can save an IndexedDB recovery copy even
 // when localStorage is unavailable. The conflict dialog must not replace it.
 for(const timing of ['before-confirm','during-cas']){
 await scenario({name:'conflict choice with newer durable writing '+timing,initialState:local,read:async()=>({status:200,contentType:'application/json',body:JSON.stringify(remoteRows(remote))}),run:async({page,context,counts})=>{
  await page.getByRole('button',{name:'Review Changes'}).waitFor();
  await page.locator('#account-conflicts').evaluate(button=>button.click());
  await page.locator('#account-review').waitFor();
  await page.locator('input[name="c0"][value="remote"]').check();
  const other=await context.newPage();
  await other.route('**/*',r=>new URL(r.request().url()).pathname==='/synthetic-conflict-tab'?r.fulfill({contentType:'text/html',body:'<title>Synthetic competing tab</title>'}):r.abort());
  await other.goto(new URL('/synthetic-conflict-tab',origin).href);
  if(timing==='during-cas'){
    await page.evaluate(()=>{
     const put=IDBObjectStore.prototype.put,held=new WeakSet(),d=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete');
     IDBObjectStore.prototype.put=function(value,key){if(typeof key==='string'&&key.endsWith('-before-restore'))held.add(this.transaction);return put.call(this,value,key);};
     Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...d,set(callback){if(held.has(this))d.set.call(this,function(event){window.__releaseConflictPrior=()=>callback.call(this,event);});else d.set.call(this,callback);}});
    });
    await page.getByRole('button',{name:'Apply choices'}).click();
    await page.waitForFunction(()=>typeof window.__releaseConflictPrior==='function');
  }
  await other.evaluate(async({key,local})=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('unbound-days-recovery',1);
   open.onupgradeneeded=()=>open.result.createObjectStore('copies');
   open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{const db=open.result,t=db.transaction('copies','readwrite');
    t.objectStore('copies').put({...local,savedAt:new Date(Date.now()+60000).toISOString(),entries:{'synthetic-note':'Newer durable conflict writing'}},key);
    t.oncomplete=()=>{db.close();resolve();};t.onerror=()=>reject(t.error);};
  }),{key:storageKey,local});
  if(timing==='during-cas')await page.evaluate(()=>window.__releaseConflictPrior());
  else await page.getByRole('button',{name:'Apply choices'}).click();
  await page.waitForFunction(()=>document.querySelector('#account-review-status')?.textContent.includes('not applied'));
  const mirror=await other.evaluate(key=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('unbound-days-recovery',1);open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{const db=open.result,r=db.transaction('copies').objectStore('copies').get(key);r.onsuccess=()=>{db.close();resolve(r.result)};r.onerror=()=>reject(r.error)};
  }),storageKey);
  assert.equal(mirror.entries['synthetic-note'],'Newer durable conflict writing','An older reviewed choice must never overwrite newer durable writing');
  assert.equal(counts().rpcs,0,'Do not upload a stale conflict decision');
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
  assert.equal(saved.entries['synthetic-note'],writing);
  console.log('Account browser: stale conflict choice preserves the newer durable writing '+timing);
 }});
 }

 await scenario({name:'cancelled conflict review while saving recovery',initialState:local,read:async()=>({status:200,contentType:'application/json',body:JSON.stringify(remoteRows(remote))}),run:async({page,counts})=>{
  await page.getByRole('button',{name:'Review Changes'}).waitFor();
  await page.locator('#account-conflicts').evaluate(button=>button.click());
  await page.locator('input[name="c0"][value="remote"]').check();
  await page.evaluate(()=>{
   const put=IDBObjectStore.prototype.put,held=new WeakSet(),d=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete');
   IDBObjectStore.prototype.put=function(value,key){if(typeof key==='string'&&key.endsWith('-before-restore'))held.add(this.transaction);return put.call(this,value,key);};
   Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...d,set(callback){if(held.has(this))d.set.call(this,function(event){window.__releaseConflictCancel=()=>callback.call(this,event);});else d.set.call(this,callback);}});
  });
  await page.getByRole('button',{name:'Apply choices'}).click();
  await page.waitForFunction(()=>typeof window.__releaseConflictCancel==='function');
  await page.locator('#modal').evaluate(d=>d.close());
  await page.evaluate(()=>window.__releaseConflictCancel());
  await page.waitForTimeout(150);
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
  assert.equal(saved.entries['synthetic-note'],writing);
  assert.equal(counts().rpcs,0);
  console.log('Account browser: closing a conflict review cancels its pending replacement');
 }});

 await scenario({name:'new account state',initialState:blank(),read:async()=>({status:200,contentType:'application/json',body:'[]'}),run:async({page})=>{
  const status=page.locator('#account-sync-state');await page.getByText('Cloud notebook not created yet').waitFor();
  assert.doesNotMatch(await status.innerText(),/Everything is up to date/);
  console.log('Account browser: new account does not claim a confirmed save');
 }});

 await scenario({name:'unknown status fallback',initialState:seed(),holdSecondRead:true,injectUnknown:true,read:async()=>({status:200,contentType:'application/json',body:'[]'}),run:async({page,releaseFirst})=>{
  const status=page.locator('#account-sync-state');await page.evaluate(()=>window.dispatchEvent(new Event('online')));await page.getByText('Cloud sync not confirmed').waitFor();
  assert.doesNotMatch(await status.innerText(),/Everything is up to date/);
  releaseFirst();await page.getByText('Everything is up to date',{exact:false}).waitFor();console.log('Account browser: injected unrecognised status remains unconfirmed (status-boundary fault injection)');
 }});

 // Inspect the actual account dialog at the four requested viewport sizes.
 const responsiveContext=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'}),responsive=await responsiveContext.newPage(),responsiveErrors=[];
 responsive.on('pageerror',e=>responsiveErrors.push(e.message));
 await responsive.addInitScript(({sessionKey,session,storageKey,state})=>{localStorage.setItem(sessionKey,JSON.stringify(session));localStorage.setItem(storageKey,JSON.stringify(state));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');},{sessionKey,session,storageKey,state:seed()});
 await responsive.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===new URL(origin).origin)return route.continue();if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();if(u.pathname==='/auth/v1/user')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(user)});if(u.pathname==='/rest/v1/profiles')return route.fulfill({status:200,contentType:'application/json',body:'{"role":"user"}'});if(u.pathname==='/functions/v1/google-connection')return route.fulfill({status:404,contentType:'application/json',body:'{"message":"synthetic connection unavailable"}'});if(u.pathname==='/rest/v1/notebooks')return route.fulfill({status:200,contentType:'application/json',body:'[]'});if(u.pathname==='/rest/v1/rpc/save_notebook')return route.fulfill({status:200,contentType:'application/json',body:'{"revision":3}'});return route.abort();});
 await responsive.goto(origin,{waitUntil:'domcontentloaded'});await responsive.locator('#account-open').waitFor();await responsive.waitForFunction(()=>!document.querySelector('.app-bar')?.inert);await responsive.locator('#modal').evaluate(dialog=>{if(dialog.open)dialog.close();});await responsive.locator('#account-open').click();await responsive.locator('#modal[open]').waitFor({timeout:5000});await responsive.locator('#account-sync-state').waitFor();
 for(const [name,width,height] of [['desktop',1440,900],['iPad landscape',1180,820],['iPad portrait',820,1180],['mobile',390,844]]){
  await responsive.setViewportSize({width,height});const layout=await responsive.evaluate(()=>{const d=document.querySelector('#modal'),s=document.querySelector('#account-sync-state');return {width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,dialogOverflow:getComputedStyle(d).overflowY,dialogClient:d.clientHeight,dialogScroll:d.scrollHeight,statusVisible:!!s&&s.getBoundingClientRect().width>0,exportVisible:!!document.querySelector('#account-export')?.getBoundingClientRect().width};});
  assert.ok(layout.documentWidth<=layout.width,`${name}: no horizontal page overflow`);assert.ok(layout.statusVisible&&layout.exportVisible,`${name}: status and controls are visible`);
  if(name==='mobile')assert.equal(layout.dialogOverflow,'auto','mobile account dialog must allow scrolling');
  await mkdir('test-results',{recursive:true});await responsive.screenshot({path:`test-results/account-sync-${name.replaceAll(' ','-')}.png`,fullPage:true});
  console.log(`Account responsive ${name}: ${JSON.stringify(layout)}`);
 }
 await responsive.setViewportSize({width:390,height:844});
 assert.equal(await responsive.locator('.account-sections [data-feature-help]').count(),4);
 assert.ok(await responsive.getByRole('button',{name:'Sync check',exact:true}).isVisible());
 await responsive.locator('[data-feature-help=account-sync]').click();
 const help=responsive.locator('#modal .feature-help-panel');await help.waitFor();
 assert.match(await help.innerText(),/compare[s]? dated task counts/);
 await help.getByRole('button',{name:'Close explanation'}).click();
 await help.waitFor({state:'detached'});
 assert.deepEqual(responsiveErrors,[],'Responsive account views have no runtime errors');await responsiveContext.close();
 console.log('Synthetic account browser suite passed; all external service calls were mocked or blocked.');
}finally{await browser.close();}

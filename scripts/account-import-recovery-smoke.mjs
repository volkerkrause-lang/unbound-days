import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const owner='00000000-0000-4000-8000-000000000042',key='unbound-days-v1-account-'+owner;
const sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const user={id:owner,email:'synthetic@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const blank=()=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:[],ink:'#313a41'}});
const prior={...blank(),entries:{'synthetic-note':'Prior local writing'}},incoming={...blank(),entries:{'synthetic-note':'Incoming legacy writing'}};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const scenario of ['normal','mismatched-receipt','changed-during-write','newer-durable-copy','wrong-auth-owner']){
  const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});
  try{
   const page=await context.newPage();let writes=0,receiptRequests=0,requestId,errors=[],userChecks=0,sibling;
   page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(({sessionKey,session,key,prior})=>{localStorage.setItem(sessionKey,JSON.stringify(session));localStorage.setItem(key,JSON.stringify(prior));localStorage.setItem(key+'-pause-notebook-sync','true');localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');},{sessionKey,session,key,prior});
   await context.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin===new URL(origin).origin){if(u.pathname==='/import-test-sibling')return route.fulfill({contentType:'text/html',body:'<p>Synthetic sibling</p>'});return route.continue();}
    if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
    const json=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
    if(u.pathname==='/auth/v1/user'){userChecks++;return json(scenario==='wrong-auth-owner'&&userChecks>1?{...user,id:'00000000-0000-4000-8000-000000000043'}:user);}
    if(u.pathname==='/rest/v1/profiles')return json({role:'user'});
    if(u.pathname==='/rest/v1/rpc/save_notebook'){
     writes++;const body=route.request().postDataJSON();requestId=body.p_request_id;
     assert.equal(body.p_data.entries['synthetic-note'],'Incoming legacy writing');
     assert.equal(route.request().headers().authorization,'Bearer '+session.access_token);
     if(scenario==='changed-during-write'){
      await sibling.evaluate(({key,prior})=>localStorage.setItem(key,JSON.stringify({...prior,savedAt:new Date().toISOString(),entries:{'synthetic-note':'Newer sibling writing'}})),{key,prior});
      await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent?.includes('Another tab updated this notebook'));
     }
     return json({revision:1});
    }
    if(u.pathname==='/rest/v1/notebooks'&&u.searchParams.get('select')==='revision,last_request'){
     receiptRequests++;
     if(scenario==='newer-durable-copy'){await sibling.evaluate(({key,prior})=>new Promise((resolve,reject)=>{const open=indexedDB.open('unbound-days-recovery',1);open.onupgradeneeded=()=>open.result.createObjectStore('copies');open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result,t=db.transaction('copies','readwrite');t.objectStore('copies').put({...prior,savedAt:new Date(Date.now()+60000).toISOString(),entries:{'synthetic-note':'Newer durable writing'}},key);t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>reject(t.error);};}),{key,prior});}
     return json([{revision:1,last_request:scenario==='mismatched-receipt'?'different-request':requestId}]);
    }
    if(u.pathname==='/rest/v1/notebooks')return json([]);
    return json({message:'synthetic unavailable'},404);
   });
   if(['changed-during-write','newer-durable-copy'].includes(scenario)){sibling=await context.newPage();await sibling.goto(new URL('/import-test-sibling',origin).href);}
   await page.goto(origin,{waitUntil:'commit'});
   await page.locator('#account-open').waitFor({timeout:15000});
   await page.waitForFunction(()=>!document.querySelector('.app-bar')?.inert);
   await page.locator('#modal').evaluate(d=>{if(d.open)d.close()});
   await page.locator('#account-open').click();
   await page.locator('#account-import-file').waitFor();
   for(let i=0;i<100&&userChecks<1;i++)await new Promise(resolve=>setTimeout(resolve,50));assert.ok(userChecks>=1,'Initial mock account verification must complete');
   page.once('dialog',d=>d.accept());
   const downloadPromise=page.waitForEvent('download',{timeout:10000});downloadPromise.catch(()=>{});
   const chooser=page.waitForEvent('filechooser');await page.locator('#account-import-file').click();
   await (await chooser).setFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(incoming))});
   const download=await downloadPromise;
   const backup=JSON.parse(await readFile(await download.path(),'utf8'));
   assert.equal(backup.entries['synthetic-note'],'Prior local writing','Recovery export must contain previous local writing, NOT the import file');
   await page.waitForFunction(()=>document.querySelector('#account-message')?.textContent?.length>0,{}, {timeout:10000});
   const status=await page.locator('#account-message').innerText();
   assert.equal(writes,scenario==='wrong-auth-owner'?0:1);assert.equal(receiptRequests,['normal','mismatched-receipt','newer-durable-copy'].includes(scenario)?1:0);
   const stored=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
   if(scenario==='normal'){assert.match(status,/Imported/);assert.equal(stored.entries['synthetic-note'],'Incoming legacy writing');}
   else{assert.doesNotMatch(status,/^Imported/);assert.equal(stored.entries['synthetic-note'],scenario==='changed-during-write'?'Newer sibling writing':'Prior local writing');}
   if(scenario==='newer-durable-copy'){const mirror=await sibling.evaluate(key=>new Promise((resolve,reject)=>{const open=indexedDB.open('unbound-days-recovery',1);open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result,r=db.transaction('copies').objectStore('copies').get(key);r.onsuccess=()=>{db.close();resolve(r.result)};r.onerror=()=>reject(r.error);};}),key);assert.equal(mirror.entries['synthetic-note'],'Newer durable writing');}
   assert.deepEqual(errors,[]);
   console.log('Legacy import: '+scenario+' passed');
  }finally{await context.close()}
 }
}finally{await browser.close()}

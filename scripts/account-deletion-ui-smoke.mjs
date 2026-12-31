// Completely synthetic: block every real external request, including Supabase.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const key='unbound-days-v1-account-'+id,otherKey='unbound-days-v1-account-'+other;
const user={id,email:'delete-fixture@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const notebook={version:1,events:[],tasks:[],notes:[],habits:[],entries:{'synthetic-note':'Only a test'},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:[],ink:'#313a41'}};
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const [name,width,height] of [['desktop',1440,900],['iPad',834,1194],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});try{
   const page=await context.newPage();let attempts=0;const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({session,key,otherKey,notebook})=>{if(sessionStorage.getItem('synthetic-deletion-seeded'))return;sessionStorage.setItem('synthetic-deletion-seeded','yes');localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session));localStorage.setItem(key,JSON.stringify(notebook));localStorage.setItem(otherKey,'other account retained');localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');},{session,key,otherKey,notebook});
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.origin===new URL(base).origin)return route.continue();
    if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
    const send=(status,value)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(value)});
    if(u.pathname==='/auth/v1/user')return send(200,user);
    if(u.pathname==='/auth/v1/logout')return send(200,{});
    if(u.pathname==='/functions/v1/delete-account'){attempts++;assert.equal(route.request().postDataJSON().password,'synthetic-password');return attempts===1?send(403,{message:'synthetic reauthentication failure'}):send(200,{message:'Account deleted'});}
    if(u.pathname==='/functions/v1/google-connection')return send(404,{message:'not connected'});
    if(u.pathname==='/rest/v1/profiles')return send(200,{role:'user'});
    if(u.pathname==='/rest/v1/notebooks')return send(200,[{revision:1,data:notebook}]);
    if(u.pathname==='/rest/v1/rpc/save_notebook')return send(200,{revision:2});
    return route.abort();
   });
   await page.goto(base);await page.locator('#account-open').waitFor();
   await page.waitForFunction(()=>!document.querySelector('.app-bar')?.inert);
   await page.locator('#modal').evaluate(d=>{if(d.open)d.close();});
   await page.evaluate(async key=>{await new Promise((resolve,reject)=>{const r=indexedDB.open('ringbound-diary-current-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('objects');r.onsuccess=()=>{const db=r.result,tx=db.transaction('objects','readwrite');tx.objectStore('objects').put('synthetic diary',JSON.stringify([key,'record:test']));tx.oncomplete=()=>{db.close();resolve();};tx.onerror=reject;};r.onerror=reject;});},key);
   // An already-open second tab must no longer display this account once deleted.
   const otherTab=await context.newPage();
   await otherTab.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===new URL(base).origin)return route.continue();if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();const data=u.pathname==='/auth/v1/user'?user:u.pathname==='/rest/v1/notebooks'?[{revision:1,data:notebook}]:{};return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});});
   await otherTab.goto(base);await otherTab.locator('#account-open').waitFor();assert.equal(await otherTab.locator('#account-open').textContent(),'My Account');
   await page.locator('#account-open').click();await page.locator('#account-delete').evaluate(b=>b.closest('details').open=true);await page.locator('#account-delete').click();
   await page.locator('input[name=confirmation]').fill('DELETE');await page.locator('input[name=password]').fill('synthetic-password');
   await page.locator('#account-form button[type=submit]').click();
   await page.waitForFunction(()=>document.querySelector('#account-message')?.textContent.includes('Account was not deleted'));
   assert.equal(attempts,1);assert.ok(await page.evaluate(key=>localStorage.getItem(key)!==null,key),'failure preserves notebook');
   await page.locator('#account-form button[type=submit]').click();
   await page.waitForFunction(()=>document.querySelector('#account-open')?.textContent==='Log In',{},{timeout:30000});
   assert.equal(attempts,2);await otherTab.waitForFunction(()=>document.querySelector('#account-open')?.textContent==='Log In',{},{timeout:30000});
   const r=await page.evaluate(async ({key,otherKey})=>{const diary=await new Promise((resolve,reject)=>{const r=indexedDB.open('ringbound-diary-current-v1',1);r.onsuccess=()=>{const db=r.result,tx=db.transaction('objects'),q=tx.objectStore('objects').get(JSON.stringify([key,'record:test']));q.onsuccess=()=>{db.close();resolve(q.result);};q.onerror=reject;};r.onerror=reject;});return {deleted:localStorage.getItem(key)===null,other:localStorage.getItem(otherKey)==='other account retained',diary:diary===undefined};},{key,otherKey});
   assert.deepEqual(r,{deleted:true,other:true,diary:true});assert.deepEqual(errors,[]);
   console.log(name+': real deletion UI preserves data on authentication failure, clears only deleted synthetic account after confirmed success.');
  }finally{await context.close();}
 }
}finally{await browser.close();}

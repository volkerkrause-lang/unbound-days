import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const A='00000000-0000-4000-8000-000000000081',B='00000000-0000-4000-8000-000000000082',scope=id=>id?'unbound-days-v1-account-'+id:'unbound-days-v1';
const sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const users=Object.fromEntries([A,B].map((id,i)=>[id,{id,email:'photo-test-'+i+'@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'}]));
const session=id=>({access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:id})).replace(/=+$/,'')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:users[id]});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height] of [['phone',390,844],['ipad',834,1194],['desktop',1440,1000]]){
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));let active=A;
  await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin===origin.origin){if(u.pathname==='/desk-fixture.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Fictional gallery fixture</title>'});return r.continue();}
   if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){if(u.pathname==='/auth/v1/user')return r.fulfill({json:users[active]});if(u.pathname==='/rest/v1/profiles')return r.fulfill({json:{role:'user'}});return r.fulfill({status:402,json:{message:'Synthetic offline'}});}return r.abort();});
  await page.goto(new URL('desk-fixture.html',origin).href);
  await page.evaluate(async ({scopeA,scopeB,sessionKey,sessionA})=>{
   const canvas=document.createElement('canvas');canvas.width=200;canvas.height=160;const ctx=canvas.getContext('2d');
   const put=async(dbName,colour,name)=>{
    ctx.fillStyle=colour;ctx.fillRect(0,0,200,160);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg'));
    const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite'),s=tx.objectStore('images');s.put({id,name,createdAt:1,blob},'photo:'+id);s.put(id,'selected-id');s.put(blob,'selected');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});db.close();
   };
   await put('unbound-desk-images-v2:'+scopeA,'#996633','Fictional Alpha photograph');
   await put('unbound-desk-images-v2:'+scopeB,'#339966','Fictional Beta photograph');
   await put('unbound-desk-images','#334499','Fictional ownerless legacy photograph');
   for(const key of [scopeA,scopeB,'unbound-days-v1']){
    localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:[],deskBackground:{mode:key==='unbound-days-v1'?'wood':'custom',x:50,y:50}}}));
    localStorage.setItem(key+'-backup-onboarding','deferred');
   }
   localStorage.setItem('unbound-desk-background-v1','custom');
   localStorage.setItem(sessionKey,JSON.stringify(sessionA));
  },{scopeA:scope(A),scopeB:scope(B),sessionKey,sessionA:session(A)});
  async function check(id,name,other){
   active=id;await page.evaluate(({sessionKey,value})=>localStorage.setItem(sessionKey,JSON.stringify(value)),{sessionKey,value:session(id)});
   await page.goto(origin.href);await page.locator('header.app-bar:not([inert])').waitFor();await page.waitForFunction(()=>document.body.classList.contains('desk-custom'));
   await page.locator('#modal').evaluate(d=>{if(d.open)d.close()});
   await page.getByRole('button',{name:'Choose desk background'}).click();const gallery=page.locator('.desk-personal-choices');
   await gallery.getByRole('button',{name,exact:true}).waitFor();
   assert.equal(await gallery.locator('[data-photo-id]').count(),1);
   assert.equal(await gallery.getByRole('button',{name:other,exact:true}).count(),0);
   assert.equal(await gallery.getByRole('button',{name:'Fictional ownerless legacy photograph',exact:true}).count(),0);
   await page.evaluate(()=>window.dispatchEvent(new CustomEvent('unbound:desk-scope',{detail:null})));
   assert.ok(!await page.evaluate(()=>document.body.classList.contains('desk-custom')||!!document.body.style.getPropertyValue('--desk-image')),'locking must clear the visible photo');
  }
  await check(A,'Fictional Alpha photograph','Fictional Beta photograph');
  await check(B,'Fictional Beta photograph','Fictional Alpha photograph');
  await check(A,'Fictional Alpha photograph','Fictional Beta photograph');
  await page.goto(new URL('desk-fixture.html',origin).href);
  const all=await page.evaluate(async()=>{const db=await new Promise((resolve,reject)=>{const req=indexedDB.open('unbound-desk-images',1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});const list=await new Promise((resolve,reject)=>{const req=db.transaction('images','readonly').objectStore('images').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});db.close();return list.some(v=>v?.name==='Fictional ownerless legacy photograph');});
  assert.ok(all,'ownerless legacy gallery must not be deleted');assert.deepEqual(errors,[]);await context.close();console.log(name+' · private gallery A → B → A; photo cleared on lock; legacy data kept but inaccessible');
 }
}finally{await browser.close();}

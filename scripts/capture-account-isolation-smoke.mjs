import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const A='00000000-0000-4000-8000-000000000081',B='00000000-0000-4000-8000-000000000082',scope=id=>id?'unbound-days-v1-account-'+id:'unbound-days-v1';
const sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const users=Object.fromEntries([A,B].map((id,i)=>[id,{id,email:'capture-test-'+i+'@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'}]));
const session=id=>({access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:id})).replace(/=+$/,'')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:users[id]});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height] of [['phone',390,844],['ipad',834,1194],['desktop',1440,1000]]){
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage();let active=A;const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin===origin.origin){if(u.pathname==='/capture-fixture.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Fictional draft fixture</title>'});return r.continue();}
   if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){if(u.pathname==='/auth/v1/user')return r.fulfill({json:users[active]});if(u.pathname==='/rest/v1/profiles')return r.fulfill({json:{role:'user'}});return r.fulfill({status:402,json:{message:'Synthetic offline'}});}return r.abort();});
  await page.goto(new URL('capture-fixture.html',origin).href);
  await page.evaluate(async ({scopeA,scopeB,sessionKey,sessionA})=>{
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('unbound-quick-capture',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   await new Promise((resolve,reject)=>{const tx=db.transaction('drafts','readwrite'),s=tx.objectStore('drafts');for(const [key,text] of [[JSON.stringify([scopeA,'capture']),'Fictional Alpha private draft'],[JSON.stringify([scopeB,'capture']),'Fictional Beta private draft'],['capture','Fictional ownerless draft']])s.put({mode:'type',text,image:null,captureId:crypto.randomUUID()},key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});db.close();
   for(const key of [scopeA,scopeB,'unbound-days-v1']){localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{selectedCalendars:[],favorites:[]}}));localStorage.setItem(key+'-backup-onboarding','deferred');}
   sessionStorage.setItem('unbound-save-to-ideas-intake',JSON.stringify({fromShare:true,title:'Fictional ownerless shared item',text:'Never restore ownerless payload'}));
   localStorage.setItem(sessionKey,JSON.stringify(sessionA));
  },{scopeA:scope(A),scopeB:scope(B),sessionKey,sessionA:session(A)});
  async function check(id,label){
   active=id;await page.evaluate(({sessionKey,value})=>localStorage.setItem(sessionKey,JSON.stringify(value)),{sessionKey,value:session(id)});
   await page.goto(new URL('?quickCapture=1',origin).href);
   await page.getByText('Draft restored',{exact:true}).waitFor();
   assert.equal(await page.locator('[data-qc-text]').inputValue(),label+' private draft');
   assert.ok(!await page.getByText('Fictional ownerless shared item',{exact:false}).isVisible());
  }
  await check(A,'Fictional Alpha');await check(B,'Fictional Beta');await check(A,'Fictional Alpha');
  // A newly delivered fragment must be moved into the current account's tab
  // session before removing the URL; the next account must never see it.
  const share=new URL('?saveToIdeas=1#ringboundShare&'+new URLSearchParams({title:'Fictional Alpha share',text:'Fictional Alpha private handoff',url:'https://example.org/?access_token=synthetic'}),origin);
  await page.goto(share.href);await page.locator('#modal[open] .quick-capture').waitFor();assert.equal(await page.locator('[data-qc-text]').inputValue(),'Fictional Alpha private handoff');assert.equal(new URL(page.url()).hash,'');
  await page.goto(new URL('capture-fixture.html',origin).href);
  assert.equal(await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k+'-save-to-ideas-intake')).text,scope(A)),'Fictional Alpha private handoff');
  await check(B,'Fictional Beta');assert.ok(!await page.getByText('Fictional Alpha share',{exact:false}).isVisible());
  await page.goto(new URL('capture-fixture.html',origin).href);active=A;await page.evaluate(({sessionKey,value})=>localStorage.setItem(sessionKey,JSON.stringify(value)),{sessionKey,value:session(A)});
  await page.goto(origin.href);await page.locator('#modal[open] .quick-capture').waitFor();assert.equal(await page.locator('[data-qc-text]').inputValue(),'Fictional Alpha private handoff');
  await page.goto(new URL('capture-fixture.html',origin).href);
  const kept=await page.evaluate(async()=>{const db=await new Promise((resolve,reject)=>{const req=indexedDB.open('unbound-quick-capture',1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});const draft=await new Promise((resolve,reject)=>{const req=db.transaction('drafts','readonly').objectStore('drafts').get('capture');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});db.close();return draft?.text;});
  assert.equal(kept,'Fictional ownerless draft');assert.deepEqual(errors,[]);await context.close();console.log(name+' · drafts A → B → A; legacy draft and shared payload not exposed');
 }
}finally{await browser.close();}

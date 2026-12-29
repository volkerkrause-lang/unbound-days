// Synthetic expired session. No real credentials, personal data, or network calls.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/').origin;
const id='00000000-0000-4000-8000-000000000043', other='00000000-0000-4000-8000-000000000044';
const user=uid=>({id:uid,email:'fixture@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{},created_at:'2026-01-01T00:00:00Z'});
const session=(uid,expired)=>({access_token:'synthetic.cached.token',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+(expired?-3600:3600),user:user(uid)});
const storageKey='unbound-days-v1-account-'+id,sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const book=(title)=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'private-fixture':title},ink:{},trash:[],bookmarks:[],settings:{cover:0,owner:title,favorites:[],selectedCalendars:[]}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const outcome of ['revoked','different-account']){
  const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  let release;const gate=new Promise(r=>release=r);let refreshes=0,cloudWrites=0,cloudReadsBeforeRelease=0,released=false;
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin===origin){if(u.pathname==='/startup-fixture.html')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic</title>'});return route.continue();}
   if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
   if(u.pathname==='/auth/v1/token'){refreshes++;await gate;return route.fulfill(outcome==='revoked'?{status:400,json:{error:'invalid_grant',error_description:'Synthetic session revoked'}}:{json:session(other,false)});}
   if(u.pathname==='/auth/v1/user')return route.fulfill({json:user(other)});
   if(u.pathname.startsWith('/rest/v1/')){if(!released)cloudReadsBeforeRelease++;if(route.request().method()!=='GET')cloudWrites++;return route.fulfill({status:402,json:{message:'Synthetic quota'}});}
   return route.fulfill({status:402,json:{message:'Synthetic service unavailable'}});
  });
  await page.goto(origin+'/startup-fixture.html');
  await page.evaluate(({session,sessionKey,storageKey,book,other,otherBook})=>{localStorage.setItem(sessionKey,JSON.stringify(session));localStorage.setItem(storageKey,JSON.stringify(book));localStorage.setItem('unbound-days-v1-account-'+other,JSON.stringify(otherBook));localStorage.setItem(storageKey+'-backup-onboarding','deferred')},{session:session(id,true),sessionKey,storageKey,book:book('Local account one'),other,otherBook:book('Local account two')});
  try{
   const start=Date.now();await page.goto(origin,{waitUntil:'domcontentloaded'});
   await page.locator('header.app-bar:not([inert])').waitFor({timeout:12000});
   assert.ok(Date.now()-start<12000);assert.equal(await page.locator('#account-open').textContent(),'My Account');assert.match(await page.locator('#app').textContent(),/Local account one/);
   assert.equal(cloudReadsBeforeRelease,0,'no account notebook request while only local identity is known');
   released=true;release();
   if(outcome==='revoked')await page.locator('#account-open').filter({hasText:'Log In'}).waitFor({timeout:20000});
   else await page.getByText('Local account two',{exact:true}).waitFor({timeout:20000});
   assert.doesNotMatch(await page.locator('#app').textContent(),/Local account one/);
   assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).entries['private-fixture'],storageKey),'Local account one');
   assert.equal(cloudWrites,0);assert.equal(refreshes,1);assert.deepEqual(errors,[]);
   console.log(outcome+': local notebook opens promptly; late definitive identity change locks and safely reloads the right scope');
  }finally{release();await context.close();}
 }
}finally{await browser.close();}

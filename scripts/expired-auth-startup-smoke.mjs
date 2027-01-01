// Synthetic expired session. No real credentials, personal data, or network calls.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/').origin;
const id='00000000-0000-4000-8000-000000000043', other='00000000-0000-4000-8000-000000000044';
const user=uid=>({id:uid,email:'fixture@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{},created_at:'2026-01-01T00:00:00Z'});
const session=(uid,expired)=>({access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:uid})).replace(/=+$/,'')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+(expired?-3600:3600),user:user(uid)});
const storageKey='unbound-days-v1-account-'+id,sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const book=(title)=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'private-fixture':title},ink:{},trash:[],bookmarks:[],settings:{cover:0,owner:title,favorites:[],selectedCalendars:[]}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const outcome of ['same-account','same-account-merge','revoked','different-account']){
  const [width,height]=(process.env.UNBOUND_AUTH_VIEWPORT||'1440x1000').split('x').map(Number);
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1000,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const same=outcome.startsWith('same-account'),merge=outcome==='same-account-merge';
  let release;const gate=new Promise(r=>release=r);let attempts=[],refreshes=0,cloudWrites=0,cloudReadsBeforeRelease=0,released=false,remote=merge?{data:{...book('Local account one'),entries:{'private-fixture':'Local account one','remote-only':'Synthetic cloud note'}},revision:2,last_request:'fixture-prior'}:null;
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin===origin){if(u.pathname==='/startup-fixture.html')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic</title>'});return route.continue();}
   if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
   if(u.pathname==='/auth/v1/token'){refreshes++;await gate;return route.fulfill(outcome==='revoked'?{status:400,json:{error:'invalid_grant',error_description:'Synthetic session revoked'}}:{json:session(same?id:other,false)});}
   if(u.pathname==='/auth/v1/user')return route.fulfill({json:user(same?id:other)});
   if(same&&released){if(u.pathname==='/rest/v1/profiles')return route.fulfill({json:{role:'user'}});if(u.pathname==='/rest/v1/notebooks'){const cols=u.searchParams.get('select');return route.fulfill({json:remote?[cols==='revision,last_request'?{revision:remote.revision,last_request:remote.last_request}:cols==='revision'?{revision:remote.revision}:remote]:[]});}if(u.pathname.includes('/rpc/')&&u.pathname!=='/rest/v1/rpc/save_notebook'&&u.pathname!=='/rest/v1/rpc/unbound_shared_note')return route.fulfill({status:404,json:{code:'PGRST202',message:'Could not find RPC'}});if(u.pathname==='/rest/v1/rpc/save_notebook'){const req=route.request().postDataJSON();attempts.push({expected:req.p_expected_revision,route:u.pathname});if(req.p_expected_revision!==(remote?.revision||0))return route.fulfill({status:409,json:{message:'revision_conflict'}});cloudWrites++;remote={data:req.p_data,revision:(remote?.revision||0)+1,last_request:req.p_request_id};return route.fulfill({json:{revision:remote.revision}});}}
   if(u.pathname==='/rest/v1/rpc/unbound_shared_note'){const req=route.request().postDataJSON();assert.equal(req.a,'list');assert.deepEqual(req.p,{});return route.fulfill({json:[]});}
   if(u.pathname.startsWith('/rest/v1/')){if(!released)cloudReadsBeforeRelease++;if(route.request().method()!=='GET'){attempts.push({route:u.pathname,method:route.request().method()});if(!released||!same)cloudWrites++;}return route.fulfill({status:402,json:{message:'Synthetic quota'}});}
   return route.fulfill({status:402,json:{message:'Synthetic service unavailable'}});
  });
  await page.goto(origin+'/startup-fixture.html');
  await page.evaluate(({session,sessionKey,storageKey,book,other,otherBook})=>{localStorage.setItem(sessionKey,JSON.stringify(session));localStorage.setItem(storageKey,JSON.stringify(book));localStorage.setItem('unbound-days-v1-account-'+other,JSON.stringify(otherBook));localStorage.setItem(storageKey+'-backup-onboarding','deferred')},{session:session(id,true),sessionKey,storageKey,book:merge?{...book('Local account one'),_cloud:{revision:1,base:book('Local account one')}}:book('Local account one'),other,otherBook:book('Local account two')});
  try{
   const start=Date.now();await page.goto(origin,{waitUntil:'domcontentloaded'});
   await page.locator('header.app-bar:not([inert])').waitFor({timeout:12000});
   assert.ok(Date.now()-start<12000);assert.equal(await page.locator('#account-open').textContent(),'My Account');assert.match(await page.locator('#app').textContent(),/Local account one/);
   assert.equal(cloudReadsBeforeRelease,0,'no account notebook request while only local identity is known');
   const cover=page.locator('[data-action=open]'),tab=page.locator('.section-tabs [data-section=tasks]');
   if(await cover.isVisible())await cover.click();await tab.click();
   await page.getByRole('textbox',{name:'New task title'}).fill('Synthetic offline task');
   await page.getByRole('button',{name:'Add task',exact:true}).click();
   assert.equal(await page.locator('#task-form [name=title]').inputValue(),'Synthetic offline task');
   await page.locator('#task-form').getByRole('button',{name:'Save task',exact:true}).click();
   await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).tasks.some(t=>t.title==='Synthetic offline task'),storageKey);
   const draft=page.getByRole('textbox',{name:'New task title'});
   if(merge)await draft.fill('Unsubmitted second task');
   else await page.locator('.section-tabs [data-section=calendar]').click();
   assert.equal(cloudWrites,0); assert.equal(cloudReadsBeforeRelease,0);
   released=true;release();
   if(same){
     if(merge){
      // Cloud changes must not repaint the user's focused editor. They
      // should merge immediately when the editor is finished.
      await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('Changes waiting for editor'),null,{timeout:15000});
      assert.equal(await draft.inputValue(),'Unsubmitted second task');
      assert.equal(cloudWrites,0);
      assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).entries['remote-only'],storageKey),undefined);
      await draft.fill('');
      await page.locator('.section-tabs [data-section=calendar]').click();
     }
     await page.waitForFunction(({k,rev})=>JSON.parse(localStorage.getItem(k))._cloud?.revision===rev,{k:storageKey,rev:merge?3:1},{timeout:25000});
     assert.equal(cloudWrites,1);assert.equal(attempts.length,1);assert.equal(refreshes,1);assert.equal(remote.data.tasks.filter(t=>t.title==='Synthetic offline task').length,1);
     assert.equal(remote.data.entries['private-fixture'],'Local account one');if(merge){assert.equal(remote.data.entries['remote-only'],'Synthetic cloud note');assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).entries['remote-only'],storageKey),'Synthetic cloud note');}
     assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).tasks.filter(t=>t.title==='Synthetic offline task').length,storageKey),1);
     assert.deepEqual(errors,[]);console.log(outcome+': local task added during expired session, authenticated once and saved with readback without duplication');continue;
   }
   if(outcome==='revoked')await page.locator('#account-open').filter({hasText:'Log In'}).waitFor({timeout:20000});
   else await page.getByText('Local account two',{exact:true}).waitFor({timeout:20000});
   assert.doesNotMatch(await page.locator('#app').textContent(),/Local account one|Synthetic offline task/);
   assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).tasks.length,'unbound-days-v1-account-'+other),0);
   assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).entries['private-fixture'],storageKey),'Local account one');
   assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).tasks.filter(t=>t.title==='Synthetic offline task').length,storageKey),1);assert.equal(cloudWrites,0);assert.equal(refreshes,1);assert.deepEqual(errors,[]);
   console.log(outcome+': local notebook opens promptly; late definitive identity change locks and safely reloads the right scope');
  }finally{release();await context.close();}
 }
}finally{await browser.close();}

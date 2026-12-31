// Synthetic same-browser account switching. Server responses are mocked; this
// checks UI and export isolation, not the deployed database's RLS.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token',uidA='00000000-0000-4000-8000-000000000081',uidB='00000000-0000-4000-8000-000000000082';
const scope=id=>id?'unbound-days-v1-account-'+id:'unbound-days-v1';
const fixture=(label,amount)=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'form:isolation:type':'household-budget','form:isolation:title':label+' budget','budget:isolation:data':JSON.stringify({version:1,active:'2026-12',months:{'2026-12':{name:label+' monthly plan',currency:'GBP',openingBalance:0,confirmed:true,mode:'simple',categories:[{id:'fictional-category',name:label+' category',kind:'income',items:[{id:'fictional-row',name:label+' line',planned:amount,actual:0,actualEntered:false}]}],sourceFigures:null}},goals:[],debts:[],updatedAt:'2026-12-28T00:00:00Z'}),'isolation-note':label+' fictional note'},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:[]}});
const users=Object.fromEntries([uidA,uidB].map((id,i)=>[id,{id,email:'privacy-test-'+i+'@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'}]));
const token=id=>({access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:id})).replace(/=+$/,'')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:users[id]});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height] of [['phone',390,844],['ipad',834,1194],['desktop',1440,1000]]){
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce',acceptDownloads:true});
  const page=await context.newPage(),errors=[];
  let active=uidA;page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin===new URL(origin).origin){
    if(u.pathname==='/account-isolation-fixture.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic fixture</title>'});
    return r.continue();
   }
   if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){
    if(u.pathname==='/auth/v1/user')return r.fulfill({json:users[active]});
    if(u.pathname==='/rest/v1/profiles')return r.fulfill({json:{role:'user'}});
    if(u.pathname==='/functions/v1/google-connection')return r.fulfill({json:{status:'disconnected'}});
    return r.fulfill({status:402,json:{message:'Synthetic offline'}});
   }
   return r.abort();
  });
  await page.goto(new URL('account-isolation-fixture.html',origin).href);
  const fixtures=[[scope(uidA),fixture('Fictional Alpha',12345)],[scope(uidB),fixture('Fictional Beta',67890)],[scope(null),fixture('Fictional Guest',11111)]];
  await page.evaluate(({fixtures,sessionKey,session})=>{for(const [key,state] of fixtures){localStorage.setItem(key,JSON.stringify(state));localStorage.setItem(key+'-backup-onboarding','deferred');}localStorage.setItem(sessionKey,JSON.stringify(session));},{fixtures,sessionKey,session:token(uidA)});
  async function check(id,label,otherLabels){
   active=id;
   await page.evaluate(({sessionKey,session})=>localStorage.setItem(sessionKey,JSON.stringify(session)),{sessionKey,session:token(id)});
   await page.goto(origin);await page.locator('header.app-bar:not([inert])').waitFor();
   await page.locator('#modal').evaluate(d=>{if(d.open)d.close()});await page.locator('#account-open').click();
   await page.locator('#account-export').waitFor();
   const dl=page.waitForEvent('download');await page.locator('#account-export').click();
   const file=await dl, exported=JSON.parse(await readFile(await file.path(),'utf8'));
   assert.equal(exported.entries['isolation-note'],label+' fictional note');
   const raw=JSON.stringify(exported);for(const other of otherLabels)assert.ok(!raw.includes(other),'export must never contain another account');
   await page.locator('#modal').evaluate(d=>{if(d.open)d.close()});
   await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();
   const saved=page.locator('[data-library-saved]');if(!await saved.evaluate(d=>d.open))await saved.locator('summary').click();await page.locator('[data-planner-open=isolation]').click();
   await page.locator('.budget-planner').waitFor();
   assert.equal(await page.locator('[data-budget-field=planned][data-budget-item=fictional-row]').inputValue(),id===uidA?'123.45':'678.90');
   const visible=await page.locator('.budget-planner').innerText();for(const other of otherLabels)assert.ok(!visible.includes(other),'UI must never display another account');
  }
  await check(uidA,'Fictional Alpha',['Fictional Beta','Fictional Guest']);
  await check(uidB,'Fictional Beta',['Fictional Alpha','Fictional Guest']);
  await check(uidA,'Fictional Alpha',['Fictional Beta','Fictional Guest']);
  const stored=await page.evaluate(keys=>keys.map(k=>JSON.parse(localStorage.getItem(k)).entries['isolation-note']),fixtures.map(x=>x[0]));
  assert.deepEqual(stored,['Fictional Alpha fictional note','Fictional Beta fictional note','Fictional Guest fictional note']);
  assert.deepEqual(errors,[]);await context.close();console.log(name+' · account A → B → A; own budget and export only; separate guest data preserved');
 }
}finally{await browser.close();}

// No real account, network writes, customer data, or provider access.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const uid='00000000-0000-4000-8000-000000000041',key='unbound-days-v1-account-'+uid,sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const user={id:uid,email:'privacy-demo@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height] of [['phone',390,844],['phone-landscape',844,390],['ipad',834,1194],['ipad-landscape',1194,834],['desktop',1440,1000]]){
  for(const signedIn of [false,true]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce',serviceWorkers:'block'});
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(({signedIn,key,sessionKey,user})=>{
    localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
    if(signedIn){localStorage.setItem(sessionKey,JSON.stringify({access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user}));
    localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'sample-note':'Fictional content'},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:[]}}));}
   },{signedIn,key,sessionKey,user});
   await page.route('**/*',async r=>{
    const u=new URL(r.request().url());if(u.origin===new URL(origin).origin)return r.continue();
    if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){
     if(u.pathname==='/auth/v1/user')return r.fulfill({json:user});
     if(u.pathname==='/rest/v1/profiles')return r.fulfill({json:{role:'user'}});
     if(u.pathname==='/functions/v1/google-connection')return r.fulfill({json:{status:'disconnected'}});
     return r.fulfill({status:402,json:{message:'Synthetic offline'}});
    }
    return r.abort();
   });
   await page.goto(origin);await page.locator('header.app-bar:not([inert])').waitFor();
   await page.locator('#modal').evaluate(d=>{if(d.open)d.close()});
   await page.locator('#account-open').click();await page.locator('#modal[open]').waitFor();
   if(!signedIn)await page.locator('#account-signup').click();
   const details=page.locator('.account-privacy-summary');await details.waitFor();
   await details.locator('summary').click();assert.ok(await details.evaluate(d=>d.open));
   assert.ok(await details.getByText('Connect calendar, task and personal cloud services only if you choose.',{exact:false}).isVisible());
   assert.ok(await details.getByText('Ringbound is currently a development preview.',{exact:false}).isVisible());
   assert.ok(await page.locator('#modal').evaluate(e=>e.scrollWidth<=e.clientWidth+1),name+' no horizontal overflow');
   await details.locator('summary').click();assert.ok(!await details.evaluate(d=>d.open));
   if(signedIn){assert.ok(await page.locator('#account-export').isVisible());assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).entries['sample-note'],key),'Fictional content');}
   else assert.ok(await page.getByRole('button',{name:'Create account',exact:true}).isVisible());
   assert.deepEqual(errors,[]);await context.close();console.log(name+' '+(signedIn?'account':'signup')+' privacy summary passed');
  }
 }
}finally{await browser.close();}

import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../_site/',import.meta.url)),origin='https://unbound-development.pages.dev';
const uid='00000000-0000-4000-8000-000000000042',key='unbound-days-v1-account-'+uid,sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const user={id:uid,email:'example@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,owner] of [['phone',390,844,true],['phone-landscape',844,390,true],['iPad',834,1194,true],['iPad-landscape',1194,834,true],['desktop',1440,900,true],['non-owner',390,844,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
  await page.addInitScript(({key,sessionKey,user})=>{
   localStorage.setItem(sessionKey,JSON.stringify({access_token:'synthetic.access.token',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user}));
   localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'synthetic-note':'Do not lose this notebook'},ink:{},trash:[],bookmarks:[],googleCacheAccount:'google-one',settings:{favorites:[],selectedCalendars:['primary'],defaultCalendar:'primary',backupProvider:'dropbox'}}));
   localStorage.setItem(key+'-backup-onboarding','deferred');
  },{key,sessionKey,user});
  let requests=0,firstStatus='pending';
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin===origin){
    if(u.pathname.startsWith('/api/google-oauth/'))return r.fulfill({status:503,json:{status:'unavailable'}});
    if(u.pathname==='/api/owner-progress'){requests++;assert.equal(r.request().method(),'POST');assert.equal(r.request().headers().authorization,'Bearer synthetic-google-direct');return owner?r.fulfill({headers:{'Cache-Control':'private, no-store'},json:{available:true,schema:1,version:'0.4.465',tests:864,updatedAt:firstStatus==='passed'?'2026-12-29T13:46:00Z':'2026-12-29T13:45:00Z',items:[{id:'a',category:'Security',title:'Synthetic private check',status:firstStatus,detail:'Evidence is private'},{id:'b',category:'Devices',title:'Browser test',status:'passed'},{id:'c',category:'Devices',title:'Physical test',status:'blocked'}]}}):r.fulfill({status:404,json:{}});}
    const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!file.startsWith(root))return r.abort();
    try{return await r.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{return r.fulfill({status:404,body:'Not found'});}
   }
   if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co')return r.fulfill({status:402,json:{message:'Egress Exceeded'}});
   if(u.hostname==='accounts.google.com'&&u.pathname==='/gsi/client')return r.fulfill({contentType:'application/javascript',body:"window.google={accounts:{oauth2:{hasGrantedAllScopes:()=>true,initTokenClient:o=>({requestAccessToken:()=>queueMicrotask(()=>o.callback({access_token:'synthetic-google-direct',expires_in:3600}))})}}};"});
   if(u.hostname==='www.googleapis.com'){
    if(u.pathname==='/oauth2/v3/userinfo')return r.fulfill({json:{sub:'google-one'}});
    if(u.pathname.endsWith('/users/me/calendarList'))return r.fulfill({json:{items:[{id:'primary',summary:'Synthetic Calendar',primary:true,accessRole:'owner'}]}});
    if(u.pathname.endsWith('/events'))return r.fulfill({json:{items:[],nextSyncToken:'sync-token'}});
    if(u.pathname.startsWith('/tasks/v1/'))return r.fulfill({json:{items:[]}});
   }
   return r.abort();
  });
  await page.goto(origin);await page.locator('header.app-bar:not([inert])').waitFor();
  const icon=page.getByRole('button',{name:'Private launch progress',exact:true});
  assert.equal(await icon.isVisible(),false);
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.getByText('Google without notebook cloud',{exact:true}).click();
  await page.getByRole('button',{name:'Connect directly to Google',exact:true}).click();
  await page.getByText('Connected directly for this session',{exact:false}).waitFor();
  await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).first().click();
  await page.waitForFunction(()=>Boolean(document.querySelector('[data-owner-progress-open]'))); // cover still intact
  if(owner){
   await icon.waitFor({state:'visible'});
   await icon.click();await page.getByText('33%',{exact:true}).waitFor();
   assert.equal(await page.locator('.owner-progress-meter').getAttribute('max'),'3');
   assert.equal(await page.locator('.owner-progress-meter').getAttribute('value'),'1');
   await page.getByRole('button',{name:'Blocked 1'}).click();
   assert.equal(await page.getByText('Synthetic private check',{exact:true}).count(),0);
   await page.getByRole('button',{name:'All 3'}).click();
   const fit=await page.locator('#modal').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,viewport:innerWidth}));assert.ok(fit.scroll<=fit.width+2&&fit.width<=fit.viewport,name+' no horizontal overflow '+JSON.stringify(fit));
   await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).first().click();
   await page.waitForFunction(()=>!document.querySelector('[data-owner-progress-content]')?.textContent);
   firstStatus='passed';await icon.click();await page.getByText('67%',{exact:true}).waitFor();
   if(name==='phone'){firstStatus='pending';await page.getByText('33%',{exact:true}).waitFor({timeout:35000});}
   await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).first().click();
   await page.locator('.cover-tab[data-section="calendar"]').click();
   assert.equal(await page.getByText('Synthetic private check',{exact:true}).count(),0);
  }else{
   await page.waitForTimeout(16500);assert.ok(requests>0);assert.equal(await icon.isVisible(),false);assert.equal(await page.getByText('Synthetic private check',{exact:true}).count(),0);
  }
  assert.ok(!(await page.evaluate(()=>Object.values(localStorage).join(' '))).includes('Synthetic private check'));
  assert.deepEqual(errors,[]);console.log(name+' passed: owner authorization, responsive display, live checklist tally, no local data');await page.close();
 }
}finally{await browser.close();}

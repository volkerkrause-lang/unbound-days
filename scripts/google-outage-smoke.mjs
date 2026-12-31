import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../_site/',import.meta.url)), origin='http://127.0.0.1:4212';
const uid='00000000-0000-4000-8000-000000000042',key='unbound-days-v1-account-'+uid,sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const user={id:uid,email:'sample@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
try{
 for(const [name,width,height,expired] of [['phone',390,844,false],['ipad-portrait',834,1194,false],['ipad-landscape',1194,834,false],['desktop-expired',1440,1000,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[],calls=[];page.on('pageerror',e=>{errors.push(e.message);console.error(name,e.message)});page.setDefaultTimeout(40000);
  if(!expired)await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  const eventDate=expired?new Date().toISOString().slice(0,10):'2026-12-24';
  const event={id:'event-one',summary:'Synthetic Google appointment',start:{dateTime:eventDate+'T10:00:00Z'},end:{dateTime:eventDate+'T11:00:00Z'},etag:'etag-one'};
  let remoteEvent=event,patches=0,tasksReads=0;
  await page.addInitScript(({key,sessionKey,user,expired})=>{
   const expiry=Math.floor(Date.now()/1000)+(expired?-3600:3600);
   localStorage.setItem(sessionKey,JSON.stringify({access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:expiry,user}));
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'synthetic-note':'Do not lose this notebook'},ink:{},trash:[],bookmarks:[],googleCacheAccount:'google-one',settings:{favorites:[],selectedCalendars:['primary'],defaultCalendar:'primary',backupProvider:'dropbox'}}));
   localStorage.setItem(key+'-backup-onboarding','deferred');
  },{key,sessionKey,user,expired});
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url()),method=r.request().method();
   if(u.origin===origin){
    if(u.pathname.startsWith('/api/google-oauth/'))return r.fulfill({status:503,json:{status:'unavailable'}});
    const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
    if(!file.startsWith(root))return r.abort();
    try{return await r.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{return r.fulfill({status:404,body:'Not found'});}
   }
   if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){calls.push(u.pathname);return r.fulfill({status:402,json:{message:'Egress Exceeded'}});}
   if(u.hostname==='accounts.google.com'&&u.pathname==='/gsi/client')return r.fulfill({contentType:'application/javascript',body:"window.google={accounts:{oauth2:{hasGrantedAllScopes:()=>true,initTokenClient:o=>({requestAccessToken:()=>queueMicrotask(()=>o.callback({access_token:'synthetic-google-direct',expires_in:3600}))})}}};"});
   if(u.hostname==='www.googleapis.com'){
    if(u.pathname==='/oauth2/v3/userinfo')return r.fulfill({json:{sub:'google-one'}});
    assert.equal(r.request().headers().authorization,'Bearer synthetic-google-direct');
    if(u.pathname.endsWith('/users/me/calendarList'))return r.fulfill({json:{items:[{id:'primary',summary:'Synthetic Calendar',primary:true,accessRole:'owner'}]}});
    if(u.pathname.endsWith('/events/event-one')&&method==='PATCH'){patches++;if(patches===1)return r.fulfill({status:503,json:{error:{message:'Synthetic network unavailable'}}});const x=r.request().postDataJSON();remoteEvent={...remoteEvent,summary:x.summary,start:x.start,end:x.end,etag:'etag-two'};return r.fulfill({json:remoteEvent});}
    if(u.pathname.endsWith('/events'))return r.fulfill({json:{items:[remoteEvent],nextSyncToken:'sync-token'}});
    if(u.pathname.startsWith('/tasks/v1/')){tasksReads++;return r.fulfill({json:{items:[]}});}
   }
   return r.abort();
  });
  const start=Date.now();
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.locator('header.app-bar:not([inert])').waitFor({timeout:12000});
  if(expired){console.log('Expired desktop first paint:',Date.now()-start,'ms');assert.ok(Date.now()-start<12000,'expired session must open before the SDK retry window ends');assert.equal(calls.filter(x=>x.startsWith('/rest/v1/')).length,0,'no cloud notebook access before validated auth');}
  assert.equal(await page.locator('#account-open').textContent(),'My Account',name+' scoped notebook retained even if account token expired');
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.getByText('Google without notebook cloud',{exact:true}).click();
  await page.getByRole('button',{name:'Connect directly to Google',exact:true}).click();
  await page.getByText('Connected directly for this session',{exact:false}).waitFor();
  assert.ok(tasksReads>0);
  await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).first().click();
  await page.locator('.cover-tab[data-section="calendar"]').click();
  // Current synthetic event date can differ from browser clock; go to the day via date bookmark and set chosen fixture date if required.
  const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).cachedGoogle?.some(e=>e.title==='Synthetic Google appointment'),key);
  assert.equal((await stored()).settings.backupProvider,'dropbox');
  assert.equal((await stored()).entries['synthetic-note'],'Do not lose this notebook');
  assert.ok(!(await page.evaluate(()=>Object.values(localStorage).join(' '))).includes('synthetic-google-direct'));
  assert.equal(await page.locator('#account-open').textContent(),'My Account');
  // Use the actual appointment editor. First send fails, leaving a durable
  // draft and the editor intact. Explicit retry is the only second write.
  await page.locator('.bookmark-today').click();
  await page.locator('.agenda-item button').filter({hasText:'Synthetic Google appointment'}).click();
  await page.locator('#event-form input[name="title"]').fill('Updated synthetic appointment');
  await page.getByRole('button',{name:'Save appointment'}).click();
  await page.locator('#form-error').getByText(/draft kept on this device/i).waitFor();
  assert.equal(patches,1);
  await page.getByRole('button',{name:'Save appointment'}).click();
  await page.locator('#event-form').waitFor({state:'hidden'});
  assert.equal(patches,2);
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).cachedGoogle.some(e=>e.title==='Updated synthetic appointment'),key);
  if(!expired)assert.ok(calls.some(x=>x.includes('/rest/v1/')));
  await page.locator('#account-open').click();
  await page.getByRole('button',{name:'Pause notebook sync'}).click();
  await page.getByText('Notebook sync paused on this device',{exact:true}).waitFor();
  assert.equal(await page.evaluate(key=>localStorage.getItem(key+'-pause-notebook-sync'),key),'true');
  assert.deepEqual(errors,[]);
  await page.close();console.log(name+' passed · Google independent during HTTP 402; local notebook preserved');
 }
}finally{await browser.close();}

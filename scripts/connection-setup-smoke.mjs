// New-account setup and consent are tested against synthetic provider data.
// No actual user account, credentials, or third-party changes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../_site/',import.meta.url)),origin='http://127.0.0.1:4216';
const uid='00000000-0000-4000-8000-000000000042',key='unbound-days-v1-account-'+uid,sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const scopes=['https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/tasks'];
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,fresh] of [['phone',390,844,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  page.setDefaultTimeout(30000);
  const user={id:uid,email:'sample@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:new Date(Date.now()-(fresh?3600000:20*86400000)).toISOString()};
  let starts=[],refreshes=0,googleReads=0,driveCalls=0,callback='consent-denied';
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(name,e.message);});page.on('dialog',d=>d.accept());
  await page.addInitScript(({key,sessionKey,user})=>{
   if(!localStorage.getItem(sessionKey))localStorage.setItem(sessionKey,JSON.stringify({access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user}));
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'synthetic-writing':'Keep this writing'},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:['primary'],defaultCalendar:'primary',backupProvider:'dropbox'}}));
  },{key,sessionKey,user});
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin===origin){
    if(u.pathname.endsWith('/api/google-oauth/start')){starts.push(r.request().postDataJSON());return r.fulfill({json:{status:'authorize',url:'https://accounts.google.com/o/oauth2/v2/auth?synthetic=1'}});}
    if(u.pathname.endsWith('/api/google-oauth/refresh')){refreshes++;return r.fulfill({json:{status:'connected',account:'google-one',accessToken:'synthetic-google-token',expiresIn:3600,scopes}});}
    const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
    if(!file.startsWith(root))return r.abort();
    try{return await r.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{return r.fulfill({status:404,body:'Not found'});}
   }
   if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){
    if(u.pathname==='/auth/v1/user')return r.fulfill({json:user});
    if(u.pathname==='/functions/v1/google-connection')return r.fulfill({json:{status:'disconnected'}});
    if(u.pathname==='/rest/v1/profiles')return r.fulfill({json:{role:'user'}});
    return r.fulfill({status:402,json:{message:'Synthetic egress exceeded'}});
   }
   if(u.hostname==='accounts.google.com'&&u.pathname==='/o/oauth2/v2/auth')return r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><script>location.replace('+JSON.stringify(origin+'/?google-broker='+callback)+')</script>'});
   if(u.hostname==='www.googleapis.com'){
    if(u.pathname.startsWith('/drive/')||u.pathname.startsWith('/upload/'))driveCalls++;
    googleReads++;
    if(u.pathname.endsWith('/users/me/calendarList'))return r.fulfill({json:{items:[{id:'primary',summary:'Synthetic Calendar',primary:true,accessRole:'owner'}]}});
    return r.fulfill({json:{items:[]}});
   }
   return r.abort();
  });
  await page.goto(origin);await page.locator('header.app-bar:not([inert])').waitFor();
  if(fresh){
   await page.getByRole('heading',{name:'Make Ringbound yours'}).waitFor();
   assert.equal(starts.length,0,'no automatic Google authorisation');
   assert.ok(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await page.getByRole('button',{name:'Done / set up later'}).click();
   await page.reload();await page.locator('header.app-bar:not([inert])').waitFor();
  }
  assert.equal(await page.locator('#modal[open] h2').filter({hasText:'Make Ringbound yours'}).count(),0,'existing or dismissed account remains quiet');
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.getByRole('button',{name:'Manage connections'}).click();
  await page.getByRole('button',{name:'Connect Calendar, Tasks & Drive'}).click();
  await page.getByText('Google access was declined.',{exact:false}).waitFor();
  assert.equal(starts.length,1);assert.equal(starts[0].drive,true);assert.equal(refreshes,0);assert.equal(driveCalls,0);
  callback='connected';
  await page.getByRole('button',{name:'Calendar & Tasks only'}).click();
  await page.getByText('Google connection confirmed.',{exact:false}).waitFor();
  assert.equal(starts.length,2);assert.equal(starts[1].drive,false);assert.ok(refreshes>=1);
  assert.ok(googleReads>0);assert.equal(driveCalls,0);
  assert.ok(await page.getByText('Google is connected independently',{exact:false}).isVisible());
  assert.ok(await page.getByRole('button',{name:'Add Google Drive'}).isVisible());
  const saved=await page.evaluate(key=>({notebook:JSON.parse(localStorage.getItem(key)),values:Object.values(localStorage).join(' ')}),key);
  assert.equal(saved.notebook.entries['synthetic-writing'],'Keep this writing');
  assert.equal(saved.notebook.settings.backupProvider,'dropbox');
  assert.ok(!saved.values.includes('synthetic-google-token'));
  assert.deepEqual(errors,[]);
  await page.close();console.log(name+' passed · optional setup, decline, independent connection, existing notebook and provider preserved');
 }
}finally{await browser.close();}

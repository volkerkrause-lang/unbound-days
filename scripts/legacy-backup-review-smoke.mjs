import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {notebookContent} from '../sync.js';
const root=fileURLToPath(new URL('../_site/',import.meta.url)),origin='http://127.0.0.1:4212';
const key='unbound-days-v1',marker=key+'-legacy-backup-review-v1-google',identity='synthetic-google';
const fixture={version:1,events:[],tasks:[],notes:[],collections:[],habits:[],entries:{'day:2026-12-24:priority:1':'Keep local writing'},ink:{},trash:[],bookmarks:[],cachedGoogle:[],googleCalendars:[],settings:{cover:0,ink:'#313a41',font:'Caveat',favorites:[],selectedCalendars:[],backupProvider:'google'}};
const old={id:'synthetic-task',title:'Original task',date:'2026-12-24',done:false};
const remote={...fixture,tasks:[{...old,title:'Edited task on the other device'}],entries:{...fixture.entries,'day:2026-12-24:priority:2':'Keep cloud writing'}};
const snapshot={format:'unbound-days-snapshot-v2',base:notebookContent({...fixture,tasks:[old]}),data:remote};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
try{
 for(const [name,width,height] of [['phone',390,844],['ipad-portrait',834,1194],['ipad-landscape',1194,834],['desktop',1440,1000]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];let downloads=0,lists=0,uploads=0;
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
  await page.clock.install({time:new Date('2026-12-24T12:00:00Z')});
  await page.addInitScript(({key,fixture,identity})=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(fixture));
   localStorage.setItem(key+'-backup-onboarding','deferred');
   localStorage.setItem(key+'-google-independent-v1',JSON.stringify({v:1,account:identity}));
  },{key,fixture,identity});
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin===origin){
    if(u.pathname.endsWith('/api/google-oauth/refresh'))return r.fulfill({json:{status:'connected',account:identity,accessToken:'test-only',expiresIn:3600,scopes:['https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/tasks','https://www.googleapis.com/auth/drive.file']}});
    const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
    if(!file.startsWith(root))return r.abort();
    try{return await r.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{return r.fulfill({status:404,body:'Not found'});}
   }
   if(u.hostname.endsWith('supabase.co'))return r.fulfill({status:402,json:{message:'Egress exceeded'}});
   if(u.hostname==='www.googleapis.com'){
    if(u.pathname==='/drive/v3/files'){
     if(u.searchParams.get('q')?.includes("name = 'Unbound'"))return r.fulfill({json:{files:[{id:'folder'}]}});
     lists++;return r.fulfill({json:{files:[{id:'old-backup',name:'unbound-days-old.json',createdTime:'2026-12-23T12:00:00Z'}]}});
    }
    if(u.pathname==='/drive/v3/files/old-backup'){downloads++;return r.fulfill({json:snapshot});}
    if(u.pathname.startsWith('/upload/drive/')){uploads++;return r.fulfill({json:{id:'uploaded'}});}
    if(u.pathname.endsWith('/calendarList'))return r.fulfill({json:{items:[]}});
    if(u.pathname.startsWith('/calendar/'))return r.fulfill({json:{items:[]}});
    if(u.pathname.startsWith('/tasks/'))return r.fulfill({json:{items:[]}});
   }
   return r.abort();
  });
  const ready=async()=>{await page.locator('.app-bar:not([inert])').waitFor();await page.locator('.cover-scene').waitFor();};
  const settings=async()=>{await page.waitForFunction(async()=> (await import('/google.js?v=0.4.378')).backupConnected());await page.getByRole('button',{name:'Settings',exact:true}).click();await page.getByText('Connected independently').waitFor();};
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.goto(origin);await ready();
  await settings();
  await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).first().click();
  await page.clock.fastForward(65_000);
  await page.waitForFunction(key=>localStorage.getItem(key)==='pending',marker);
  assert.equal(await page.locator('#modal').evaluate(m=>m.open),false,'background review must not open a modal');
  assert.ok(await page.locator('[data-backup-review-needed]').isVisible());
  assert.equal((await saved()).tasks.length,0);
  assert.equal((await saved()).entries['day:2026-12-24:priority:2'],undefined);
  const before=downloads;
  await page.clock.fastForward(190_000);
  assert.equal(downloads,before,'paused review must not reread archives');assert.equal(uploads,0);
  await settings();
  await page.getByRole('button',{name:'Review changes',exact:true}).click();
  const form=page.locator('#sync-review');await form.waitFor();
  await form.getByText('Task: Edited task on the other device',{exact:true}).waitFor();
  assert.equal(await form.locator('input:checked').count(),0);
  await form.getByRole('button',{name:'Review later'}).click();
  assert.equal(await page.locator('#modal').evaluate(m=>m.open),false);
  const after=downloads;
  await page.reload();await ready();
  await page.clock.fastForward(190_000);
  assert.equal(downloads,after,'pause must survive reload and foreground checks');
  assert.equal(await page.locator('#modal').evaluate(m=>m.open),false);
  await settings();await page.getByRole('button',{name:'Review changes',exact:true}).click();await form.waitFor();
  await form.getByRole('radio',{name:'Saved cloud copy'}).check();
  await form.getByRole('button',{name:'Apply chosen versions'}).click();
  await form.waitFor({state:'hidden'});
  await page.waitForFunction(key=>localStorage.getItem(key)===null,marker);
  assert.equal((await saved()).tasks[0].title,'Edited task on the other device');
  assert.equal((await saved()).entries['day:2026-12-24:priority:1'],'Keep local writing');
  assert.equal((await saved()).entries['day:2026-12-24:priority:2'],'Keep cloud writing');
  assert.deepEqual(errors,[]);console.log(name+' passed · review pause/reload, explicit recovery, both sets of writing');
  await page.close();
 }
}finally{await browser.close();}

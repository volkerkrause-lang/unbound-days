import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {notebookContent,observeLegacyEdits,recordLegacyEdits} from '../sync.js';
const root=fileURLToPath(new URL('../_site/',import.meta.url)),origin='http://127.0.0.1:4212';
const key='unbound-days-v1',marker=key+'-legacy-backup-review-v1-google',identity='synthetic-google';
const appointment={id:'synthetic-appointment',title:'Keep new appointment date',date:'2026-12-27',lastDate:'2026-12-27',time:'10:00',endTime:'11:00'};
const fixture={version:1,events:[appointment],tasks:[],notes:[],collections:[],habits:[],entries:{'day:2026-12-24:priority:1':'Keep local writing'},ink:{},trash:[],bookmarks:[],cachedGoogle:[],googleCalendars:[],settings:{cover:0,ink:'#313a41',font:'Caveat',favorites:[],selectedCalendars:[],backupProvider:'google'}};
const old={id:'synthetic-task',title:'Original task',date:'2026-12-24',done:false};
const remote={...fixture,events:[{...appointment,date:'2026-12-24',lastDate:'2026-12-24'}],tasks:[{...old,title:'Edited task on the other device'}],entries:{...fixture.entries,'day:2026-12-24:priority:2':'Keep cloud writing'}};
const snapshot={format:'unbound-days-snapshot-v2',base:notebookContent({...fixture,tasks:[old]}),data:remote};
const revised={...fixture,events:[{...appointment,date:'2026-12-29',lastDate:'2026-12-29'}]};
revised._legacyEdits=recordLegacyEdits(observeLegacyEdits(fixture),observeLegacyEdits(revised),undefined,'synthetic-desktop',Date.parse('2026-12-24T11:00:00Z'));
const newer={format:'unbound-days-snapshot-v2',base:notebookContent(fixture),data:revised};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
try{
 for(const [name,width,height] of [['phone',390,844],['ipad-portrait',834,1194],['ipad-landscape',1194,834],['desktop',1440,1000]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];let downloads=0,lists=0,uploads=0;
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
  await page.clock.install({time:new Date('2026-12-24T12:00:00Z')});
  await page.addInitScript(({key,fixture,identity})=>{
   if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(fixture));localStorage.setItem(key+'-legacy-backup-review-v1-google','pending');}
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
     lists++;return r.fulfill({json:{files:[{id:'stale-latest',name:'unbound-days-stale.json',createdTime:'2026-12-24T11:30:00Z'},{id:'newer-backup',name:'unbound-days-newer.json',createdTime:'2026-12-24T11:00:00Z'},{id:'old-backup',name:'unbound-days-old.json',createdTime:'2026-12-23T12:00:00Z'}]}});
    }
    if(u.pathname==='/drive/v3/files/old-backup'||u.pathname==='/drive/v3/files/stale-latest'){downloads++;return r.fulfill({json:snapshot});}
    if(u.pathname==='/drive/v3/files/newer-backup'){downloads++;return r.fulfill({json:newer});}
    if(u.pathname.startsWith('/upload/drive/')){uploads++;return r.fulfill({json:{id:'uploaded'}});}
    if(u.pathname.endsWith('/calendarList'))return r.fulfill({json:{items:[]}});
    if(u.pathname.startsWith('/calendar/'))return r.fulfill({json:{items:[]}});
    if(u.pathname.startsWith('/tasks/'))return r.fulfill({json:{items:[]}});
   }
   return r.abort();
  });
  const ready=async()=>{await page.locator('.app-bar:not([inert])').waitFor();await page.locator('.cover-scene').waitFor();};
  const settings=async()=>{await page.waitForFunction(async()=> (await import('/google.js?v=0.4.380')).backupConnected());await page.getByRole('button',{name:'Settings',exact:true}).click();await page.getByText('Connected independently').waitFor();};
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.goto(origin);await ready();
  await settings();
  await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).first().click();
  await page.clock.fastForward(65_000);
  await page.waitForFunction(key=>localStorage.getItem(key)===null,marker);
  assert.equal(await page.locator('#modal').evaluate(m=>m.open),false,'background reconciliation must not open a modal');
  assert.equal((await saved()).tasks.length,0,'the active deletion must stay deleted');
  assert.equal((await saved()).entries['day:2026-12-24:priority:1'],'Keep local writing');
  assert.equal((await saved()).entries['day:2026-12-24:priority:2'],'Keep cloud writing');
  assert.equal(downloads,3);
  assert.equal((await saved()).events[0].date,'2026-12-29','later versioned date wins over newer archive file');
  await settings();
  await page.getByText('More recovery & export tools',{exact:true}).click();
  await page.getByRole('button',{name:'Saved backup alternatives',exact:true}).click();
  await page.getByRole('heading',{name:'Saved backup alternatives'}).waitFor();
  const records=[];
  for(const button of await page.getByRole('button',{name:'Download',exact:true}).all()){
   const download=page.waitForEvent('download');await button.click();
   records.push(JSON.parse(await readFile(await (await download).path(),'utf8')));
  }
  assert.ok(records.some(record=>record.format==='ringbound-legacy-alternatives-v1'&&record.conflicts.some(c=>c.localDeleted&&c.remote?.title==='Edited task on the other device')));
  await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).first().click();
  const before=downloads;
  await page.clock.fastForward(190_000);
  assert.equal(downloads,before,'acknowledged archives must not be reread');
  assert.equal(await page.locator('#modal').evaluate(m=>m.open),false);
  await page.reload();await ready();await page.clock.fastForward(190_000);
  assert.equal(downloads,before,'acknowledgement must survive reload');
  assert.equal((await saved()).tasks.length,0);assert.equal((await saved()).events[0].date,'2026-12-29');
  assert.deepEqual(errors,[]);console.log(name+' passed · automatic recovery and preserved alternative, no review window or repeat download');
  await page.close();
 }
}finally{await browser.close();}

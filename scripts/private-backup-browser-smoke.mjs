// Actual settings/private Drive backup and restore UI. All provider traffic mocked.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {readBackupValue} from '../backup-recovery.js';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
assert.match(origin.hostname,/^(localhost|127\.0\.0\.1)$/);
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage'],executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const key='unbound-days-v1',identity='synthetic-backup-google';
const noteKey='day:2026-12-29:priority:1';
const fixture=text=>({version:1,events:[],tasks:[{id:'task-qa',title:'Synthetic backup task',date:'2026-12-29',done:false}],notes:[],collections:[],habits:[],entries:{[noteKey]:text},ink:{'day:2026-12-29:ink':[{tool:'pen',color:'#000000',size:2,points:[{x:.1,y:.2},{x:.3,y:.4}]}]},trash:[],bookmarks:[],settings:{cover:0,ink:'#313a41',favorites:[],selectedCalendars:[],backupProvider:'google'},cachedGoogle:[],googleCalendars:[]});
const rows=new Map();let serial=0,uploads=0,reads=0;let corrupt=false;
async function device(width,height,text,googleIdentity=identity){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({key,local,googleIdentity})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(local));localStorage.setItem(key+'-backup-onboarding','deferred');localStorage.setItem(key+'-google-independent-v1',JSON.stringify({v:1,account:googleIdentity}));},{key,local:fixture(text),googleIdentity});
 await page.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url()),method=req.method();
  if(u.origin===origin.origin){
   if(u.pathname.endsWith('/api/google-oauth/refresh'))return r.fulfill({json:{status:'connected',account:googleIdentity,accessToken:'test-only',expiresIn:3600,scopes:['https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/tasks','https://www.googleapis.com/auth/drive.file']}});
   return r.continue();
  }
  if(u.hostname.endsWith('supabase.co'))return r.fulfill({status:402,json:{message:'Synthetic quota restriction'}});
  if(u.hostname!=='www.googleapis.com')return r.abort();
  if(u.pathname.startsWith('/calendar/')||u.pathname.startsWith('/tasks/'))return r.fulfill({json:{items:[]}});
  if(u.pathname==='/drive/v3/files/generateIds')return r.fulfill({json:{ids:['fixture'+(++serial)]}});
  if(u.pathname==='/drive/v3/files'&&method==='GET'){
   const q=u.searchParams.get('q')||'',match=q.match(/key='namespace' and value='([a-f0-9]{64})'/);
   return r.fulfill({json:{files:match?[...rows.values()].filter(x=>x.meta.appProperties.namespace===match[1]).map(x=>x.meta):[]}});
  }
  if(u.pathname==='/upload/drive/v3/files'&&method==='POST'){
   const bytes=req.postDataBuffer(),boundary=req.headers()['content-type'].split('boundary=')[1];
   const first=bytes.indexOf('\r\n\r\n'),marker=Buffer.from('\r\n--'+boundary),endMeta=bytes.indexOf(marker,first+4),meta=JSON.parse(bytes.subarray(first+4,endMeta).toString());
   assert.equal(meta.appProperties.unboundPrivateBackup,'1');assert(!rows.has(meta.id),'immutable unique ID');
   const startMedia=bytes.indexOf('\r\n\r\n',endMeta)+4,endMedia=bytes.lastIndexOf(marker);
   const blob=bytes.subarray(startMedia,endMedia);rows.set(meta.id,{meta:{...meta,createdTime:new Date().toISOString(),size:String(blob.length)},blob});uploads++;
   return r.fulfill({json:rows.get(meta.id).meta});
  }
  const fileMatch=u.pathname.match(/^\/drive\/v3\/files\/([^/]+)$/);
  if(fileMatch&&rows.has(fileMatch[1])){const file=rows.get(fileMatch[1]);assert.equal(method,'GET','never mutate private copies');
   if(u.searchParams.get('alt')==='media'){reads++;return r.fulfill({status:200,contentType:file.meta.mimeType,body:corrupt?Buffer.from('invalid synthetic backup'):file.blob});}
   return r.fulfill({json:file.meta});
  }
  return r.abort();
 });
 await page.goto(origin.href);await page.locator('.app-bar:not([inert])').waitFor();
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await page.getByText('Connected independently').waitFor();
 await page.getByText('Personal storage · private backup',{exact:true}).click();
 await page.getByRole('button',{name:'Save to Google Drive',exact:true}).waitFor();
 return {page,errors};
}
const saved=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
async function save(page,label){await page.getByRole('button',{name:'Save to Google Drive',exact:true}).click();await page.locator('#toast').filter({hasText:label}).waitFor();}
async function list(page){await page.getByRole('button',{name:'Drive copies',exact:true}).click();await page.getByRole('heading',{name:'Private saved copies',exact:true}).waitFor();}
try{
 const phone=await device(390,844,'Original synthetic writing');await save(phone.page,'Private copy saved and verified');assert.equal(uploads,1);assert.equal(reads,1);
 const record=await readBackupValue(new Blob([rows.values().next().value.blob]));assert.equal(record.format,'unbound-days-private-backup-v1');assert.equal(record.data.entries[noteKey],'Original synthetic writing');assert.equal(record.data._cloud,undefined);assert.equal(record.data.tasks[0].id,'task-qa');
 await save(phone.page,'Existing private copy verified');assert.equal(uploads,1);assert.equal(reads,2);
 const desktop=await device(1440,1000,'New synthetic writing');await list(desktop.page);assert.equal(await desktop.page.locator('[data-private-copy]').count(),1);
 await desktop.page.locator('[data-private-copy]').first().click();await desktop.page.getByRole('heading',{name:'Restore this private notebook copy?',exact:true}).waitFor();
 assert.equal((await saved(desktop.page)).entries[noteKey],'New synthetic writing');await desktop.page.locator('#confirm-action').click();await desktop.page.waitForFunction(([k,n])=>JSON.parse(localStorage.getItem(k)).entries[n]==='Original synthetic writing',[key,noteKey]);
 assert.equal((await saved(desktop.page)).tasks[0].id,'task-qa');assert.deepEqual((await saved(desktop.page)).ink,fixture('').ink);assert.equal(uploads,1);
 await desktop.page.locator('#modal').waitFor({state:'hidden'});await desktop.page.getByRole('button',{name:'Settings',exact:true}).click();await desktop.page.getByText('More recovery & export tools',{exact:true}).click();
 const downloading=desktop.page.waitForEvent('download');await desktop.page.getByRole('button',{name:'Download pre-restore recovery',exact:true}).click();
 const recovery=JSON.parse(await readFile(await (await downloading).path(),'utf8'));assert.equal(recovery.entries[noteKey],'New synthetic writing');assert.equal(recovery._cloud,undefined);
 const ipad=await device(834,1194,'Keep this writing');await list(ipad.page);corrupt=true;const priorReads=reads;await ipad.page.locator('[data-private-copy]').first().click();await ipad.page.locator('#toast.show').filter({hasText:/JSON|Unexpected token|could not be verified/i}).waitFor();assert.equal(reads,priorReads+1);assert.equal((await saved(ipad.page)).entries[noteKey],'Keep this writing');assert.equal(await ipad.page.getByRole('heading',{name:'Restore this private notebook copy?',exact:true}).count(),0);corrupt=false;
 await ipad.page.getByRole('button',{name:'Back to settings',exact:true}).click();await ipad.page.getByText('Personal storage · private backup',{exact:true}).click();await save(ipad.page,'Private copy saved and verified');assert.equal(uploads,2);assert.equal(rows.size,2);assert.equal((await readBackupValue(new Blob([rows.values().next().value.blob]))).data.entries[noteKey],'Original synthetic writing');
 const other=await device(390,844,'Other identity writing','other-synthetic-google');await list(other.page);assert.equal(await other.page.locator('[data-private-copy]').count(),0);
 for(const d of [phone,desktop,ipad,other])assert.deepEqual(d.errors,[]);
 console.log('Private Drive backup UI: verified immutable upload, dedupe, second-device explicit restore, downloadable pre-restore copy, corrupt-copy refusal, new immutable version, and different Google identity isolation.');
}finally{await browser.close();}

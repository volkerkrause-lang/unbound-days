// All Google and Supabase traffic is synthetic, isolated from real accounts.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {cloudContent,storedContent} from '../account-sync.js';
import {readBackupValue,confirmedRecovery,encodeRecovery,RECOVERY_FORMAT} from '../backup-recovery.js';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox'],...(proxy?{proxy:{server:proxy}}:{})});
const uid='00000000-0000-4000-8000-000000000042',key='unbound-days-v1-account-'+uid;
const sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const user={id:uid,email:'synthetic@example.test',app_metadata:{provider:'google',providers:['google']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const blank=()=>({version:1,events:[],tasks:[],notes:[],collections:[],habits:[],travel:{trips:[],bookings:[],activities:[],ideaLinks:[],checklists:[],budgetEntries:[],attachments:[]},entries:{},ink:{},trash:[],bookmarks:[],settings:{cover:0,coverYear:2026,ink:'#313a41',favorites:[],selectedCalendars:[],backupProvider:'google',taskLists:[],navigationOrder:['calendar','goals','tasks','launchpad']},cachedGoogle:[],googleCalendars:[]});
const first={...blank(),entries:{writing:'Synthetic note'},tasks:[{id:'task1',title:'Keep me',done:false}],ink:{'day:2026-12-20:ink':[{tool:'pen',color:'#000000',size:2,points:[{x:.1,y:.2},{x:.6,y:.7}]}]}};
let remote={data:storedContent(cloudContent(first)),revision:1};
let seq=0,created=0,updated=0,probes=0;
const files=new Map();
const legacy={id:'legacy-file',name:'unbound-days-legacy.json',mimeType:'application/json',createdTime:'2025-01-01T00:00:00Z',modifiedTime:'2025-01-01T00:00:00Z',appProperties:{}};
files.set(legacy.id,{meta:legacy,bytes:Buffer.from(JSON.stringify({format:'unbound-days-snapshot-v2',base:blank(),data:first})),etag:'"legacy"'});
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS','Access-Control-Allow-Headers':'*','Access-Control-Expose-Headers':'ETag'};
const json=(route,value,status=200,headers={})=>route.fulfill({status,contentType:'application/json',headers:{...cors,...headers},body:JSON.stringify(value)});
function readMultipart(request){
 const type=request.headers()['content-type'],boundary=type.match(/boundary=([^;]+)/)?.[1];
 const bytes=request.postDataBuffer();assert.ok(boundary&&bytes);
 const line=Buffer.from('\r\n--'+boundary);
 const firstHeader=bytes.indexOf(Buffer.from('\r\n\r\n'));
 const sep=bytes.indexOf(line,firstHeader+4);
 const meta=JSON.parse(bytes.subarray(firstHeader+4,sep).toString('utf8'));
 const mediaHeader=bytes.indexOf(Buffer.from('\r\n\r\n'),sep+line.length);
 const end=bytes.lastIndexOf(Buffer.from('\r\n--'+boundary+'--'));
 return {meta,bytes:bytes.subarray(mediaHeader+4,end)};
}
async function mock(route){
 const request=route.request(),u=new URL(request.url()),method=request.method();
 if(u.origin===new URL(origin).origin)return route.continue();
 if(method==='OPTIONS')return route.fulfill({status:204,headers:cors});
 if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){
  if(u.pathname==='/auth/v1/user')return json(route,user);
  if(u.pathname==='/rest/v1/profiles')return json(route,{role:'user'});
  if(u.pathname==='/functions/v1/google-connection')return json(route,{status:'connected',account:'synthetic-google',accessToken:'test-token',expiresIn:3600,scopes:['https://www.googleapis.com/auth/drive.file','https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/tasks']});
  if(u.pathname==='/rest/v1/notebooks')return json(route,u.searchParams.get('select')==='revision'?[{revision:remote.revision}]:[remote]);
  if(u.pathname==='/rest/v1/rpc/save_notebook'){const p=request.postDataJSON();assert.equal(p.p_expected_revision,remote.revision);remote={data:p.p_data,revision:remote.revision+1};return json(route,{revision:remote.revision});}
 }
 if(u.hostname==='www.googleapis.com'){
  if(u.pathname.startsWith('/calendar/v3/'))return json(route,{items:[]});
  if(u.pathname.startsWith('/tasks/v1/'))return json(route,{items:[]});
  if(u.pathname==='/drive/v3/files'&&method==='GET'){
   const q=u.searchParams.get('q')||'';let rows=[...files.values()].map(f=>f.meta).filter(f=>!f.trashed);
   if(q.includes("mimeType = 'application/vnd.google-apps.folder'"))rows=rows.filter(f=>f.mimeType==='application/vnd.google-apps.folder'&&(q.includes('unboundRecoveryFolder')?f.appProperties?.unboundRecoveryFolder==='3':f.name==='Unbound'));
   else if(q.includes('unboundRecovery'))rows=rows.filter(f=>f.appProperties?.unboundRecovery==='3');
   else if(q.includes('unbound-days-'))rows=rows.filter(f=>f.id===legacy.id);
   return json(route,{files:rows});
  }
  if(u.pathname==='/drive/v3/files'&&method==='POST'){
   const id='f'+(++seq),meta={id,...request.postDataJSON(),createdTime:new Date().toISOString(),modifiedTime:new Date().toISOString()};files.set(id,{meta,bytes:Buffer.alloc(0),etag:'"e1"'});return json(route,meta);
  }
  if(u.pathname==='/upload/drive/v3/files'&&method==='POST'){
   const upload=readMultipart(request),id='f'+(++seq),meta={id,...upload.meta,createdTime:new Date().toISOString(),modifiedTime:new Date().toISOString()};
   files.set(id,{meta,bytes:upload.bytes,etag:'"e1"'});if(meta.appProperties.kind==='probe')probes++;else created++;return json(route,meta);
  }
  const m=u.pathname.match(/^\/(upload\/)?drive\/v3\/files\/([^/]+)$/);
  if(m){const id=decodeURIComponent(m[2]),f=files.get(id);assert(f, 'unknown fixture file');
   if(method==='GET'&&u.searchParams.get('alt')==='media')return route.fulfill({status:200,headers:cors,contentType:f.meta.mimeType||'application/json',body:f.bytes});
   if(method==='GET')return json(route,f.meta,200,{ETag:f.etag});
   if(method==='PATCH'&&m[1]){
    if(request.headers()['if-match']!==f.etag)return json(route,{error:{message:'precondition failed'}},412);
    assert.notEqual(id,legacy.id);const upload=readMultipart(request);f.meta={...f.meta,...upload.meta,modifiedTime:new Date().toISOString()};f.bytes=upload.bytes;f.etag='"e'+(++seq)+'"';if(f.meta.appProperties.kind==='current')updated++;return json(route,f.meta);
   }
   if(method==='PATCH'){assert.notEqual(id,legacy.id);f.meta={...f.meta,...request.postDataJSON()};return json(route,f.meta);}
  }
 }
 return route.abort();
}
async function openDevice(label,width,local){
 const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
 await context.addInitScript(({sessionKey,session,key,local,label})=>{localStorage.setItem(sessionKey,JSON.stringify(session));localStorage.setItem(key,JSON.stringify(local));localStorage.setItem(key+'-device',label);localStorage.setItem(key+'-backup-onboarding','deferred');},{sessionKey,session,key,local,label});
 const page=await context.newPage();await page.route('**/*',mock);
 page.on('pageerror',e=>console.error('Page error:',e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent==='Saved to cloud');
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await page.getByRole('button',{name:'Back up now',exact:true}).waitFor();
 await page.waitForFunction(()=>!document.querySelector('[data-action="cloud-backup"]')?.disabled);
 return {context,page};
}
async function clickBackup(page,expect){
 await page.getByRole('button',{name:'Back up now',exact:true}).click();
 await page.waitForFunction(({expected})=>document.querySelector('#backup-status')?.textContent.includes(expected),{expected:expect},{timeout:30000});
}
const fixtures=await mkdtemp(join(tmpdir(),'unbound-recovery-smoke-'));
try{
 if(!process.env.RESTORE_ONLY){
 let a=await openDevice('device-phone',375,{...first,_cloud:{revision:remote.revision,base:remote.data}});
 await clickBackup(a.page,'Last verified recovery copy');
 let canonical=[...files.values()].find(f=>f.meta.appProperties?.kind==='current');
 assert(canonical);const cid=canonical.meta.id;
 assert.equal(created,2);
 const r=await readBackupValue(new Blob([canonical.bytes]));assert.equal(r.format,RECOVERY_FORMAT);assert.equal(r.data._cloud,undefined);assert.deepEqual(r.data.ink,first.ink);assert.equal(r.data.entries.writing,'Synthetic note');
 await clickBackup(a.page,'Last verified recovery copy');assert.equal(created,2);await a.context.close();
 const second={...first,entries:{writing:'Updated on desktop'}};remote={revision:remote.revision+1,data:storedContent(cloudContent(second))};
 let b=await openDevice('device-desktop',1366,{...second,_cloud:{revision:remote.revision,base:remote.data}});
 await clickBackup(b.page,'Last verified recovery copy');
 assert.equal(updated,1);assert.equal(probes,1);assert.equal(created,2);assert.equal(files.get(cid).meta.id,cid);
 assert.equal((await readBackupValue(new Blob([files.get(cid).bytes]))).data.entries.writing,'Updated on desktop');
 assert.equal(files.get(legacy.id).meta.trashed,undefined);
 await b.context.close();
 console.log('Two isolated browser devices: actual app backup flow, stable canonical ID, gzip read-back, no duplicate backup, successful precondition probe, legacy copy untouched.');
 }
 // Guest restore both formats via real UI; giant v2 envelope includes 16MB base.
 const c=await browser.newContext({viewport:{width:375,height:900},serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
 await c.addInitScript((local)=>{let k='unbound-days-v1';if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(local));localStorage.setItem(k+'-backup-onboarding','deferred');},first);
 const page=await c.newPage();await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());await page.goto(origin,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!document.querySelector('.app-bar')?.inert&&!!document.querySelector('#backup-file'),{},{timeout:120000});
 const legacyRecord={format:'unbound-days-snapshot-v2',revision:'old',base:{large:'x'.repeat(16*1024*1024)},data:{...first,entries:{writing:'Legacy restored'}}};
 await writeFile(join(fixtures,'legacy.json'),JSON.stringify(legacyRecord));
 await page.locator('#backup-file').setInputFiles(join(fixtures,'legacy.json'),{timeout:120000});
 await page.getByRole('heading',{name:'Restore notebook?',exact:true}).waitFor({timeout:120000});await page.locator('#confirm-action').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1'))?.entries?.writing==='Legacy restored',{},{timeout:120000});
 await page.getByRole('heading',{name:'Restore notebook?',exact:true}).waitFor({state:'hidden'});
 const next={...first,entries:{writing:'Gzip restored'}},r3=await confirmedRecovery({...next,_cloud:{revision:3,base:cloudContent(next)}},'Saved to cloud','test');
 const encoded=await encodeRecovery(r3);
 await writeFile(join(fixtures,'new'+encoded.suffix),Buffer.from(await encoded.blob.arrayBuffer()));
 await page.locator('#backup-file').setInputFiles(join(fixtures,'new'+encoded.suffix),{timeout:120000});
 await page.getByRole('heading',{name:'Restore notebook?',exact:true}).waitFor();await page.locator('#confirm-action').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1'))?.entries?.writing==='Gzip restored');
 const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));assert.deepEqual(stored.ink,first.ink);assert.equal(stored.tasks[0].id,'task1');
 await c.close();console.log('Restored an oversized legacy v2 snapshot and v3 gzip in actual app UI, preserving writing, tasks and ink.');
}finally{await browser.close();await rm(fixtures,{recursive:true,force:true})}

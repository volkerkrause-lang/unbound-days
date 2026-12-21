// Synthetic account, two browser contexts, real local Postgres migration.
// No request reaches a live backend, and no user's data is touched.
import {chromium} from 'playwright';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/').origin;
const uid='00000000-0000-4000-8000-000000000051';
const user={id:uid,email:'pilot@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const session={access_token:'synthetic.pilot.token',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const notebookKey='unbound-days-v1-account-'+uid;
const db=new PGlite();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const metrics=[],errors=[],files=new Map(),googleAccounts=new Map();
let generated=0,posts=0,downloads=0;
const driveScope='https://www.googleapis.com/auth/drive.file';
const fixtureBytes=Buffer.alloc(1024*1024,65);
const originalEmbedded='[{"id":"old","name":"Legacy.txt","type":"text/plain","data":"data:text/plain;base64,SGVsbG8="}]';
const cloud=async()=>(await db.query('select data,revision,last_request from public.notebooks')).rows[0];
async function device(viewport,name){
 const ctx=await browser.newContext({viewport,serviceWorkers:'block',hasTouch:viewport.width<1000});
 await ctx.addInitScript(s=>{const key='sb-msgitgnzgfrsaxgklohy-auth-token';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(s));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');},session);
 await ctx.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===origin)return route.continue();
  if(u.hostname==='www.googleapis.com'){
   const send=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
   if(u.pathname.includes('generateIds'))return send({ids:['private-file-'+(++generated)]});
   if(u.pathname==='/upload/drive/v3/files'){
    posts++;
    const body=req.postDataBuffer(),header=body.toString('utf8',0,1500),meta=JSON.parse(header.split('\r\n\r\n')[1].split('\r\n--')[0]);
    assert.equal(meta.parents,undefined);assert.equal(meta.permissions,undefined);
    if(meta.name==='failed.txt')return send({error:{message:'Synthetic failure'}},503);
    const record={...meta,size:String(fixtureBytes.length),trashed:false};
    files.set(meta.id,record);return send(record);
   }
   if(u.pathname.startsWith('/drive/v3/files/private-file-')){
    const record=files.get(u.pathname.split('/').at(-1));
    if(!record)return send({},404);
    if(u.searchParams.get('alt')==='media'){downloads++;return route.fulfill({status:200,contentType:record.mimeType,body:fixtureBytes});}
    return send(record);
   }
   if(u.pathname.includes('calendarList'))return send({items:[]});
   if(u.pathname.includes('/drive/v3/files'))return send({files:[]});
   return send({},404);
  }
  if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
  const send=(data,status=200)=>{metrics.push({name,endpoint:u.pathname,columns:u.searchParams.get('select'),inBytes:Buffer.byteLength(JSON.stringify(data)),outBytes:Buffer.byteLength(req.postData()||'')});return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});};
  if(u.pathname==='/auth/v1/user')return send(user);
  if(u.pathname==='/auth/v1/token')return send(session);
  if(u.pathname==='/rest/v1/profiles')return send({role:'user'});
  if(u.pathname==='/functions/v1/google-connection')return send({accessToken:'fixture-token',account:googleAccounts.get(name)||'google-A',expiresIn:3600,scopes:[driveScope]});
  if(u.pathname==='/rest/v1/notebooks'){
   const row=await cloud();const columns=u.searchParams.get('select')||'data,revision';
   assert(['data,revision','revision,last_request','revision'].includes(columns));
   return send(row?[Object.fromEntries(columns.split(',').map(k=>[k,row[k]]))]:[]);
  }
  if(u.pathname.includes('/rest/v1/rpc/')){
   const p=req.postDataJSON(),rpc=u.pathname.split('/').at(-1);
   try{
    if(rpc==='save_notebook')return send((await db.query('select public.save_notebook($1::jsonb,$2,$3,null) saved',[JSON.stringify(p.p_data),p.p_expected_revision,p.p_request_id])).rows[0].saved);
    if(rpc==='patch_learning_records')return send((await db.query('select public.patch_learning_records($1::jsonb,$2,$3) saved',[JSON.stringify(p.p_changes),p.p_expected_revision,p.p_request_id])).rows[0].saved);
    if(rpc==='read_learning_changes')return send((await db.query('select public.read_learning_changes($1) saved',[p.p_base_revision])).rows[0].saved);
   }catch(e){return send({message:e.message},409);}
  }
  return send({},404);
 });
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 await page.goto(origin);await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent==='Saved to cloud');
 await page.locator('#modal').evaluate(el=>{if(el.open)el.close();});
 return page;
}

async function openNotes(page){
 const panel=page.locator('.note-private-media:visible'),open=page.locator('[data-action="open"]:visible').first(),nav=page.locator('[data-section="launchpad"]:visible').first();
 await panel.or(open).or(nav).first().waitFor();
 if(await open.isVisible())await open.click();
 if(!await panel.isVisible())await nav.click();
 await panel.waitFor();
 return page.locator('.note-private-media');
}
async function waitCloud(pred){for(let i=0;i<180;i++){if(pred((await cloud()).data))return;await new Promise(r=>setTimeout(r,125));}throw Error('cloud change not received');}
try{
 await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;");
 for(const f of ['202610140001_accounts.sql','202612210001_learning_incremental_sync.sql','202612210002_extend_private_entry_sync.sql','202612210003_extend_notebook_section_sync.sql'])await db.exec(await readFile(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
 await db.query('insert into auth.users values($1)',[uid]);await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);
 const original={version:1,events:[],tasks:[],notes:[{id:'note-test',title:'Private media test',idea:true}],habits:[],entries:{'idea:note-test:attachments':originalEmbedded},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[]}};
 await db.query('select public.save_notebook($1,0,$2,null)',[JSON.stringify(original),crypto.randomUUID()]);
 const desktop=await device({width:1366,height:900},'desktop');
 const panel=await openNotes(desktop);
 await panel.locator('summary').click();
 await desktop.locator('#note-drive-file').setInputFiles({name:'private.txt',mimeType:'text/plain',buffer:fixtureBytes});
 await panel.getByText('private.txt',{exact:true}).waitFor();
 await waitCloud(d=>Object.keys(d.entries).some(k=>k.startsWith('idea:note-test:drive-file:')));
 const data=(await cloud()).data,key=Object.keys(data.entries).find(k=>k.startsWith('idea:note-test:drive-file:')),ref=JSON.parse(data.entries[key]);
 assert.equal(ref.size,fixtureBytes.length);assert.ok(data.entries[key].length<500);assert.equal(data.entries['idea:note-test:attachments'],originalEmbedded);assert.equal(posts,1);
 const phone=await device({width:390,height:844},'phone');const phonePanel=await openNotes(phone);
 await phonePanel.getByText('private.txt',{exact:true}).waitFor();
 const dl=phone.waitForEvent('download');await phonePanel.getByRole('button',{name:'Download file'}).click();const result=await dl;assert.equal(result.suggestedFilename(),'private.txt');assert.equal(downloads,1);
 await phone.reload();await phone.waitForFunction(()=>document.querySelector('#save-status')?.textContent==='Saved to cloud');const reloaded=await openNotes(phone);await reloaded.getByText('private.txt',{exact:true}).waitFor();assert.equal(downloads,1);
 assert.equal(await phone.locator('.note-private-media').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
 await phone.context().setOffline(true);await reloaded.getByRole('button',{name:'Download file'}).click();
 await phone.waitForFunction(()=>document.body.innerText.includes('Offline. Your link is saved'));assert.equal(downloads,1);
 await phone.context().setOffline(false);
 if(!await panel.locator('details').evaluate(e=>e.open))await panel.locator('summary').click();
 await desktop.locator('#note-drive-file').setInputFiles({name:'private.txt',mimeType:'text/plain',buffer:fixtureBytes});
 await desktop.waitForFunction(()=>document.body.innerText.includes('Private Drive link saved on this device.'));assert.equal(posts,1);
 googleAccounts.set('other','google-B');const other=await device({width:834,height:1194},'other');const otherPanel=await openNotes(other);
 await otherPanel.getByRole('button',{name:'Download file'}).click();await other.waitForFunction(()=>document.body.innerText.includes('same Google account'));assert.equal(downloads,1);
 if(!await panel.locator('details').evaluate(e=>e.open))await panel.locator('summary').click();await desktop.locator('#note-drive-file').setInputFiles({name:'failed.txt',mimeType:'text/plain',buffer:fixtureBytes});
 await desktop.waitForFunction(()=>document.body.innerText.includes('Upload could not be confirmed'));assert.equal((await panel.getByText('failed.txt',{exact:true}).count()),0);
 await reloaded.getByRole('button',{name:'Remove link to private.txt'}).click();await phone.getByRole('button',{name:'Remove link',exact:true}).click();
 await waitCloud(d=>JSON.parse(d.entries[key]).deleted===true);
 assert.equal(files.size,1,'original file stays in Drive');assert.equal((await cloud()).data.entries['idea:note-test:attachments'],originalEmbedded);
 assert.deepEqual(errors,[]);
 console.log('Private 1 MiB file -> '+Buffer.byteLength(data.entries[key])+' byte reference; desktop upload, mobile download/reload/offline, duplicate reuse, iPad wrong-account block, failed upload, removal via real local database; original retained.');
}finally{await browser.close();await db.close();}

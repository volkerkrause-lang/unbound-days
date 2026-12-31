// Synthetic account, two browser contexts, real local Postgres migration.
// No request reaches a live backend, and no user's data is touched.
import {chromium} from 'playwright';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/').origin;
const uid='00000000-0000-4000-8000-000000000051';
const user={id:uid,email:'pilot@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const notebookKey='unbound-days-v1-account-'+uid;
const db=new PGlite();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const metrics=[],errors=[];
const cloud=async()=>(await db.query('select data,revision,last_request from public.notebooks')).rows[0];
async function device(viewport,name){
 const ctx=await browser.newContext({viewport,serviceWorkers:'block',hasTouch:viewport.width<1000});
 await ctx.addInitScript(s=>{const key='sb-msgitgnzgfrsaxgklohy-auth-token';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(s));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');},session);
 await ctx.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===origin)return route.continue();
  if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
  const send=(data,status=200)=>{metrics.push({name,endpoint:u.pathname,columns:u.searchParams.get('select'),inBytes:Buffer.byteLength(JSON.stringify(data)),outBytes:Buffer.byteLength(req.postData()||'')});return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});};
  if(u.pathname==='/auth/v1/user')return send(user);
  if(u.pathname==='/auth/v1/token')return send(session);
  if(u.pathname==='/rest/v1/profiles')return send({role:'user'});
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
async function openStudio(page){
 const open=page.locator('[data-action="open"]:visible').first();if(await open.count())await open.click();
 await page.locator('[data-section="goals"]:visible').first().click();
 await page.locator('#planner-catalogue').waitFor();
 await page.locator('[data-planner-category="learning"]:visible').first().click();
 await page.locator('[data-planner-choice="learning"]:visible').first().click();
 const sheet=page.locator('[data-learning-sheet]');await sheet.waitFor();
 await sheet.getByRole('button',{name:'My decks Find and organise your cards',exact:true}).click();
 await sheet.getByRole('button',{name:'Open deck',exact:true}).click();
 await sheet.getByText('Initial question',{exact:true}).waitFor();return sheet;
}
async function waitCloud(predicate){for(let i=0;i<160;i++){if(predicate((await cloud()).data))return;await new Promise(r=>setTimeout(r,125));}throw Error('cloud change not received');}
async function waitEntry(page,front){await page.waitForFunction(({key,front})=>Object.values(JSON.parse(localStorage.getItem(key)||'{}').entries||{}).some(v=>v?.sides?.[0]===front&&!v.deleted),{key:notebookKey,front});}
async function addCard(sheet,question){
 await sheet.getByRole('button',{name:'Add card',exact:true}).click();await sheet.getByLabel('Question',{exact:true}).fill(question);await sheet.getByLabel('Answer',{exact:true}).fill('Answer');
 await sheet.getByRole('button',{name:'Save card',exact:true}).click();await sheet.getByText(question,{exact:true}).waitFor();
}
try{
 await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;");
 for(const f of ['202610140001_accounts.sql','202612210001_learning_incremental_sync.sql','202612210002_extend_private_entry_sync.sql','202612210003_extend_notebook_section_sync.sql'])await db.exec(await readFile(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
 await db.query('insert into auth.users values($1)',[uid]);await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);
 const original={version:1,events:[],tasks:[{id:'pilot-task',title:'Synthetic task',date:'',done:false,listId:'local'}],notes:[],habits:[],entries:{unrelated:'x'.repeat(1_000_000),'learning:deck:deck':{id:'deck',title:'Pilot deck',created:1},'learning:card:initial':{id:'initial',deck:'deck',sides:['Initial question','Initial answer'],created:1}},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[]}};
 await db.query('select public.save_notebook($1,0,$2,null)',[JSON.stringify(original),crypto.randomUUID()]);
 const desktop=await device({width:1366,height:900},'desktop'),phone=await device({width:390,height:844},'phone');
 const large=await openStudio(desktop),small=await openStudio(phone);
 metrics.length=0;
 await addCard(large,'Desktop pilot card');await waitCloud(d=>Object.values(d.entries).some(v=>v?.sides?.[0]==='Desktop pilot card'));
 await phone.evaluate(()=>window.dispatchEvent(new Event('focus')));await waitEntry(phone,'Desktop pilot card');
 await small.getByText('Desktop pilot card',{exact:true}).waitFor();
 assert(metrics.some(m=>m.endpoint.endsWith('/patch_learning_records')&&m.name==='desktop'&&m.outBytes<2000));
 assert(metrics.some(m=>m.endpoint.endsWith('/read_learning_changes')&&m.name==='phone'&&m.inBytes<2000));
 await phone.context().setOffline(true);await addCard(small,'Offline mobile card');await waitEntry(phone,'Offline mobile card');
 await phone.context().setOffline(false);await phone.reload();
 const reopened=await openStudio(phone);await reopened.getByText('Offline mobile card',{exact:true}).waitFor();
 await phone.evaluate(()=>window.dispatchEvent(new Event('online')));await waitCloud(d=>Object.values(d.entries).some(v=>v?.sides?.[0]==='Offline mobile card'));
 await desktop.evaluate(()=>window.dispatchEvent(new Event('focus')));await waitEntry(desktop,'Offline mobile card');
 assert.equal((await cloud()).data.entries.unrelated,original.entries.unrelated);
 assert.deepEqual(errors,[]);
 // New contexts, actual DIY module: a small completion flag traverses
 // the shared incremental protocol, without downloading the unrelated notebook.
 const diyDesktop=await device({width:1366,height:900},'diyDesktop'),diyPhone=await device({width:390,height:844},'diyPhone');
 async function openDiy(p){
  const open=p.locator('[data-action="open"]:visible').first();if(await open.count())await open.click();
  await p.locator('[data-section="goals"]:visible').first().click();
  await p.locator('#planner-catalogue').waitFor();
  await p.locator('[data-planner-category="home"]:visible').first().click();
  await p.locator('#planner-catalogue [data-planner-choice=diy]').click();
  await p.locator('.diy-index-chapter[data-diy-open=measure]').click();
  return p.locator('.diy-workshop');
 }
 const dbook=await openDiy(diyDesktop),pbook=await openDiy(diyPhone);
 metrics.length=0;
 const mark='diy-workshop:measure:read';
 await dbook.locator('[data-diy-mark=read]').click();
 await dbook.locator('[data-diy-mark=read][aria-pressed=true]').waitFor();
 await waitCloud(d=>d.entries[mark]==='yes');
 await diyPhone.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await diyPhone.waitForFunction(({key,mark})=>JSON.parse(localStorage.getItem(key)||'{}')?.entries?.[mark]==='yes',{key:notebookKey,mark});
 await pbook.locator('[data-diy-mark=read][aria-pressed=true]').waitFor();
 assert(metrics.some(m=>m.endpoint.endsWith('/patch_learning_records')&&m.name==='diyDesktop'&&m.outBytes<1000));
 assert(metrics.some(m=>m.endpoint.endsWith('/read_learning_changes')&&m.name==='diyPhone'&&m.inBytes<1000));
 assert(!metrics.some(m=>m.columns==='data,revision'&&['diyPhone','diyDesktop'].includes(m.name)));
 assert.equal((await cloud()).data.entries.unrelated,original.entries.unrelated);
 assert.deepEqual(errors,[]);
 // Reopening the real browser with an acknowledged base must not fetch
 // the unchanged megabyte again. The old unsealed startup is still tested
 // by each new context above.
 const sealed=await diyPhone.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{}')._cloud?.baseSeal,notebookKey);
 assert.match(sealed,/^v1:[a-f0-9]{64}$/);
 metrics.length=0;await diyPhone.reload();
 await diyPhone.waitForFunction(()=>document.querySelector('#save-status')?.textContent==='Saved to cloud');
 assert(metrics.some(m=>m.name==='diyPhone'&&m.columns==='revision'));
 assert(!metrics.some(m=>m.name==='diyPhone'&&m.columns==='data,revision'));
 assert.equal(await diyPhone.evaluate(({key,mark})=>JSON.parse(localStorage.getItem(key)||'{}').entries[mark],{key:notebookKey,mark}),'yes');
 console.log('Actual cold browser reload reused acknowledged base; no whole notebook downloaded.');
 // Task completion follows the same existing UI, local save and account sync.
 // No Google accounts are contacted by this synthetic fixture.
 async function openTask(p){
  const open=p.locator('[data-action="open"]:visible').first();if(await open.count())await open.click();
  await p.locator('.section-tabs [data-section=tasks]:visible').first().click();
  return p.locator('[data-task-done="pilot-task"]');
 }
 const desktopDone=await openTask(diyDesktop),phoneDone=await openTask(diyPhone);
 metrics.length=0;await desktopDone.click();
 await waitCloud(d=>d.tasks.find(t=>t.id==='pilot-task')?.done===true);
 await diyPhone.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await diyPhone.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'{}').tasks?.find(t=>t.id==='pilot-task')?.done===true,notebookKey);
 await phoneDone.and(diyPhone.locator('[aria-pressed=true]')).waitFor();
 assert(metrics.some(m=>m.name==='diyDesktop'&&m.endpoint.endsWith('/patch_learning_records')&&m.outBytes<2000));
 assert(metrics.some(m=>m.name==='diyPhone'&&m.endpoint.endsWith('/read_learning_changes')&&m.inBytes<2000));
 assert(!metrics.some(m=>['diyDesktop','diyPhone'].includes(m.name)&&m.columns==='data,revision'));
 console.log('Actual task completion sync used a small changed-section patch without a full notebook transfer.');

 console.log('Actual DIY Workshop: progress synced desktop to mobile, no full snapshot read or write.');
 console.log('Actual Flashcard Studio: incremental edit from desktop to phone, offline mobile reload/reconnection back to desktop, and unchanged 1 MB record preserved.');
 console.log(JSON.stringify(metrics.filter(m=>/patch_learning_records|read_learning_changes/.test(m.endpoint)),null,2));
}finally{await browser.close();await db.close();}

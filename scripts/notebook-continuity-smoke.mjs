// Run against a local build. Three isolated browser profiles share only the
// test database. Auth and the REST transport are simulated; the notebook
// table, row policies and save_notebook function use the actual migration.
import {chromium} from 'playwright';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const origin='http://127.0.0.1:4173';
const user={id:'00000000-0000-4000-8000-000000000042',email:'continuity@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const session={access_token:'synthetic.access.token',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const key='budget:qa:data';
const budget={version:1,active:'2026-11',months:{'2026-11':{name:'QA',categories:[{id:'bills',name:'Bills',kind:'expense',items:[{id:'bill',name:'Example payment',planned:3000,fixed:true,frequency:'Monthly'},{id:'delete-me',name:'Disposable example',planned:40,frequency:'One-off'}]}]}},goals:[],debts:[]};
const db=new PGlite();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
async function cloud(){return (await db.query('select data,revision from public.notebooks')).rows[0];}
async function waitFor(predicate,message){for(let i=0;i<120;i++){if(await predicate())return;await new Promise(resolve=>setTimeout(resolve,150));}throw Error(message);}
const errors=[];
async function device(width,height){
 const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
 await ctx.addInitScript(session=>{
  localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session));
 },session);
 await ctx.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin===origin)return route.continue();
  if(url.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
  const send=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  if(url.pathname==='/auth/v1/user')return send(user);
  if(url.pathname==='/rest/v1/notebooks'){
   const {data,revision}=await cloud();return send(url.searchParams.get('select')==='revision'?[{revision}]:[{data,revision}]);
  }
  if(url.pathname==='/rest/v1/rpc/save_notebook'){
   const p=req.postDataJSON();
   try{return send((await db.query('select public.save_notebook($1::jsonb,$2,$3,null) as saved',[JSON.stringify(p.p_data),p.p_expected_revision,p.p_request_id])).rows[0].saved);}
   catch(e){return send({message:e.message},409);}
  }
  return send({},404);
 });
 const page=await ctx.newPage();
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(origin);
 await page.waitForFunction(()=>document.querySelector('#account-open')?.textContent==='My Account'&&!document.querySelector('.app-bar')?.inert);
 await page.locator('#modal').evaluate(el=>{if(el.open)el.close();});
 return page;
}
async function openBudget(page){
 const open=page.locator('[data-action="open"]:visible').first();
 if(await open.count())await open.click();
 const pinned=page.locator('[data-planner-open="qa"]:visible').first();
 if(!await pinned.count()){
  await page.locator('[data-section="goals"]:visible').first().click();
  await page.locator('[data-planner-choice="forms"]:visible').first().click();
 }
 await pinned.click();await page.locator('[data-budget-save-state]').waitFor();
}
async function resume(page){
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
}
const amount='[data-budget-field="planned"][data-budget-item="bill"]';
try{
 await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;");
 await db.exec(await readFile(new URL('../supabase/migrations/202610140001_accounts.sql',import.meta.url),'utf8'));
 await db.query('insert into auth.users values($1)',[user.id]);
 await db.exec("set role authenticated");
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user.id]);
 const legacy={version:1,events:[],tasks:[],notes:[],habits:[],entries:{'form:qa:type':'household-budget','form:qa:title':'QA budget','form:qa:pinned':'yes',[key]:budget},ink:{},trash:[],bookmarks:[],settings:{favorites:[],cover:0,ink:'#313a41'}};
 await db.query('select public.save_notebook($1,0,$2,null)',[JSON.stringify(legacy),crypto.randomUUID()]);
 const desktop=await device(1440,900);await openBudget(desktop);
 await desktop.locator(amount).fill('45.67');
 await waitFor(async()=>{const b=(await cloud()).data.entries[key];return typeof b==='string'&&JSON.parse(b).months['2026-11'].categories[0].items[0].planned===4567;},'Focused desktop edit did not reach SQL');
 const ipad=await device(820,1180);await openBudget(ipad);assert.equal(await ipad.locator(amount).inputValue(),'45.67');
 await ipad.locator(amount).fill('48.50');
 await ipad.locator('[data-budget-action="remove"][data-budget-item="delete-me"]').click();
 await waitFor(async()=>!JSON.parse((await cloud()).data.entries[key]).months['2026-11'].categories[0].items.some(x=>x.id==='delete-me'),'iPad deletion did not reach SQL');
 await desktop.locator(amount).blur();await resume(desktop);
 await desktop.locator('[data-budget-row="delete-me"]').waitFor({state:'detached'});
 const mobile=await device(390,844);await openBudget(mobile);
 assert.equal(await mobile.locator('[data-budget-row="delete-me"]').count(),0);
 await mobile.reload();await openBudget(mobile);
 assert.equal(await mobile.locator(amount).inputValue(),'48.50');assert.equal(await mobile.locator('[data-budget-row="delete-me"]').count(),0);
 await ipad.setViewportSize({width:1180,height:820});await ipad.reload();await openBudget(ipad);assert.equal(await ipad.locator('[data-budget-row="delete-me"]').count(),0);
 await desktop.reload();await openBudget(desktop);assert.equal(await desktop.locator(amount).inputValue(),'48.50');
 // Persist writing on a disconnected device, then recover it after restart.
 await mobile.locator('[data-section="calendar"]:visible').first().click();
 const priority=mobile.locator('input[data-entry$=":priority:1"]:visible').first();
 await priority.waitFor();
 const priorityKey=await priority.getAttribute('data-entry');
 await mobile.context().setOffline(true);
 await priority.fill('Offline mobile writing');
 const localKey='unbound-days-v1-account-'+user.id;
 await mobile.waitForFunction(([k,p])=>JSON.parse(localStorage.getItem(k)).entries[p]==='Offline mobile writing',[localKey,priorityKey]);
 assert.notEqual((await cloud()).data.entries[priorityKey],'Offline mobile writing');
 const mobileContext=mobile.context();await mobile.close();
 const reopened=await mobileContext.newPage();
 await reopened.context().setOffline(false);await reopened.goto(origin);
 await waitFor(async()=>(await cloud()).data.entries[priorityKey]==='Offline mobile writing','Mobile draft lost after restart');
 await desktop.locator('[data-section="calendar"]:visible').first().click();
 await resume(desktop);
 await desktop.waitForFunction(k=>document.querySelector('input[data-entry="'+k+'"]')?.value==='Offline mobile writing',priorityKey);
 assert.deepEqual(errors,[]);console.log('Offline mobile writing survived restart and appeared in the desktop day view.');
 console.log('Desktop edit, iPad cloud download and deletion, live refresh and three independent reloads passed.');
}finally{await browser.close();await db.close();}

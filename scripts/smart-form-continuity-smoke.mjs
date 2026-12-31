// Checks the published UI with isolated synthetic sessions and the actual SQL migration.
// Supabase Auth and HTTPS are intercepted; no connection to a hosted database is made.
import {chromium} from 'playwright';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173').origin;
const user={id:'00000000-0000-4000-8000-000000000042',email:'continuity@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const db=new PGlite();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
async function cloud(){return (await db.query('select data,revision from public.notebooks')).rows[0];}
async function waitFor(predicate,message){for(let i=0;i<120;i++){if(await predicate())return;await new Promise(resolve=>setTimeout(resolve,150));}throw Error(message);}
let holdWrites=false,writeEntered=false,releaseWrite;
const errors=[];
async function device(width,height,{canHold=false}={}){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
 await ctx.addInitScript(session=>{
  const key='sb-msgitgnzgfrsaxgklohy-auth-token';
  if(sessionStorage.getItem('continuity-signed-out')!=='yes'&&!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(session));
 },session);
 await ctx.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin===origin)return route.continue();
  if(url.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
  const send=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  if(url.pathname==='/auth/v1/user')return send(user);
  if(url.pathname==='/auth/v1/logout')return send({});
  if(url.pathname==='/auth/v1/token')return send(session);
  if(url.pathname==='/rest/v1/notebooks'){
   const {data,revision}=await cloud();return send(url.searchParams.get('select')==='revision'?[{revision}]:[{data,revision}]);
  }
  if(url.pathname==='/rest/v1/rpc/save_notebook'){
   const p=req.postDataJSON();
   if(canHold&&holdWrites){writeEntered=true;await new Promise(resolve=>{releaseWrite=resolve;});}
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
const draft='form:sample:custom:amount:value',definition='form:sample:custom-definition';
const canvas='[data-custom-page]',tab='.section-tabs [data-nav-tab-id="form:sample"]';
const amount=page=>page.locator(`${canvas} [data-custom-component="amount"] input[data-custom-number]`);
const localKey='unbound-days-v1-account-'+user.id;
const modal=page=>page.locator('#modal');
const resume=page=>page.evaluate(()=>window.dispatchEvent(new Event('focus')));
const endEditing=page=>page.evaluate(()=>document.activeElement?.blur());
const dbValue=async key=>(await cloud()).data.entries[key];
async function openForm(page,{fromTab=false}={}){
 const cover=page.locator('[data-action="open"]:visible').first();
 const goals=page.locator('.section-tabs [data-section="goals"]:visible').first();
 await cover.or(goals).first().waitFor();if(await cover.count())await cover.click();
 if(fromTab)await page.locator(tab).click();
 else {
  await goals.click();await page.locator('[data-planner-choice="custom"]').click();
  await page.locator('[data-planner-open="sample"]').first().click();
 }
 await page.locator(canvas).waitFor();
}
try{
 await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;");
 await db.exec(await readFile(new URL('../supabase/migrations/202610140001_accounts.sql',import.meta.url),'utf8'));
 const otherId='00000000-0000-4000-8000-000000000043';
 await db.query('insert into auth.users values($1),($2)',[user.id,otherId]);
 await db.exec('set role authenticated');
 const as=who=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[who]);
 await as(user.id);
 const sample={version:1,title:'Acceptance sample',presentation:'form',components:[{id:'amount',type:'number',title:'Amount'},{id:'note',type:'note',title:'Context'}]};
 const notebook={version:1,events:[],tasks:[],notes:[],habits:[],entries:{'form:sample:type':'custom','form:sample:title':sample.title,[definition]:JSON.stringify(sample),[draft]:'7','form:sample:custom:note:value':'Retain original note'},ink:{},trash:[],bookmarks:[],settings:{favorites:[],cover:0,ink:'#313a41'}};
 await db.query('select public.save_notebook($1,0,$2,null)',[JSON.stringify(notebook),crypto.randomUUID()]);
 await as(otherId);
 assert.equal((await db.query('select count(*)::integer as n from public.notebooks')).rows[0].n,0,'a second account sees no notebook');
 await as(user.id);

 const desktop=await device(1440,900,{canHold:true});await openForm(desktop);
 await desktop.getByRole('button',{name:'Pin as notebook tab',exact:true}).click();
 await waitFor(async()=>(await cloud()).data.settings.customTabs?.some(row=>row.formKey==='sample'),'Pin did not reach SQL');
 holdWrites=true;
 try{
  await amount(desktop).fill('23.50');
  await waitFor(()=>writeEntered,'Client did not attempt the notebook save');
  assert.equal(await dbValue(draft),'7','held cloud save has not yet landed');
  await desktop.waitForFunction(([key,entry])=>JSON.parse(localStorage.getItem(key)).entries[entry]==='23.50',[localKey,draft]);
 }finally{holdWrites=false;releaseWrite?.();}
 await endEditing(desktop);
 await waitFor(async()=>await dbValue(draft)==='23.50','Desktop answer did not reach SQL');
 console.log('Desktop: local answer retained while the SQL save was held, then confirmed by SQL.');

 const ipad=await device(820,1180);await openForm(ipad,{fromTab:true});
 assert.equal(await amount(ipad).inputValue(),'23.50');
 let mobile=await device(390,844);await openForm(mobile,{fromTab:true});
 assert.equal(await amount(mobile).inputValue(),'23.50');

 // Same-field edits from the prior revision must not silently overwrite each other.
 await desktop.context().setOffline(true);
 await amount(desktop).fill('29');
 await endEditing(desktop);
 await amount(ipad).fill('32');
 await endEditing(ipad);
 await waitFor(async()=>await dbValue(draft)==='32','iPad answer did not reach SQL');
 await desktop.context().setOffline(false);await resume(desktop);
 await desktop.locator('#account-open').click();
 await desktop.locator('#account-conflicts').waitFor();
 assert.equal(await dbValue(draft),'32','stale edit did not overwrite the server answer');
 await desktop.locator('#account-conflicts').click();
 const review=desktop.locator('#account-review fieldset').filter({hasText:draft});
 assert.equal(await review.count(),1);
 assert.match(await review.textContent(),/29/);assert.match(await review.textContent(),/32/);
 await review.locator('input[value="remote"]').check();
 await desktop.locator('#account-review').getByRole('button',{name:'Apply choices'}).click();
 await desktop.waitForFunction(()=>document.querySelector('[data-custom-component="amount"] input[data-custom-number]')?.value==='32');
 console.log('Concurrent same-field edits were held for review without overwriting the confirmed answer.');

 const noteKey='form:sample:custom:note:value',phoneContext=mobile.context();
 await phoneContext.setOffline(true);
 await mobile.getByRole('textbox',{name:'Context',exact:true}).fill('Offline form note');
 await mobile.waitForFunction(([key,entry])=>JSON.parse(localStorage.getItem(key)).entries[entry]==='Offline form note',[localKey,noteKey]);
 assert.equal(await dbValue(noteKey),'Retain original note');
 await mobile.close();await phoneContext.setOffline(false);
 mobile=await phoneContext.newPage();mobile.on('pageerror',error=>errors.push(error.message));
 await mobile.goto(origin);
 await waitFor(async()=>await dbValue(noteKey)==='Offline form note','Offline form note was not recovered from storage after reopening');
 console.log('An offline Smart Form note survived closing the tab and reached SQL after reconnecting.');

 // Put the note first using the editor, then clear the layout intentionally.
 await ipad.getByRole('button',{name:'Design',exact:true}).click();
 await ipad.getByRole('button',{name:'Move Context up',exact:true}).click();
 await waitFor(async()=>JSON.parse(await dbValue(definition)).components[0].id==='note','Component order did not reach SQL');
 await ipad.getByRole('button',{name:'Remove Context',exact:true}).click();
 await waitFor(async()=>!JSON.parse(await dbValue(definition)).components.some(c=>c.id==='note'),'Removal did not reach SQL');
 await ipad.getByRole('button',{name:'Remove Amount',exact:true}).click();
 await waitFor(async()=>JSON.parse(await dbValue(definition)).components.length===0,'Intentional empty layout did not reach SQL');
 await ipad.getByRole('button',{name:'Use',exact:true}).click();
 await waitFor(async()=>await dbValue('form:sample:layout-edit')==='no','Use mode did not reach SQL');
 assert.equal(await dbValue(noteKey),'Offline form note','the removed block did not erase its data');
 for(const page of [mobile,desktop,ipad]){
  await page.reload();await openForm(page,{fromTab:true});
  assert.equal(await page.locator(`${canvas} [data-custom-component]`).count(),0);
  assert.equal(await page.getByText('This page is empty.').isVisible(),true);
  assert.equal(await page.locator(tab).count(),1);
 }
 await ipad.setViewportSize({width:1180,height:820});await ipad.reload();await openForm(ipad,{fromTab:true});
 assert.equal(await ipad.locator(`${canvas} [data-custom-component]`).count(),0);
 assert.deepEqual(errors,[]);
 console.log('Desktop, iPad and phone: confirmed layout order/removal, empty layout after reload and shared tab preserved.');
}finally{releaseWrite?.();await browser.close();await db.close();}

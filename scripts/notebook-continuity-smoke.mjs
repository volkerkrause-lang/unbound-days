// Run against a local build or set UNBOUND_TEST_URL to verify a deployment.
// Three isolated browser profiles share only the
// test database. Auth and the REST transport are simulated; the notebook
// table, row policies and save_notebook function use the actual migration.
import {chromium} from 'playwright';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173').origin;
const user={id:'00000000-0000-4000-8000-000000000042',email:'continuity@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const key='budget:qa:data';
const budget={version:1,active:'2026-11',months:{'2026-11':{name:'QA',categories:[{id:'bills',name:'Bills',kind:'expense',items:[{id:'bill',name:'Example payment',planned:3000,fixed:true,frequency:'Monthly'},{id:'delete-me',name:'Disposable example',planned:40,frequency:'One-off'}]}]}},goals:[],debts:[]};
const db=new PGlite();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
async function cloud(){return (await db.query('select data,revision,last_request from public.notebooks')).rows[0];}
async function savedBudget(){const raw=(await cloud()).data.entries[key];return typeof raw==='string'?JSON.parse(raw):raw;}
async function waitFor(predicate,message){for(let i=0;i<120;i++){if(await predicate())return;await new Promise(resolve=>setTimeout(resolve,150));}throw Error(message);}
// Playwright route.fulfill can answer an intercepted REST request even
// when the emulated network is offline. Explicitly honour the simulated
// transport state for requests initiated after disconnection.
const offlineContexts=new WeakSet();
async function setDeviceOffline(context,offline){if(offline)offlineContexts.add(context);else offlineContexts.delete(context);await context.setOffline(offline);}
const errors=[];let receiptReads=0,deltaWrites=0,deltaReads=0,budgetWrites=0;
async function device(width,height,beforeNotebookRead){
 const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
 await ctx.addInitScript(session=>{
  const key='sb-msgitgnzgfrsaxgklohy-auth-token';
  if(sessionStorage.getItem('continuity-signed-out')!=='yes'&&!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(session));
 },session);
 await ctx.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin===origin)return route.continue();
  if(url.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
  if(offlineContexts.has(ctx))return route.abort('internetdisconnected');
  const send=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  if(url.pathname==='/auth/v1/user')return send(user);
  if(url.pathname==='/auth/v1/logout')return send({});
  if(url.pathname==='/auth/v1/token')return send(session);
  if(url.pathname==='/rest/v1/notebooks'){
   await beforeNotebookRead?.();
   const {data,revision,last_request}=await cloud(),columns=url.searchParams.get('select');
   if(columns==='revision,last_request'){receiptReads++;return send([{revision,last_request}]);}
   return send(columns==='revision'?[{revision}]:[{data,revision}]);
  }
  if(url.pathname.startsWith('/rest/v1/rpc/')){
   const p=req.postDataJSON(),rpc=url.pathname.split('/').at(-1);
   try{
    if(rpc==='save_notebook'){
     const before=(await cloud()).data.entries[key];
     const result=(await db.query('select public.save_notebook($1::jsonb,$2,$3,null) as saved',[JSON.stringify(p.p_data),p.p_expected_revision,p.p_request_id])).rows[0].saved;
     if(JSON.stringify(p.p_data.entries[key])!==JSON.stringify(before))budgetWrites++;
     return send(result);
    }
    if(rpc==='patch_learning_records'){
     const result=(await db.query('select public.patch_learning_records($1::jsonb,$2,$3) as saved',[JSON.stringify(p.p_changes),p.p_expected_revision,p.p_request_id])).rows[0].saved;
     deltaWrites++;return send(result);
    }
    if(rpc==='read_learning_changes'){
     const result=(await db.query('select public.read_learning_changes($1) as saved',[p.p_base_revision])).rows[0].saved;
     deltaReads++;return send(result);
    }
   }catch(e){return send({code:e.code,message:e.message},409);}
   // Match PostgREST for unsupported functions, not an ambiguous empty 404.
   return send({code:'PGRST202',message:'Function not found in the schema cache'},404);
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
 const pinned=page.locator('.section-tabs [data-planner-open="qa"]:visible').first();
 if(await pinned.count())await pinned.click();
 else {
  await page.locator('[data-section="goals"]:visible').first().click();
  await page.locator('#planner-catalogue').waitFor();
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'{}').entries?.['form:qa:type']==='household-budget','unbound-days-v1-account-'+user.id);
  // The unified library has a direct Budget Planner launcher. Open the
  // populated existing budget even if newer custom forms fill the shelf.
  await page.locator('[data-library-open="household-budget"]').click();
 }
 await page.getByLabel('Budget month',{exact:true}).waitFor();
}
async function resume(page){
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
}
const amount='[data-budget-field="planned"][data-budget-item="bill"]';
try{
 await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;");
 for(const f of ['202610140001_accounts.sql','202612210001_learning_incremental_sync.sql','202612210002_extend_private_entry_sync.sql','202612210003_extend_notebook_section_sync.sql'])await db.exec(await readFile(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
 await db.query('insert into auth.users values($1)',[user.id]);
 await db.exec("set role authenticated");
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user.id]);
 const extraTabs=Object.fromEntries(Array.from({length:6},(_,i)=>[
  [`form:spare-${i}:type`,'custom'],[`form:spare-${i}:title`,`Example page ${i+1}`],[`form:spare-${i}:pinned`,'yes']
 ]).flat());
 const legacy={version:1,events:[],tasks:[],notes:[],habits:[],entries:{...extraTabs,'form:qa:type':'household-budget','form:qa:title':'QA budget','form:qa:pinned':'no',[key]:budget},ink:{},trash:[],bookmarks:[],settings:{favorites:[],cover:0,ink:'#313a41'}};
 await db.query('select public.save_notebook($1,0,$2,null)',[JSON.stringify(legacy),crypto.randomUUID()]);
 const desktop=await device(1440,900);await openBudget(desktop);console.log('Budget opened on desktop');
 const manageBudget=desktop.getByText('Manage budget',{exact:true});
 await manageBudget.click();
 await desktop.locator('[data-budget-save-state]').filter({hasText:/^Saved to cloud$/}).waitFor();
 await manageBudget.click();console.log('Initial cloud status verified');
 const budgetTab='.section-tabs [data-nav-tab-id="form:qa"]',tabManager='[data-action="manage-tabs"]:visible';
 assert.equal(await desktop.locator(budgetTab).count(),0);
 const pin=desktop.locator('.tab-pin-action[data-planner-pin="qa"]');
 assert.equal(await pin.getAttribute('aria-pressed'),'false');
 await pin.click();
 assert.equal(await pin.getAttribute('aria-pressed'),'true');
 await desktop.locator(budgetTab).waitFor();
 await waitFor(async()=>(await cloud()).data.settings.customTabs?.filter(t=>t.formKey==='qa').length===1,'Pin was not confirmed in SQL');
 const pinnedState=(await cloud()).data;
 assert.equal(Object.keys(pinnedState.entries).filter(k=>pinnedState.entries[k]==='household-budget'&&k.endsWith(':type')).length,1,'pinning did not create another Budget Planner');
 await desktop.locator(tabManager).click();
 const budgetSettings=desktop.locator('[data-nav-manager-id="form:qa"]');
 await budgetSettings.locator('[data-nt-options]').click();
 await budgetSettings.getByLabel('Name',{exact:true}).fill('Household money');
 await budgetSettings.getByLabel('Icon',{exact:true}).selectOption('budget');
 await budgetSettings.getByLabel('Colour',{exact:true}).selectOption('plum');
 await budgetSettings.locator('[data-nt-options]').click();
 const budgetGrip=budgetSettings.locator('[data-nav-manager-drag]');
 await budgetGrip.scrollIntoViewIfNeeded();
 const gripBox=await budgetGrip.boundingBox(),previousRow=await desktop.locator('[data-nav-manager-id="launchpad"]').boundingBox();
 await desktop.mouse.move(gripBox.x+gripBox.width/2,gripBox.y+gripBox.height/2);
 await desktop.mouse.down();
 await desktop.mouse.move(previousRow.x+previousRow.width/2,previousRow.y+previousRow.height/4,{steps:8});
 assert.equal(await desktop.locator('[data-nav-manager-id="launchpad"]').getAttribute('data-nav-drop'),'before');
 await desktop.mouse.up();

 const legacySettings=desktop.locator('[data-nav-manager-id="form:spare-0"]');
 await legacySettings.locator('[data-nt-options]').click();
 await legacySettings.getByLabel('Icon',{exact:true}).selectOption('note');
 await waitFor(async()=>{
  const {settings}=(await cloud()).data,tab=settings.customTabs?.find(t=>t.formKey==='qa');
  return tab?.label==='Household money'&&tab.icon==='budget'&&tab.tone==='plum'&&settings.customTabs?.find(t=>t.formKey==='spare-0')?.icon==='note'&&settings.navigationOrder.indexOf('form:qa')+1===settings.navigationOrder.indexOf('launchpad');
 },'Tab styling and order did not reach SQL');
 const savedTabOrder=(await cloud()).data.settings.navigationOrder;console.log('Tab order and styling saved');
 assert.equal(await desktop.locator(budgetTab).getAttribute('data-tab-tone'),'plum');
 assert.equal(await desktop.locator(budgetTab).locator('.pinned-tab-icon').textContent(),'£');
 await desktop.locator('#modal [data-action="close-modal"]').first().click();

 await desktop.locator('[data-budget-action="add-item"][data-budget-category="bills"]').click();
 const createdName=desktop.locator('[data-budget-item-name]').last(),createdId=await createdName.getAttribute('data-budget-item-name');
 await createdName.fill('Created sync check');
 const createdAmount=desktop.locator(`[data-budget-field="planned"][data-budget-item="${createdId}"]`);
 await createdAmount.fill('12.34');
 await waitFor(async()=>{
  const saved=(await savedBudget());
  return saved.months['2026-11'].categories[0].items.some(item=>item.id===createdId&&item.name==='Created sync check'&&item.planned===1234);
 },'Created budget entry was not confirmed in SQL');console.log('New budget entry confirmed in SQL');
 await desktop.locator(`[data-budget-entry="${createdId}"] .budget-entry-toggle`).click();
 await desktop.getByRole('button',{name:'Move entry up',exact:true}).and(desktop.locator(`[data-budget-item="${createdId}"]`)).click();
 await waitFor(async()=>(await savedBudget()).months['2026-11'].categories[0].items.map(x=>x.id).join(',')===`bill,${createdId},delete-me`,'Reordered entry did not reach SQL');
 await desktop.locator('[data-budget-active-month]').fill('2026-12');
 await desktop.locator('[data-budget-active-month]').dispatchEvent('change');
 await waitFor(async()=>(await savedBudget()).active==='2026-12','Month switch was not saved');
 const december=(await savedBudget()).months['2026-12'];
 assert.deepEqual(december.categories.flatMap(category=>category.items.map(item=>item.name)),['Example payment'],'a new month carries only applicable recurring entries');
 await desktop.locator('[data-budget-active-month]').fill('2026-11');
 await desktop.locator('[data-budget-active-month]').dispatchEvent('change');
 await waitFor(async()=>(await savedBudget()).active==='2026-11','Returning to the previous month was not saved');
 assert.equal(await createdAmount.inputValue(),'12.34','the previous month retained its saved entry');
 await desktop.locator(amount).fill('45.67');
 await waitFor(async()=>{const b=(await cloud()).data.entries[key];return typeof b==='string'&&JSON.parse(b).months['2026-11'].categories[0].items[0].planned===4567;},'Focused desktop edit did not reach SQL');
 console.log('Desktop budget amount and different month saved');
 let pauseBudgetRead=false,releaseRead,readStarted;
 const heldRead=new Promise(resolve=>releaseRead=resolve),waitingRead=new Promise(resolve=>readStarted=resolve);
 const ipad=await device(820,1180,()=>{
  if(pauseBudgetRead){pauseBudgetRead=false;readStarted();return heldRead;}
 });
 const savedOnIpad=()=>ipad.waitForFunction(()=>document.querySelector('#save-status')?.textContent==='Saved to cloud');
 await savedOnIpad();pauseBudgetRead=true;console.log('iPad initial sync confirmed');
 await openBudget(ipad);await Promise.race([waitingRead,new Promise((_,reject)=>{const timer=setTimeout(()=>reject(Error('Opening an existing budget did not start a cloud check')),12000);timer.unref();})]);
 assert.equal(await ipad.locator(amount).inputValue(),'45.67');
 await setDeviceOffline(desktop.context(),true);
 await ipad.locator('[data-budget-entry="delete-me"] .budget-entry-toggle').click();
 await ipad.locator(amount).fill('48.50');
 const remove=ipad.locator('[data-budget-action="remove"][data-budget-item="delete-me"]');
 await remove.scrollIntoViewIfNeeded();
 const originalRemove=await remove.elementHandle(),editedAmount=await ipad.locator(amount).elementHandle();
 // Loading an already shown budget starts a cloud check. Hold it until the
 // user starts editing; a completed unchanged refresh must not repaint it.
 releaseRead();await savedOnIpad();
 await ipad.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await editedAmount.evaluate(el=>el.isConnected&&el===document.activeElement),true,'Finishing the open-budget check preserves the active editor');
 assert.equal(await originalRemove.evaluate(el=>el.isConnected),true,'Finishing the open-budget check preserves the original delete target');
 const box=await remove.boundingBox();
 assert.ok(box,'The existing budget delete button is visible');
 assert.equal(await ipad.locator(amount).evaluate(el=>el===document.activeElement),true,'The amount has not blurred yet');
 await ipad.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await ipad.mouse.down();
 // Number inputs differ in when automation commits change. Exercise a
 // late commit explicitly before pointer-up, as it can happen on blur.
 await editedAmount.evaluate(el=>{if(el.isConnected)el.dispatchEvent(new Event('change',{bubbles:true}));});
 await editedAmount.dispose();
 assert.equal(await originalRemove.evaluate(el=>el.isConnected),true,'Leaving the amount input must not replace the button while it is pressed');
 await ipad.mouse.up();await originalRemove.dispose();
 assert.equal(await ipad.locator('[data-budget-row="delete-me"]').count(),0,'The first click deletes the local row');
 await waitFor(async()=>{
  const items=(await savedBudget()).months['2026-11'].categories[0].items;
  return !items.some(x=>x.id==='delete-me')&&items.find(x=>x.id==='bill')?.planned===4850;
 },'iPad edit and deletion did not both reach SQL');
 console.log('iPad deletion and amount confirmed in SQL');
 const beforeStaleResume=(await cloud()).revision;
 await setDeviceOffline(desktop.context(),false);await desktop.locator(amount).blur();await resume(desktop);
 await desktop.locator('[data-budget-row="delete-me"]').waitFor({state:'detached'});
 await desktop.waitForFunction(()=>document.querySelector('[data-budget-field="planned"][data-budget-item="bill"]')?.value==='48.50');
 assert.equal((await cloud()).revision,beforeStaleResume,'a stale offline view did not write an obsolete revision');
 await desktop.locator(tabManager).click();
 await desktop.locator('[data-nav-manager-id="form:qa"] [data-nt-options]').click();
 await desktop.locator('[data-nav-hide="qa"]').click();
 await desktop.locator(budgetTab).waitFor({state:'detached'});
 await waitFor(async()=>(await cloud()).data.settings.customTabs?.find(t=>t.formKey==='qa')?.hidden===true,'Hidden tab did not reach SQL');
 assert.deepEqual((await cloud()).data.settings.navigationOrder,savedTabOrder);
 const mobile=await device(390,844);await openBudget(mobile);console.log('Mobile budget opened');
 assert.equal(await mobile.locator(budgetTab).count(),0,'hidden tab stays hidden on another device');
 await mobile.waitForFunction(()=>{
  const nav=document.querySelector('.section-tabs'),target=nav?.querySelector('[data-action="manage-tabs"]');
  if(!nav?.isConnected||!target?.isConnected||nav.clientWidth===0)return false;
  nav.scrollLeft=0;
  const box=target.getBoundingClientRect(),frame=nav.getBoundingClientRect();
  return nav.scrollWidth>nav.clientWidth&&target===nav.lastElementChild&&getComputedStyle(target).position!=='sticky'&&box.width>=44&&box.left>=frame.right-1;
 });
 // The management icon lives at the end of the actual scrollable strip,
 // rather than floating over the user's notebook tabs.
 await mobile.locator(tabManager).scrollIntoViewIfNeeded();
 await mobile.locator(tabManager).click();
 await mobile.locator('[data-nav-manager-id="form:qa"] [data-nt-options]').click();
 await mobile.getByRole('button',{name:'Restore tab',exact:true}).click();
 await mobile.locator(budgetTab).waitFor();
 assert.equal(await mobile.locator(budgetTab).getAttribute('data-tab-tone'),'plum');
 assert.equal(await mobile.locator(budgetTab).locator('.pinned-tab-title').textContent(),'Household money');
 assert.equal(await mobile.locator(budgetTab).locator('.pinned-tab-icon').textContent(),'£');

 await waitFor(async()=>(await cloud()).data.settings.customTabs?.find(t=>t.formKey==='qa')?.hidden!==true,'Restored tab did not reach SQL');
 assert.deepEqual((await cloud()).data.settings.navigationOrder,savedTabOrder);
 await mobile.locator('#modal [data-action="close-modal"]').first().click();

 assert.equal(await mobile.locator('[data-budget-row="delete-me"]').count(),0);
 await mobile.reload();await openBudget(mobile);
 assert.equal(await mobile.locator(amount).inputValue(),'48.50');assert.equal(await mobile.locator('[data-budget-row="delete-me"]').count(),0);
 await ipad.setViewportSize({width:1180,height:820});await ipad.reload();await openBudget(ipad);assert.equal(await ipad.locator('[data-budget-row="delete-me"]').count(),0);
 await desktop.reload();await openBudget(desktop);assert.equal(await desktop.locator(amount).inputValue(),'48.50');
 assert.equal(await createdAmount.inputValue(),'12.34','reordering and month navigation survive a full refresh');
 // Empty the saved month completely. Reloads must preserve an intentional empty budget.
 const savedItems=(await savedBudget()).months['2026-11'].categories.flatMap(category=>category.items.map(item=>item.id));
 for(const id of savedItems){
  await desktop.locator(`[data-budget-entry="${id}"] .budget-entry-toggle`).click();
  await desktop.locator(`[data-budget-action="remove"][data-budget-item="${id}"]`).click();
  await waitFor(async()=>!(await savedBudget()).months['2026-11'].categories.some(category=>category.items.some(item=>item.id===id)),`Deletion for ${id} did not reach SQL`);
 }
 const emptySaved=(await savedBudget());
 assert.equal(emptySaved.months['2026-11'].categories.reduce((n,category)=>n+category.items.length,0),0,'the database confirms an intentionally empty month');
 await desktop.reload();await openBudget(desktop);
 assert.equal(await desktop.locator('[data-budget-row]').count(),0,'starter entries did not reappear after a reload');
 // Sign out locally and reopen the same account in the same browser profile.
 desktop.on('dialog',dialog=>dialog.accept());
 await desktop.evaluate(()=>sessionStorage.setItem('continuity-signed-out','yes'));
 await desktop.locator('#account-logout').click();
 await desktop.waitForFunction(()=>document.querySelector('#account-open')?.textContent==='Log In');
 await desktop.evaluate(()=>sessionStorage.removeItem('continuity-signed-out'));
 await desktop.locator('#account-open').click();
 await desktop.locator('#account-form input[name="email"]').fill(user.email);
 await desktop.locator('#account-form input[name="password"]').fill('synthetic-password');
 await desktop.locator('#account-form button[type="submit"]').click();
 await desktop.waitForFunction(()=>document.querySelector('#account-open')?.textContent==='My Account');
 await openBudget(desktop);
 assert.equal(await desktop.locator('[data-budget-row]').count(),0,'empty budget remained empty after logout and login');
 // Persist writing on a disconnected device, then recover it after restart.
 await mobile.locator('[data-section="calendar"]:visible').first().click();
 const closedPriorities=mobile.locator('[data-action=toggle-day-priorities][aria-expanded=false]');if(await closedPriorities.count())await closedPriorities.click();
 const priority=mobile.locator('textarea[data-entry$=":priority:1"]:visible').first();
 await priority.waitFor();
 const priorityKey=await priority.getAttribute('data-entry');
 await setDeviceOffline(mobile.context(),true);
 await priority.fill('Offline mobile writing');
 const localKey='unbound-days-v1-account-'+user.id;
 await mobile.waitForFunction(([k,p])=>JSON.parse(localStorage.getItem(k)).entries[p]==='Offline mobile writing',[localKey,priorityKey]);
 assert.notEqual((await cloud()).data.entries[priorityKey],'Offline mobile writing');
 const mobileContext=mobile.context();await mobile.close();
 const reopened=await mobileContext.newPage();
 await setDeviceOffline(reopened.context(),false);await reopened.goto(origin);
 await waitFor(async()=>(await cloud()).data.entries[priorityKey]==='Offline mobile writing','Mobile draft lost after restart');
 await desktop.locator('[data-section="calendar"]:visible').first().click();
 await resume(desktop);
 await desktop.waitForFunction(k=>document.querySelector('textarea[data-entry="'+k+'"]')?.value==='Offline mobile writing',priorityKey);
 assert(receiptReads>0,'At least one exact server receipt was requested');
 assert(budgetWrites>0,'Budget changes were written to real SQL using the snapshot path');
 assert(deltaWrites>0&&deltaReads>0,'Other notebook changes exercised the deployed incremental protocol');
 console.log({receiptReads,budgetWrites,deltaWrites,deltaReads});
 assert.deepEqual(errors,[]);console.log('Offline mobile writing survived restart and appeared in the desktop day view.');
 console.log('Desktop edit, iPad cloud download and deletion, live refresh and three independent reloads passed.');
}finally{await browser.close();await db.close();}

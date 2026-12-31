// Two signed-in browser profiles and synthetic provider data. No real account
// credentials, data, or Google task writes are involved.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
const account='synthetic-google',userId='00000000-0000-4000-8000-000000000042',storageKey='unbound-days-v1-account-'+userId;
const user={id:userId,email:'synthetic-account@example.test',app_metadata:{provider:'email'},user_metadata:{},aud:'authenticated'};
const today='2026-12-07',tomorrow='2026-12-08',fixedTime=new Date(today+'T12:00:00Z');
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',expires_at:Math.floor(+fixedTime/1000)+3600,user};
const blank=()=>({version:1,events:[],tasks:[],notes:[],collections:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:[],ink:'#313a41',cover:0}});
const main='google-main',googleKey=`gt:${account}:${main}`,other='google-other';
const notebookTitle='Book the example experience',googleTitle='Call the example office',phoneTitle='Notebook task added on phone';
let cloud=blank(),revision=2,calendarFailures=0,taskFeedReads=0,writes=[],errors=[];
async function profile(width,startsWithNotebookTask,seed){
 const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
 const page=await context.newPage();await page.clock.setFixedTime(fixedTime);
 let releaseGoogle;const googleFeedGate=new Promise(resolve=>{releaseGoogle=resolve;});
 page.on('pageerror',e=>errors.push(e.message));
 const snapshot=seed||blank();snapshot._cloud??={revision:2,base:blank()};
 if(startsWithNotebookTask)snapshot.tasks.push({id:'desktop-task',title:notebookTitle,listId:'local',date:today,notes:'Preserve this note',done:false});
 await context.addInitScript(({session,storageKey,snapshot})=>{
  localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session));
  if(!localStorage.getItem(storageKey))localStorage.setItem(storageKey,JSON.stringify(snapshot));
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
 },{session,storageKey,snapshot});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url()),path=u.pathname;
  const json=(value,status=200)=>route.fulfill({status,json:value});
  if(u.origin===new URL(url).origin)return route.continue();
  if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){
   if(path==='/auth/v1/user')return json(user);
   if(path==='/rest/v1/profiles')return json({role:'user'});
   if(path==='/rest/v1/notebooks'&&u.searchParams.get('select')==='revision,tasks:data->tasks')return json([{revision,tasks:cloud.tasks}]);
   if(path==='/rest/v1/notebooks')return json([{revision,...(u.searchParams.get('select')==='revision'?{}:{data:cloud})}]);
   // This fixture models the pre-incremental server. It must explicitly reject unsupported RPCs; an aborted connection would represent a different failure.
   if(path==='/rest/v1/rpc/read_learning_changes'||path==='/rest/v1/rpc/patch_learning_records')return json({code:'PGRST202',message:'Synthetic older server: RPC not found'},404);
   if(path==='/rest/v1/rpc/save_notebook'){
    const body=route.request().postDataJSON();
    if(body.p_expected_revision!==revision)return json({message:'revision_conflict'},409);
    cloud=body.p_data;return json({revision:++revision});
   }
   if(path==='/functions/v1/google-connection')return json({accessToken:'synthetic-token',account,expiresIn:3600,scopes:['https://www.googleapis.com/auth/tasks']});
  }
  if(u.hostname==='www.googleapis.com'){
   if(path.startsWith('/calendar/')){calendarFailures++;return json({error:{message:'Synthetic calendar unavailable'}},503);}
   if(path.startsWith('/tasks/')&&route.request().method()!=='GET'){writes.push(path);return json({},500);}
   if(path.endsWith('/users/@me/lists/@default'))return json({id:main,title:'My Tasks'});
   if(path.endsWith('/users/@me/lists'))return json({items:[{id:main,title:'My Tasks'},{id:other,title:'Another list'}]});
   if(path.includes('/tasks/v1/lists/')){taskFeedReads++;if(startsWithNotebookTask)await googleFeedGate;return json({items:[{id:path.includes(main)?'example-google':'other-item',title:path.includes(main)?googleTitle:'Separate list task',due:(path.includes(main)?today:tomorrow)+'T00:00:00Z',status:'needsAction',etag:'test-etag'}]});}
  }
  return route.abort();
 });
 const row=title=>page.locator('.todo-cards .task-name').filter({hasText:title});
 const open=async(section='tasks')=>{
  await page.goto(url);
  const cover=page.locator('[data-action=open]'),tab=page.locator('.section-tabs [data-section='+section+']');
  await cover.or(tab).first().waitFor();
  if(await cover.isVisible())await cover.click();
  await tab.click();
 };
 const myTasks=()=>page.locator('[data-tlist=local]').click();
 const calendar=page.locator('.section-tabs [data-section=calendar]'),calendarTask=title=>page.locator('.calendar-period .task-name').filter({hasText:title});
 const day=async()=>{const mobile=page.locator('[data-mobile-view=day]');if(await mobile.isVisible())await mobile.click();else await page.locator('[data-view=day]').first().click();};
 return {page,open,myTasks,row,calendar,calendarTask,day,releaseGoogle};
}
try{
 const desktop=await profile(1366,true);await desktop.open('calendar');await desktop.day();
 await desktop.calendarTask(notebookTitle).waitFor();
 const priority=desktop.page.getByRole('textbox',{name:'Priority 1',exact:true});
 await desktop.page.locator('[data-action=toggle-day-priorities][aria-expanded=false]').click();
 await priority.fill('Editing while Google Tasks arrives');
 assert.equal(await desktop.calendarTask(googleTitle).count(),0);
 desktop.releaseGoogle();
 await desktop.page.waitForFunction(({key,title})=>JSON.parse(localStorage.getItem(key)).tasks.some(t=>t.title===title),{key:storageKey,title:googleTitle});
 assert.equal(await desktop.calendarTask(googleTitle).count(),0,'sync does not repaint while a calendar editor has focus');
 assert.equal(await priority.inputValue(),'Editing while Google Tasks arrives');
 await priority.blur();
 await desktop.calendarTask(googleTitle).waitFor({timeout:6000});
 assert.equal(await desktop.calendarTask(googleTitle).count(),1);
 assert.equal(await desktop.calendarTask('Separate list task').count(),0,'a task dated tomorrow does not appear today');
 assert.equal(await priority.inputValue(),'Editing while Google Tasks arrives');
 await desktop.page.locator('.section-tabs [data-section=tasks]').click();await desktop.myTasks();
 await desktop.row(notebookTitle).waitFor();await desktop.row(googleTitle).waitFor();
 await desktop.page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))._cloud?.base?.tasks?.some(t=>t.id==='desktop-task'),storageKey);
 assert.ok(calendarFailures>0);assert.ok(taskFeedReads>0);
 const phone=await profile(390,false);await phone.open('calendar');await phone.day();
 await phone.calendarTask(notebookTitle).waitFor();await phone.calendarTask(googleTitle).waitFor();
 assert.equal(await phone.calendarTask(googleTitle).count(),1);
 assert.equal(await phone.calendarTask('Separate list task').count(),0);
 assert.equal(await phone.page.locator('[data-action=calendar-task-sync-check]').count(),0);
 await phone.page.locator('#account-open').click();
 await phone.page.getByRole('button',{name:'Sync check',exact:true}).click();
 await phone.page.getByRole('button',{name:'Copy report',exact:true}).waitFor();
 const report=phone.page.getByRole('textbox',{name:'Calendar task sync report'});
 await phone.page.waitForFunction(()=>document.querySelector('#calendar-task-sync-report')?.value.includes('Cloud notebook: 2'));
 const contents=await report.inputValue();
 assert.match(contents,/Calendar task sync · 2026-12-07/);
 assert.match(contents,/Notebook account code: [0-9a-f]{8}/);
 assert.match(contents,/This device: 2 \(1 Google-linked, 1 notebook\)/);
 for(const privateValue of [notebookTitle,googleTitle,user.email,'Preserve this note','synthetic-token'])assert.equal(contents.includes(privateValue),false);
 await phone.page.locator('#modal button[data-action="close-modal"]').last().click();

 await phone.page.locator('.section-tabs [data-section=tasks]').click();await phone.myTasks();
 await phone.row(notebookTitle).waitFor();await phone.row(googleTitle).waitFor();
 for(const view of [desktop,phone]){
  assert.equal(await view.row('Separate list task').count(),0);
  assert.equal(await view.page.locator('[data-tlist=local] small').innerText(),'2');
  await view.page.locator(`[data-tlist="${googleKey}"]`).click();
  await view.row(googleTitle).waitFor();assert.equal(await view.row(notebookTitle).count(),0);
  await view.myTasks();
 }
 await phone.page.getByRole('textbox',{name:'New task title'}).fill(phoneTitle);
 await phone.page.getByRole('button',{name:'Add task',exact:true}).click();
 await phone.row(phoneTitle).waitFor();
 await phone.page.waitForFunction(({key,title})=>JSON.parse(localStorage.getItem(key))._cloud?.base?.tasks?.some(t=>t.title===title),{key:storageKey,title:phoneTitle});
 await desktop.page.locator('.section-tabs [data-section=calendar]').click();
 await desktop.page.locator('.section-tabs [data-section=tasks]').click();
 await desktop.row(phoneTitle).waitFor();
 assert.equal(cloud.tasks.find(t=>t.title===notebookTitle).notes,'Preserve this note');
 assert.equal(cloud.tasks.find(t=>t.title===phoneTitle).listId,'local');
 assert.equal(cloud.tasks.find(t=>t.title===googleTitle).listId,googleKey);
 // The real reported shape: one account, a stale phone base, two new
 // notebook tasks, zero cloud tasks for this date, and a competing note.
 await phone.page.context().close();await desktop.page.context().close();
 const base={...blank(),entries:{sharedNote:'Prior note'}};
 cloud={...blank(),entries:{sharedNote:'Cloud note'}};
 revision=6877;const priorDesktop=structuredClone(cloud);
 const samples=['Phone-only sample one','Phone-only sample two'];
 const stuck={...blank(),entries:{sharedNote:'Phone note'},_cloud:{revision:6801,base}};
 const recoveredPhone=await profile(390,false,stuck);
 await recoveredPhone.open('calendar');await recoveredPhone.day();
 for(const title of samples){
  await recoveredPhone.page.getByRole('button',{name:'+ Task',exact:true}).click();
  const form=recoveredPhone.page.locator('#task-form');
  await form.locator('[name=title]').fill(title);
  await form.locator('[name=date]').fill(today);
  await form.getByRole('button',{name:'Save task',exact:true}).click();
  await recoveredPhone.calendarTask(title).waitFor();
 }
 await recoveredPhone.page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))._cloud?.partialTaskBase?.length===2,storageKey);
 assert.equal(cloud.entries.sharedNote,'Cloud note');
 assert.equal(await recoveredPhone.page.evaluate(key=>JSON.parse(localStorage.getItem(key)).entries.sharedNote,storageKey),'Phone note');
 const recovered=cloud.tasks.filter(t=>samples.includes(t.title));
 assert.equal(recovered.length,2);
 assert.ok(recovered.every(t=>t.taskOriginDevice&&t.listId==='local'));
 for(const width of [1366,820]){
  const tabletHasConflict=width===820;
  const otherDevice=await profile(width,false,tabletHasConflict?{...blank(),entries:{sharedNote:'Tablet note'},_cloud:{revision:6433,base}}:{...structuredClone(priorDesktop),_cloud:{revision:6877,base:priorDesktop}});
  await otherDevice.open('calendar');await otherDevice.day();
  for(const title of samples)await otherDevice.calendarTask(title).waitFor();
  if(tabletHasConflict){
   const local=await otherDevice.page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
   assert.equal(local.entries.sharedNote,'Tablet note');
   assert.equal(local._cloud.revision,6433);
   assert.equal(cloud.entries.sharedNote,'Cloud note');
  }
 }
 assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 console.log('Phone, tablet and desktop: Calendar + Task syncs through an unrelated conflict; in-progress writing is retained; no Google writes.');
}finally{await browser.close();}

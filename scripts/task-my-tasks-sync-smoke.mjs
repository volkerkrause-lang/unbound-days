// Two signed-in browser profiles and synthetic provider data. No real account
// credentials, data, or Google task writes are involved.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
const account='synthetic-google',userId='00000000-0000-4000-8000-000000000042',storageKey='unbound-days-v1-account-'+userId;
const user={id:userId,email:'synthetic-account@example.test',app_metadata:{provider:'email'},user_metadata:{},aud:'authenticated'};
const session={access_token:'synthetic.access.token',refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user};
const blank=()=>({version:1,events:[],tasks:[],notes:[],collections:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:[],ink:'#313a41',cover:0}});
const main='google-main',googleKey=`gt:${account}:${main}`,other='google-other';
const notebookTitle='Book the example experience',googleTitle='Call the example office',phoneTitle='Notebook task added on phone';
let cloud=blank(),revision=2,calendarFailures=0,taskFeedReads=0,writes=[],errors=[];
async function profile(width,startsWithNotebookTask){
 const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 const snapshot=blank();snapshot._cloud={revision:2,base:blank()};
 if(startsWithNotebookTask)snapshot.tasks.push({id:'desktop-task',title:notebookTitle,listId:'local',notes:'Preserve this note',done:false});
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
   if(path==='/rest/v1/notebooks')return json([{revision,...(u.searchParams.get('select')==='revision'?{}:{data:cloud})}]);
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
   if(path.includes('/tasks/v1/lists/')){taskFeedReads++;return json({items:[{id:path.includes(main)?'example-google':'other-item',title:path.includes(main)?googleTitle:'Separate list task',status:'needsAction',etag:'test-etag'}]});}
  }
  return route.abort();
 });
 const row=title=>page.locator('.todo-cards .task-name').filter({hasText:title});
 const open=async()=>{
  await page.goto(url);
  const cover=page.locator('[data-action=open]'),tab=page.locator('.section-tabs [data-section=tasks]');
  await cover.or(tab).first().waitFor();
  if(await cover.isVisible())await cover.click();
  await tab.click();
 };
 const myTasks=()=>page.locator('[data-tlist=local]').click();
 return {page,open,myTasks,row};
}
try{
 const desktop=await profile(1366,true);await desktop.open();await desktop.myTasks();
 await desktop.row(notebookTitle).waitFor();await desktop.row(googleTitle).waitFor();
 await desktop.page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))._cloud?.base?.tasks?.some(t=>t.id==='desktop-task'),storageKey);
 assert.ok(calendarFailures>0);assert.ok(taskFeedReads>0);
 const phone=await profile(390,false);await phone.open();await phone.myTasks();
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
 assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 console.log('Desktop and phone: My Tasks converges across profiles, including with Calendar unavailable; no Google writes.');
}finally{await browser.close();}

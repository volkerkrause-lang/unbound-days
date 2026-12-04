import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[],googleRequests=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
   const request=new URL(route.request().url());
   if(request.hostname==='tasks.googleapis.com'||request.pathname.startsWith('/tasks/v1/'))googleRequests.push(route.request().method());
   return request.origin===new URL(url).origin?route.continue():route.abort();
  });
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('task-local-recovery-fixture'))return;
   sessionStorage.setItem('task-local-recovery-fixture','yes');
   const tasks=[
    {id:'missing',title:'Save local review notes',notes:'Keep draft follow-up',date:'2040-06-01',time:'13:00',priority:'urgent',listId:'gt:old',deleted:true,googleTask:{account:'synthetic',list:'list-1',id:'missing-remote'},taskConflict:{reason:'missing'}},
    {id:'active-remote',title:'Active Google task',deleted:true,googleTask:{account:'synthetic',list:'test',id:'source'},taskConflict:{etag:'v1',remote:{title:'Remote task',deleted:false}}}
   ];
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks,events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[],taskView:{list:'all',filter:'all',opening:'last'}},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]'),tasks=page.locator('.section-tabs [data-section="tasks"]');
   await cover.or(tasks).first().waitFor();if(await cover.isVisible())await cover.click();
   await tasks.click();
  };
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const reviews=page.locator('.task-sync-diagnostics'),dialog=page.locator('#modal');
  const review=async id=>{
   await page.locator('[data-action=settings]').click();
   await dialog.getByRole('button',{name:'Task sync details'}).click();
   await reviews.locator(`[data-task-review="${id}"]`).click();
  };
  await open();
  const before=await notebook();
  await review('active-remote');
  assert.equal(await dialog.getByRole('button',{name:'Recover as notebook task'}).count(),0);
  await dialog.getByRole('button',{name:'Close'}).click();
  await review('missing');
  await dialog.getByRole('button',{name:'Recover as notebook task'}).click();
  await dialog.getByText('Keep draft follow-up',{exact:true}).waitFor();
  await dialog.getByText('Due: 2040-06-01',{exact:true}).waitFor();
  await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.deepEqual((await notebook()).tasks,before.tasks);
  await dialog.getByRole('button',{name:'Recover as notebook task'}).click();
  await dialog.getByRole('button',{name:'Save to My tasks'}).click();
  await page.getByRole('button',{name:'Edit Save local review notes'}).waitFor();
  let state=await notebook(),copy=state.tasks.find(t=>t.recoveredFromTaskId==='missing');
  assert.deepEqual(state.tasks.slice(0,2),before.tasks);
  assert.deepEqual(copy,{id:'recovered-missing',recoveredFromTaskId:'missing',listId:'local',title:'Save local review notes',notes:'Keep draft follow-up',date:'2040-06-01',time:'13:00',priority:'urgent',done:false});
  await open();await page.getByRole('button',{name:'Edit Save local review notes'}).waitFor();
  await page.getByRole('button',{name:/^All tasks/}).first().click();
  await review('missing');
  await dialog.getByText('A notebook copy was already made.',{exact:false}).waitFor();
  assert.equal(await dialog.getByRole('button',{name:'Recover as notebook task'}).count(),0);
  state=await notebook();
  assert.equal(state.tasks.filter(t=>t.recoveredFromTaskId==='missing').length,1);
  assert.deepEqual(googleRequests,[]);assert.deepEqual(errors,[]);
  console.log(name+': cancel, explicit local recovery, original unchanged and no duplicates or Google requests passed.');
  await page.close();
 }
}finally{await browser.close();}

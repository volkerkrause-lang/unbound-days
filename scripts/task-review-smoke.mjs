import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const origin=new URL(url).origin;
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('task-review-fixture'))return;
   sessionStorage.setItem('task-review-fixture','yes');
   const tasks=[
    {id:'future',title:'Future example',date:'2040-06-01'},
    {id:'pending',title:'Pending example',deleted:true,googleTask:{account:'synthetic',list:'test',id:'source'},taskConflict:{etag:'v1',remote:{title:'Remote example',deleted:false}}}
   ];
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks,events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[],taskView:{list:'all',filter:'today',opening:'today'}},trash:[],bookmarks:[]}));
  });
  await page.goto(url);
  const cover=page.locator('[data-action="open"]');if(await cover.isVisible())await cover.click();
  await page.locator('[data-section="tasks"]').click();
  const reviews=page.locator('.task-deletion-reviews');
  await reviews.getByRole('button',{name:'Review sync'}).click();
  const modal=page.locator('#modal');
  await modal.getByText('Reconnect the matching Google account',{exact:false}).waitFor();
  assert.equal(await modal.getByRole('button',{name:'Restore Google task to Unbound'}).count(),0);
  await modal.getByRole('button',{name:'Close'}).click();
  await page.getByRole('button',{name:'Show all tasks',exact:true}).click();
  await page.getByRole('button',{name:'Edit Future example'}).waitFor();
  assert.equal(await page.locator('[data-task-row="pending"]').count(),0);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.find(t=>t.id==='pending').deleted),true);
  // Confirm the same served controller's connected-account path with a mock identity,
  // not with a real Google session. No remote calls, records or credentials.
  await page.evaluate(async()=>{
   const {createTaskView}=await import('/task-view.js?v=0.1.3');
   const sandbox=document.createElement('section');sandbox.id='review-test';document.body.replaceChildren(sandbox);
   const task={id:'pending',title:'Local version',deleted:true,priority:'urgent',googleTask:{account:'test',list:'x',id:'y'},taskConflict:{etag:'v1',remote:{title:'Google version',deleted:false}}};
   const missing={id:'missing',title:'Appraisal example',listId:'appraisal',deleted:true,googleTask:{account:'test',list:'z',id:'m'},taskConflict:{reason:'missing'}};
   const state={settings:{taskLists:[{id:'appraisal',title:'Appraisal'}]},tasks:[task,missing]};
   function render(){sandbox.innerHTML=view.html();}
   const view=createTaskView({getState:()=>state,identity:()=> 'test',today:()=> '2040-05-01',save:()=>{sandbox.dataset.saved=String(Number(sandbox.dataset.saved||0)+1);return true;},render,esc:String,toast:()=>{},openModal:(title,body)=>{sandbox.insertAdjacentHTML('beforeend',`<div role="dialog"><h2>${title}</h2>${body}</div>`);},closeModal:()=>sandbox.querySelector('[role=dialog]')?.remove()});
   render();sandbox.addEventListener('click',event=>{const b=event.target.closest('button');if(b){event.stopPropagation();view.click(b.dataset);}});
  });
  const sandbox=page.locator('#review-test');
  await sandbox.getByText('Hidden tasks with sync questions (2) · across all lists',{exact:true}).waitFor();
  await sandbox.getByRole('button',{name:'Appraisal 0'}).click();
  await sandbox.getByText('Hidden tasks with sync questions (1) · in this list',{exact:true}).waitFor();
  assert.equal(await sandbox.locator('[data-task-review="pending"]').count(),0);
  await sandbox.getByRole('button',{name:'Review sync'}).click();
  const missingReview=sandbox.getByRole('dialog');
  await missingReview.getByText('That does not confirm it was deleted.',{exact:false}).waitFor();
  assert.equal(await missingReview.getByRole('button',{name:'Restore Google task to Unbound'}).count(),0);
  assert.equal(await sandbox.getAttribute('data-saved'),'1');
  await sandbox.getByRole('button',{name:'My tasks 0'}).click();
  await sandbox.getByRole('button',{name:'Review sync'}).click();
  assert.equal(await sandbox.getAttribute('data-saved'),'2');
  await sandbox.getByRole('button',{name:'Restore Google task to Unbound'}).click();
  await page.getByRole('button',{name:'Edit Google version'}).waitFor();
  assert.equal(await sandbox.getAttribute('data-saved'),'3');
  assert.equal(await sandbox.locator('[data-task-review="pending"]').count(),0);
  assert.equal(await sandbox.locator('[data-task-review="missing"]').count(),1);
  assert.deepEqual(errors,[]);
  console.log(name+': Today escape, list scope, missing-copy safety, and explicit active Google task recovery passed');
  await page.close();
 }
}finally{await browser.close();}

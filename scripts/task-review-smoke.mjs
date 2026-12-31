import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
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
    {id:'archived',title:'An archived task',archived:true},
    {id:'spare-task',title:'Keep this task',listId:'spare'},
    {id:'pending',title:'Pending example',deleted:true,googleTask:{account:'synthetic',list:'test',id:'source'},taskConflict:{etag:'v1',remote:{title:'Remote example',deleted:false}}}
   ];
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks,events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[],taskLists:[{id:'spare',title:'Spare list'},{id:'weekend',title:'Weekend list'}],taskView:{list:'all',filter:'today',opening:'today'}},trash:[],bookmarks:[]}));
  });
  await page.goto(url);
  const cover=page.locator('[data-action="open"]');if(await cover.isVisible())await cover.click();
  await page.locator('[data-section="tasks"]').click();
  const modal=page.locator('#modal');
  assert.equal(await page.locator('.todo-view [data-task-review],.task-google-review-actions').count(),0);
  await page.locator('[data-action=settings]').click();
  await modal.getByRole('button',{name:'Task sync details'}).click();
  await modal.locator('.task-sync-diagnostics').getByRole('button',{name:'Review sync'}).click();
  await modal.getByText('Reconnect the matching Google account',{exact:false}).waitFor();
  assert.equal(await modal.getByRole('button',{name:'Restore Google task to Ringbound'}).count(),0);
  await modal.getByRole('button',{name:'Close'}).click();
  await page.getByRole('button',{name:'Show all tasks',exact:true}).click();
  await page.getByRole('button',{name:'Edit Future example'}).waitFor();
  assert.equal(await page.locator('[data-task-row="pending"]').count(),0);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.find(t=>t.id==='pending').deleted),true);
  assert.deepEqual(await page.locator('.task-entry-split > form').evaluateAll(forms=>forms.map(form=>form.id)),['task-quick','reminder-quick','ritual-quick']);
  const reminderPanel=page.locator('[data-task-panel="reminder"]'),reminderInput=page.getByRole('textbox',{name:'Reminder title',exact:true});
  await reminderInput.fill('Check the front door');
  if(width<=650){
   await reminderPanel.tap();
   assert.equal(await reminderInput.isVisible(),false);
   assert.equal(await page.locator('#task-quick [name=title]').isVisible(),true);
   assert.equal(await page.locator('#ritual-quick [name=title]').isVisible(),true);
   assert.equal(await reminderPanel.getAttribute('aria-expanded'),'false');
   await reminderPanel.tap();
   assert.equal(await reminderInput.inputValue(),'Check the front door');
  }else{
   assert.equal(await reminderPanel.isVisible(),false);
   const panels=await page.locator('.task-entry-split > form').evaluateAll(forms=>forms.map(form=>{const r=form.getBoundingClientRect();return [r.x,r.y]}));
   assert.ok(panels[0][0]<panels[1][0]&&panels[1][0]<panels[2][0]&&panels.every(p=>p[1]===panels[0][1]));
  }
  await page.getByRole('button',{name:'Add reminder',exact:true}).click();
  const reminderForm=modal.locator('#task-reminder-form');
  await reminderForm.waitFor();
  assert.equal(await reminderForm.locator('[name=title]').inputValue(),'Check the front door');
  await reminderForm.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal(await reminderInput.inputValue(),'Check the front door','cancelling does not erase the title');
  await page.getByRole('button',{name:'Add reminder',exact:true}).click();
  await reminderForm.locator('[name=date]').fill('2040-06-02');
  await reminderForm.locator('[name=time]').fill('16:30');
  await reminderForm.getByRole('button',{name:'Set reminder',exact:true}).click();
  await reminderForm.waitFor({state:'hidden'});
  const reminders=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).events);
  assert.equal(reminders.filter(event=>event.title==='Check the front door'&&event.date==='2040-06-02'&&event.time==='16:30'&&event.reminder==='0').length,1);
  const taskPanel=page.locator('[data-task-panel="task"]'),ritualPanel=page.locator('[data-task-panel="ritual"]');
  const taskInput=page.getByRole('textbox',{name:'New task title'}),ritualInput=page.getByRole('textbox',{name:'New ritual name'}),listStrip=page.locator('.task-list-strip');
  assert.equal(await page.locator('[data-task-panel="menu"],.task-mobile-panels').count(),0);
  assert.equal(await taskInput.isVisible(),true);assert.equal(await ritualInput.isVisible(),true);assert.equal(await listStrip.isVisible(),true);
  if(width<=650){
   const actions=page.getByRole('button',{name:'Task and list actions'}), toolbar=page.locator('.task-management');
   assert.equal(await toolbar.isVisible(),false);
   assert.equal(await actions.getAttribute('aria-expanded'),'false');
   await actions.tap();
   assert.equal(await toolbar.isVisible(),true);
   assert.equal(await actions.getAttribute('aria-expanded'),'true');
   await toolbar.getByTitle('Show archived tasks').tap();
   await page.getByRole('button',{name:'Edit An archived task'}).waitFor();
   assert.equal(await toolbar.isVisible(),false);
   await actions.tap();await toolbar.getByTitle('Show active tasks').tap();
   await page.getByRole('button',{name:'Edit Future example'}).waitFor();
   await actions.tap();await toolbar.getByRole('button',{name:'Add list'}).tap();
   await modal.getByRole('heading',{name:'New Ringbound list'}).waitFor();
   await modal.getByRole('button',{name:'Close'}).click();
   await actions.tap();await toolbar.getByRole('button',{name:'Edit lists'}).tap();
   await page.getByRole('button',{name:'Finish editing lists'}).filter({visible:true}).tap();
   assert.equal(await toolbar.isVisible(),false);
   await actions.tap();await toolbar.getByRole('button',{name:'Select tasks'}).tap();
   await page.getByRole('checkbox',{name:'Select Future example'}).waitFor();
   await page.getByRole('button',{name:'Cancel',exact:true}).tap();
   assert.equal(await toolbar.isVisible(),false);
   assert.equal(await taskPanel.getAttribute('aria-expanded'),'true');
   const opened=(await page.locator('.task-entry-split').boundingBox()).height;
   await taskInput.fill('New phone task');
   await taskPanel.tap();assert.equal(await taskInput.isVisible(),false);
   assert.equal(await ritualInput.isVisible(),true);assert.equal(await listStrip.isVisible(),true);
   assert.equal(await taskPanel.getAttribute('aria-expanded'),'false');
   await ritualInput.fill('New phone ritual');
   await ritualPanel.tap();assert.equal(await ritualInput.isVisible(),false);assert.equal(await taskInput.isVisible(),false);
   assert.ok((await page.locator('.task-entry-split').boundingBox()).height<opened);
   await taskPanel.tap();assert.equal(await taskInput.inputValue(),'New phone task');
   assert.equal(await ritualInput.isVisible(),false);
   await ritualPanel.tap();assert.equal(await ritualInput.inputValue(),'New phone ritual');
   await page.locator('#ritual-quick button[type=submit]').click();
   assert.equal(await page.locator('#ritual-form input[name="title"]').inputValue(),'New phone ritual');
   await page.locator('#modal [data-action="close-modal"]').first().click();
   await taskInput.fill('New phone task');
   await page.locator('#task-quick button[type=submit]').click();
   await page.getByRole('button',{name:'Edit New phone task'}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
  }else{
   assert.equal(await page.getByRole('button',{name:'Task and list actions'}).isVisible(),false);
   assert.equal(await page.locator('.task-management').isVisible(),true);
   assert.equal(await taskPanel.isVisible(),false);assert.equal(await ritualPanel.isVisible(),false);
  }

  if(width<=650){
   const actions=page.getByRole('button',{name:'Task and list actions'}),activeWriting=page.locator('#task-quick .inline-writing-tools:not([hidden])');
   if(await activeWriting.isVisible()){
    const a=await actions.boundingBox(),b=await activeWriting.boundingBox();
    assert.ok(a.y+a.height<=b.y||b.y+b.height<=a.y||a.x+a.width<=b.x||b.x+b.width<=a.x,'quick-task writing controls must not cover the list menu');
   }
   await actions.tap();
  }
  await page.getByRole('button',{name:'Edit lists',exact:true}).click();
  const editor=page.getByRole('region',{name:'Edit task lists'});
  const order=()=>editor.locator('li').evaluateAll(rows=>rows.map(row=>row.dataset.taskEditorList));
  assert.deepEqual(await order(),['local','spare','weekend']);
  const up=editor.getByRole('button',{name:'Move Weekend list up'});
  if(name==='desktop'){
   const hint=page.locator('.unbound-control-help');
   await up.hover(); await hint.filter({hasText:'Move up'}).waitFor();
   const hintStyle=await hint.evaluate(el=>{const css=getComputedStyle(el);return {font:css.fontFamily,fill:css.backgroundImage,edge:css.borderTopColor};});
   assert.match(hintStyle.font,/Georgia/);assert.match(hintStyle.fill,/linear-gradient/);assert.equal(hintStyle.edge,'rgb(184, 150, 102)');

   await page.keyboard.press('Escape'); await hint.waitFor({state:'hidden'});
   await page.keyboard.press('Tab'); await up.focus(); await hint.waitFor();
   assert.equal(await hint.textContent(),'Move up');
  }
  await up.click();
  assert.deepEqual(await order(),['local','weekend','spare']);
  assert.deepEqual(await page.locator('[data-list-wrap]').evaluateAll(rows=>rows.map(row=>row.dataset.listWrap)),['local','weekend','spare']);
  await editor.getByRole('button',{name:'Undo order'}).click();
  assert.deepEqual(await order(),['local','spare','weekend']);
  await up.click();
  assert.equal(await editor.getByRole('button',{name:'Delete My tasks'}).count(),0);
  const bin=editor.getByRole('button',{name:'Delete Spare list'});
  if(name==='desktop'){await bin.hover();await page.locator('.unbound-control-help').filter({hasText:'Delete list'}).waitFor();}
  await bin.click();await modal.getByRole('heading',{name:'Delete list?'}).waitFor();
  await modal.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.deepEqual(await order(),['local','weekend','spare']);
  await bin.click();await modal.getByRole('button',{name:'Delete list',exact:true}).click();
  assert.deepEqual(await order(),['local','weekend']);
  let savedListState=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.deepEqual(savedListState.settings.taskListOrder,['local','weekend']);
  assert.equal(savedListState.tasks.find(task=>task.id==='spare-task').listId,'local');
  if(name==='desktop'){
   await page.getByRole('button',{name:'Finish editing lists'}).click();
   const listAction=page.locator('.task-management [data-task-action="new-list"]');
   await listAction.hover();
   await page.locator('.unbound-control-help').filter({hasText:'Add list'}).waitFor();
   assert.equal(await listAction.getAttribute('title'),'');
   await page.locator('#task-quick button[type=submit]').hover();
   await page.locator('.unbound-control-help').filter({hasText:'Add task'}).waitFor();
   assert.equal(await listAction.getAttribute('title'),'Add list');
  }

  // Confirm the same served controller's connected-account path with a mock identity,
  // not with a real Google session. No remote calls, records or credentials.
  await page.evaluate(async()=>{
   const {createTaskView}=await import('/task-view.js?v=0.1.13');
   const sandbox=document.createElement('section');sandbox.id='review-test';document.body.replaceChildren(sandbox);
   const task={id:'pending',title:'Local version',deleted:true,priority:'urgent',googleTask:{account:'test',list:'x',id:'y'},taskConflict:{etag:'v1',remote:{title:'Google version',deleted:false}}};
   const missing={id:'missing',title:'Appraisal example',listId:'appraisal',deleted:true,googleTask:{account:'test',list:'z',id:'m'},taskConflict:{reason:'missing'}};
   const old={id:'old',deleted:true,title:'Old already-deleted task',googleTask:{account:'test',list:'x',id:'old',base:{deleted:true}},taskConflict:{reason:'missing'}};
   const linked={id:'linked',deleted:true,listId:'gt:test:work',title:'Reviewable task',googleTask:{account:'test',list:'work',id:'review'},taskConflict:{reason:'missing'}};
   const state={settings:{taskLists:[{id:'appraisal',title:'Appraisal'},{id:linked.listId,title:'Work'}]},tasks:[task,missing,old,linked]};
   function render(){sandbox.querySelector('.todo-view')?.remove();sandbox.insertAdjacentHTML('afterbegin',view.html());}
   const view=createTaskView({getState:()=>state,identity:()=> 'test',recheckHidden:async ids=>{sandbox.dataset.rechecked=ids.join(',');return {confirmed:0,available:1,unverified:2};},today:()=> '2040-05-01',save:()=>{sandbox.dataset.saved=String(Number(sandbox.dataset.saved||0)+1);return true;},render,esc:String,toast:()=>{},openModal:(title,body)=>{sandbox.querySelector('[role=dialog]')?.remove();sandbox.insertAdjacentHTML('beforeend',`<div role="dialog"><h2>${title}</h2>${body}</div>`);},closeModal:()=>sandbox.querySelector('[role=dialog]')?.remove()});
   render();sandbox.addEventListener('input',event=>{event.stopPropagation();view.input(event.target);});sandbox.addEventListener('click',event=>{const b=event.target.closest('button');if(b){event.stopPropagation();view.click(b.dataset);}});
  });
  const sandbox=page.locator('#review-test');
  assert.equal(await sandbox.locator('[data-task-review]').count(),0);
  await sandbox.evaluate(el=>{el.insertAdjacentHTML('afterbegin','<button data-task-action="sync-details">Open sync details</button>');});
  await sandbox.getByRole('button',{name:'Open sync details'}).click();
  await sandbox.getByText('3 tasks need a sync check', {exact:false}).waitFor();
  await sandbox.getByRole('button',{name:'Recheck with Google'}).click();
  await sandbox.getByText('Nothing changed in Google Tasks.',{exact:false}).waitFor();
  assert.equal(await sandbox.getAttribute('data-rechecked'),'pending,missing,linked');
  assert.equal(await sandbox.locator('[data-task-review="old"]').count(),0);
  const search=sandbox.getByRole('searchbox',{name:'Find a task'});
  await search.fill('appraisal');
  assert.equal(await sandbox.locator('[data-task-review="pending"]').count(),0);
  assert.equal(await sandbox.locator('[data-task-review="missing"]').count(),1);
  assert.equal(await sandbox.getAttribute('data-saved'),null);
  await sandbox.locator('[data-task-review="missing"]').click();
  await sandbox.getByRole('dialog').getByText('That does not confirm it was deleted.',{exact:false}).waitFor();
  assert.equal(await sandbox.getByRole('button',{name:'Restore Google task to Ringbound'}).count(),0);
  assert.equal(await sandbox.getAttribute('data-saved'),null);
  await sandbox.getByRole('button',{name:'Open sync details'}).click();
  await sandbox.locator('[data-task-review="pending"]').click();
  await sandbox.getByRole('button',{name:'Restore Google task to Ringbound'}).click();
  await page.getByRole('button',{name:'Edit Google version'}).waitFor();
  assert.equal(await sandbox.getAttribute('data-saved'),'1');
  assert.equal(await sandbox.locator('[data-task-review]').count(),0);
  await sandbox.getByRole('button',{name:'Open sync details'}).click();
  await sandbox.locator('[data-task-review="missing"]').click();
  await sandbox.getByRole('button',{name:'Recover as notebook task'}).click();
  await sandbox.getByRole('button',{name:'Save to My tasks'}).click();
  await sandbox.getByRole('button',{name:'Edit Appraisal example'}).waitFor();
  assert.equal(await sandbox.getAttribute('data-saved'),'2');
  assert.deepEqual(errors,[]);
  console.log(name+': Today escape, compact task actions and panels, private diagnostics, missing-copy safety, and individual Google and notebook recovery passed');
  await page.close();
 }
}finally{await browser.close();}

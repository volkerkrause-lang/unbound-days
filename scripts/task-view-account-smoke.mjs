// Real browser task-view controls with two synthetic notebook contexts.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const html=`<!doctype html><meta charset="utf-8"><button id="switch">Change notebook</button><div id="modal"></div><main id="root"></main>
<script type="module">
import {createTaskView} from '/task-view.js';
let owner='A',saves=0;
const make=label=>({tasks:[{id:'same-task',title:'Synthetic task '+label,done:false,archived:false,listId:'list-'+label}],entries:{},settings:{taskLists:[{id:'list-'+label,title:'Synthetic '+label+' list'}],taskListOrder:['local','list-'+label],taskListPins:[]},trash:[]});
const records={A:make('A'),B:make('B')},root=document.getElementById('root'),modal=document.getElementById('modal');
const render=()=>{view.capture();root.innerHTML=view.html();view.restore();};
const view=createTaskView({getState:()=>records[owner],save(){saves++;return true},render,esc:String,today:()=> '2026-12-31',addDays:()=> '2027-01-01',openModal(title,content){modal.innerHTML='<h2>'+title+'</h2>'+content;},closeModal(){modal.innerHTML=''},taskForm(){},tools:'',toast(){},identity:()=>'',notebookIdentity:()=>owner});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.id==='switch')return;view.click(b.dataset)});
document.getElementById('switch').onclick=()=>{owner=owner==='A'?'B':'A';modal.innerHTML='';render()};
window.replay=(action,listId)=>view.click({taskAction:action,listId});
window.testState=()=>({owner,saves,record:structuredClone(records[owner])});
render();
</script>`;
const server=createServer(async(req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname.slice(1);
 try{if(!p){res.setHeader('Content-Type','text/html');return res.end(html);}
 if(!/^[a-zA-Z0-9_-]+\.js$/.test(p)){res.statusCode=404;return res.end();}
 res.setHeader('Content-Type','text/javascript');res.end(await readFile(new URL('../'+p,import.meta.url)));
 }catch{res.statusCode=404;res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [name,width,height] of [['desktop',1440,900],['tablet',834,1194],['phone',390,844]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1000});
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);
   const state=()=>page.evaluate(()=>window.testState());
   await page.locator('.todo-view').waitFor();
   // Same-account delete and restore still use actual rendered controls.
   await page.locator('[data-task-action=reorder]').first().click();
   await page.locator('[data-task-delete-list=list-A]').click();
   await page.locator('[data-task-action=confirm-delete-list]').click();
   assert.equal((await state()).record.settings.taskLists.length,0);
   await page.locator('[data-task-action=undo-delete-list]').click();
   assert.equal((await state()).record.settings.taskLists[0].title,'Synthetic A list');
   // Repeat, then switch account before clicking the stale undo mechanism.
   await page.locator('[data-task-delete-list=list-A]').click();
   await page.locator('[data-task-action=confirm-delete-list]').click();
   await page.locator('#switch').click();assert.equal((await state()).owner,'B');
   const before=(await state()).saves;
   assert.equal(await page.locator('[data-task-action=undo-delete-list]').count(),0);
   await page.evaluate(()=>window.replay('undo-delete-list'));
   assert.deepEqual((await state()).record.settings.taskLists.map(x=>x.title),['Synthetic B list']);
   assert.equal((await state()).saves,before);
   await page.locator('[data-task-done=same-task]').click();assert.equal((await state()).record.tasks[0].done,true);
   await page.locator('#switch').click();const prev=(await state()).saves;
   await page.evaluate(()=>window.replay('undo-completion'));
   assert.equal((await state()).record.tasks[0].done,false);assert.equal((await state()).saves,prev);
   assert.deepEqual(errors,[]);
   console.log(name+': actual task-list delete/undo, account replacement and stale completion isolation passed');
  }finally{await context.close();}
 }
}finally{await browser?.close();server.close();}

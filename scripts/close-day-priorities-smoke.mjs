import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const day='2026-12-25',tomorrow='2026-12-26',future='2027-01-05',key='unbound-days-v1',prefix='day:'+day+':priority:';
for(const [name,width,height,touch] of [['phone',390,844,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false],['phone-landscape',844,390,true]]){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--disable-gpu']});
 try{
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await page.clock.setFixedTime(new Date(day+'T12:00:00Z'));
 await page.addInitScript(({key,day,prefix,tomorrow})=>{
  localStorage.setItem(key+'-backup-onboarding','deferred');
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
   version:1,events:[],tasks:[{id:'linked',title:'Linked priority',date:day,done:false,notes:'Keep original details',listId:'local'},
    {id:'regular',title:'Other task',date:day,done:false,listId:'local'}],notes:[],habits:[],ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[],
   entries:{[prefix+'1']:'Written priority',[prefix+'2']:'Linked priority',[prefix+'2:taskId']:'linked',[prefix+'3']:'Completed priority',[prefix+'3:done']:'true',[prefix+'4']:'Priority to retire',['day:'+tomorrow+':priority:1']:'Existing priority'}
  }));
 },{key,day,prefix,tomorrow});
 const open=async()=>{await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();await page.locator('[data-action="close-day-ritual"]').click();};
 const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 await page.goto(url,{waitUntil:'domcontentloaded'});await open();
 const sheet=page.locator('[data-day-ritual-sheet]'),pending=sheet.locator('.ritual-evening-pending');
 const row=title=>pending.filter({has:page.getByText(title,{exact:true})});
 assert.equal(await pending.count(),4);
 assert.equal(await row('Completed priority').count(),0);
 await row('Written priority').getByRole('button',{name:'Move to tomorrow'}).click();
 await page.waitForFunction(({key,tomorrow})=>JSON.parse(localStorage.getItem(key)).entries['day:'+tomorrow+':priority:2']==='Written priority',{key,tomorrow});
 assert.equal((await saved()).entries['day:'+tomorrow+':priority:1'],'Existing priority');
 await row('Linked priority').getByText('Another day',{exact:true}).click();
 await row('Linked priority').locator('input[type=date]').fill(future);
 await row('Linked priority').getByRole('button',{name:'Move',exact:true}).click();
 await page.waitForFunction(({key,future})=>JSON.parse(localStorage.getItem(key)).tasks.find(t=>t.id==='linked').date===future,{key,future});
 const moved=await saved();assert.equal(moved.tasks.find(t=>t.id==='linked').notes,'Keep original details');assert.equal(moved.entries['day:'+future+':priority:1:taskId'],'linked');
 await row('Priority to retire').getByText('Retire',{exact:true}).click();
 assert.equal((await saved()).entries[prefix+'4'],'Priority to retire');
 await row('Priority to retire').getByRole('button',{name:'Confirm retire'}).click();
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).tasks.some(t=>t.title==='Priority to retire'&&t.archived&&!t.done),key);
 assert.ok(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
 await page.reload();await open();assert.equal(await pending.count(),1);assert.equal(await row('Other task').count(),1);
 assert.equal((await saved()).tasks.filter(t=>t.id==='linked').length,1);assert.deepEqual(errors,[]);
 console.log(name+': written and linked moves, preserve destination, confirm retirement, completed stays, reload, no overflow passed');
 }finally{await browser.close();}
}

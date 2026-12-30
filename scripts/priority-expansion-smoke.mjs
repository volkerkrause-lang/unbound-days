// Guest-only synthetic notebook: long writing, extra slots, linked task and reload.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const day='2026-12-25',key='unbound-days-v1',prefix='day:'+day+':priority:';
const taskTitle='A scheduled task with all its original details '+ 'that must remain visible even across several lines. '.repeat(5).trimEnd();
const long='This priority is intentionally long so that every word is visible without horizontal scrolling or truncation. '+ 'Keep the notebook readable on every screen. '.repeat(5).trimEnd();
for(const [name,width,height,touch] of [['phone',390,844,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false],['phone-landscape',844,390,true]]){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:process.env.CHROMIUM_EXECUTABLE_PATH?['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--disable-gpu-sandbox','--in-process-gpu']:[]});
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date(day+'T12:00:00Z'));
  await page.addInitScript(({key,day,taskTitle})=>{localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[{id:'long-task',title:taskTitle,date:day,done:false}],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));},{key,day,taskTitle});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();
  const list=page.locator('#day-priority-list'),field=n=>list.getByLabel('Priority '+n,{exact:true});
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const fullFit=async f=>{await f.evaluate(el=>Promise.resolve());await page.waitForFunction(el=>el.clientHeight>=el.scrollHeight-1&&el.clientHeight>70&&el.scrollWidth<=el.clientWidth+2,await f.elementHandle());};
  assert.equal(await list.locator('.priority-text').count(),3);
  assert.equal(await list.isVisible(),false);await page.locator('[data-action=toggle-day-priorities]').click();
  await field(1).fill(long);await fullFit(field(1));assert.equal(await field(1).inputValue(),long);
  await field(2).fill('Second priority');await field(3).fill('Third priority');
  await list.getByRole('button',{name:'+ Priority',exact:true}).click();
  await field(4).fill('Fourth priority');assert.equal(await list.locator('.priority-text').count(),4);
  await list.getByRole('button',{name:'From tasks'}).click();
  const picker=page.getByRole('dialog',{name:'Choose a priority'});await picker.getByRole('button',{name:taskTitle.trim(),exact:true}).click();
  await field(5).waitFor();assert.equal(await field(5).inputValue(),taskTitle);assert.equal(await field(5).getAttribute('readonly'),'');
  await fullFit(field(5));assert.equal(await page.locator('#day-task-list').getByText(taskTitle.trim(),{exact:true}).count(),0);
  await list.locator('[data-priority-done="'+prefix+'5:done"]').click();
  assert.equal((await saved()).tasks.find(t=>t.id==='long-task').done,true);
  await list.locator('[data-priority-done="'+prefix+'5:done"]').click();
  await list.locator('[data-return-priority="'+prefix+'5"]').click();
  await page.waitForFunction(()=>document.querySelector('#day-task-list')?.textContent.includes('A scheduled task'));
  assert.equal((await saved()).tasks.filter(t=>t.id==='long-task').length,1);
  // Closing the day recognises the new number of slots, and the morning
  // sheet shares exactly the same entries and permits adding another.
  await page.locator('[data-action="close-day-ritual"]').click();await page.getByText('/5 priorities ticked',{exact:false}).waitFor();
  await page.getByRole('button',{name:'Back to calendar'}).click();
  await page.locator('[data-action="open-day-ritual"]').click();
  const modal=page.locator('#modal');assert.equal(await modal.getByLabel('Priority 1',{exact:true}).inputValue(),long);
  await modal.getByRole('button',{name:'+ Priority',exact:true}).click();
  await modal.getByLabel('Priority 6',{exact:true}).fill('Sixth priority');
  await modal.getByRole('button',{name:'Begin my day'}).click();
  await page.reload();await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();
  assert.equal(await list.locator('.priority-text').count(),6);assert.equal(await field(1).inputValue(),long);await fullFit(field(1));
  assert.equal(await field(6).inputValue(),'Sixth priority');assert.deepEqual(errors,[]);
  console.log(name+': full wrapping, six priority slots, task completion/return and reload passed');
 }finally{await browser.close();}
}

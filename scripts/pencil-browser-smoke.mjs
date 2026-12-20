// Local guest-only synthetic ink; CDP sends trusted pen-shaped pointer events.
// Chromium cannot reproduce an actual iPad Pencil/Scribble, so this is a viewport regression, not a hardware test.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4187/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const KEY='unbound-days-v1';
const readInk=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).ink,KEY);
const saved=async(page,key)=> (await readInk(page))[key]||[];
async function penStroke(page,cdp,canvas,{hold=true}={}){
  await canvas.scrollIntoViewIfNeeded();
  // Use a horizontal region that actually receives pointer events, avoiding offscreen canvas areas.
  const {x,y}=await canvas.evaluate(c=>{
    const r=c.getBoundingClientRect();
    for(let y=Math.max(12,r.top+10);y<Math.min(innerHeight-12,r.bottom-12);y+=10){
      for(let x=Math.max(10,r.left+12);x<Math.min(innerWidth,r.right)-90;x+=10){
        if([0,15,30,45,60,75].every(dx=>document.elementFromPoint(x+dx,y)===c)) return {x,y};
      }
    }
    throw new Error('No visible unobstructed drawing region');
  });
  const send=(type,x1,y1,extra={})=>cdp.send('Input.dispatchMouseEvent',{type,x:x1,y:y1,pointerType:'pen',...extra});
  await send('mouseMoved',x,y);
  await send('mousePressed',x,y,{button:'left',buttons:1,clickCount:1,force:.6});
  for(let i=1;i<=10;i++)await send('mouseMoved',x+i*6,y+Math.sin(i*.7)*.6,{button:'left',buttons:1,force:.7});
  // This unrelated palm cancel must not end or duplicate the active Pencil stroke.
  await canvas.dispatchEvent('pointercancel',{pointerType:'touch',pointerId:9999});
  await send('mouseMoved',x+65,y,{button:'left',buttons:1,force:.7});
  if(hold){
    await page.waitForFunction(c=>c.dataset.inkSnapped==='line',await canvas.elementHandle(),{timeout:3000});
    await send('mouseMoved',x+73,y,{button:'left',buttons:1,force:.7});
  }
  await send('mouseReleased',x+73,y,{button:'left',buttons:0,clickCount:1});
  if(hold)assert.equal(await canvas.getAttribute('data-ink-snapped'),null);
}
async function waitCount(page,key,count){
  await page.waitForFunction(({KEY,key,count})=>(JSON.parse(localStorage.getItem(KEY)).ink[key]||[]).length===count,{KEY,key,count});
}
async function openNotebook(page){
  await page.locator('[data-action="open"]').click();
}
try{
 for(const [label,width,height,touch] of [['desktop',1366,1024,false],['ipad-landscape',1180,820,true],['ipad-portrait',820,1180,true],['phone',390,844,true]]){
  if(process.env.UNBOUND_DEVICE&&process.env.UNBOUND_DEVICE!==label)continue;
  console.log('Checking '+label);
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'});
  try{
   const page=await context.newPage(), errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(15000);
   await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
   await page.goto(url,{waitUntil:'domcontentloaded'});
   console.log('Initial page loaded');
   await page.locator('[data-action="open"]').waitFor();
   await page.evaluate(KEY=>{localStorage.setItem(KEY+'-backup-onboarding','deferred');localStorage.setItem(KEY,JSON.stringify({version:1,events:[],tasks:[{id:"task-pencil-smoke",title:"Fictional task",notes:"Original typed note",listId:"local",done:false}],notes:[{id:'note-pencil-smoke',title:'Pencil smoke (fictional)',idea:true}],habits:[],entries:{},settings:{cover:0,favorites:[],selectedCalendars:[],ink:'#313a41'},ink:{},trash:[],bookmarks:[]}));},KEY);
   await page.reload({waitUntil:'domcontentloaded'});
   console.log('Reloaded');
   await openNotebook(page);
   await page.locator('[data-section="launchpad"]').click();
   const cdp=await context.newCDPSession(page);
   const note=page.locator('#ink-canvas'), key='note-pencil-smoke';
   await page.locator('[data-ink-tool="pen"]').click();
   await penStroke(page,cdp,note);
   console.log('Note stroke done');
   await waitCount(page,key,1);
   let line=(await saved(page,key))[0].points;
   assert.ok(line.length>=2);
   assert.ok(Math.max(...line.map(p=>p.y))-Math.min(...line.map(p=>p.y))<1e-5,'note horizontal line snapped');
   await page.locator('[data-action="undo-ink"]').click();
   await waitCount(page,key,0);
   await page.locator('[data-action="redo-ink"]').click();
   await waitCount(page,key,1);
   assert.deepEqual((await saved(page,key))[0].points,line);
   await page.locator('[data-section="calendar"]').click();
   await page.locator('[data-view="day"]:visible,[data-mobile-view="day"]:visible').first().click();
   await page.locator('[data-action="highlight-toggle"]').click();
   await page.locator('[data-highlight-swatch]').first().click();
   const highlight=page.locator('#calendar-highlight-canvas');
   await penStroke(page,cdp,highlight);
   console.log('Calendar stroke done');
   await page.waitForFunction(KEY=>Object.keys(JSON.parse(localStorage.getItem(KEY)).ink).some(k=>k.startsWith('calendar-highlight:day:')),KEY);
   const calendarKey=Object.keys(await readInk(page)).find(k=>k.startsWith('calendar-highlight:day:'));
   await waitCount(page,calendarKey,1);
   line=(await saved(page,calendarKey))[0].points;
   assert.ok(line.length>=2);
   assert.ok(Math.max(...line.map(p=>p.y))-Math.min(...line.map(p=>p.y))<1e-5,'calendar horizontal line snapped');
   assert.equal(await highlight.evaluate(c=>getComputedStyle(c).mixBlendMode),'multiply');
   await page.locator('[data-action="highlight-toggle"]').click(); // finish; then reopen picker for Undo/Redo
   await page.locator('[data-action="highlight-toggle"]').click();
   await page.locator('[data-action="highlight-undo"]').click();
   await waitCount(page,calendarKey,0);
   await page.locator('[data-action="highlight-redo"]').click();
   await waitCount(page,calendarKey,1);
   assert.deepEqual((await saved(page,calendarKey))[0].points,line);
   let dayKey;
   if(process.env.UNBOUND_TEST_EXTRA_INK==='1'){
   await page.locator('[data-action="highlight-toggle"]').click(); // hide picker before day ink
   const dayToggle=page.locator('[data-toggle-day-ink]');
   await dayToggle.click();
   const dayCanvas=page.locator('#day-ink-canvas');
   await penStroke(page,cdp,dayCanvas,{hold:false});
   dayKey=await page.locator('[data-clear-day-ink]').getAttribute('data-clear-day-ink');
   await waitCount(page,dayKey,1);
   await dayToggle.click();
   await page.locator('[data-section="tasks"]').click();
   const taskNotes=page.locator('[data-task-notes="task-pencil-smoke"]');
   await taskNotes.focus();
   await page.locator('.shared-write-tools [data-action="pencil"]').click();
   const taskCanvas=page.locator('[data-task-note-canvas="task-pencil-smoke"]');
   await penStroke(page,cdp,taskCanvas,{hold:false});
   await waitCount(page,'task:task-pencil-smoke:ink',1);
   assert.equal(await taskNotes.inputValue(),'Original typed note');
   }
   await page.reload({waitUntil:'domcontentloaded'});
   console.log('Reloaded');
   await openNotebook(page);
   await page.locator('[data-section="launchpad"]').click();
   await waitCount(page,key,1);
   if(dayKey){await waitCount(page,dayKey,1);await waitCount(page,'task:task-pencil-smoke:ink',1);}
   assert.deepEqual((await saved(page,calendarKey))[0].points,line);
   assert.deepEqual(errors,[]);
   if(dayKey)console.log(label+': day and task note activation and reload persistence passed');
   console.log(label+': pen, hold snap, wrong pointer cancel, undo/redo, calendar multiply, reload persistence passed');
  }finally{await context.close();}
 }
}finally{await browser.close();}

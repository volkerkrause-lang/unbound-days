// Local guest-only synthetic ink; CDP sends trusted pen-shaped pointer events.
// Chromium cannot reproduce an actual iPad Pencil/Scribble, so this is a viewport regression, not a hardware test.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4187/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const KEY='unbound-days-v1';
const readInk=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).ink,KEY);
const saved=async(page,key)=> (await readInk(page))[key]||[];
async function penStroke(page,cdp,canvas,{hold=true,earlyPause=false,pointerType='pen'}={}){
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
  const send=(type,x1,y1,extra={})=>cdp.send('Input.dispatchMouseEvent',{type,x:x1,y:y1,pointerType,...extra});
  await send('mouseMoved',x,y);
  await send('mousePressed',x,y,{button:'left',buttons:1,clickCount:1,force:.6});
  if(earlyPause){
    // A short incomplete attempt must not permanently disable holding.
    await send('mouseMoved',x+24,y,{button:'left',buttons:1,force:.7});
    await page.waitForTimeout(560);
    await send('mouseMoved',x+31,y+.6,{button:'left',buttons:1,force:.7});
  } else for(let i=1;i<=10;i++)await send('mouseMoved',x+i*6,y+Math.sin(i*.7)*2.5,{button:'left',buttons:1,force:.7});
  // This unrelated palm cancel must not end or duplicate the active Pencil stroke.
  await canvas.dispatchEvent('pointercancel',{pointerType:'touch',pointerId:9999});
  if(!earlyPause)await send('mouseMoved',x+65,y,{button:'left',buttons:1,force:.7});
  if(hold){
    await page.waitForFunction(c=>c.dataset.inkSnapped==='line',await canvas.elementHandle(),{timeout:3000});
    await send('mouseMoved',x+73,y,{button:'left',buttons:1,force:.7});
  }
  await send('mouseReleased',x+73,y,{button:'left',buttons:0,clickCount:1});
  if(hold)assert.equal(await canvas.getAttribute('data-ink-snapped'),null);
}
async function shapeStroke(page,cdp,canvas,kind){
 await canvas.scrollIntoViewIfNeeded();
 const {x,y}=await canvas.evaluate(c=>{
  const r=c.getBoundingClientRect();
  for(let y=Math.max(10,r.top+12);y<Math.min(innerHeight,r.bottom)-90;y+=10)
   for(let x=Math.max(10,r.left+12);x<Math.min(innerWidth,r.right)-120;x+=10)
    if([[0,0],[110,0],[0,80],[110,80],[55,40]].every(([dx,dy])=>document.elementFromPoint(x+dx,y+dy)===c))return {x,y};
  throw Error('No unobstructed shape drawing area');
 });
 const p=kind==='rectangle'?[[0,0],[35,1],[70,-1],[110,0],[111,30],[109,55],[110,80],[65,81],[25,79],[0,80],[-1,45],[1,15],[0,0]]:Array.from({length:48},(_,i)=>[55+50*Math.cos(i/47*Math.PI*2),40+35*Math.sin(i/47*Math.PI*2)]);
 const send=(type,[dx,dy],extra={})=>cdp.send('Input.dispatchMouseEvent',{type,x:x+dx,y:y+dy,pointerType:'pen',...extra});
 console.log('Drawing '+kind);await send('mouseMoved',p[0]);await send('mousePressed',p[0],{button:'left',buttons:1,clickCount:1,force:.6});
 for(const point of p.slice(1))await send('mouseMoved',point,{button:'left',buttons:1,force:.7});
 try{await page.waitForFunction(({c,kind})=>c.dataset.inkSnapped===kind,{c:await canvas.elementHandle(),kind},{timeout:4500});}
 catch(error){console.log('Expected '+kind+' but got '+await canvas.getAttribute('data-ink-snapped'));await send('mouseReleased',p.at(-1),{button:'left',buttons:0,clickCount:1});console.log(JSON.stringify(await page.evaluate(()=>{const notes=JSON.parse(localStorage.getItem('unbound-days-v1')).ink;return notes['note-pencil-smoke']?.at(-1);})));throw error;}
 await send('mouseReleased',p.at(-1),{button:'left',buttons:0,clickCount:1});
 assert.equal(await canvas.getAttribute('data-ink-snapped'),null);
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
   page.setDefaultTimeout(45000);
   await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
   await page.goto(url,{waitUntil:'commit'});
   console.log('Initial page loaded');
   await page.locator('[data-action="open"]').waitFor();
   await page.evaluate(KEY=>{localStorage.setItem(KEY+'-backup-onboarding','deferred');localStorage.setItem(KEY,JSON.stringify({version:1,events:[],tasks:[{id:"task-pencil-smoke",title:"Fictional task",notes:"Original typed note",listId:"local",done:false}],notes:[{id:'note-pencil-smoke',title:'Pencil smoke (fictional)',idea:true}],habits:[],entries:{},settings:{cover:0,favorites:[],selectedCalendars:[],ink:'#313a41'},ink:{},trash:[],bookmarks:[]}));},KEY);
   await page.reload({waitUntil:'commit'});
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
   // Repeat on the same canvas after undo/redo, including a paused short
   // stroke that continues just a few pixels before the final hold.
   await penStroke(page,cdp,note,{earlyPause:true,pointerType:label==='desktop'?'mouse':'pen'});
   await waitCount(page,key,2);
   assert.equal((await saved(page,key))[1].points.length,2);
   let noteCount=2;
   if(label==='desktop'){
    for(const kind of ['rectangle','ellipse']){
     await shapeStroke(page,cdp,note,kind);await waitCount(page,key,++noteCount);
     const points=(await saved(page,key)).at(-1).points;
     assert.ok(points.length>2);assert.ok(Math.hypot(points[0].x-points.at(-1).x,points[0].y-points.at(-1).y)<1e-6);
    }
   }
   await page.locator('[data-section="calendar"]').click();
   await page.locator('[data-view="day"]:visible,[data-mobile-view="day"]:visible').first().click();
   assert.equal(await page.locator('[data-action="highlight-toggle"]').count(),0);
   await page.locator('[data-view="week"]:visible,[data-mobile-view="week"]:visible').first().click();
   await page.locator('[data-action="highlight-toggle"]').click();
   await page.locator('[data-highlight-swatch]').first().click();
   const highlight=page.locator('#calendar-highlight-canvas');
   await penStroke(page,cdp,highlight);
   console.log('Calendar stroke done');
   await page.waitForFunction(KEY=>Object.keys(JSON.parse(localStorage.getItem(KEY)).ink).some(k=>k.startsWith('calendar-highlight:week:')),KEY);
   const calendarKey=Object.keys(await readInk(page)).find(k=>k.startsWith('calendar-highlight:week:'));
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
   await page.locator('[data-highlight-swatch]').first().click();
   await penStroke(page,cdp,highlight);
   await waitCount(page,calendarKey,2);
   assert.equal((await saved(page,calendarKey))[1].points.length,2);
   await page.locator('[data-action="highlight-toggle"]').click();
   let dayKey;
   if(process.env.UNBOUND_TEST_EXTRA_INK==='1'){
   await page.locator('[data-view="day"]:visible,[data-mobile-view="day"]:visible').first().click();
   const dayToggle=page.locator('[data-toggle-day-ink]');
   await dayToggle.click();
   const dayCanvas=page.locator('#day-ink-canvas');
   await penStroke(page,cdp,dayCanvas);
   dayKey=await page.locator('[data-clear-day-ink]').getAttribute('data-clear-day-ink');
   await waitCount(page,dayKey,1);
   await dayToggle.click();
   await page.locator('[data-section="tasks"]').click();
   const taskNotes=page.locator('[data-task-notes="task-pencil-smoke"]');
   await taskNotes.focus();
   await page.locator('.shared-write-tools:visible [data-action="pencil"]').click();
   const taskCanvas=page.locator('[data-task-note-canvas="task-pencil-smoke"]');
   const toolbar=page.locator('.shared-write-tools:visible');
   const boxes=await taskNotes.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.parentElement.querySelector('canvas').getBoundingClientRect(),c=document.querySelector('.shared-write-tools:not([hidden])').getBoundingClientRect();return {canvasAligned:Math.abs(a.top-b.top)<2,toolbarAbove:c.bottom<=a.top};});
   assert.deepEqual(boxes,{canvasAligned:true,toolbarAbove:true});
   await penStroke(page,cdp,taskCanvas);
   await waitCount(page,'task:task-pencil-smoke:ink',1);
   assert.equal(await taskNotes.inputValue(),'Original typed note');
   assert.ok(await toolbar.isVisible(),'inking keeps the contextual controls available');
   await toolbar.getByRole('button',{name:'Type',exact:true}).click();
   assert.equal(await taskCanvas.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
   }
   await page.reload({waitUntil:'commit'});
   console.log('Reloaded');
   await openNotebook(page);
   await page.locator('[data-section="launchpad"]').click();
   await waitCount(page,key,noteCount);
   await waitCount(page,calendarKey,2);
   if(dayKey){await waitCount(page,dayKey,1);await waitCount(page,'task:task-pencil-smoke:ink',1);}
   assert.deepEqual((await saved(page,calendarKey))[0].points,line);
   assert.deepEqual(errors,[]);
   if(dayKey)console.log(label+': day and task note activation and reload persistence passed');
   console.log(label+': pen, hold snap, wrong pointer cancel, undo/redo, calendar multiply, reload persistence passed');
  }finally{await context.close();}
 }
}finally{await browser.close();}

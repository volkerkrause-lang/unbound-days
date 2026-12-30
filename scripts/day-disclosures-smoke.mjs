// Synthetic guest notebooks only. No linked account or cloud writes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../_site/',import.meta.url));
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4212/';
const key='unbound-days-v1',day='2026-12-24',legacyKey='calendar-highlight:day:'+day;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,touch] of [['small-phone',320,720,true],['phone',390,844,true],['phone-landscape',844,390,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!==new URL(url).origin)return r.abort();
   if(!process.env.RITUAL_TEST_LOCAL_FILES)return r.continue();
   const file=path.resolve(root,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));
   if(!file.startsWith(root))return r.abort();
   const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
   try{return await r.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{return r.fulfill({status:404,body:'Not found'})}
  });
  await page.clock.setFixedTime(new Date(day+'T12:00:00Z'));
  await page.addInitScript(({key,day,legacyKey})=>{
   localStorage.setItem(key+'-backup-onboarding','deferred');if(localStorage.getItem(key))return;
   const stroke={color:'#91a58f',points:[{x:.15,y:.1,p:.5},{x:.35,y:.1,p:.5}]};
   localStorage.setItem(key,JSON.stringify({version:1,tasks:[{id:'task',title:'Read a book',date:day,done:false,listId:'local'}],events:[{id:'dinner',title:'Dinner',date:day,time:'18:30',category:'personal'},{id:'christmas',title:'Christmas',date:'2026-12-25',category:'personal'}],notes:[],habits:[{id:'water',title:'Drink water',frequency:'daily',startDate:day,checks:[]}],entries:{['layout:'+legacyKey]:'tasks-above',['day:'+day+':notes']:'My day note','countdown:v1:christmas':JSON.stringify({id:'christmas',title:'Christmas',date:'2026-12-25',recurring:false,external:false})},ink:{[legacyKey]:[stroke],['day:'+day+':ink']:[{...stroke,tool:'pen',size:3}]},settings:{cover:0,favorites:[],noteColour:'#123456'},trash:[],bookmarks:[]}));
  },{key,day,legacyKey});
  const enter=async()=>{await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();await page.locator('.day-spread').waitFor()};
  const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.goto(url);await enter();
  const before=(await stored()).ink[legacyKey];
  const dayInkBefore=(await stored()).ink['day:'+day+':ink'];
  const buttons=await page.evaluate(()=>['.day-add-ritual','.day-add-reminder','.day-task-heading>.text-action','.day-agenda-mode button[aria-pressed=true]'].map(sel=>{const e=document.querySelector(sel),c=getComputedStyle(e);return{background:c.backgroundImage,shadow:c.boxShadow,color:c.color,right:e.getBoundingClientRect().right}}));
  assert.equal(new Set(buttons.map(b=>b.background)).size,4,'Distinct green, lilac, blue steel and silver finishes');
  const dimensions=await page.evaluate(()=>['.day-add-ritual','.day-add-reminder','.day-task-heading>.text-action'].map(sel=>{const r=document.querySelector(sel).getBoundingClientRect();return{width:r.width,height:r.height}}));
  assert.deepEqual(dimensions[0],dimensions[1],'Ritual and Reminder buttons have identical dimensions');assert.deepEqual(dimensions[1],dimensions[2],'Reminder and Task buttons have identical dimensions');assert.equal(await page.locator('.ritual-insights-button').getAttribute('aria-label'),'View ritual progress');

  assert.ok(buttons.every(b=>b.background.includes('linear-gradient')&&b.shadow!=='none'&&b.right<=width+1),'Raised, visible controls');
  await page.locator('.day-agenda-header').scrollIntoViewIfNeeded();
  await page.screenshot({path:'/tmp/ringbound-metal-'+name+'.png'});

  assert.equal(await page.locator('[data-action="highlight-toggle"]').count(),0);
  assert.equal(await page.locator('#calendar-highlight-canvas').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  const disclosure=async(selector,label,action)=>{
   const header=page.locator(selector),toggle=header.locator('[data-day-section-toggle]');
   assert.equal(await toggle.getAttribute('aria-expanded'),'true');
   // Tap the title, not the arrow.
   await header.getByText(label,{exact:false}).first().click();
   await page.waitForFunction(action=>document.querySelector('[data-action="'+action+'"]')?.getAttribute('aria-expanded')==='false',action);
   await header.getByText(label,{exact:false}).first().click();
   await page.waitForFunction(action=>document.querySelector('[data-action="'+action+'"]')?.getAttribute('aria-expanded')==='true',action);
  };
  await disclosure('.day-writing-head',"Today's three priorities",'toggle-day-priorities');
  await disclosure('.daily-rituals header','Daily Rituals','toggle-rituals');
  await disclosure('.day-task-heading','Things to do','toggle-day-tasks');
  await disclosure('.day-agenda-header','On the agenda','toggle-day-agenda');
  await disclosure('.day-ink-section>.day-heading-help','Notes','toggle-day-notes');
  const dayNotes=page.locator('#day-notes-content textarea'),extraDrawing=page.locator('[data-toggle-day-ink]');
  assert.equal(await extraDrawing.isVisible(),!name.includes('phone'),'Only phones hide the duplicate notes drawing button');
  await dayNotes.focus();const writing=page.locator('.shared-write-tools:visible');for(const label of ['Pen','Dictate','Type'])assert.ok(await writing.getByRole('button',{name:label,exact:true}).isVisible());await writing.getByRole('button',{name:'Type',exact:true}).click();assert.equal(await dayNotes.inputValue(),'My day note');
  assert.equal(await page.locator('#day-ink-canvas').count(),1,'Saved handwriting canvas retained');
  // The agenda mode still works independently, as do existing appointment actions.
  await page.locator('[data-day-schedule-mode="timeline"]').click();
  await page.locator('.day-timeline').waitFor();
  assert.equal(await page.locator('[data-action="toggle-day-agenda"]').getAttribute('aria-expanded'),'true');
  await page.locator('[data-day-schedule-mode="list"]').click();
  await page.locator('.day-agenda-header').getByText('On the agenda',{exact:true}).click();
  assert.equal(await page.locator('#day-agenda-content').isVisible(),false);
  await page.locator('.day-ink-section>.day-heading-help').getByText('Notes',{exact:true}).click();
  assert.equal(await page.locator('#day-notes-content').isVisible(),false);
  const summary=page.locator('.day-countdown-strip>summary');
  assert.ok(await summary.evaluate(el=>el.querySelector('.countdown-chevron').getBoundingClientRect().left<el.querySelector('strong').getBoundingClientRect().left));
  await summary.getByText('Counting down',{exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.day-countdown-strip')?.open===false);
  await page.reload();await enter();
  assert.equal(await page.locator('#day-agenda-content').isVisible(),false);
  assert.equal(await page.locator('#day-notes-content').isVisible(),false);
  assert.equal(await page.locator('.day-countdown-strip').evaluate(el=>el.open),false);
  await page.screenshot({path:'/tmp/day-disclosures-'+name+'.png'});
  await page.locator('.day-agenda-header').getByText('On the agenda',{exact:true}).click();
  await page.locator('.day-ink-section>.day-heading-help').getByText('Notes',{exact:true}).click();
  assert.equal(await page.locator('#day-agenda-content').isVisible(),true);
  assert.equal(await page.locator('#day-notes-content').isVisible(),true);
  assert.deepEqual((await stored()).ink[legacyKey],before);
  assert.equal((await stored()).entries['day:'+day+':notes'],'My day note');
  assert.deepEqual((await stored()).ink['day:'+day+':ink'],dayInkBefore,'Existing handwritten day notes survive reload');
  // The relocated highlighter is on the actual Notes & Ideas drawing toolbar.
  await page.locator('.section-tabs [data-section="launchpad"]').click();
  if(!await page.locator('#ink-canvas').count())await page.getByRole('button',{name:'New idea',exact:true}).click();
  const canvas=page.locator('#ink-canvas');await canvas.waitFor();
  const highlight=page.getByRole('button',{name:'Highlighter',exact:true});
  await highlight.click();assert.equal(await highlight.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-ink-colour]').inputValue(),'#f4d36c');
  await canvas.scrollIntoViewIfNeeded();
  const point=await canvas.evaluate(c=>{const r=c.getBoundingClientRect();for(let y=Math.max(12,r.top+12);y<Math.min(innerHeight-12,r.bottom-12);y+=8){for(let x=Math.max(12,r.left+12);x+60<Math.min(innerWidth-12,r.right-12);x+=8){if([0,20,40,60].every(dx=>document.elementFromPoint(x+dx,y)===c))return{x,y}}}return null});
  assert.ok(point,'Expected exposed note canvas');
  await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x+60,point.y,{steps:6});await page.mouse.up();
  await page.waitForFunction(key=>Object.values(JSON.parse(localStorage.getItem(key)).ink).some(strokes=>strokes.some(s=>s.tool==='highlighter'&&s.opacity===.3)),key);
  const noteStroke=Object.values((await stored()).ink).flat().find(s=>s.tool==='highlighter'&&s.opacity===.3);
  assert.equal(noteStroke.color,'#f4d36c');
  await page.getByRole('button',{name:'Pen',exact:true}).click();
  assert.equal(await page.locator('[data-ink-colour]').inputValue(),'#123456');
  await page.getByRole('button',{name:'Highlighter',exact:true}).click();
  assert.equal(await page.locator('[data-ink-colour]').inputValue(),'#f4d36c');
  assert.deepEqual((await stored()).ink[legacyKey],before);
  await page.screenshot({path:'/tmp/notes-highlight-'+name+'.png'});
  assert.deepEqual(errors,[]);
  await page.close();console.log(name,'full-width disclosures, reload, legacy ink and Notes highlighter passed');
 }
}finally{await browser.close()}

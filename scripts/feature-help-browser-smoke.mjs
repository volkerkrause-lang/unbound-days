import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4218/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,touch] of [['small mobile',320,640,true],['mobile',390,800,true],['iPad portrait',820,1180,true],['iPad landscape',1180,820,true],['desktop',1440,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-21T12:00:00Z'));
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[{id:'practice',title:'Practice task',date:'2026-12-21',done:false}],notes:[],events:[{id:'practice-event',title:'Sample appointment',date:'2026-12-21',time:'09:00',endTime:'10:00'}],habits:[{id:'exercise',title:'Gym',start:'2026-12-21',schedule:{type:'daily'}}],entries:{'day:2026-12-21:priority:1':'Practice priority'},settings:{cover:0,favorites:[]},ink:{},trash:[],bookmarks:[]}));
   window.helpAudio={speaks:0,cancels:0,pauses:0,resumes:0,recordings:[]};
   const NativeAudio=window.Audio;window.Audio=function(...args){const a=new NativeAudio(...args);window.helpAudio.recordings.push(a);return a;};
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak(u){window.helpAudio.speaks++;window.helpAudio.last=u.text;u.onstart?.()},cancel(){window.helpAudio.cancels++},pause(){window.helpAudio.pauses++},resume(){window.helpAudio.resumes++}}});
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(t){this.text=t}}});
  });
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  await page.getByRole('button',{name:'Open today',exact:true}).click();
  const fullWidth=async()=>{
   const rect=await page.locator('.book.section-calendar').evaluate(el=>({left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,width:innerWidth,rail:document.querySelector('.month-tabs')?.getBoundingClientRect().width||0,bg:getComputedStyle(document.body).backgroundImage}));
   if(width<=600){assert.ok(rect.left<=1&&rect.width-rect.right<=2,JSON.stringify(rect));assert.equal(rect.bg,'none');}
   else {assert.ok(rect.left>0&&rect.width-rect.right>rect.rail,JSON.stringify(rect));assert.notEqual(rect.bg,'none');}
  };
  await fullWidth();
  await page.locator('[data-day-ritual-sheet]').count();
  const task=page.locator('.day-task-section'),ritual=page.locator('.daily-rituals').first(),agenda=page.locator('.day-agenda-header');
  const appearance=await page.evaluate(()=>{
    const task=document.querySelector('.day-task-section'), ritual=document.querySelector('.daily-rituals');
    const headings=[...document.querySelectorAll('.day-spread .small-heading,.daily-rituals header strong,.daily-rituals.empty-rituals strong')].filter(el=>el.getBoundingClientRect().width>0);
    return {taskColor:getComputedStyle(task).backgroundColor,ritualColor:getComputedStyle(ritual).backgroundColor,panelColors:[...document.querySelectorAll('.day-spread .priorities,.day-spread .daily-rituals,.day-spread .day-task-section,.day-spread .day-agenda-section')].map(el=>getComputedStyle(el).backgroundColor),morning:getComputedStyle(document.querySelector('.day-ritual-card.morning')).backgroundImage,evening:getComputedStyle(document.querySelector('.day-ritual-card.evening')).backgroundImage,fonts:headings.map(el=>getComputedStyle(el).fontSize)};
  });
  assert.equal(appearance.taskColor,'rgb(247, 245, 238)');
  assert.equal(new Set(appearance.panelColors).size,1);
  assert.notEqual(appearance.morning,appearance.evening);
  assert.match(appearance.morning,/gradient/);assert.match(appearance.evening,/gradient/);
  assert.equal(await task.locator('.day-heading-icon').isVisible(),true);
  const ritualBox=ritual.locator('.ritual-check').first();
  const box=await ritualBox.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,radius:getComputedStyle(el).borderRadius}));
  assert.deepEqual(box,{width:18,height:18,radius:'3px'});
  await ritualBox.click();assert.equal(await ritualBox.getAttribute('aria-pressed'),'true');
  await ritualBox.click();assert.equal(await ritualBox.getAttribute('aria-pressed'),'false');
  assert.equal(new Set(appearance.fonts).size,1);
  const aligned=await page.evaluate(()=>{
    const firstText=el=>{const node=[...el.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());const range=document.createRange();range.selectNodeContents(node);return range.getClientRects()[0].left;};
    return ['.day-writing-head .small-heading','.daily-rituals header strong','.day-task-heading .small-heading','.day-agenda-header .small-heading'].map(sel=>firstText(document.querySelector(sel)));
  });
  assert.ok(Math.max(...aligned)-Math.min(...aligned)<=2,`unaligned titles ${aligned}`);


  assert.ok(await ritual.evaluate((r)=>Boolean(r.compareDocumentPosition(document.querySelector('.day-task-section'))&Node.DOCUMENT_POSITION_FOLLOWING)));
  assert.ok(await task.evaluate((r)=>Boolean(r.compareDocumentPosition(document.querySelector('.day-agenda-header'))&Node.DOCUMENT_POSITION_FOLLOWING)));
  assert.equal(await task.locator('[data-action=calendar-task-sync-check]').count(),0);
  assert.equal(await page.locator('[data-action=calendar-task-sync-check]').count(),0);
  assert.deepEqual(await page.locator('[data-feature-help]:visible').evaluateAll(els=>els.map(el=>el.dataset.featureHelp).sort()),['agenda','close-summary','meal-summary','open-summary','reminders','rituals','tasks']);
  const help=page.locator('[data-feature-help=rituals]');
  if(!touch){await help.hover();await page.locator('.feature-help-panel').waitFor();assert.equal(await page.evaluate(()=>window.helpAudio.speaks),0);}
  await help.click();await page.locator('.feature-help-panel').waitFor();
  const panel=page.locator('.feature-help-panel');assert.match(await panel.innerText(),/Rituals help you build meaningful routines/);
  await panel.getByRole('button',{name:'Listen: Daily Rituals'}).click();
  await page.waitForFunction(()=>window.helpAudio.recordings.at(-1)?.currentTime>.1);
  assert.equal(await page.evaluate(()=>window.helpAudio.speaks),0);
  await panel.getByRole('button',{name:'Stop narration'}).click();
  await panel.getByRole('button',{name:'Listen: Daily Rituals'}).click();
  await page.keyboard.press('Escape');await panel.waitFor({state:'detached'});
  await page.locator('[data-action=toggle-day-tasks]').click();await page.locator('#day-task-list').waitFor({state:'hidden'});
  await page.locator('[data-action=toggle-day-priorities]').click();await page.locator('#day-priority-list').waitFor({state:'hidden'});
  await page.reload({waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Open today',exact:true}).click();
  await page.locator('#day-priority-list').waitFor({state:'hidden'});await page.locator('#day-task-list').waitFor({state:'hidden'});
  await page.locator('[data-action=toggle-day-priorities]').click();await page.getByRole('textbox',{name:'Priority 1',exact:true}).waitFor();assert.equal(await page.getByRole('textbox',{name:'Priority 1',exact:true}).inputValue(),'Practice priority');
  await page.locator('[data-action=toggle-day-tasks]').click();await page.locator('[data-task-check=practice]').check();
  await page.screenshot({path:'/tmp/unbound-help-'+name.replaceAll(' ','-')+'-day.png'});
  await page.locator('.app-bar [data-action=settings]').click();
  await page.locator('.notebook-settings-hub').waitFor();
  assert.equal(await page.locator('.notebook-settings-hub [data-feature-help]').count(),8);
  await page.locator('[data-feature-help=settings-handwriting]').click();
  const settingsHelp=page.locator('#modal .feature-help-panel');await settingsHelp.waitFor();
  assert.match(await settingsHelp.innerText(),/palm rejection/);
  await settingsHelp.getByRole('button',{name:'Close explanation'}).click();
  await settingsHelp.waitFor({state:'detached'});
  await page.screenshot({path:'/tmp/unbound-settings-'+name.replaceAll(' ','-')+'.png'});
  await page.locator('#modal .modal-head [data-action=close-modal]').click();

  await page.locator(width<=600?'[data-mobile-view=week]':'[data-view=week]').filter({visible:true}).click();
  assert.equal(await page.locator('#app [data-feature-help]').count(),0);
  const title=page.locator('.calendar-page-head-week h1');assert.match(await title.innerText(),/21–27 Dec 2026/);
  assert.ok(await title.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&getComputedStyle(el).whiteSpace==='nowrap'));
  const titleHeight=await title.evaluate(el=>el.getBoundingClientRect().height);
  await page.screenshot({path:'/tmp/unbound-refine-'+name.replaceAll(' ','-')+'-week.png'});
  await page.locator('.date-controls [data-action=next]').click();
  assert.match(await title.innerText(),/28 Dec 2026 – 3 Jan 2027/);
  assert.ok(await title.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.ok(await title.evaluate(el=>el.getBoundingClientRect().height)<=titleHeight+1);
  await page.locator('.date-controls [data-action=prev]').click();
  const weekDisclosure=page.locator('.week-ritual-disclosure > summary').first();if(await weekDisclosure.count())await weekDisclosure.click();
  const weekCheck=page.locator('.week-ritual-row .ritual-check').first();if(await weekCheck.count())assert.ok(await weekCheck.evaluate(el=>el.getBoundingClientRect().width<=24));
  await page.screenshot({path:'/tmp/unbound-help-'+name.replaceAll(' ','-')+'-week.png'});
  await fullWidth();
  for(const view of ['month','year']){
   await page.locator(width<=600?`[data-mobile-view=${view}]`:`[data-view=${view}]`).filter({visible:true}).click();
   await page.locator('.book.section-calendar.view-'+view).waitFor();await fullWidth();
  }

  assert.deepEqual(errors,[]);console.log(name+': help, narration controls, collapse persistence, week title and tick boxes passed');
  await page.close();
 }
}finally{await browser.close();}

// Isolated guest fixture. All test data stays local; no account or remote write.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url = process.env.UNBOUND_TEST_URL || 'http://127.0.0.1:4297/';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const today = '2026-12-20', yesterday = '2026-12-19', tomorrow = '2026-12-21';
const fixtures = [
  {id:'carry',title:'Yesterday unfinished',date:yesterday,done:false,listId:'local'},
  {id:'next',title:'Today unfinished',date:today,done:false,listId:'local'},
  {id:'done',title:'Today already ticked',date:today,done:true,listId:'local'},
  {id:'friday',title:'Friday work report',date:'2026-12-18',done:false,listId:'local'},
];
const events = [
  {id:'allDay',title:'Family day',date:today,lastDate:today,category:'personal',time:''},
  {id:'first',title:'Morning meeting',date:today,lastDate:today,category:'work',time:'09:00',endTime:'10:30'},
  {id:'second',title:'Concurrent appointment',date:today,lastDate:today,category:'work',time:'09:30',endTime:'10:00'},
  {id:'third',title:'Afternoon plan',date:today,lastDate:today,category:'work',time:'14:00',endTime:'15:00'},
  {id:'monday',title:'Monday planning meeting',date:tomorrow,lastDate:tomorrow,category:'work',time:'10:00',endTime:'10:30'},
  {id:'wednesday',title:'Midweek review',date:'2026-12-23',lastDate:'2026-12-23',category:'work',time:'11:00',endTime:'11:30'},
  {id:'dinner',title:'Synthetic pasta',date:tomorrow,lastDate:tomorrow,category:'personal',time:'18:00',endTime:'19:00',mealPlannerRecipeId:'synthetic-recipe',mealPlannerSlot:'Dinner'}
];
try {
 for(const [name,width,height,touch] of [['desktop',1440,1000,false],['ipad-landscape',1194,834,true],['ipad-portrait',834,1194,true],['mobile',390,844,true]]) {
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-20T13:00:00Z'));
  await page.addInitScript(({fixtures,events,today})=>{
    localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
    if(localStorage.getItem('unbound-days-v1'))return;
    localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:fixtures,events,notes:[],habits:[{id:'habit',title:'Synthetic habit',startDate:'2026-12-21',frequency:'daily',checks:[]}],entries:{},
      ink:{['calendar-highlight:day:'+today]:[{color:'#91a58f',points:[{x:.1,y:.1,p:.5},{x:.2,y:.1,p:.5}]}],['calendar-highlight:day:'+today+':timeline']:[{color:'#f4d36c',points:[{x:.2,y:.2,p:.5},{x:.4,y:.2,p:.5}]}]},
      settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  },{fixtures,events,today});
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const enterDay=async()=>{
    await page.locator('[data-action="open"]').click();
    await page.locator('.bookmark-today').click();
    await page.locator('.day-spread').waitFor();
  };
  const clickAction=action=>page.locator((['open-day-ritual','close-day-ritual'].includes(action)?'.day-ritual-centrepiece ':'')+'[data-action="'+action+'"]').click();
  const sheet=page.locator('[data-day-ritual-sheet]');
  const mode=name=>page.locator('[data-day-schedule-mode="'+name+'"]');
  const listKey='calendar-highlight:day:'+today,timelineKey=listKey+':timeline';
  const stroke=await (async()=>{
    await page.goto(url);await enterDay();
    return (await saved()).ink[listKey];
  })();
  assert.ok(stroke?.length,'Legacy list highlight fixture was retained on load');
  assert.equal(await mode('list').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('.agenda-item').count(),4);
  const central=page.locator('.day-ritual-centrepiece');
  assert.ok(await central.isVisible());
  const geometry=await central.evaluate(el=>{const [a,b]=Array.from(el.children,x=>x.getBoundingClientRect());return {a:a.top,b:b.top,left:a.left,right:b.right,width:innerWidth,height:el.getBoundingClientRect().height,above:el.getBoundingClientRect().bottom<=document.querySelector('.calendar-highlight-surface').getBoundingClientRect().top}});
  assert.ok(Math.abs(geometry.a-geometry.b)<3&&geometry.left>=0&&geometry.right<=geometry.width+1&&geometry.above,'Both rituals form one central row outside the highlight surface');
  if(name==='mobile')assert.ok(geometry.height<=75,'Phone row remains compact');
  if(name==='desktop'||name==='ipad-portrait'||name==='mobile')await page.screenshot({path:'/tmp/day-central-'+name+'.png'});
  await clickAction('open-day-ritual');await sheet.waitFor();
  await sheet.getByText('Yesterday unfinished',{exact:true}).waitFor();
  await sheet.locator('.ritual-landscape').waitFor();
  const prefPage=page;
  const changePagePref=async(mode,key,value)=>{
   const sheet=prefPage.locator('[data-day-ritual-sheet]');assert.equal(await sheet.locator('.ritual-customise').count(),0);
   await sheet.locator('[data-action=close-modal]').click();await sheet.waitFor({state:'hidden'});
   await prefPage.locator('.app-bar [data-action=settings]').click();
   const prefs=prefPage.locator('[data-daily-page-settings]');await prefs.locator('summary').click();
   const checkbox=prefs.locator('[data-day-page-mode="'+mode+'"][data-day-page-key="'+key+'"]');
   await checkbox.setChecked(value);
   await prefPage.waitForFunction(({mode,key,value})=>JSON.parse(localStorage.getItem('unbound-days-v1')).settings.dayRitualStrips?.[mode]?.[key]===value,{mode,key,value});
   await checkbox.waitFor();await prefPage.locator('#modal .modal-head [data-action=close-modal]').click();
   await prefPage.locator('.day-ritual-centrepiece [data-action="'+mode+'-day-ritual"]').click();await sheet.waitFor();
  };
  assert.equal(await sheet.locator('.ritual-customise,[data-ritual-weather],.ritual-weather-location').count(),0);
  const morningColours=await sheet.evaluate(el=>({hero:getComputedStyle(el.querySelector('.ritual-paper-cover')).backgroundImage,steps:Array.from(el.querySelectorAll('.ritual-step-head'),x=>getComputedStyle(x).backgroundImage),width:el.clientWidth,scrollWidth:el.scrollWidth}));
  assert.equal(new Set(morningColours.steps).size,3);assert.ok(morningColours.scrollWidth<=morningColours.width+2);
  await page.screenshot({path:'/tmp/ritual-colour-morning-'+name+'.png'});
  const before=(await saved()).tasks.find(t=>t.id==='carry');
  await sheet.getByRole('button',{name:'Bring to today'}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.find(t=>t.id==='carry')?.date==='2026-12-20');
  await sheet.getByText('Nothing to carry forward.').waitFor();
  const moved=(await saved()).tasks.find(t=>t.id==='carry');
  assert.equal(moved.id,before.id);assert.equal(moved.listId,before.listId);
  await sheet.getByLabel('Priority 1',{exact:true}).fill('A quiet morning');
  await sheet.getByRole('button',{name:'Make Today unfinished a priority'}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['day:2026-12-20:priority:2']==='Today unfinished');
  assert.equal(await sheet.getByLabel('Priority 1',{exact:true}).inputValue(),'A quiet morning');
  await sheet.getByLabel('How would you like this day to feel?').fill('Make some space');
  await sheet.getByRole('button',{name:'Begin my day'}).click();
  await sheet.waitFor({state:'hidden'});
  assert.equal((await saved()).entries['day:'+today+':ritual-opened'],'true');
  assert.equal(await page.locator('.day-spread').getByLabel('Priority 1',{exact:true}).inputValue(),'A quiet morning');
  assert.equal((await saved()).entries['day:'+today+':intention'],'Make some space');
  const third=page.locator('.day-spread').getByLabel('Priority 3',{exact:true});
  await third.fill('Synthetic third priority');
  // The header must not count as a numbered row in the coloured alignment.
  const rows=await page.locator('.priorities .priority-input').evaluateAll(nodes=>nodes.map(row=>({
    border:getComputedStyle(row).borderLeftWidth,colour:getComputedStyle(row).borderLeftColor,
    number:row.querySelector('span').getBoundingClientRect().left,
    text:row.querySelector('.priority-text').getBoundingClientRect().left,
    done:row.querySelector('.priority-done').getBoundingClientRect().left
  })));
  assert.equal(rows.length,3);assert.ok(rows.every(r=>r.border==='3px'));
  assert.equal(new Set(rows.map(r=>r.colour)).size,3);
  for(const key of ['number','text','done'])assert.ok(Math.max(...rows.map(r=>r[key]))-Math.min(...rows.map(r=>r[key]))<=1,'Priority '+key+' columns align');
  await third.fill('');
  assert.equal(await central.locator('.day-ritual-state').count(),1);
  await clickAction('close-day-ritual');await sheet.waitFor();
  await sheet.getByText('Today already ticked',{exact:false}).waitFor();
  const eveningColours=await sheet.evaluate(el=>({hero:getComputedStyle(el.querySelector('.ritual-paper-cover')).backgroundImage,steps:Array.from(el.querySelectorAll('.ritual-step-head'),x=>getComputedStyle(x).backgroundImage),width:el.clientWidth,scrollWidth:el.scrollWidth}));
  assert.notEqual(eveningColours.hero,morningColours.hero);
  assert.equal(new Set(eveningColours.steps).size,3);assert.ok(eveningColours.scrollWidth<=eveningColours.width+2);
  await page.screenshot({path:'/tmp/ritual-colour-evening-'+name+'.png'});
  const row=sheet.locator('.ritual-task-line',{hasText:'Today unfinished'});
  await row.getByRole('button',{name:'Move to tomorrow'}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.find(t=>t.id==='next')?.date==='2026-12-21');
  await sheet.getByLabel('What went well? What will you take from today?').fill('The meeting went well');
  await changePagePref('close','reflection',false);
  await sheet.locator('[data-ritual-strip="reflection"]').waitFor({state:'hidden'});
  assert.equal((await saved()).entries['day:'+today+':evening-note'],'The meeting went well');
  await changePagePref('close','reflection',true);
  await sheet.locator('[data-ritual-strip="reflection"]').waitFor();
  assert.equal(await sheet.getByLabel('What went well? What will you take from today?').inputValue(),'The meeting went well');
  await sheet.getByRole('button',{name:'Finish my day'}).click();
  await sheet.waitFor({state:'hidden'});
  assert.equal((await saved()).entries['day:'+today+':ritual-closed'],'true');
  assert.equal(await central.locator('.day-ritual-state').count(),2);
  const data=await saved();
  assert.equal(data.tasks.length,fixtures.length);
  assert.equal(data.tasks.find(t=>t.id==='done').done,true);
  assert.equal(data.entries['day:'+today+':evening-note'],'The meeting went well');
  await mode('timeline').click();
  const timeline=page.locator('.day-timeline');
  await timeline.waitFor();
  assert.equal(await mode('timeline').getAttribute('aria-pressed'),'true');
  assert.equal(await timeline.locator('.day-timeline-all-day-event').count(),1);
  assert.equal(await timeline.locator('.day-timeline-timed').count(),3);
  const columns=await timeline.locator('.day-timeline-timed').evaluateAll(nodes=>nodes.map(n=>({left:n.style.getPropertyValue('--timeline-left'),width:n.style.getPropertyValue('--timeline-width')})));
  assert.deepEqual(columns,[{left:'0%',width:'50%'},{left:'50%',width:'50%'},{left:'0%',width:'100%'}]);
  assert.equal(await timeline.locator('.day-timeline-now').evaluate(e=>e.hidden),false);
  assert.equal(await timeline.locator('.day-timeline-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.equal(await timeline.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  if(name==='mobile'){await timeline.scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/day-timeline-phone.png'});}
  // Existing event route remains editable from optional timeline.
  await timeline.locator('[data-edit-event="first"]').click();
  await page.locator('#event-form').waitFor();
  assert.equal(await page.locator('#event-form [name="title"]').inputValue(),'Morning meeting');
  await page.locator('#modal-content .modal-head [data-action="close-modal"]').click();
  await page.locator('#event-form').waitFor({state:'hidden'});
  // Day highlight creation has moved to Notes & Ideas. Old List and Timeline strokes remain available to view.
  assert.equal(await page.locator('[data-action="highlight-toggle"]').count(),0);
  const canvas=page.locator('#calendar-highlight-canvas');
  assert.equal(await canvas.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  const ink=(await saved()).ink;
  assert.deepEqual(ink[listKey],stroke,'The prior List highlight is untouched');
  assert.equal(ink[timelineKey][0].color,'#f4d36c','The prior Timeline highlight is untouched');
  await clickAction('next');
  assert.equal(await timeline.locator('.day-timeline-now').evaluate(e=>e.hidden),true);
  await page.reload();await enterDay();
  assert.equal(await central.locator('.day-ritual-state').count(),2);
  assert.equal(await mode('timeline').getAttribute('aria-pressed'),'true');
  assert.equal((await saved()).entries['day:'+today+':intention'],'Make some space');
  await clickAction('close-day-ritual');
  assert.equal(await sheet.getByLabel('What went well? What will you take from today?').inputValue(),'The meeting went well');
  await sheet.getByRole('button',{name:'Back to calendar'}).click();
  await mode('list').click();
  assert.equal(await page.locator('.agenda-item').count(),4);
  assert.deepEqual((await saved()).ink[listKey],stroke);
  assert.deepEqual((await saved()).ink[timelineKey],ink[timelineKey]);
  // Finish my day saves the review, and the normal Home control returns
  // to the cover. The separate animated bedtime handoff is covered by
  // nightfall-browser-smoke (the old Close the book button was removed).
  await clickAction('close-day-ritual');await sheet.waitFor();
  await sheet.getByRole('button',{name:'Finish my day',exact:true}).click();
  await sheet.waitFor({state:'hidden'});
  assert.equal((await saved()).entries['day:'+today+':ritual-closed'],'true');
  assert.equal((await saved()).entries['day:'+today+':evening-note'],'The meeting went well');
  await page.getByRole('button',{name:'Home — show notebook cover'}).click();
  await page.locator('.cover-book').waitFor();
  assert.equal(await page.locator('#modal').evaluate(el=>el.open),false);
  await enterDay();
  await clickAction('prev');await clickAction('prev');
  await clickAction('close-day-ritual');await sheet.waitFor();
  await sheet.getByText(/Park work for Monday/).waitFor();
  const fridayRow=sheet.locator('.ritual-task-line',{hasText:'Friday work report'});await fridayRow.getByText('Another day',{exact:true}).click();await fridayRow.getByRole('button',{name:'Move to Monday',exact:true}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.find(t=>t.id==='friday')?.date==='2026-12-21');
  assert.equal((await saved()).tasks.length,fixtures.length);
  await sheet.getByRole('button',{name:'Back to calendar'}).click();
  await clickAction('next');await clickAction('next');await clickAction('next');
  await clickAction('open-day-ritual');await sheet.waitFor();
  await sheet.locator('.ritual-week-glance').getByText('This week · 2 appointments').waitFor();
  await sheet.locator('.ritual-week-glance summary').click();
  await sheet.locator('.ritual-week-glance li').getByText('Midweek review',{exact:false}).waitFor();
  await sheet.locator('[data-ritual-strip="meal"]').getByText('Synthetic pasta').waitFor();
  await sheet.locator('[data-ritual-strip="habits"]').getByText('0 of 1 complete').waitFor();
  await changePagePref('open','meal',false);await sheet.locator('[data-ritual-strip="meal"]').waitFor({state:'hidden'});
  assert.ok((await saved()).events.some(e=>e.id==='dinner'));
  await sheet.getByRole('button',{name:'Back to calendar'}).click();
  await clickAction('open-day-ritual');await sheet.waitFor();
  await sheet.locator('[data-ritual-strip="meal"]').waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log(name+': ritual moves, shared priority/intention/reflection persistence, List/Timeline/Now/overlap, event edit, separate highlights and responsive containment passed');
  await page.close();
 }
}finally{await browser.close();}

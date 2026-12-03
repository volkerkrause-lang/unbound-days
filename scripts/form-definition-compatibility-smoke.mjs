import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
try{
 for(const [device,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['mobile',390,844]]){
  const touch=device!=='desktop';
  const browserOptions={viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY};
  let page=await browser.newPage(browserOptions);
  const activate=locator=>touch?locator.tap():locator.press('Enter');
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  // Keep all test writes in this isolated browser; never access an account.
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
  const legacy={version:1,title:'Legacy sheet',components:[{type:'note',id:'original-note',title:'Notes',size:'wide'}]};
  const future=JSON.stringify({version:2,title:'Future sheet',components:[{type:'future-field',id:'future-note'}]});
  const entries={
   'form:legacy-sheet:type':'custom','form:legacy-sheet:title':'Legacy sheet','form:legacy-sheet:custom-definition':JSON.stringify(legacy),'form:legacy-sheet:custom:original-note:value':'Existing answer',
   'form:future:type':'custom','form:future:title':'Future sheet','form:future:custom-definition':future,'form:future:custom:future-note:value':'Protected answer'
  };
  await page.goto(url);
  await page.evaluate(entries=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[],selectedCalendars:[]},trash:[],bookmarks:[]}));
  },entries);
  const openForms=async()=>{
   await page.reload();
   await page.locator('[data-action="open"]').click();
   await page.locator('[data-section="goals"]').first().click();
   await page.locator('[data-planner-choice="custom"]').click();
  };
  await openForms();
  await page.locator('[data-planner-open="future"]').first().click();
  await page.getByText('Your saved layout and answers have been kept.',{exact:false}).waitFor();
  assert.equal(await page.locator('[data-custom-add], [data-template-save], [data-custom-layout]').count(),0);
  await page.locator('[data-custom-library]').click();
  await page.locator('[data-planner-open="legacy-sheet"]').first().click();
  assert.equal(await page.locator('.custom-note').inputValue(),'Existing answer');
  await page.locator('.custom-note').fill('Updated legacy answer');
  assert.equal(await page.getByRole('group',{name:'Form mode'}).getByRole('button',{name:'Design'}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('.custom-picker-group').count(),4);
  assert.equal(await page.locator('[data-custom-add]').count(),10);
  await activate(page.locator('[data-custom-add="checklist"]'));
  await page.getByRole('textbox',{name:'Checklist item',exact:true}).fill('Keep my place');
  const use=page.getByRole('group',{name:'Form mode'}).getByRole('button',{name:'Use'});
  await activate(use);
  assert.equal(await use.getAttribute('aria-pressed'),'true');
  if(!touch)assert.equal(await use.evaluate(el=>el===document.activeElement),true);
  assert.equal(await page.locator('[data-custom-add], [data-custom-item-label], [data-custom-move]').count(),0);
  await activate(page.getByRole('button',{name:'Keep my place',exact:true}));
  assert.equal(await page.getByRole('button',{name:'Keep my place',exact:true}).getAttribute('aria-pressed'),'true');
  await openForms();
  await page.locator('[data-planner-open="legacy-sheet"]').first().click();
  assert.equal(await page.locator('.custom-note').inputValue(),'Updated legacy answer');
  assert.equal(await use.getAttribute('aria-pressed'),'true');
  assert.equal(await page.getByRole('button',{name:'Keep my place',exact:true}).getAttribute('aria-pressed'),'true');
  await activate(page.getByRole('group',{name:'Form mode'}).getByRole('button',{name:'Design'}));
  assert.equal(await page.getByRole('textbox',{name:'Checklist item',exact:true}).inputValue(),'Keep my place');
  assert.equal(await page.locator('.custom-component-library').evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
  const order=()=>page.locator('[data-custom-component]').evaluateAll(nodes=>nodes.map(el=>el.dataset.customComponent));
  const [noteId,listId]=await order();
  const grip=page.locator(`[data-custom-drag="${listId}"]`),target=page.locator(`[data-custom-drop="${noteId}"]`);
  await target.evaluate(el=>el.scrollIntoView({block:'start'}));
  const g=await grip.boundingBox(),t=await target.boundingBox();
  const start={x:Math.round(g.x+g.width/2),y:Math.round(g.y+g.height/2)},end={x:Math.round(t.x+t.width/2),y:Math.round(t.y+Math.min(26,t.height/4))};
  if(touch){
   const cdp=await page.context().newCDPSession(page);
   const dispatch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
   await dispatch('touchStart',[start]);await dispatch('touchMove',[end]);
   assert.equal(await target.getAttribute('data-drop-position'),'before');
   await dispatch('touchCancel',[]);
   assert.deepEqual(await order(),[noteId,listId]);
   assert.equal(await target.getAttribute('data-drop-position'),null);
   await dispatch('touchStart',[start]);await dispatch('touchMove',[end]);
   assert.equal(await target.getAttribute('data-drop-position'),'before');
   await dispatch('touchEnd',[]);
   await cdp.detach();
  }else{
   await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:8});
   assert.equal(await target.getAttribute('data-drop-position'),'before');
   await page.mouse.up();
  }
  assert.deepEqual(await order(),[listId,noteId]);
  const moveDown=page.locator(`[data-custom-move="${listId}"][data-direction="1"]`);
  if(!touch){
   await moveDown.press('Enter');
   assert.equal(await moveDown.evaluate(el=>el===document.activeElement),true);
   assert.deepEqual(await order(),[noteId,listId]);
   // Reorder again without having to find the control after the page rerenders.
   await page.locator(`[data-custom-move="${listId}"][data-direction="-1"]`).press('Enter');
  }
  await openForms();
  await page.locator('[data-planner-open="legacy-sheet"]').first().click();
  assert.deepEqual(await order(),[listId,noteId]);
  if(touch){
   // Start the next scenario in a new context so raw CDP touch injection and
   // cancelled pointers cannot influence Playwright's touchscreen gestures.
   const snapshot=await page.evaluate(()=>localStorage.getItem('unbound-days-v1'));
   await page.close();page=await browser.newPage(browserOptions);
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
   assert.ok(snapshot&&JSON.parse(snapshot).entries['form:legacy-sheet:type']);
   await page.addInitScript(snapshot=>{
    // Populate storage once, before the application or its recovery mirror.
    if(sessionStorage.getItem('form-layout-fixture'))return;
    sessionStorage.setItem('form-layout-fixture','seeded');
    localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
    localStorage.setItem('unbound-days-v1',snapshot);
   },snapshot);
   await page.goto(url);
   await openForms();
   await page.locator('[data-planner-open="legacy-sheet"]').first().click();
  }
  await page.locator('[data-custom-position]').selectOption(listId);
  await page.locator("[data-custom-position]").blur();
  await page.locator('[data-custom-add="heading"]').scrollIntoViewIfNeeded();
  await activate(page.locator('[data-custom-add="heading"]'));
  await page.locator('[data-custom-title][value="New section"]').waitFor({timeout:5000});
  assert.deepEqual((await order()).slice(1),[listId,noteId]);
  const [headingId]=await order();
  await page.locator(`[data-custom-title="${headingId}"]`).fill('Weekly plan');
  for(const id of [listId,noteId])await page.locator(`[data-custom-width="${id}"]`).selectOption('compact');
  const gap=await page.evaluate(([a,b])=>{
   const r=document.querySelector(`[data-custom-component="${a}"]`).getBoundingClientRect();
   const s=document.querySelector(`[data-custom-component="${b}"]`).getBoundingClientRect();
   return {sameLine:Math.abs(r.top-s.top)<3,left:r.left<s.left,stacked:r.bottom<=s.top};
  },[listId,noteId]);
  if(device==='mobile')assert.equal(gap.stacked,true);
  else assert.deepEqual(gap,{sameLine:true,left:true,stacked:false});
  if(!touch){
   const newGrip=page.locator('[data-custom-drag-add="divider"]');
   await newGrip.scrollIntoViewIfNeeded();
   const a=await newGrip.boundingBox(),b=await page.locator(`[data-custom-component="${headingId}"]`).boundingBox();
   await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/4,{steps:12});
   assert.equal(await page.locator(`[data-custom-component="${headingId}"]`).getAttribute('data-drop-position'),'before');
   await page.mouse.up();
   assert.deepEqual((await order()).slice(1),[headingId,listId,noteId]);
  }
  await activate(page.getByRole('group',{name:'Form mode'}).getByRole('button',{name:'Use'}));
  await openForms();
  await page.locator('[data-planner-open="legacy-sheet"]').first().click();
  assert.equal(await page.getByRole('heading',{name:'Weekly plan',exact:true}).count(),1);
  if(!touch)assert.equal(await page.locator('hr.custom-structure-divider').count(),1);
  assert.equal(await page.locator(`[data-custom-component="${noteId}"]`).evaluate(el=>el.classList.contains('size-compact')),true);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  assert.equal(saved['form:future:custom-definition'],future);
  assert.equal(saved['form:future:custom:future-note:value'],'Protected answer');
  assert.equal(JSON.parse(saved['form:legacy-sheet:custom-definition']).components.find(c=>c.type==='note').id,'original-note');
  assert.deepEqual(errors,[]);
  console.log(device+': Drag placement, section headings and responsive widths verified; saved data preserved');
  await page.close();
 }
}finally{await browser.close();}

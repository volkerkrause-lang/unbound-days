import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('direct-tab-fixture'))return;
   sessionStorage.setItem('direct-tab-fixture','yes');
   const budget={version:1,active:'2040-05',months:{'2040-05':{name:'Travel costs',confirmed:true,mode:'simple',categories:[{id:'travel',name:'Travel',kind:'expense',items:[{id:'train',name:'Train tickets',planned:4000,frequency:'One-off'}]}]}},goals:[],debts:[]};
   const entries={'form:qa:type':'household-budget','form:qa:title':'Travel budget','form:qa:pinned':'yes','budget:qa:data':JSON.stringify(budget)};
   const settings={cover:0,favorites:[],navigationOrder:['calendar','form:qa','goals','tasks','launchpad'],customTabs:[{formKey:'qa',id:'qa-tab',label:'Travel budget'}]};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings,trash:[],bookmarks:[]}));
  });
  const open=async()=>{await page.goto(url);const cover=page.locator('[data-action="open"]');await cover.or(tab('calendar')).first().waitFor();if(await cover.isVisible())await cover.click();await tab('calendar').waitFor();};
  const tab=id=>page.locator(`.section-tabs [data-nav-tab-id="${id}"]`);
  const order=()=>page.locator('.section-tabs [data-nav-tab-id]').evaluateAll(elements=>elements.map(el=>el.dataset.navTabId));
  const local=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  await open();
  const dragged=tab('form:qa'),target=tab('calendar'),grip=dragged.locator('[data-notebook-tab-grip]');
  await grip.waitFor();
  const end=await target.boundingBox();
  if(name==='desktop')await dragged.dragTo(target,{targetPosition:{x:7,y:end.height/2}});
  else{
   const session=await page.context().newCDPSession(page),start=await grip.boundingBox();
   const point={x:start.x+start.width/2,y:start.y+start.height/2};
   const release={x:end.x+7,y:end.y+end.height/2};
   const trace=()=>page.evaluate(()=>window.tabPointerTrace);
   await page.evaluate(()=>{window.tabPointerTrace=[];for(const type of ['pointerdown','pointerup','pointercancel','contextmenu'])document.addEventListener(type,e=>window.tabPointerTrace.push({type,isTrusted:e.isTrusted}),true);});
   assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.matches('[data-notebook-tab-grip]'),point),true,'drag grip must not be covered or clipped');
   assert.equal(await grip.evaluate(el=>getComputedStyle(el).touchAction),'none');
   const move=async(start,end)=>{for(let i=1;i<=8;i++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(end.x-start.x)*i/8,y:start.y+(end.y-start.y)*i/8}]});};
   const before=await order();
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   await move(point,release);
   await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
   assert.deepEqual(await order(),before,'a cancelled drag must not change order');
   assert.equal(await dragged.getAttribute('data-tab-dragging'),null);
   assert.equal(await target.getAttribute('data-tab-drop'),null);
   await page.evaluate(()=>{window.tabPointerTrace=[];});
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   await page.waitForTimeout(650); // Hold as on a phone, rather than an immediate simulated mouse drag.
   await move(point,release);
   assert.equal(await target.getAttribute('data-tab-drop'),'before','drop marker must be on the intended neighbour');
   assert.equal(await dragged.getAttribute('data-tab-dragging'),'true');
   await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.deepEqual(await trace(),[{type:'pointerdown',isTrusted:true},{type:'pointerup',isTrusted:true}],'dragging from grip should reach pointerup without browser cancellation');
   if(name==='phone'){
    const strip=page.locator('.section-tabs');
    await strip.evaluate(el=>{el.scrollLeft=0;});
    const label=await target.boundingBox(),point={x:label.x+22,y:label.y+label.height/2};
    assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-nav-tab-id]')?.dataset.navTabId,point),'calendar');
    assert.equal(await page.evaluate(({x,y})=>!!document.elementFromPoint(x,y)?.closest('[data-notebook-tab-grip]'),point),false);
    await page.evaluate(()=>{window.tabPointerTrace=[];});
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await move(point,{x:point.x-97,y:point.y});
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForFunction(()=>document.querySelector('.section-tabs').scrollLeft>10);
    assert.equal((await trace()).some(e=>e.type==='pointercancel'&&e.isTrusted),true,'the label swipe should be a native scroll');
   }
   await session.detach();
  }
  await page.waitForFunction(()=>document.querySelector('.section-tabs [data-nav-tab-id]')?.dataset.navTabId==='form:qa');
  assert.deepEqual((await order()).slice(0,2),['form:qa','calendar']);
  assert.equal((await local()).settings.navigationOrder[0],'form:qa');
  assert.equal(await target.getAttribute('aria-current'),'page');
  await dragged.focus();await page.keyboard.press('Alt+Shift+ArrowRight');
  assert.deepEqual((await order()).slice(0,2),['calendar','form:qa']);
  assert.equal(await dragged.evaluate(el=>document.activeElement===el),true);
  await open();assert.deepEqual((await order()).slice(0,2),['calendar','form:qa']);
  const dataBefore=(await local()).entries['budget:qa:data'];
  await page.getByRole('button',{name:'Manage notebook tabs'}).click();
  const managerRow=page.locator('[data-nav-manager-id="form:qa"]');
  assert.equal(await managerRow.locator('input[data-nav-label]').isVisible(),false);
  await managerRow.getByRole('button',{name:/^Options for /}).click();
  await managerRow.getByLabel('Name',{exact:true}).fill('Test renamed tab');
  await managerRow.getByLabel('Name',{exact:true}).press('Tab');
  await managerRow.getByLabel('Icon',{exact:true}).selectOption('budget');
  await managerRow.getByLabel('Colour',{exact:true}).selectOption('sage');
  assert.equal(await managerRow.locator('[data-nt-label]').textContent(),'Test renamed tab');
  assert.equal(await managerRow.locator('.nt-row-icon').textContent(),'£');
  assert.equal(await managerRow.getAttribute('data-manager-tone'),'sage');
  assert.equal(await managerRow.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  if(process.env.NT_SCREENSHOT&&name==='phone')await page.screenshot({path:process.env.NT_SCREENSHOT});
  await managerRow.getByRole('button',{name:/^Unpin tab:/}).click();
  assert.equal(await dragged.count(),0);
  assert.equal((await local()).entries['budget:qa:data'],dataBefore);
  await tab('goals').click();
  await page.locator('[data-planner-choice="forms"]').click();
  await page.locator('[data-planner-open="qa"]').first().click();
  assert.equal(await page.locator('[data-budget-field=planned][data-budget-item=train]').inputValue(),'40.00');
  assert.deepEqual(errors,[]);
  console.log(name+': direct drag, keyboard reorder, reload, and unpin without data loss passed');
  await page.close();
 }
} finally {await browser.close();}

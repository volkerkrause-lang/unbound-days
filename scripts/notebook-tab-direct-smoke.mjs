import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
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
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   for(let i=1;i<=6;i++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+(end.x+7-point.x)*i/6,y:end.y+end.height/2}]});
   await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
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
  await page.locator('[data-nav-manager-id="form:qa"]').getByRole('button',{name:'Remove tab',exact:true}).click();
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

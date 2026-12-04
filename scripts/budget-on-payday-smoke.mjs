import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,950],['iPad',820,1180],['Android phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const origin=new URL(url).origin;
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('budget-on-payday-fixture'))return;
   sessionStorage.setItem('budget-on-payday-fixture','yes');
   const expense=(id,name,planned)=>({id,name,planned,dueDay:26,fixed:true,frequency:'Monthly'});
   const may={name:'May 2027',openingBalance:0,mode:'simple',categories:[
    {id:'income',name:'Income',kind:'income',items:[{id:'salary',name:'Salary',planned:250000,frequency:'Monthly'}]},
    {id:'fixed',name:'Fixed bills',kind:'expense',items:[expense('support','Family transfer',40000),expense('phone','Fixed-date bill',2000)]}
   ]};
   const june={...may,name:'June 2027',view:'cashflow',openingBalance:5000,categories:may.categories.map(c=>({...c,items:c.items.map(i=>({...i,id:i.id+'-jun',recurringId:i.id}))}))};
   const budget={version:1,active:'2027-05',paydayMode:'last-working-day',months:{'2027-05':may,'2027-06':june},goals:[],debts:[]};
   const entries={'form:qa:type':'household-budget','form:qa:title':'Sample budget','form:qa:pinned':'yes','budget:qa:data':JSON.stringify(budget)};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0},trash:[],bookmarks:[]}));
  });
  await page.clock.setFixedTime(new Date('2027-05-29T12:00:00Z'));
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]:visible');
   const tab=page.locator('[data-nav-tab-id="form:qa"]:visible');
   await cover.or(tab).first().waitFor();if(await cover.count())await cover.first().click();
   await tab.first().click();
  };
  await open();
  const support=page.locator('[data-budget-entry="support"]'),phone=page.locator('[data-budget-entry="phone"]');
  const timing=support.getByLabel('Payment timing',{exact:true});
  await support.locator('.budget-entry-toggle').click();
  await timing.selectOption({label:'On payday'});
  assert.equal(await timing.inputValue(),'payday');
  assert.equal(await support.locator('[data-budget-field="dueDay"]').count(),0);
  assert.equal(await phone.locator('[data-budget-field="dueDay"]').inputValue(),'26');
  assert.equal(await timing.evaluate(field=>{
   const row=field.closest('.budget-entry-shell'),a=field.getBoundingClientRect(),b=row.getBoundingClientRect();
   return a.left>=b.left-1&&a.right<=b.right+1;
  }),true,'the payday selector fits inside its row');
  const status=page.getByRole('button',{name:'Payday forecast',exact:true});
  await status.click();
  assert.match(await page.locator('.budget-cashflow-heading h3').textContent(),/28 May.*29 Jun/);
  const supportDay=()=>page.locator('.budget-cashflow-step').filter({hasText:'Family transfer'});
  const phoneDay=()=>page.locator('.budget-cashflow-step').filter({hasText:'Fixed-date bill'});
  assert.equal(await supportDay().count(),1,'exclude the following payday from this cycle');
  assert.match(await supportDay().locator('.budget-cashflow-date').textContent(),/28 May/);
  assert.match(await phoneDay().locator('.budget-cashflow-date').textContent(),/26 Jun/);
  assert.equal(await page.locator('[data-budget-cycle-end]').textContent(),'£2,080.00');
  await open();
  assert.match(await supportDay().locator('.budget-cashflow-date').textContent(),/28 May/);
  await page.getByRole('button',{name:'Next budget month'}).click();
  assert.equal(await supportDay().count(),1);
  assert.match(await supportDay().locator('.budget-cashflow-date').textContent(),/30 Jun/);
  assert.match(await phoneDay().locator('.budget-cashflow-date').textContent(),/26 Jul/);
  assert.deepEqual(errors,[]);
  console.log(name+': payment tracks England payday, fixed day unchanged, saved setting and rollover passed');
  await page.close();
 }
}finally{await browser.close();}

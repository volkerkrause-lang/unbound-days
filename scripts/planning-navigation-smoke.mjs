import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
const user={id:'00000000-0000-4000-8000-000000000042',email:'planning@example.test',app_metadata:{provider:'email'},user_metadata:{},aud:'authenticated'};
const token={access_token:'synthetic.access.token',refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user};
const key='unbound-days-v1-account-'+user.id;
const active='2026-12';
const storedBudget=JSON.stringify({version:1,active,months:{[active]:{name:'My saved December budget',confirmed:true,mode:'simple',categories:[{id:'income',name:'Income',kind:'income',items:[{id:'salary',name:'Verified fixture',planned:9500}]}]}},goals:[],debts:[]});
try{
 for(const width of [390,820,1366]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<900,reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin===new URL(url).origin)return r.continue();
   if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){
    if(u.pathname==='/auth/v1/user')return r.fulfill({json:user});
    return r.fulfill({status:503,json:{message:'Fixture cloud unavailable'}});
   }
   return r.abort();
  });
  await page.addInitScript(({key,token,storedBudget})=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(token));
   if(localStorage.getItem(key))return;
   localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],collections:[],habits:[],entries:{
    'form:budget-test:type':'household-budget','form:budget-test:title':'My saved December budget','form:budget-test:pinned':'yes','budget:budget-test:data':storedBudget,
    'form:unused:type':'household-budget','form:unused:title':'Old empty budget'
   },ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[],selectedCalendars:[],ink:'#313a41'}}));
  },{key,token,storedBudget});
  await page.goto(url);
  const button=name=>page.getByRole('button',{name,exact:true});
  const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
  await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
  await planning.click();
  await page.locator('[data-planner-choice="forms"]').click();
  await button('Back to Planning Tools').click();
  await page.locator('[data-planner-choice="forms"]').click();
  const category=id=>page.locator(`#planner-catalogue .planner-category-card[data-planner-category="${id}"]`);
  for(const [id,tools] of [
   ['growth',[['DIY Workshop','Back to Self Improvement']]],
   ['learning',[['Flashcard Studio','Back to Category']]],
   ['travel',[['Travel Planner','Back to Holiday and Travel'],['Packing List','Back to Holiday and Travel']]],
   ['home',[['Shopping List','Back to Home'],['Moving Planner','Back to Home Folder']]],
   ['cooking',[['Meal & Recipe Planner','Back to Cooking & Food']]],
   ['health',[['Gym Workout Planner','Back to Health and Fitness']]],
   ['money',[['Budget Planner','Back to Money and Finances']]]
  ]){
   await category(id).click();
   await button('Back to Categories').waitFor();
   assert.equal(await button('Back to Planning Tools').count(),0);
   if(id==='growth')assert.equal(await page.locator('[data-planner-choice=learning]').count(),0);
   for(const [tool,back] of tools){
    await page.locator('#planner-catalogue .planner-card').filter({has:page.getByText(tool,{exact:true})}).click();
    if(id==='money'){
     await page.getByRole('spinbutton',{name:'Planned amount'}).first().waitFor();
     assert.equal(await page.getByRole('spinbutton',{name:'Planned amount'}).first().inputValue(),'95.00');
     assert.equal(await button('Retry').count(),0);
    }
    await button(back).click();
    await page.locator('#planner-catalogue .planner-card').filter({has:page.getByText(tool,{exact:true})}).waitFor();
   }
   await button('Back to Categories').click();
   await category(id).waitFor();
  }
  const pinned=page.locator('.section-tabs [data-planner-open="budget-test"]');
  await pinned.click();
  assert.equal(await page.getByRole('spinbutton',{name:'Planned amount'}).first().inputValue(),'95.00');
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).entries,key);
  assert.equal(saved['budget:budget-test:data'],storedBudget);
  assert.equal(saved['budget:unused:data'],undefined);
  assert.equal(Object.keys(saved).filter(k=>/^form:.*:type$/.test(k)&&saved[k]==='household-budget').length,2);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width+': all category return links and both saved-budget entry points verified');
 }
} finally {await browser.close();}

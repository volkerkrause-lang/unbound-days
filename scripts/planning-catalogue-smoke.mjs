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
   if(sessionStorage.getItem('catalogue-fixture'))return;
   sessionStorage.setItem('catalogue-fixture','yes');
   const entries={'form:old:type':'normal-day','form:old:title':'Old daily plan','form:old:section-0':'Keep the original writing','form:old:flow-context':'Keep these edited details'};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  await page.goto(url);
  const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
  await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
  const catalogue=async()=>{await planning.click();await page.locator('[data-planner-choice="forms"]').click();};
  await catalogue();
  const names=await page.locator('#planner-catalogue .planner-category-heading strong').allTextContents();
  assert.deepEqual(names,['Create a Survey','Self Improvement','Skills','Relationship','Friends and Family','Holiday and Travel','Money and Finances','Home','Cooking & Food','Health and Fitness','Career','Learning']);
  const icons=await page.locator('#planner-catalogue .planner-category-icon').evaluateAll(svg=>svg.map(el=>el.innerHTML));
  assert.equal(new Set(icons).size,12);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  const old=page.locator('[data-planner-open="old"]').first();
  await old.click();await page.locator('[data-entry="form:old:flow-context"]').waitFor();
  assert.equal(await page.locator('[data-entry="form:old:flow-context"]').inputValue(),'Keep these edited details');
  assert.equal(await page.locator('[data-entry="form:old:section-0"]').inputValue(),'Keep the original writing');
  await catalogue();
  const categories={
   growth:[],skills:['DIY Workshop'],relationship:[],family:[],travel:['Travel Planner','Packing List'],money:['Budget Planner','Savings Finder'],home:['Shopping List','Moving Planner'],cooking:['Meal & Recipe Planner'],health:['Gym Workout Planner'],work:[],learning:['Flashcard Studio']
  };
  const root=page.locator('#planner-catalogue');
  for(const [id,tools] of Object.entries(categories)){
   await root.locator(`[data-planner-category="${id}"]`).click();
   assert.deepEqual(await root.locator('.planner-card strong').allTextContents(),tools);
   if(!tools.length)await root.getByRole('button',{name:'Build Your Own',exact:true}).waitFor();
   await page.getByRole('button',{name:'Back to Categories',exact:true}).click();
  }
  for(const [query,id,view] of [
   ['travel booking','[data-planner-choice="travel"]','.travel-planner'],
   ['recipe','[data-planner-choice="meals"]','.meal-planner'],
   ['pack','[data-planner-template="pack-go"]','.pack-go'],
   ['budget','[data-planner-template="household-budget"]','.budget-planner'],
   ['relocation','[data-planner-template="moving-planner"]','.moving-planner,.move-v2,.move-planner'],
   ['gym','[data-planner-template="gym"]','[data-gym-add]']
  ]){
   await page.locator('#planner-search').fill(query);
   await root.locator(id).click();
   await page.locator(view).first().waitFor();
   await catalogue();
  }
  await page.locator('#planner-search').fill('normal day');
  assert.equal(await root.locator('[data-planner-template="normal-day"]').count(),0);
  const entries=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  assert.equal(entries['form:old:section-0'],'Keep the original writing');
  assert.equal(entries['form:old:deleted'],undefined);
  assert.deepEqual(errors,[]);
  console.log(name+': twelve illustrated categories, six working launchers, new search and legacy form preservation passed');
  await page.close();
 }
} finally {await browser.close();}

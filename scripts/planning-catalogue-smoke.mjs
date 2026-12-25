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
  const catalogue=async()=>{await planning.click();await page.locator('#planner-catalogue').waitFor();};
  await catalogue();
  const names=await page.locator('#planner-catalogue .library-filter').allTextContents();
  assert.deepEqual(names,['All Tools','Food & Cooking','Home & Garden','Travel','Finances','Health & Fitness','Learning','Planning & Projects']);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  const old=page.locator('[data-planner-open="old"]').first();
  await page.locator('[data-library-saved]>summary').click();await old.click();await page.locator('[data-entry="form:old:flow-context"]').waitFor();
  assert.equal(await page.locator('[data-entry="form:old:flow-context"]').inputValue(),'Keep these edited details');
  assert.equal(await page.locator('[data-entry="form:old:section-0"]').inputValue(),'Keep the original writing');
  await catalogue();
  const categories={home:['DIY Workshop','Moving Planner','Plant by Plant'],travel:['Packing List','Travel Planner'],money:['Budget Planner','Savings Finder'],cooking:['Meal & Recipe Planner','Shopping List'],health:['Gym Workout Planner'],learning:['DIY Workshop','Flashcard Studio'],planning:['Build Your Own','Moving Planner','Shared Notes','Survey Studio']};
  const root=page.locator('#planner-catalogue');
  for(const [id,tools] of Object.entries(categories)){
   await root.locator(`[data-planner-category="${id}"]`).click();
   assert.deepEqual((await root.locator('.planner-card strong').allTextContents()).sort(),tools.sort());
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
  await page.locator('#planner-search').fill('whole day');
  assert.equal(await root.locator('[data-planner-template="normal-day"]').count(),1);
  const entries=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  assert.equal(entries['form:old:section-0'],'Keep the original writing');
  assert.equal(entries['form:old:deleted'],undefined);
  assert.deepEqual(errors,[]);
  console.log(name+': twelve illustrated categories, six working launchers, new search and legacy form preservation passed');
  await page.close();
 }
} finally {await browser.close();}

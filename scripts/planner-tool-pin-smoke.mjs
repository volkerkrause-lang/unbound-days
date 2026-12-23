import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const width of [390,820,1366]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<900,reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
  await page.goto(url);
  const button=name=>page.getByRole('button',{name,exact:true});
  const cover=page.locator('[data-action=open]'),planning=page.locator('.section-tabs [data-section=goals]');
  await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
  await planning.click();
  await page.locator('[data-planner-choice=forms]').click();
  const root=page.locator('#planner-catalogue');
  const category=id=>root.locator(`.planner-category-card[data-planner-category="${id}"]`);
  const tabs=[
   ['travel','Travel Planner','travel','.travel-planner'],
   ['travel','Packing List','pack-go','.pack-go'],
   ['home','Moving Planner','moving-planner','.moving-planner,.move-v2,.move-planner'],
   ['home','Shopping List','shopping','.shopping-sheet'],
   ['health','Gym Workout Planner','gym','[data-gym-add]'],
   ['cooking','Meal & Recipe Planner','meals','.meal-planner'],
   ['learning','Flashcard Studio','learning','[data-learning-sheet]'],
   ['money','Budget Planner','household-budget','.budget-planner']
  ];
  const tab=id=>page.locator(`.section-tabs [data-nav-tab-id="tool:${id}"]`);
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  for(const [cat,label,id] of tabs){
   await category(cat).click();
   const tile=root.locator('.planner-tool-tile').filter({has:page.getByText(label,{exact:true})});
   await tile.getByRole('button',{name:'Pin to tabs: '+label,exact:true}).click();
   await tab(id).waitFor();
   await tile.getByRole('button',{name:'Unpin tab: '+label,exact:true}).waitFor();
   assert.equal(Object.keys((await state()).entries).filter(k=>/^form:.*:type$/.test(k)).length,0,'pinning the tool must not create a blank form');
   await button('Back to Categories').click();
  }
  for(const [,label,id,selector] of tabs){
   await tab(id).click();await page.locator(selector).first().waitFor();
   if(id==='learning')await page.getByText('Ringbound Flashcard Studio',{exact:true}).waitFor();
  }
  const pins=(await state()).settings.plannerToolTabs;assert.equal(Object.values(pins).filter(v=>v==='visible').length,8);
  await page.reload();await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
  for(const [,,id] of tabs)await tab(id).waitFor();
  await planning.click();await page.locator('[data-planner-choice=forms]').click();await category('travel').click();
  const before=(await state()).entries;
  await root.getByRole('button',{name:'Unpin tab: Packing List',exact:true}).click();
  assert.equal(await tab('pack-go').count(),0);
  assert.deepEqual((await state()).entries,before,'unpinning must not delete saved form content');
  await button('Back to Categories').click();
  await category('surveys').click();await root.locator('a.planner-survey-card').click();
  await page.getByRole('link',{name:'Back to Categories',exact:true}).click();
  await category('surveys').waitFor();await category('learning').waitFor();
  assert.deepEqual(errors,[]);
  console.log(width+': eight pins persist and open their tools; unpin preserves data; Survey Studio returns to categories.');
  await page.close();
 }
}finally{await browser.close();}

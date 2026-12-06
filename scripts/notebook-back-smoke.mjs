import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[390,844],[820,1180],[1366,1024]]){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  page.setDefaultTimeout(15000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const visual=async locator=>{
   await locator.waitFor();
   return locator.evaluate(el=>{
    const s=getComputedStyle(el),a=getComputedStyle(el,'::before');
    return [s.backgroundColor,s.color,s.borderRadius,s.fontSize,s.minHeight,a.maskImage];
   });
  };
  await page.goto(url);
  const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
  await cover.or(planning).first().waitFor();
  if(await cover.isVisible())await cover.click();
  await planning.click();
  await page.locator('[data-planner-choice="forms"]').first().click();
  const baseline=await visual(page.getByRole('button',{name:'Back to Planning Tools',exact:true}));
  assert.equal(baseline[4],'44px');assert.match(baseline[5],/^url/);
  await page.locator('[data-planner-category="travel"]').click();
  const backCategories=page.getByRole('button',{name:'Back to categories',exact:true});
  assert.deepEqual(await visual(backCategories),baseline);
  await page.locator('[data-planner-choice="travel"]').click();
  const backTravel=page.getByRole('button',{name:'Back to Holiday and Travel',exact:true});
  assert.deepEqual(await visual(backTravel),baseline);
  await page.getByRole('button',{name:/My Travel Ideas/}).click();
  const travelHome=page.getByRole('button',{name:'Back to Travel Planner',exact:true});
  assert.deepEqual(await visual(travelHome),baseline);
  await travelHome.click();
  await backTravel.click();
  await backCategories.click();
  await page.locator('[data-planner-category="home"]').click();
  await page.locator('[data-planner-choice="shopping"]').click();
  const shoppingBack=page.getByRole('button',{name:'Back to Home forms',exact:true});
  assert.deepEqual(await visual(shoppingBack),baseline);
  await shoppingBack.click();
  await page.getByRole('heading',{name:'Home',exact:true}).waitFor();
  await page.goto(new URL('surveys.html',url).href);
  const surveysBack=page.getByRole('link',{name:'Back to notebook',exact:true});
  assert.deepEqual(await visual(surveysBack),baseline);
  await surveysBack.click();
  assert.equal(new URL(page.url()).pathname,'/');
  console.log(`Shared Back appearance and destinations verified at ${width}×${height}`);
  await page.close();
 }
}finally{await browser.close();}

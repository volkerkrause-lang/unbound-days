import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[320,690],[820,1180],[1366,930]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{
   const cover=page.locator('[data-action=open]'),planning=page.locator('.section-tabs [data-section=goals]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();
   const choices=page.locator('.planner-choice>button');
   assert.deepEqual(await choices.locator('strong').allTextContents(),['Build Your Own','Choose Your Planning Tool']);
   assert.equal(await page.locator('[data-planner-skills-shortcut]').count(),0);
   await page.locator('[data-planner-choice=forms]').click();
   await page.locator('.planner-category-card[data-planner-category=skills]').click();
   await page.getByRole('heading',{name:'Skills',exact:true}).waitFor();
   await page.locator('#planner-catalogue [data-planner-choice=diy]').click();
  };
  await page.goto(url);await open();
  const book=page.locator('.diy-workshop');
  await book.getByText('0% complete',{exact:true}).waitFor();
  assert.equal(await book.locator('.diy-index-chapter').count(),15);
  await page.getByRole('button',{name:'Back to Skills',exact:true}).click();
  await page.getByRole('heading',{name:'Skills',exact:true}).waitFor();
  await page.getByRole('button',{name:'Back to Categories',exact:true}).click();
  await page.locator('.planner-category-card[data-planner-category=growth]').click();
  assert.equal(await page.locator('#planner-catalogue [data-planner-choice=diy]').count(),0);
  await page.getByRole('button',{name:'Back to Categories',exact:true}).click();
  await page.locator('.planner-category-card[data-planner-category=skills]').click();
  await page.locator('#planner-catalogue [data-planner-choice=diy]').click();
  assert.equal(await book.evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
  await book.getByRole('button',{name:/start the first chapter/i}).click();
  await book.getByRole('heading',{name:'Measure twice'}).waitFor();
  assert.equal(await book.getByRole('link',{name:/watch on youtube/i}).getAttribute('href'),'https://www.youtube.com/watch?v=Ioo4a2-9NI0');
  assert.equal(await book.evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
  await book.getByRole('button',{name:'120 mm'}).click();
  await book.getByText(/not quite/i).waitFor();
  assert.equal(await book.locator('progress').getAttribute('value'),'0');
  for(const item of ['read','practice-0','practice-1']){
   const marker=book.locator('[data-diy-mark="'+item+'"]');
   await marker.click();
   await book.locator('[data-diy-mark="'+item+'"][aria-pressed=true]').waitFor();
  }
  await book.getByRole('button',{name:'125 mm'}).click();
  await book.getByText('True Measure medal earned').waitFor();
  assert.equal(await book.locator('progress').getAttribute('value'),'4');
  await page.reload();await open();
  await book.locator('progress[value="4"]').waitFor();
  await book.getByRole('button',{name:/measure twice/i}).click();
  await book.getByText('True Measure medal earned').waitFor();
  await book.getByRole('button',{name:/next chapter/i}).click();
  await book.getByRole('heading',{name:'Patch holes, cracks and dents'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log(width+'×'+height+': catalogue, book flow, feedback, medal and reload passed');
  await page.close();
 }
}finally{await browser.close();}

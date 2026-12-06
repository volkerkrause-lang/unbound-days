import {chromium} from 'playwright';
import assert from 'node:assert/strict';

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
  const navigate=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();
   if(await cover.isVisible())await cover.click();
   await planning.click();
   await page.locator('[data-planner-choice="custom"]').click();
  };
  await page.goto(url);await navigate();
  const back=page.getByRole('button',{name:'Back to Planning Tools',exact:true});
  await back.click();
  await page.locator('[data-planner-choice="custom"]').click();
  const create=page.getByRole('button',{name:'New custom form',exact:true});
  assert.match(await create.evaluate(el=>getComputedStyle(el).backgroundImage),/linear-gradient/);
  await create.click();
  await page.locator('[data-custom-add="heading"]').click();
  await page.locator('input[data-entry$=":title"]').first().fill('Studio check');
  const save=page.getByRole('button',{name:'Save form',exact:true}),template=page.getByRole('button',{name:'Save as Template',exact:true});
  assert.notEqual(await save.locator('svg path').getAttribute('d'),await template.locator('svg path').getAttribute('d'));
  await save.click();
  await page.getByText('Saved in Build Your Own',{exact:true}).waitFor();
  await template.click();
  const editor=page.locator('#template-library-form');
  await editor.getByText('Your filled-in answers stay in this form.').waitFor();
  await editor.locator('[name="name"]').fill('Studio template');
  await editor.getByRole('button',{name:'Save template',exact:true}).click();
  await editor.waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Back to Build Your Own',exact:true}).click();
  await page.getByRole('button',{name:/^Studio check Saved form$/}).waitFor();
  await page.reload();
  await navigate();
  await page.getByRole('button',{name:/^Studio check Saved form$/}).waitFor();
  await page.locator('.custom-studio .planner-record-badge').filter({hasText:/^Saved$/}).waitFor();
  await back.click();
  await page.locator('[data-planner-choice="custom"]').waitFor();
  console.log(`Build Your Own appearance, navigation and saving verified at ${width}×${height}`);
  await page.close();
 }
}finally{await browser.close();}

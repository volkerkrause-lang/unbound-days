import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[320,690],[390,844],[820,1180],[1180,820],[1366,1024]]){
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
  const groups=page.locator('.custom-picker-group');
  assert.deepEqual(await groups.locator('h3').allTextContents(),['Structure','Write & capture','Choices','Track & check','Plan & go','Numbers & totals']);
  assert.equal(new Set(await groups.evaluateAll(els=>els.map(el=>getComputedStyle(el).getPropertyValue('--group-wash').trim()))).size,6);
  assert.equal(await groups.evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth+1)),true);
  assert.equal(await page.locator('.custom-form-seal').count(),0);
  await page.locator('[data-custom-add="heading"]').click();
  await page.locator('[data-custom-add="short-text"]').click();
  await page.locator('[data-custom-add="currency"]').click();
  await page.locator('input[data-entry$=":title"]').first().fill('Studio check');
  const save=page.getByRole('button',{name:'Save form',exact:true}),template=page.getByRole('button',{name:'Save as Template',exact:true});
  assert.notEqual(await save.locator('svg path').getAttribute('d'),await template.locator('svg path').getAttribute('d'));
  await save.click();
  await page.getByText('Saved in Build Your Own',{exact:true}).waitFor();
  const sheet=page.locator('.polished-form .custom-page');
  await sheet.locator('.custom-form-seal').waitFor();
  assert.equal(await sheet.locator(':scope > :last-child').getAttribute('class'),'custom-form-finish');
  assert.equal(await sheet.locator('.custom-form-finish').getAttribute('aria-hidden'),'true');
  const tints=await sheet.locator('.custom-component[data-builder-group]').evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundImage));
  assert.equal(tints.length,2);
  assert.notEqual(tints[0],tints[1]);
  const answer=sheet.locator('input[data-entry$=":value"][type="text"]').first();
  await answer.fill('A saved answer');
  await answer.blur();
  await page.locator('[data-custom-layout="design"]').click();
  assert.equal(await page.locator('.custom-form-seal').count(),0);
  await page.locator('[data-custom-layout="use"]').click();
  assert.equal(await answer.inputValue(),'A saved answer');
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
  await page.getByRole('button',{name:/^Studio check Saved form$/}).click();
  await sheet.locator('.custom-form-seal').waitFor();
  assert.equal(await answer.inputValue(),'A saved answer');
  await page.getByRole('button',{name:'Back to Build Your Own',exact:true}).click();
  await back.click();
  await page.locator('[data-planner-choice="custom"]').waitFor();
  console.log(`Build Your Own appearance, navigation and saving verified at ${width}×${height}`);
  await page.close();
 }
}finally{await browser.close();}

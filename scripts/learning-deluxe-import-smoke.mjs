import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {deluxeText,deluxeZip} from '../tests/fixtures/learning-zip.mjs';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const viewport of [{width:390,height:844},{width:820,height:1180},{width:1366,height:1024}]){
  const page=await browser.newPage({viewport,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  page.setDefaultTimeout(15000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const sheet=page.locator('[data-learning-sheet]');
  const open=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.getByText('Choose Your Planning Tool',{exact:true}).click();
   await page.locator('[data-planner-category="growth"]').first().click();
   await page.locator('[data-planner-choice="learning"]').first().click();await sheet.waitFor();
  };
  await page.goto(url);await open();
  const button=name=>sheet.getByRole('button',{name,exact:true});
  await button('Import Paste or upload cards').click();
  await sheet.getByText('Upload a saved file instead',{exact:true}).click();
  await sheet.getByText('TSV preferred.',{exact:false}).waitFor();
  await sheet.locator('input[name="deluxeText"]').setInputFiles({name:'French demo.txt',mimeType:'text/plain',buffer:Buffer.from(deluxeText)});
  await sheet.locator('input[name="deluxeZip"]').setInputFiles({name:'French media.zip',mimeType:'application/zip',buffer:deluxeZip});
  await button('Preview Flashcards Deluxe import').click();
  await sheet.getByText('Matched 1 picture and 1 audio clip.',{exact:true}).waitFor();
  const readState=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  assert.equal(Object.keys(await readState()).filter(k=>k.startsWith('learning:card:')).length,0);
  await button('Confirm import').click();
  await sheet.getByRole('heading',{name:'French demo',exact:true}).waitFor();
  let values=Object.values(await readState());
  const c=values.find(v=>v?.sides?.[0]==='Bonjour');assert.ok(c);
  assert.deepEqual(c.tags,['French']);assert.match(c.media[0].image,/^data:image\/png;base64,/);assert.match(c.media[1].audio,/^data:audio\/(x-)?wav;base64,/);
  await page.reload();await open();
  await button('My decks Find and organise your cards').click();await button('Open deck').click();
  await button('Study this deck').click();
  await sheet.getByText('View image on side 1',{exact:true}).click();
  await sheet.locator('img').waitFor();await button('Reveal answer').click();
  await sheet.locator('audio').waitFor();assert.match(await sheet.locator('audio').getAttribute('src'),/^data:audio\//);
  console.log('TXT + ZIP imported pictures, audio and tags and retained them after reload at',viewport.width);
  await page.close();
 }
}finally{await browser.close();}

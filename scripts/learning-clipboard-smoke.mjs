import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const viewport of [{width:390,height:844},{width:1366,height:1024}]){
  const page=await browser.newPage({viewport,permissions:['clipboard-read','clipboard-write'],serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  page.setDefaultTimeout(13000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  await page.goto(url);
  const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
  await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();await planning.click();
  await page.getByText('Choose Your Planning Tool',{exact:true}).click();await page.locator('[data-planner-category="learning"]').click();await page.locator('[data-planner-choice="learning"]').click();
  const sheet=page.locator('[data-learning-sheet]'),button=name=>sheet.getByRole('button',{name,exact:true});
  await button('Create new flashcards with the help of AI').click();
  const entries=()=>page.evaluate(()=>Object.entries(JSON.parse(localStorage.getItem('unbound-days-v1')).entries));
  const deckCount=async()=> (await entries()).filter(([k,v])=>k.startsWith('learning:deck:')&&!v.deleted).length;
  const openImport=async()=>{await button('‹ My decks').click();await button('Back to Flashcard Studio').click();await button('Create new flashcards with the help of AI').click();};
  const clip=async text=>page.evaluate(value=>navigator.clipboard.writeText(value),text);
  await sheet.getByRole('heading',{name:'Import flashcards'}).waitFor();
  assert.deepEqual(await sheet.locator('[data-learning-form="paste-import"] button:visible').allTextContents(),['Paste','Upload TSV']);
  assert.equal(await sheet.locator('input[type=file]').count(),1);
  assert.equal(await button('Copy AI prompt').count(),0);
  await clip('Create flashcards for Unbound about the topic below.\nFront\tBack');
  await button('Paste').click();
  await sheet.getByRole('status').filter({hasText:'You copied the AI instructions'}).waitFor();
  await clip('Download unbound-flashcards.tsv\nhttps://example.org/deck.tsv');
  await button('Paste').click();
  await sheet.getByRole('status').filter({hasText:'not the download link'}).waitFor();
  await clip('Front\tBack\nSample one?\tAnswer\nBroken row');
  await button('Paste').click();
  await sheet.getByRole('status').filter({hasText:'both Front and Back need text'}).waitFor();
  assert.equal(await deckCount(),0);
  const sample='Front\tBack\nWhich valves close for S1?\tMitral and tricuspid.\nWhat happens to volume during isovolumetric contraction?\tIt stays constant.';
  await clip('Here are two cards:\n```tsv\n'+sample+'\n```\nCopy the block above.');
  await button('Paste').click();
  await sheet.getByRole('heading',{name:'Imported flashcards',exact:true}).waitFor();
  await sheet.getByText('Which valves close for S1?',{exact:true}).waitFor();
  await sheet.getByRole('status').filter({hasText:'Deck created with 2 flashcards'}).waitFor();
  assert.equal(await deckCount(),1);
  await openImport();
  // Simulate mobile browsers refusing the programmatic read; native paste
  // still supplies clipboardData to the focused text box.
  await page.evaluate(()=>{Object.defineProperty(navigator.clipboard,'readText',{configurable:true,value:async()=>{throw new DOMException('Denied','NotAllowedError');}});});
  await button('Paste').click();
  await sheet.getByRole('status').filter({hasText:'Clipboard access was blocked'}).waitFor();
  const box=sheet.getByLabel('Paste flashcards here');
  assert.equal(await box.evaluate(el=>document.activeElement===el),true);
  await clip('Front\tBack\nBonjour\tHello');
  await page.keyboard.press('Control+v');
  await sheet.getByRole('heading',{name:'Imported flashcards 2',exact:true}).waitFor();
  await sheet.getByText('Bonjour',{exact:true}).waitFor();
  assert.equal(await deckCount(),2);
  await openImport();
  const chooser=page.waitForEvent('filechooser');
  await button('Upload TSV').click();
  const picker=await chooser;
  await picker.setFiles({name:'Cardiac Cycle.tsv',mimeType:'text/tab-separated-values',buffer:Buffer.from('\ufeffFront\tBack\r\nWhen does the aortic valve open?\tWhen ventricular pressure exceeds aortic pressure.')});
  await sheet.getByRole('heading',{name:'Cardiac Cycle',exact:true}).waitFor();
  await sheet.getByText('When does the aortic valve open?',{exact:true}).waitFor();
  assert.equal(await deckCount(),3);
  const saved=await entries();
  assert.equal(saved.filter(([k,v])=>k.startsWith('learning:card:')&&!v.deleted).length,4);
  await page.reload();
  assert.deepEqual((await entries()).filter(([k,v])=>k.startsWith('learning:')&&!v.deleted),saved.filter(([k,v])=>k.startsWith('learning:')&&!v.deleted));
  console.log('Simple import, one-paste and one-file deck creation, bad input, native fallback and reload passed at',viewport.width);
  await page.close();
 }
}finally{await browser.close();}

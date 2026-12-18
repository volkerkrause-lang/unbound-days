import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[375,790],[820,1180],[1366,930]]){
  const page=await browser.newPage({viewport:{width,height},permissions:['clipboard-read','clipboard-write'],serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  page.setDefaultTimeout(14000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.context().route('https://gemini.google.com/**',r=>r.fulfill({contentType:'text/html',body:'<h1>Provider test page</h1>'}));
  await page.addInitScript(realPopup=>{
   if(!realPopup)window.open=url=>{sessionStorage.setItem('testOpenedAI',url);return null;};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{existing:'Keep me'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  },width>=1300);
  const open=async()=>{
   const cover=page.locator('[data-action=open]'),planning=page.locator('.section-tabs [data-section=goals]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice=forms]').click();await page.locator('[data-planner-category=learning]').click();
   await page.locator('[data-planner-choice=learning]').click();
  };
  await page.goto(url);await open();
  const sheet=page.locator('[data-learning-sheet]'),button=name=>sheet.getByRole('button',{name,exact:true}),clip=value=>page.evaluate(text=>navigator.clipboard.writeText(text),value);
  const decks=async()=>page.evaluate(()=>Object.values(Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem('unbound-days-v1')).entries).filter(([k,v])=>k.startsWith('learning:deck:')&&!v.deleted))));
  await sheet.locator('[data-learn=create-ai]').click();
  await sheet.getByLabel('Your AI').selectOption('gemini');
  const opened=width>=1300?page.context().waitForEvent('page'):null;
  await button('Copy flashcard prompt & open').click();
  if(opened){
   const popup=await opened;await popup.getByRole('heading',{name:'Provider test page'}).waitFor();
   assert.equal(popup.url(),'https://gemini.google.com/app');
   assert.equal(await popup.evaluate(()=>window.opener),null);
   await popup.close();await page.bringToFront();
  }
  await sheet.getByText('Flashcard prompt copied. Paste it into Gemini and press Send.',{exact:true}).waitFor();
  if(!opened)assert.equal(await page.evaluate(()=>sessionStorage.getItem('testOpenedAI')),'https://gemini.google.com/app');
  assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/how many cards/);
  await page.reload();await open();
  const createMain=button('Create flashcards with AI');
  await createMain.waitFor();
  assert.equal(await createMain.locator('svg').count(),1);
  assert.ok(await createMain.evaluate(el=>el.classList.contains('learning-primary')));
  await sheet.getByText('Continue flashcard import',{exact:true}).click();
  assert.ok(await button('Paste cards').isVisible());
  for(const message of ['Paste the flashcard prompt in Gemini and press Send','Copy the cards from the reply','Come back here and tap Paste cards'])await sheet.getByText(message,{exact:true}).waitFor();
  assert.equal(await button('Copy flashcard prompt & open').count(),1);
  assert.equal(await button('Copy prompt').count(),0);
  assert.equal(await button('Upload TSV').count(),0);
  const prompt=sheet.locator('[data-learning-ai-prompt]');
  assert.ok(!(await prompt.isVisible()));
  await sheet.getByText('Show flashcard prompt',{exact:true}).click();
  await prompt.waitFor();
  await sheet.getByText('Show flashcard prompt',{exact:true}).click();
  assert.ok(!(await prompt.isVisible()));
  await clip('Create an image for Unbound based on this description:\n\nA demo illustration');
  await button('Paste cards').click();
  await sheet.getByText(/That is an image prompt, not flashcards/).waitFor();
  assert.equal((await decks()).length,0);
  await clip('Intro\n```tsv\n# Deck: Cardiac cycle\nFront\tBack\nWhat closes at S1?\tThe AV valves.\nWhat opens in ejection?\tThe semilunar valves.\n```\nCopy the block.');
  await button('Paste cards').click();
  await sheet.getByRole('heading',{name:'Cardiac cycle',exact:true}).waitFor();
  assert.equal(await sheet.getByRole('heading',{name:'Deck preview',exact:true}).count(),0);
  assert.equal((await decks()).length,1);
  await sheet.getByRole('button',{name:'Edit card: What closes at S1?',exact:true}).click();
  await sheet.locator('textarea[name=side1]').fill('Mitral and tricuspid valves.');
  await button('Save card').click();
  assert.equal(await sheet.getByText('Study modes',{exact:true}).count(),0);
  await button('Study this deck').click();
  await sheet.getByRole('heading',{name:'How do you want to study?',exact:true}).waitFor();
  assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await button('In order').click();
  await button('Reveal answer').click();
  await sheet.getByText('Mitral and tricuspid valves.',{exact:true}).waitFor();
  await button('Pause session').click();
  await page.evaluate(()=>Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:async()=>{throw new DOMException('Blocked','NotAllowedError');}}));
  const reopened=width>=1300?page.context().waitForEvent('page'):null;
  await sheet.getByText('Create flashcards with AI',{exact:true}).click();
  if(reopened){const popup=await reopened;await popup.close();await page.bringToFront();}
  await button('Paste cards').waitFor();
  await sheet.getByText('Couldn’t copy automatically. Tap Show flashcard prompt to copy the text yourself.',{exact:true}).waitFor();
  assert.ok(!(await prompt.isVisible()));
  await page.evaluate(()=>Object.defineProperty(navigator.clipboard,'readText',{configurable:true,value:async()=>{throw new DOMException('Blocked','NotAllowedError');}}));
  await button('Paste cards').click();
  const fallback=sheet.getByLabel('Paste flashcards here');
  await fallback.waitFor();
  await fallback.fill('Front\tBack\nBroken card');
  await button('Create deck from text').click();
  await sheet.locator('[data-learning-paste-status]').getByText(/No TSV cards found|both Front and Back need text/).waitFor();
  assert.equal((await decks()).length,1);
  await fallback.fill('# Deck: Basics\nFront\tBack\nWhat is output?\tVolume per minute.');
  await button('Create deck from text').click();
  await sheet.getByRole('heading',{name:'Basics',exact:true}).waitFor();
  assert.equal((await decks()).length,2);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.existing),'Keep me');
  console.log(width+'×'+height+': AI choice remembered, handoff resumes after reload, one paste opens a deck, editing saves, study mode starts immediately, paste fallback handles invalid input.');
  await page.close();
 }
}finally{await browser.close();}

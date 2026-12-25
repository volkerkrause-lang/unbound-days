import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
const bytes='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aJJ0AAAAASUVORK5CYII=';
try{
 for(const [width,height] of [[375,790],[820,1180],[1366,930]]){
  const page=await browser.newPage({viewport:{width,height},permissions:['clipboard-read','clipboard-write'],serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(14000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   window.SpeechRecognition=class{
    start(){window.testPromptSpeech=this;this.onstart?.();}
    stop(){window.testPromptSpeechStopped=(window.testPromptSpeechStopped||0)+1;this.onend?.();}
    abort(){this.stop();}
   };
   window.open=url=>{sessionStorage.setItem('imageAITestURL',url);return null;};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{existing:'Keep me'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const notebook=async()=>{
   const cover=page.locator('[data-action=open]'),planning=page.locator('.section-tabs [data-section=goals]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   return planning;
  };
  const studio=async()=>{
   const planning=await notebook();await planning.click();await page.locator('#planner-catalogue').waitFor();
   await page.locator('[data-planner-category=learning]').click();await page.locator('[data-planner-choice=learning]').click();
  };
  await page.goto(base);await notebook();
  await page.locator('[data-action=settings]:visible').first().click();
  await page.getByRole('button',{name:'Choose default AI'}).click();
  const settings=page.getByRole('dialog',{name:'My AI',exact:true});
  await settings.getByLabel('Default AI on this device').selectOption('chatgpt');
  await settings.getByRole('button',{name:'Save choice'}).click();
  await settings.getByText('ChatGPT is your default on this device.',{exact:true}).waitFor();
  await settings.getByRole('button',{name:'Close',exact:true}).click();
  await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).click();
  await studio();
  const sheet=page.locator('[data-learning-sheet]'),button=name=>sheet.getByRole('button',{name,exact:true});
  await sheet.getByText('Create flashcards with AI',{exact:true}).waitFor();
  await button('Create deck Start with a blank deck').click();
  await sheet.getByLabel('Deck name').fill('AI image deck');await button('Save deck').click();
  await button('Add card').click();
  await sheet.locator('textarea[name=side0]').fill('Private demo question');
  await sheet.locator('textarea[name=side1]').fill('Private demo answer');
  const imageButton=button('Create image with AI for side 1');
  assert.equal(await imageButton.locator('svg').count(),1);
  await imageButton.click();
  const create=page.getByRole('dialog',{name:'Create an image for side 1'});
  assert.equal(await create.getByLabel('Image AI').inputValue(),'chatgpt');
  assert.ok(await create.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.equal(await create.getByRole('button',{name:'Paste image',exact:true}).isVisible(),false);
  assert.equal(await create.getByLabel('Image AI').isVisible(),false);
  const description=create.getByLabel('What should the image show?');
  await create.getByRole('button',{name:'Pen',exact:true}).click();
  await create.getByText(/handwriting keyboard|Apple Pencil Scribble/).waitFor();
  assert.equal(await description.evaluate(el=>el===document.activeElement),true);
  await create.getByRole('button',{name:'Type',exact:true}).click();
  assert.equal(await description.evaluate(el=>el===document.activeElement),true);
  await create.getByRole('button',{name:'Dictate',exact:true}).click();
  await create.getByText('Listening…',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.testPromptSpeech.continuous),true);
  await page.evaluate(()=>{
   const first=[{transcript:'a labelled diagram'}];first.isFinal=true;
   const next=[{transcript:'of the liver'}];next.isFinal=false;
   window.testPromptSpeech.onresult({results:[first,next]});
  });
  assert.equal(await description.inputValue(),'A labelled diagram of the liver');
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('imageAITestURL')),null,'speech must not open the AI');
  await create.getByRole('button',{name:'Stop dictation',exact:true}).click();
  await create.getByRole('button',{name:'Dictate',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.testPromptSpeechStopped),1);
  await create.getByRole('button',{name:'Undo dictation',exact:true}).click();
  assert.equal(await description.inputValue(),'');
  await description.fill('A labelled diagram of the liver');
  await create.getByRole('button',{name:'Copy prompt & open ChatGPT'}).click();
  await create.getByText('Tap Send in ChatGPT. If the chat opens blank, paste the copied prompt first.',{exact:true}).waitFor();
  const copied=await page.evaluate(()=>navigator.clipboard.readText());
  assert.match(copied,/labelled diagram of the liver/);assert.doesNotMatch(copied,/Private demo/);
  const opened=async()=>new URL(await page.evaluate(()=>sessionStorage.getItem('imageAITestURL')));
  assert.equal(await description.isVisible(),false);
  const chat=await opened();
  assert.equal(chat.origin,'https://chatgpt.com');
  assert.equal(chat.searchParams.get('q'),copied);
  assert.match(copied,/actual image inline/);
  await create.getByText(/Press and hold the image/).waitFor();
  await page.evaluate(png=>Object.defineProperty(navigator.clipboard,'read',{configurable:true,value:async()=>[
   {types:['image/png'],getType:async()=>new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'})}
  ]}),bytes);
  await create.getByRole('button',{name:'Paste image'}).click();
  await create.waitFor({state:'hidden'});
  await sheet.getByText('Image attached to this draft. Save card to keep it.',{exact:true}).waitFor();
  await sheet.getByRole('img',{name:'Attached image thumbnail for side 1'}).waitFor();
  await button('Create image with AI for side 2').click();
  const second=page.getByRole('dialog',{name:'Create an image for side 2'});
  await second.getByRole('button',{name:'Dictate',exact:true}).click();
  await second.getByText('Listening…',{exact:true}).waitFor();
  await second.getByRole('button',{name:'Close',exact:true}).click();
  await second.waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.testPromptSpeechStopped===2);
  await button('Create image with AI for side 2').click();
  await page.evaluate(()=>{window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;window.AudioContext=undefined;window.webkitAudioContext=undefined;});
  await second.getByRole('button',{name:'Dictate',exact:true}).click();
  await second.getByText(/Use the keyboard microphone/).waitFor();
  assert.equal(await second.getByLabel('What should the image show?').evaluate(el=>el===document.activeElement),true);
  await second.getByText('ChatGPT · Change AI',{exact:true}).click();
  await second.getByLabel('Image AI').selectOption('gemini');
  await second.getByLabel('Use this AI by default').uncheck();
  await second.getByLabel('What should the image show?').fill('Flow of blood through the liver');
  await second.getByRole('button',{name:'Copy prompt & open Gemini'}).click();
  await second.getByText('Paste the copied prompt into Gemini and send it.',{exact:true}).waitFor();
  assert.equal((await opened()).href,'https://gemini.google.com/app');
  assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Flow of blood through the liver/);
  await second.getByLabel('Choose saved image').setInputFiles({name:'download.png',mimeType:'image/png',buffer:Buffer.from(bytes,'base64')});
  await second.waitFor({state:'hidden'});
  await button('Save card').click();
  await sheet.getByRole('heading',{name:'AI image deck',exact:true}).waitFor();
  await page.reload();await studio();await sheet.getByText('Create flashcards with AI',{exact:true}).waitFor();
  await button('My decks Find and organise your cards').click();
  await button('Open deck').click();
  await sheet.getByRole('button',{name:'Edit card: Private demo question'}).click();
  for(const i of [1,2])await sheet.getByRole('img',{name:'Attached image thumbnail for side '+i}).waitFor();
  assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.notEqual(await sheet.locator('[data-learning-editor-side="0"]').evaluate(el=>getComputedStyle(el).backgroundColor),
   await sheet.locator('[data-learning-editor-side="1"]').evaluate(el=>getComputedStyle(el).backgroundColor));
  const front=sheet.getByRole('img',{name:'Image attached to side 1',exact:true});
  const back=sheet.getByRole('img',{name:'Image attached to side 2',exact:true});
  await button('Preview').click();
  await front.waitFor();await back.waitFor();
  assert.equal(await sheet.locator('details img').count(),0);
  assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await button('‹ Back to editor').click();
  await button('Cancel').click();
  const study=async mode=>{await button('Study this deck').click();await button(mode).click();};
  await study('In order');
  await front.waitFor();assert.equal(await back.count(),0,'answer image must not show before reveal');
  await button('Reveal answer').click();await back.waitFor();
  await button('Next card').click();await button('Back to studio').click();
  await button('My decks Find and organise your cards').click();await button('Open deck').click();
  await study('Reverse');
  await back.waitFor();assert.equal(await front.count(),0,'question image must not show before reverse reveal');
  await button('Reveal answer').click();await front.waitFor();
  assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.existing),'Keep me');
  // Reproduce starting the deck handoff with the last image prompt still on the clipboard.
  await button('Next card').click();await button('Back to studio').click();
  await page.evaluate(text=>navigator.clipboard.writeText(text),copied);
  await sheet.getByText('Create flashcards with AI',{exact:true}).click();
  await sheet.getByText(/The flashcard prompt is ready in ChatGPT/).waitFor();
  const flashcards=await page.evaluate(()=>navigator.clipboard.readText());
  assert.match(flashcards,/^Create flashcards for Ringbound/);assert.match(flashcards,/copyable code block labelled tsv/);
  assert.doesNotMatch(flashcards,/labelled diagram of the liver/);
  assert.equal((await opened()).searchParams.get('q'),flashcards);
  // Even without clipboard access, ChatGPT receives the correct prompt in the launch link.
  await page.evaluate(()=>Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:async()=>{throw new DOMException('Blocked','NotAllowedError');}}));
  await button('Copy flashcard prompt & open').click();
  await sheet.getByText(/ChatGPT link includes the flashcard prompt/).waitFor();
  assert.equal((await opened()).searchParams.get('q'),flashcards);
  assert.deepEqual(errors,[]);
  console.log(width+'×'+height+': dictation, stop/undo, keyboard fallback, AI handoff, thumbnails, preview, and forward/reverse study images verified.');
  await page.close();
 }
}finally{await browser.close();}

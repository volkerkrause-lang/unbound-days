// Synthetic local notebook. No provider traffic, real speech or private writing.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const offline=process.env.WRITING_OFFLINE_TEST==='1';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',day='2026-12-30',key='unbound-days-v1';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[320,720],[390,844],[834,1194],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',serviceWorkers:offline?'allow':'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date(day+'T12:00:00Z'));
  await page.addInitScript(({key,day})=>{
   localStorage.setItem(key+'-backup-onboarding','deferred');
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{['day:'+day+':notes']:'a synthetic note here',
'form:sample:type':'custom','form:sample:title':'Notes plan','form:sample:custom-definition':JSON.stringify({version:1,title:'Notes plan',components:[{id:'legacy',type:'formatted-note',title:'Older formatted note'}]}),'form:sample:custom:legacy:value':'**Original bold** and *original italic*'},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[]}}));
   window.Proofreader={availability:async()=> 'available',create:async()=>({proofread:async text=>({correctedInput:text.replace(/teh/gi,m=>m[0]==='T'?'The':'the')+'.'}),destroy(){}})};
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.syntheticClipboard=value;}}});
  },{key,day});
  const toolbar=page.locator('.shared-write-tools:visible').first(),review=page.locator('[data-writing-review-dialog]');
  const controls=async field=>{await field.click();await toolbar.waitFor();for(const a of ['keyboard','pencil','dictate'])assert.ok(await toolbar.locator('[data-action='+a+']').isVisible(),a+' visible');};
  const openReview=async field=>{await controls(field);await toolbar.getByRole('button',{name:'Review writing'}).click();await review.waitFor();};
  await page.goto(origin);if(offline){await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await page.context().setOffline(true);}
  await page.locator('[data-action=open]').first().click();await page.locator('.bookmark-today').click();
  const note=page.locator('textarea[data-entry="day:'+day+':notes"]');
  await controls(note);assert.equal(await note.getAttribute('inputmode'),'none','default caret suppresses soft keyboard');
  assert.equal(await toolbar.locator('[data-action=keyboard]').getAttribute('aria-pressed'),'false');
  await toolbar.locator('[data-action=keyboard]').click();assert.equal(await note.getAttribute('inputmode'),'text');
  await page.locator('.day-heading-help').first().click();await note.click();assert.equal(await note.getAttribute('inputmode'),'none','returning to a field starts with a caret');

  await note.fill('This is teh original note');await controls(note);
  assert.equal(await toolbar.locator('[data-action=quick-proofread]').isVisible(),false);
  assert.equal(await toolbar.locator('[data-action=polish-writing]').isVisible(),false);
  assert.equal(await review.count(),0);
  assert.equal(await note.inputValue(),'This is teh original note');
  await note.fill('This is the original note.');
  // Clearing text is explicit, scoped to one writing area, and undoable.
  await controls(note);page.once('dialog',d=>d.dismiss());await toolbar.getByRole('button',{name:'Clear text',exact:true}).click();assert.equal(await note.inputValue(),'This is the original note.');
  page.once('dialog',d=>d.accept());await toolbar.getByRole('button',{name:'Clear text',exact:true}).click();assert.equal(await note.inputValue(),'');
  await toolbar.getByRole('button',{name:'Undo clear text',exact:true}).click();assert.equal(await note.inputValue(),'This is the original note.');

  // Actual Day-to-diary flow: the review targets only this encrypted entry.
  await page.locator('.day-ink-section [data-action=copy-day-to-diary]').click();
  const diary=page.locator('.rb-personal-diary');await diary.getByRole('button',{name:'Copy selected sections'}).click();
  const body=diary.locator('textarea[name=text]');await body.waitFor();await body.fill('Teh diary entry has words');
  await openReview(body);await review.getByRole('button',{name:'Check spelling, grammar & punctuation'}).click();await page.waitForFunction(()=>document.querySelector('[data-review=suggested]')?.value==='The diary entry has words.');assert.equal(await body.inputValue(),'Teh diary entry has words');await review.locator('summary').click();await review.getByRole('button',{name:'Copy text & instructions'}).click();
  assert.ok((await page.evaluate(()=>window.syntheticClipboard)).endsWith('Teh diary entry has words'));
  assert.equal(await body.inputValue(),'Teh diary entry has words'); // copy never applies
  await review.getByRole('button',{name:'Device AI proofreader'}).click();
  await page.waitForFunction(()=>document.querySelector('[data-review=suggested]')?.value==='The diary entry has words.');
  await review.getByRole('button',{name:'Apply reviewed text'}).click();assert.equal(await body.inputValue(),'The diary entry has words.');
  const mixed="We were celbrating with a freind we had a lovely time\nthey was waiting at the station. I could of called earlier. however we decided to stay another night";
  const correctedMixed="We were celebrating with a friend. We had a lovely time.\nThey were waiting at the station. I could have called earlier. However, we decided to stay another night.";
  await body.fill(mixed);await openReview(body);
  await page.waitForFunction(expected=>document.querySelector('[data-review=suggested]')?.value===expected,correctedMixed);
  assert.equal(await body.inputValue(),mixed);await review.getByRole('button',{name:'Cancel',exact:true}).click();
  await body.fill('She have finished the painting');await controls(body);
  await toolbar.getByRole('button',{name:'Correct writing offline'}).click();
  await page.waitForFunction(()=>document.querySelector('.rb-personal-diary textarea[name=text]')?.value==='She has finished the painting.');
  assert.equal(await review.count(),0);await toolbar.getByRole('button',{name:'Undo proofreading'}).click();
  assert.equal(await body.inputValue(),'She have finished the painting');
  await body.fill('The diary entry has words.');
  const diaryTitle=await diary.locator('[name=title]').inputValue();await controls(body);
  page.once('dialog',d=>d.accept());await toolbar.getByRole('button',{name:'Clear text',exact:true}).click();assert.equal(await body.inputValue(),'');
  assert.equal(await diary.locator('[name=title]').inputValue(),diaryTitle);
  await toolbar.getByRole('button',{name:'Undo clear text',exact:true}).click();assert.equal(await body.inputValue(),'The diary entry has words.');assert.equal(await diary.locator('[name=title]').inputValue(),diaryTitle);
  await page.evaluate(()=>{window.Proofreader={availability:async()=> 'downloadable',create:async()=>{throw Error('Unexpected model creation');}};});await openReview(body);
  assert.equal(await review.getByRole('button',{name:'Device AI proofreader'}).isVisible(),false);
  assert.ok(await review.locator('summary').isVisible());await review.getByRole('button',{name:'Cancel',exact:true}).click();


  await page.locator('.section-tabs [data-section=calendar]').click();await page.locator('.bookmark-today').click();
  // Ordinary title field receives the same three options, without polish clutter.
  await page.locator('.day-task-heading>.text-action').click();const title=page.locator('#task-form [name=title]');await controls(title);
  assert.equal(await toolbar.getByRole('button',{name:'Review writing'}).isVisible(),false);
  await page.locator('#modal .modal-head [data-action=close-modal]').click();
  // Exercise an actual Smart Form rich editor; native dictation must not flatten formatting.
  await page.locator('.section-tabs [data-section=goals]').click();
  await page.locator('[data-planner-choice=custom]').click();await page.locator('[data-planner-open=sample]').first().click();
  const rich=page.locator('[data-formatted-note-input]');await rich.waitFor();
  const markup=await rich.evaluate(el=>el.innerHTML);await controls(rich);
  await toolbar.getByRole('button',{name:'Dictate',exact:true}).click();
  assert.equal(await rich.evaluate(el=>el.innerHTML),markup);assert.equal(await toolbar.getByRole('button',{name:'Review writing'}).isVisible(),false);
  await page.locator('.section-tabs [data-section=calendar]').click();
  // Login security fields never get the contextual writing or review toolbar.
  await page.locator('#account-open').click();const password=page.locator('#account-form [name=password]');await password.click();
  assert.equal(await page.locator('#account-form .shared-write-tools:visible').count(),0);
  assert.equal(await password.getAttribute('data-rb-cursor-first'),null,'security field excluded');
  assert.deepEqual(errors,[]);console.log(width,height,'writing buttons, Notes review removed, diary review retained, explicit copy, rich text preservation, credential exclusion passed');await page.close();
 }
}finally{await browser.close();}

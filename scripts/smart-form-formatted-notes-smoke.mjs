import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',timezoneId:'Europe/London',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-conditional-fixture'))return;
   sessionStorage.setItem('form-conditional-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Notes plan',[{id:'existing',type:'note',title:'Existing notes'},{id:'legacy',type:'formatted-note',title:'Older formatted note'}]);
   entries['form:sample:custom:legacy:value']='**Original bold** and *original italic*';
   entries['form:sample:custom:existing:value']='Unchanged existing note';
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const library=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
  };
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  const open=id=>page.locator(`[data-planner-open="${id}"]`).first().click();
  await page.clock.setFixedTime(new Date('2026-03-29T12:00:00Z'));
  await page.goto(url);await library();await open('sample');
  const canvas=page.locator('[data-custom-page]');
  await page.locator('[data-custom-add="formatted-note"]').click();
  const note=canvas.locator('[data-formatted-note]:not([data-formatted-note=legacy])'),area=note.getByRole('textbox',{name:'Formatted note text'}),preview=note.locator('[data-formatted-note-preview]');
  assert.equal(await note.getByRole('group',{name:'Note formatting'}).locator('button svg').count(),4);
  const legacy=canvas.locator('[data-formatted-note="legacy"]');
  assert.equal(await legacy.locator('[data-formatted-note-input] strong').textContent(),'Original bold');
  assert.equal(await legacy.locator('[data-formatted-note-input] em').textContent(),'original italic');
  assert.equal(await preview.isVisible(),false);
  const button=name=>note.getByRole('button',{name,exact:true});
  const press=async label=>name==='phone'?button(label).tap():button(label).click();
  const selectAll=()=>area.evaluate(editor=>{
   editor.focus();const range=document.createRange();range.selectNodeContents(editor);
   const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
  });
  await area.fill('Heading');
  await selectAll();
  await press('Bold');assert.equal(await area.locator('b,strong').textContent(),'Heading');
  await press('Italic');assert.equal(await area.locator('b i,b em,strong i,strong em,i b,i strong,em b,em strong').textContent(),'Heading');
  assert.equal(await area.textContent(),'Heading');
  await press('Bold');assert.equal(await area.locator('b,strong').count(),0);
  assert.equal(await area.locator('i,em').textContent(),'Heading');

  await area.fill('One');await selectAll();await press('Bulleted list');
  assert.deepEqual(await area.locator('ul li').allTextContents(),['One']);
  await press('Numbered list');assert.deepEqual(await area.locator('ol li').allTextContents(),['One']);
  // End scrolls rather than moving the caret on macOS.
  const caretEnd=()=>area.evaluate(e=>{e.focus();const range=document.createRange();range.selectNodeContents(e);range.collapse(false);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);});
  await caretEnd();await area.press('Enter');await caretEnd();
  await page.keyboard.insertText('Two');
  await area.press('Enter');await area.press('Enter');
  await area.evaluate(editor=>{
   const clipboardData=new DataTransfer();clipboardData.setData('text/html','<mark>unsafe markup</mark>');
   clipboardData.setData('text/plain','<mark>literal</mark> *literal*');
   editor.dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}));
  });
  assert.equal(await area.locator('mark').count(),0);
  assert.match(await area.textContent(),/<mark>literal<\/mark> \*literal\*/);
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await area.isVisible(),false);
  assert.equal(await preview.isVisible(),true);
  assert.deepEqual(await preview.locator('ol li').allTextContents(),['One','Two']);
  await press('Edit note');assert.equal(await area.isVisible(),true);
  await press('Done editing');
  assert.equal(await note.getByRole('group',{name:'Note formatting'}).isVisible(),false);
  assert.equal((await entries())['form:sample:custom:legacy:value'],'**Original bold** and *original italic*');

  await page.reload();await library();await open('sample');
  assert.deepEqual(await preview.locator('ol li').allTextContents(),['One','Two']);
  assert.equal(await canvas.getByRole('textbox',{name:'Existing notes',exact:true}).inputValue(),'Unchanged existing note');
  assert.deepEqual(errors,[]);
  console.log(name+': formatting controls, literal text, reload and original note passed.');
  await page.close();
 }
}finally{await browser.close();}

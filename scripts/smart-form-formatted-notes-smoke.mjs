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
   form('sample','Notes plan',[{id:'existing',type:'note',title:'Existing notes'}]);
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
  const note=canvas.locator('[data-formatted-note]'),area=note.getByRole('textbox',{name:'Formatted note text'}),preview=note.locator('[data-formatted-note-preview]');
  assert.equal(await note.getByRole('group',{name:'Note formatting'}).locator('button svg').count(),4);
  assert.ok(await note.getByText('Preview',{exact:true}).isVisible());
  await area.fill('Heading');
  const button=name=>note.getByRole('button',{name,exact:true});
  await area.evaluate(input=>input.setSelectionRange(0,7));
  await button('Bold').click();assert.equal(await preview.locator('strong').textContent(),'Heading');
  await button('Bold').click();assert.equal(await area.inputValue(),'Heading');
  await button('Italic').click();assert.equal(await preview.locator('em').textContent(),'Heading');
  await area.fill('*Heading*\n\nOne\nTwo\n\n<mark>literal</mark>');
  await area.evaluate(input=>input.setSelectionRange(input.value.indexOf('One'),input.value.indexOf('Two')+3));
  await button('Bulleted list').click();
  assert.deepEqual(await preview.locator('ul li').allTextContents(),['One','Two']);
  assert.equal(await preview.locator('mark').count(),0);
  assert.match(await preview.textContent(),/<mark>literal/);
  await area.evaluate(input=>input.setSelectionRange(input.value.indexOf('- One'),input.value.indexOf('- Two')+5));
  await button('Numbered list').click();
  assert.deepEqual(await preview.locator('ol li').allTextContents(),['One','Two']);
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await area.isVisible(),false);
  assert.equal(await preview.isVisible(),true);
  await button('Edit note').click();assert.equal(await area.isVisible(),true);
  await button('Done editing').click();
  assert.equal(await note.getByRole('group',{name:'Note formatting'}).isVisible(),false);
  assert.equal(await note.getByText('Preview',{exact:true}).isVisible(),false);

  await page.reload();await library();await open('sample');
  assert.deepEqual(await preview.locator('ol li').allTextContents(),['One','Two']);
  assert.equal(await canvas.getByRole('textbox',{name:'Existing notes',exact:true}).inputValue(),'Unchanged existing note');
  assert.deepEqual(errors,[]);
  console.log(name+': formatting controls, literal text, reload and original note passed.');
  await page.close();
 }
}finally{await browser.close();}

import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
try{
 for(const [device,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['mobile',390,844]]){
  const touch=device!=='desktop';
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
  const activate=locator=>touch?locator.tap():locator.press('Enter');
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  // Keep all test writes in this isolated browser; never access an account.
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
  const legacy={version:1,title:'Legacy sheet',components:[{type:'note',id:'original-note',title:'Notes',size:'wide'}]};
  const future=JSON.stringify({version:2,title:'Future sheet',components:[{type:'future-field',id:'future-note'}]});
  const entries={
   'form:legacy-sheet:type':'custom','form:legacy-sheet:title':'Legacy sheet','form:legacy-sheet:custom-definition':JSON.stringify(legacy),'form:legacy-sheet:custom:original-note:value':'Existing answer',
   'form:future:type':'custom','form:future:title':'Future sheet','form:future:custom-definition':future,'form:future:custom:future-note:value':'Protected answer'
  };
  await page.goto(url);
  await page.evaluate(entries=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[],selectedCalendars:[]},trash:[],bookmarks:[]}));
  },entries);
  const openForms=async()=>{
   await page.reload();
   await page.locator('[data-action="open"]').click();
   await page.locator('[data-section="goals"]').first().click();
   await page.locator('[data-planner-choice="custom"]').click();
  };
  await openForms();
  await page.locator('[data-planner-open="future"]').first().click();
  await page.getByText('Your saved layout and answers have been kept.',{exact:false}).waitFor();
  assert.equal(await page.locator('[data-custom-add], [data-template-save], [data-custom-layout]').count(),0);
  await page.locator('[data-custom-library]').click();
  await page.locator('[data-planner-open="legacy-sheet"]').first().click();
  assert.equal(await page.locator('.custom-note').inputValue(),'Existing answer');
  await page.locator('.custom-note').fill('Updated legacy answer');
  assert.equal(await page.getByRole('group',{name:'Form mode'}).getByRole('button',{name:'Design'}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('.custom-picker-group').count(),3);
  assert.equal(await page.locator('[data-custom-add]').count(),8);
  await activate(page.locator('[data-custom-add="checklist"]'));
  await page.getByRole('textbox',{name:'Checklist item',exact:true}).fill('Keep my place');
  const use=page.getByRole('group',{name:'Form mode'}).getByRole('button',{name:'Use'});
  await activate(use);
  assert.equal(await use.getAttribute('aria-pressed'),'true');
  if(!touch)assert.equal(await use.evaluate(el=>el===document.activeElement),true);
  assert.equal(await page.locator('[data-custom-add], [data-custom-item-label], [data-custom-move]').count(),0);
  await activate(page.getByRole('button',{name:'Keep my place',exact:true}));
  assert.equal(await page.getByRole('button',{name:'Keep my place',exact:true}).getAttribute('aria-pressed'),'true');
  await openForms();
  await page.locator('[data-planner-open="legacy-sheet"]').first().click();
  assert.equal(await page.locator('.custom-note').inputValue(),'Updated legacy answer');
  assert.equal(await use.getAttribute('aria-pressed'),'true');
  assert.equal(await page.getByRole('button',{name:'Keep my place',exact:true}).getAttribute('aria-pressed'),'true');
  await activate(page.getByRole('group',{name:'Form mode'}).getByRole('button',{name:'Design'}));
  assert.equal(await page.getByRole('textbox',{name:'Checklist item',exact:true}).inputValue(),'Keep my place');
  assert.equal(await page.locator('.custom-component-library').evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  assert.equal(saved['form:future:custom-definition'],future);
  assert.equal(saved['form:future:custom:future-note:value'],'Protected answer');
  assert.equal(JSON.parse(saved['form:legacy-sheet:custom-definition']).components[0].id,'original-note');
  assert.deepEqual(errors,[]);
  console.log(device+': Design/Use, component picker and checklist survive reopen; legacy and newer data remain intact');
  await page.close();
 }
}finally{await browser.close();}

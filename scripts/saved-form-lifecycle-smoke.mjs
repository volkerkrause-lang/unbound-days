import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('saved-form-fixture'))return;
   sessionStorage.setItem('saved-form-fixture','yes');
   const blank=JSON.stringify({version:1,title:'My planning page',components:[]});
   const name='Plan a gym workout: exercises, sets and cardio';
   const entries={
    'form:blank-custom:type':'custom','form:blank-custom:title':'My planning page','form:blank-custom:custom-definition':blank,
    'form:legacy-custom:type':'custom','form:legacy-custom:title':'Older form','form:legacy-custom:custom-definition':'{"version":42}',
    'form:ink-custom:type':'custom','form:ink-custom:title':'My planning page','form:ink-custom:custom-definition':blank,
    'form:blank-gym:type':'gym','form:blank-gym:title':name,'form:blank-gym:rows':'4','form:blank-gym:edited':'2040-05-01T01:00:00Z',
    'form:edited-gym:type':'gym','form:edited-gym:title':'My sample routine','form:edited-gym:rows':'4','form:edited-gym:legacy-value':'Keep the old answer for recovery',
    'planning-template:old-layout':JSON.stringify({id:'old-layout',name:'Old layout',definition:{version:1,title:'Old layout',components:[{id:'old',type:'note',title:'Notes'}]}})
   };
   const ink={'planner:ink-custom:older-field':[{points:[{x:.2,y:.3},{x:.4,y:.5}]}]};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink,settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const notebook=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const open=async()=>{
   await page.goto(url);
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();
  };
  const card=key=>page.locator(`[data-planner-record="${key}"]`);
  await open();
  await page.locator('[data-planner-choice="forms"]').click();
  await card('edited-gym').waitFor();assert.equal(await card('blank-gym').count(),0);
  await card('edited-gym').locator('[data-planner-open]').click();
  await page.getByRole('button',{name:'Save form',exact:true}).click();
  await page.locator('[data-planner-home]').first().click();
  await card('edited-gym').getByText('Saved',{exact:true}).waitFor();
  await card('edited-gym').getByRole('button',{name:'Delete My sample routine'}).click();
  await page.getByText('This is a form you explicitly saved.',{exact:false}).waitFor();
  await page.locator('#modal').getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal((await notebook()).entries['form:edited-gym:deleted'],undefined);
  await page.locator('[data-planner-manage]').first().click();
  await page.getByRole('searchbox',{name:'Search saved forms'}).fill('sample routine');
  await card('edited-gym').getByRole('button',{name:'Delete My sample routine',exact:true}).click();
  await page.locator('#modal').getByRole('button',{name:'Delete form',exact:true}).click();
  await card('edited-gym').waitFor({state:'detached'});
  let after=await notebook();
  assert.equal(after.entries['form:edited-gym:deleted'],'yes');
  assert.equal(after.entries['form:edited-gym:legacy-value'],'Keep the old answer for recovery');
  await page.getByRole('heading',{name:'Reusable templates',exact:true}).waitFor();
  await page.locator('[data-template-delete="old-layout"]').click();
  await page.locator('#modal').getByRole('button',{name:'Delete template',exact:true}).click();
  assert.equal(JSON.parse((await notebook()).entries['planning-template:old-layout']).deleted,true);
  await open();await page.locator('[data-planner-choice="forms"]').click();
  assert.equal(await card('edited-gym').count(),0);
  await page.getByRole('button',{name:'Health and Fitness',exact:false}).click();
  await page.getByRole('button',{name:'Back to categories',exact:true}).click();
  assert.equal(await page.locator('.planner-category-grid [data-planner-category]').count(),10);
  await page.getByRole('button',{name:/create a survey/i}).click();
  await page.getByRole('heading',{name:'Create a Survey',exact:true}).waitFor();
  assert.equal(await page.getByRole('link',{name:/open survey studio/i}).getAttribute('href'),'./surveys.html');
  await page.getByRole('button',{name:'Back to categories',exact:true}).click();
  await page.locator('#planner-search').fill('whatsapp');
  assert.equal(await page.getByRole('link',{name:/open survey studio/i}).getAttribute('href'),'./surveys.html');
  await page.locator('#planner-search').fill('');
  await page.getByRole('button',{name:'Back to Planning Tools',exact:true}).click();
  await page.locator('[data-planner-choice="custom"]').click();
  await card('legacy-custom').waitFor();await card('ink-custom').waitFor();
  assert.equal(await card('blank-custom').count(),0);
  await page.locator('[data-custom-new]').click();
  await page.getByRole('button',{name:'Save form',exact:true}).click();
  assert.equal(Object.values((await notebook()).entries).filter(v=>v==='custom').length,4);
  await page.locator('[data-custom-library]').click();
  assert.equal(await page.locator('[data-planner-record]').count(),2);
  await page.locator('[data-custom-new]').click();
  await page.locator('[data-custom-add="note"]').click();
  await page.locator('.custom-note').fill('Carry this work forward');
  await page.getByRole('button',{name:'Save form',exact:true}).click();
  await page.getByRole('button',{name:'Pin as notebook tab',exact:true}).click();
  let saved=await notebook();const formKey=saved.settings.customTabs[0].formKey;
  await page.locator(".section-tabs [data-section=goals]").click();
  await page.locator("[data-planner-choice=custom]").click();
  await card(formKey).getByText('Saved',{exact:true}).waitFor();
  await card(formKey).getByText('On a tab',{exact:true}).waitFor();
  const remove=card(formKey).getByRole('button',{name:'Delete My planning page',exact:true});
  await remove.click();
  await page.getByText('This form is on a notebook tab.',{exact:false}).waitFor();
  await page.locator('#modal').getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal(await card(formKey).count(),1);
  await remove.click();
  await page.locator('#confirm-action').click();
  await card(formKey).waitFor({state:'detached'});
  saved=await notebook();
  assert.equal(saved.entries[`form:${formKey}:deleted`],'yes');
  assert.ok(Object.entries(saved.entries).some(([key,value])=>key.startsWith(`form:${formKey}:custom:`)&&value==='Carry this work forward'));
  assert.equal(saved.settings.customTabs.length,0);
  assert.equal(saved.entries['form:blank-gym:deleted'],undefined);
  assert.equal(saved.entries['form:blank-custom:deleted'],undefined);
  await open();await page.locator('[data-planner-choice="custom"]').click();
  await card('legacy-custom').waitFor();assert.equal(await card(formKey).count(),0);
  assert.deepEqual(errors,[]);
  console.log(name+': blank forms hidden, edits and legacy data preserved, saves and pinned delete confirmed');
  await page.close();
 }
} finally {await browser.close();}

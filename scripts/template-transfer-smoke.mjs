import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy,acceptDownloads:true});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('template-transfer-fixture'))return;
   sessionStorage.setItem('template-transfer-fixture','yes');
   const entries={
    'form:example:type':'custom','form:example:title':'Example layout',
    'form:example:custom-definition':JSON.stringify({version:1,title:'Example layout',presentation:'form',components:[{id:'note',type:'note',title:'Journal'},{id:'date',type:'date',title:'Due date'}]}),
    'form:example:custom:note:value':'Do not export this note',
    'form:example:custom:date:value':'2044-05-06','form:example:custom:date:calendar-event':'existing-record'
   };
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  await page.goto(url);
  const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
  await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
  const library=async()=>{await planning.click();await page.locator('[data-planner-choice="forms"]').click();await page.locator('[data-planner-manage]').click();};
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  await planning.click();await page.locator('[data-planner-choice="custom"]').click();
  await page.locator('[data-planner-open="example"]').click();
  await page.getByRole("button",{name:"Design",exact:true}).click();
  await page.getByRole('button',{name:'Save as Template',exact:true}).click();
  const modal=page.locator('#template-library-form');
  await modal.locator('[name=name]').fill('Portable example');await modal.getByRole('button',{name:'Save',exact:true}).click();
  await library();
  const card=page.locator('.template-card').first();
  await card.getByRole('button',{name:'Export template',exact:true}).click();
  await modal.getByText('Only the layout is exported',{exact:false}).waitFor();
  const download=page.waitForEvent('download');
  await modal.getByRole('button',{name:'Download JSON'}).click();
  const file=await download;assert.match(file.suggestedFilename(),/\.unbound-template\.json$/);
  let json='';for await(const chunk of await file.createReadStream())json+=chunk.toString('utf8');
  assert.ok(!json.includes('Do not export this note'));assert.ok(!json.includes('2044-05-06'));assert.ok(!json.includes('existing-record'));
  const parsed=JSON.parse(json);assert.equal(parsed.template.definition.components.length,2);
  await page.getByRole('button',{name:'Import template',exact:true}).click();
  const input=modal.locator('[name=templateFile]');
  await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('not json')});
  await modal.getByRole('button',{name:'Import template'}).click();
  await modal.getByText('This is not a readable template JSON file.').waitFor();
  await input.setInputFiles({name:file.suggestedFilename(),mimeType:'application/json',buffer:Buffer.from(json)});
  await modal.getByRole('button',{name:'Import template'}).click();
  await modal.waitFor({state:'hidden'});
  assert.equal(await page.locator('.template-card').count(),2);
  let local=await entries();assert.equal(Object.keys(local).filter(key=>key.endsWith(':type')).length,1);
  await page.locator('.template-card').last().locator('[data-template-use]').click();
  assert.equal(await page.locator('.custom-note').inputValue(),'');
  assert.equal(await page.locator('.custom-date-input [data-entry]').inputValue(),'');
  local=await entries();assert.equal(local['form:example:custom:note:value'],'Do not export this note');
  assert.equal(local['form:example:custom:date:calendar-event'],'existing-record');
  assert.deepEqual(errors,[]);
  console.log(name+': layout-only download, validation and independent new template/sheet passed');
  await page.close();
 }
}finally{await browser.close();}

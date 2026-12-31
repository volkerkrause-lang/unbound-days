import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-media-add-fixture'))return;
   sessionStorage.setItem('form-media-add-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example media',[{id:'link',type:'notebook-media',title:'Travel files'}]);
   const notes=[{id:'source',idea:true,title:'Travel notes',ideaStatus:'parked',createdAt:'2026-11-12T15:00:00Z'},
    {id:'archived',title:'Archive',archived:true},{id:'damaged',title:'Legacy file list'}];
   entries['idea:damaged:attachments']='{"unknown-version":true}';
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes,habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const library=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
  };
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  const open=id=>page.locator(`[data-planner-open="${id}"]`).first().click();
  await page.goto(url);await library();await open('sample');
  const canvas=page.locator('[data-custom-page]'),button=name=>page.getByRole('button',{name,exact:true});
  const key='form:sample:custom:link:notebook-media',ownerKey='idea:source:attachments';
  const modal=page.locator('#smart-media-attach-form'),file=modal.locator('input[type=file]');
  const png={name:'Route.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII=','base64')};
  const select=async(owner='source')=>{await button('Attach a new file').click();await modal.getByRole('combobox',{name:'Notebook page'}).selectOption(owner);};
  await select();
  assert.equal(await modal.locator('option[value="archived"]').count(),0);
  await file.setInputFiles(png);
  await modal.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal((await entries())[ownerKey],undefined);assert.equal((await entries())[key],undefined);
  await select('damaged');await file.setInputFiles(png);await modal.getByRole('button',{name:'Attach and link'}).click();
  await modal.getByText('Existing attachments were kept.',{exact:false}).waitFor();
  assert.equal((await entries())['idea:damaged:attachments'],'{"unknown-version":true}');
  await modal.getByRole('button',{name:'Cancel',exact:true}).click();
  await select();await file.setInputFiles(png);await modal.getByRole('button',{name:'Attach and link'}).click();
  const image=canvas.locator('[data-form-media] img');
  await image.waitFor();
  assert.equal(await image.evaluate(async el=>{await el.decode();return el.naturalWidth;}),1);
  let state=await entries(),assets=JSON.parse(state[ownerKey]),reference=JSON.parse(state[key]);
  assert.equal(assets.length,1);assert.deepEqual(reference,{page:'source',asset:assets[0].id});
  assert.ok(!Object.entries(state).some(([k,value])=>k.startsWith('form:')&&String(value).includes('data:image/png')));
  await select();await file.setInputFiles(png);await modal.getByRole('button',{name:'Attach and link'}).click();
  await modal.waitFor({state:'hidden'});
  state=await entries();assert.deepEqual(JSON.parse(state[ownerKey]),assets);assert.deepEqual(JSON.parse(state[key]),reference);
  await page.reload();await library();await open('sample');
  await image.scrollIntoViewIfNeeded();assert.equal(await image.evaluate(async el=>{await el.decode();return el.naturalWidth;}),1);
  await button('Unlink attachment').click();
  state=await entries();assert.equal(state[key],undefined);assert.deepEqual(JSON.parse(state[ownerKey]),assets);
  await select();await modal.getByRole('button',{name:'Create image with AI',exact:true}).click();
  const photo=page.locator('.personal-ai-dialog[open]');
  await photo.getByRole('button',{name:'Already have an image?',exact:true}).click();
  await photo.getByLabel('Choose saved image').setInputFiles(png);
  await photo.waitFor({state:'hidden'});
  await modal.getByText('Image ready to attach',{exact:true}).waitFor();
  assert.equal((await entries())[key],undefined);
  await modal.getByRole('button',{name:'Attach and link',exact:true}).click();
  await image.waitFor();
  assert.match(await image.getAttribute('src'),/^data:image\/(?:jpeg|webp|png);base64,/);assert.equal(await image.evaluate(async el=>{await el.decode();return el.naturalWidth;}),1);
  assert.deepEqual(errors,[]);
  console.log(name+': attach into an existing page, cancel, corrupted list protection, deduplication and reload passed.');
  await page.close();
 }
}finally{await browser.close();}

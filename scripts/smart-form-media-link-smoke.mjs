import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-media-link-fixture'))return;
   sessionStorage.setItem('form-media-link-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example media',[{id:'link',type:'notebook-media',title:'Travel files'}]);
   const notes=[{id:'source',idea:true,title:'Travel notes',ideaStatus:'parked',createdAt:'2026-11-12T15:00:00Z'}];
   entries['idea:source:attachments']=JSON.stringify([
    {id:'image-one',name:'Route.png',type:'image/png',data:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII='},
    {id:'file-one',name:'Tickets.pdf',type:'application/pdf',data:'data:application/pdf;base64,JVBERg=='}
   ]);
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
  const preview=canvas.locator('[data-form-media] img'),caption=canvas.locator('[data-form-media] figcaption'),linkKey='form:sample:custom:link:notebook-media';
  const chooser=page.locator('#smart-media-link-form').getByRole('combobox',{name:'Notebook attachment'});
  const original=(await entries())['idea:source:attachments'];
  await button('Choose an attachment').click();
  await chooser.selectOption({label:'Route.png'});await button('Save link').click();
  assert.equal(await preview.getAttribute('alt'),'Route.png');
  assert.equal(await preview.evaluate(async el=>{await el.decode();return el.naturalWidth;}),1);
  assert.equal(await caption.textContent(),'Route.png · Travel notes');
  assert.deepEqual(JSON.parse((await entries())[linkKey]),{page:'source',asset:'image-one'});
  assert.equal((await entries())['idea:source:attachments'],original);
  assert.ok(!Object.entries(await entries()).some(([key,value])=>key.startsWith('form:')&&String(value).includes('data:image/png')));
  await button('Use').click();assert.equal(await button('Change attachment').count(),0);
  await page.reload();await library();await open('sample');
  assert.deepEqual(JSON.parse((await entries())[linkKey]),{page:'source',asset:'image-one'});
  await preview.scrollIntoViewIfNeeded();
  assert.equal(await preview.evaluate(async el=>{await el.decode();return el.naturalWidth;}),1);
  assert.equal(await preview.isVisible(),true);
  await button('Design').click();await button('Change attachment').click();
  await chooser.selectOption({label:'Tickets.pdf'});await button('Save link').click();
  assert.equal(await preview.isVisible(),false);assert.equal(await preview.getAttribute('src'),null);
  assert.equal(await caption.textContent(),'Tickets.pdf · Travel notes');
  await button('Open source attachment').click();
  assert.ok(await page.locator('.launchpad-layout [data-note-object="file-one"]').isVisible());
  await library();await open('sample');
  await button('Unlink attachment').click();
  assert.equal((await entries())[linkKey],undefined);
  assert.equal((await entries())['idea:source:attachments'],original);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': embedded image, attachment source, no file duplication, and reload passed');
 }
}finally{await browser.close();}

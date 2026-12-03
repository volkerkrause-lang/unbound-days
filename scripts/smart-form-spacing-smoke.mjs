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
   if(sessionStorage.getItem('form-spacing-fixture'))return;
   sessionStorage.setItem('form-spacing-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Section layout',[
    {id:'intro',type:'note',title:'Introduction'},
    {id:'first',type:'heading',title:'First section',sectionLayout:'two'},
    {id:'n1',type:'number',title:'First number',size:'compact'},
    {id:'n2',type:'number',title:'Second number',size:'compact'}
   ]);
   entries['form:sample:custom:n1:value']='17';
   entries['form:sample:custom:n3:value']='6';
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
  await page.goto(url);await library();await open('sample');
  const canvas=page.locator('[data-custom-page]'),section=canvas.locator('[data-form-section="first"]');
  const insert=page.locator('[data-custom-position]');
  await insert.selectOption('n1');
  await page.locator('[data-custom-add="subheading"]').click();
  let def=JSON.parse((await entries())['form:sample:custom-definition']);
  const sub=def.components.find(c=>c.type==='subheading').id;
  await section.locator(`[data-custom-component="${sub}"]`).getByLabel('Component heading').fill('Before you go');
  await page.locator('[data-custom-add="spacer"]').click();
  def=JSON.parse((await entries())['form:sample:custom-definition']);
  const spacer=def.components.find(c=>c.type==='spacer').id;
  const card=section.locator(`[data-custom-component="${spacer}"]`);
  assert.equal(await card.count(),1);
  await card.getByLabel('Space size').selectOption('small');
  const old=await card.locator('.spacer-preview').boundingBox();
  await card.getByLabel('Space size').selectOption('large');
  const preview=await card.locator('.spacer-preview').boundingBox();
  assert.ok(preview.height>old.height);
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await section.getByRole('heading',{name:'Before you go',level:3}).count(),1);
  assert.equal(await card.getAttribute('data-spacer-size'),'large');
  assert.equal(await card.getAttribute('aria-hidden'),'true');
  assert.equal(await canvas.locator('[data-custom-spacer-size]').count(),0);
  await page.reload();await library();await open('sample');
  assert.equal(await card.getAttribute('data-spacer-size'),'large');
  assert.equal(await section.getByRole('heading',{name:'Before you go',level:3}).count(),1);
  assert.equal(await section.getByRole('spinbutton',{name:'First number'}).inputValue(),'17');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log(name+': subheading, responsive space size, saved layout and existing answer passed.');
  await page.close();
 }
}finally{await browser.close();}

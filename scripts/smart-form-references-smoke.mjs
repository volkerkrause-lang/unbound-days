import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-reference-fixture'))return;
   sessionStorage.setItem('form-reference-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('source','Travel costs',[{id:'amount',type:'currency',title:'Hotel total',unit:'GBP'},{id:'annual-calc',type:'calculation',title:'Annual hotel total',formula:{op:'annual',left:'amount'}}]);
   form('target','Trip overview',[{id:'extra',type:'currency',title:'Other costs'},{id:'total',type:'calculation',title:'Trip total'}]);
   for(const [self,other] of [['cycle-a','cycle-b'],['cycle-b','cycle-a']]){
    form(self,self,[{id:'linked',type:'reference-number',title:'Other total'},{id:'total',type:'calculation',title:'Repeated total',formula:{op:'annual',left:'linked'}}]);
    entries[`form:${self}:custom:linked:form-reference`]=JSON.stringify({form:other,field:'total'});
   }
   form('archived','Archived example',[{id:'n',type:'number',title:'Hidden number'}]);
   entries['form:archived:archived']='yes';entries['form:source:custom:amount:value']='60';entries['form:target:custom:extra:value']='10';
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
  await page.goto(url);await library();await open('target');
  await page.locator('[data-custom-add="reference-number"]').click();
  const reference=page.locator('[data-form-reference-value]');
  await page.getByRole('button',{name:'Choose number field'}).click();
  const chooser=page.locator('#smart-reference-form');
  const choices=await chooser.locator('option').allTextContents();
  assert.ok(choices.includes('Hotel total'));assert.ok(choices.includes('Annual hotel total'));
  assert.ok(!choices.includes('Other costs'));assert.ok(!choices.includes('Hidden number'));
  await chooser.getByLabel('Source number').selectOption({label:'Hotel total'});
  await chooser.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal(Object.keys(await entries()).filter(key=>key.startsWith('form:target:')&&key.endsWith(':form-reference')).length,0);
  await page.getByRole('button',{name:'Choose number field'}).click();
  await chooser.getByLabel('Source number').selectOption({label:'Hotel total'});
  await chooser.getByRole('button',{name:'Save link'}).click();
  assert.equal(await reference.textContent(),'£60.00');
  const id=await reference.getAttribute('data-form-reference-value');
  await page.getByLabel('First field').selectOption(id);
  await page.getByLabel('Second field').selectOption('extra');
  const total=page.locator('[data-custom-result="total"]');
  assert.equal(await total.textContent(),'70');
  await page.getByRole('button',{name:'Open original form',exact:true}).click();
  await page.locator('[data-entry="form:source:custom:amount:value"]').fill('125');
  await library();await open('target');
  assert.equal(await reference.textContent(),'£125.00');
  assert.equal(await total.textContent(),'135');
  await page.getByRole('button',{name:'Change source',exact:true}).click();
  await chooser.getByLabel('Source number').selectOption({label:'Annual hotel total'});
  await chooser.getByRole('button',{name:'Save link'}).click();
  assert.equal(await reference.textContent(),'1,500');
  assert.equal(await total.textContent(),'1,510');
  await page.getByRole('button',{name:'Open original form',exact:true}).click();
  await page.locator('[data-entry="form:source:custom:amount:value"]').fill('130');
  await library();await open('target');
  assert.equal(await reference.textContent(),'1,560');
  assert.equal(await total.textContent(),'1,570');
  assert.equal(Object.keys(await entries()).some(key=>key.endsWith(':annual-calc:value')||key.endsWith(':total:value')),false);
  await page.locator('[data-custom-form-duplicate]').click();
  assert.equal(Object.keys(await entries()).filter(key=>key.startsWith('form:target:')&&key.endsWith(':form-reference')).length,1);
  assert.equal(await reference.textContent(),'Choose a number to link.');
  await library();await open('cycle-a');
  assert.match(await reference.textContent(),/refer to each other across forms/);
  assert.match(await total.textContent(),/refer to each other across forms/);
  await library();await open('source');
  await page.getByRole('button',{name:'Delete form',exact:true}).click();
  await page.locator('#confirm-action').click();
  await library();await open('target');
  assert.equal(await reference.textContent(),'The linked number is unavailable.');
  assert.match(await total.textContent(),/Link an available number/);
  assert.equal((await entries())['form:source:custom:amount:value'],'130');
  assert.deepEqual(errors,[]);
  console.log(name+': direct and calculated links, updates, cycle recovery and original preservation passed');
  await page.close();
 }
}finally{await browser.close();}

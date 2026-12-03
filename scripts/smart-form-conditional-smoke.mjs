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
   if(sessionStorage.getItem('form-conditional-fixture'))return;
   sessionStorage.setItem('form-conditional-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example choice',[
    {id:'actual',type:'number',title:'Amount'},
    {id:'limit',type:'number',title:'Threshold'},
    {id:'above',type:'number',title:'High result'},
    {id:'below',type:'number',title:'Standard result'},
    {id:'choice',type:'calculation',title:'Chosen amount'}
   ]);
   const base='form:sample:custom:';
   Object.assign(entries,{[base+'actual:value']:'25',[base+'limit:value']:'20',[base+'above:value']:'7'});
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
  const canvas=page.locator('[data-custom-page]'),result=canvas.locator('[data-custom-result="choice"]');
  const calc=canvas.locator('[data-custom-component="choice"]');
  await calc.getByRole('combobox',{name:'Operation',exact:true}).selectOption('ifGreater');
  await calc.getByRole('combobox',{name:'Compare this field',exact:true}).selectOption('actual');
  await calc.getByRole('combobox',{name:'Against this field',exact:true}).selectOption('limit');
  await calc.getByRole('combobox',{name:'Show if greater',exact:true}).selectOption('above');
  await calc.getByRole('combobox',{name:'Show otherwise',exact:true}).selectOption('below');
  assert.equal(await result.textContent(),'7','the inactive branch can be blank');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await calc.getByRole('combobox').count(),0);
  await canvas.locator('[data-custom-component="actual"] input[data-custom-number]').fill('20');
  assert.equal(await result.textContent(),'Fill in the source fields.');
  await canvas.locator('[data-custom-component="below"] input[data-custom-number]').fill('12');
  assert.equal(await result.textContent(),'12','equality uses otherwise');
  await canvas.locator('[data-custom-component="above"] input[data-custom-number]').fill('');
  assert.equal(await result.textContent(),'12');
  await page.reload();await library();await open('sample');
  assert.equal(await result.textContent(),'12');
  await canvas.locator('[data-custom-component="actual"] input[data-custom-number]').fill('21');
  assert.equal(await result.textContent(),'Fill in the source fields.');
  await canvas.locator('[data-custom-component="above"] input[data-custom-number]').fill('5');
  assert.equal(await result.textContent(),'5');
  const saved=await entries(),def=JSON.parse(saved['form:sample:custom-definition']);
  assert.deepEqual(def.components.find(item=>item.id==='choice').formula,{op:'ifGreater',left:'actual',right:'limit',third:'above',fourth:'below'});
  assert.equal(saved['form:sample:custom:choice:value'],undefined);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': conditional calculator choices, updates, safe blank branch and reload passed');
 }
}finally{await browser.close();}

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
   if(sessionStorage.getItem('form-section-fixture'))return;
   sessionStorage.setItem('form-section-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Section layout',[
    {id:'intro',type:'note',title:'Introduction'},
    {id:'first',type:'heading',title:'First section'},
    {id:'n1',type:'number',title:'First number',size:'compact'},
    {id:'n2',type:'number',title:'Second number',size:'compact'},
    {id:'second',type:'heading',title:'Second section'},
    {id:'n3',type:'number',title:'Third number',size:'compact'}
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
  const canvas=page.locator('[data-custom-page]'),section=id=>canvas.locator(`[data-form-section="${id}"]`);
  const component=id=>canvas.locator(`[data-custom-component="${id}"]`);
  const ids=async()=>canvas.locator('[data-custom-component]').evaluateAll(nodes=>nodes.map(el=>el.dataset.customComponent));
  const def=()=>entries().then(all=>JSON.parse(all['form:sample:custom-definition']));
  const original=['intro','first','n1','n2','second','n3'];
  assert.deepEqual(await ids(),original);
  assert.equal(await canvas.locator('[data-form-section]').count(),0);
  await component('first').getByLabel('Section layout for First section',{exact:true}).selectOption('two');
  await component('second').getByLabel('Section layout for Second section',{exact:true}).selectOption('one');
  assert.equal(await section('first').locator('[data-custom-component="n1"]').count(),1);
  assert.equal(await section('second').locator('[data-custom-component="n3"]').count(),1);
  await page.getByRole('button',{name:'Move section Second section up',exact:true}).click();
  assert.deepEqual(await ids(),['intro','second','n3','first','n1','n2']);
  assert.equal(await page.getByRole('button',{name:'Move section Second section up',exact:true}).evaluate(el=>el===document.activeElement),true);
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await canvas.locator('[data-custom-section-move]').count(),0);
  assert.equal(await section('first').getAttribute('aria-label'),'First section');
  const [a,b]=await Promise.all([component('n1').boundingBox(),component('n2').boundingBox()]);
  assert.ok(a&&b&&a.width>0&&b.width>0);
  if(width<=767){assert.ok(b.y>=a.y+a.height);assert.ok(Math.abs(a.x-b.x)<2);}
  else{assert.ok(b.x>=a.x+a.width);assert.ok(Math.abs(a.y-b.y)<2);}
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.reload();await library();await open('sample');
  assert.equal(await section('first').getAttribute('data-section-layout'),'two');
  assert.equal(await component('n3').getByRole('spinbutton',{name:'Third number'}).inputValue(),'6');
  assert.equal(await component('n1').getByRole('spinbutton',{name:'First number'}).inputValue(),'17');
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await page.getByRole('button',{name:'Move section Second section down',exact:true}).click();
  await component('first').getByLabel('Section layout for First section',{exact:true}).selectOption('');
  assert.deepEqual((await def()).components.map(c=>c.id),original);
  assert.equal(await section('first').count(),0);
  assert.equal(await component('n1').getByRole('spinbutton',{name:'First number'}).inputValue(),'17');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': grouped layout, section reorder, answer preservation and reload passed');
 }
}finally{await browser.close();}

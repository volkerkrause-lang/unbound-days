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
   if(sessionStorage.getItem('form-style-fixture'))return;
   sessionStorage.setItem('form-style-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Legacy layout',[{id:'section',type:'heading',title:'A section'},{id:'number',type:'number',title:'Test quantity'},{id:'line',type:'divider',title:'Divider'}]);
   entries['form:sample:custom:number:value']='17';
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
  const canvas=page.locator('[data-custom-page]'),heading=page.locator('[data-custom-component="section"]');
  assert.equal(await canvas.getAttribute('data-page-paper'),null);
  const defaultPaper=await canvas.evaluate(el=>getComputedStyle(el).backgroundImage);
  const pageStyle=page.locator('.custom-page-style');
  await pageStyle.locator('summary').click();
  await pageStyle.getByLabel('Paper',{exact:true}).selectOption('plain');
  assert.equal(await canvas.evaluate(el=>getComputedStyle(el).backgroundImage),'none');
  await pageStyle.getByLabel('Paper',{exact:true}).selectOption('ruled');
  await pageStyle.getByLabel('Page accent',{exact:true}).selectOption('plum');
  assert.equal(await canvas.getAttribute('data-page-accent'),'plum');
  assert.notEqual(await canvas.evaluate(el=>getComputedStyle(el).backgroundImage),defaultPaper);
  await heading.locator('.custom-component-style > summary').click();
  await heading.getByLabel('Accent for A section').selectOption('ochre');
  assert.equal(await heading.getAttribute('data-component-accent'),'ochre');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await pageStyle.count(),0);
  assert.equal(await heading.getByRole('heading',{name:'A section'}).evaluate(el=>getComputedStyle(el).color),'rgb(121, 84, 31)');
  assert.equal(await canvas.locator('h1').evaluate(el=>getComputedStyle(el).color),'rgb(112, 69, 97)');
  assert.equal(await canvas.getByRole('spinbutton',{name:'Test quantity'}).inputValue(),'17');
  const def=()=>entries().then(all=>JSON.parse(all['form:sample:custom-definition']));
  assert.deepEqual((await def()).pageStyle,{paper:'ruled',accent:'plum'});
  assert.deepEqual((await def()).components.map(c=>c.id),['section','number','line']);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.reload();await library();await open('sample');
  assert.equal(await canvas.getAttribute('data-page-paper'),'ruled');
  assert.equal(await heading.getAttribute('data-component-accent'),'ochre');
  assert.equal(await canvas.getByRole('spinbutton',{name:'Test quantity'}).inputValue(),'17');
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await pageStyle.locator('summary').click();
  await pageStyle.getByLabel('Paper',{exact:true}).selectOption('');
  await pageStyle.getByLabel('Page accent',{exact:true}).selectOption('');
  await heading.locator('.custom-component-style > summary').click();
  await heading.getByLabel('Accent for A section').selectOption('');
  assert.equal((await def()).pageStyle,undefined);
  assert.equal((await def()).components[0].accent,undefined);
  assert.equal(await canvas.evaluate(el=>getComputedStyle(el).backgroundImage),defaultPaper);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': page and component appearance, default reset, preserved answer, and reload passed');
 }
}finally{await browser.close();}

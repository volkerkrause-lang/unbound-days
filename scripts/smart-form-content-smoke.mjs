import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});page.setDefaultTimeout(25000);
  const outbound=[];
  await page.route('**/*',r=>{const target=new URL(r.request().url());if(target.hostname==='reference.example.test')outbound.push(target.href);return target.origin===new URL(url).origin?r.continue():r.abort();});
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-content-fixture'))return;
   sessionStorage.setItem('form-content-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example page',[{id:'n1',type:'number',title:'First number'}]);
   entries['form:sample:custom:n1:value']='17';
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
  const canvas=page.locator('[data-custom-page]');
  await page.getByRole('button',{name:/Website link/}).click();
  await page.getByRole('button',{name:/Information box/}).click();
  const address=canvas.getByRole('textbox',{name:'Website address for Website link'});
  const info=canvas.getByRole('textbox',{name:'Information text for Information'});
  const link=canvas.locator('[data-form-website-link]');
  await address.fill('javascript:void(0)');
  assert.equal(await link.isVisible(),false);
  assert.equal(await link.getAttribute('href'),null);
  await address.fill('https://reference.example.test/path?q=one#part');
  const note='Take the folder.\n<em>Displayed as text</em>';
  await info.fill(note);
  assert.equal(await link.getAttribute('href'),'https://reference.example.test/path?q=one#part');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await address.count(),0);assert.equal(await info.count(),0);
  assert.equal(await link.textContent(),'Visit reference.example.test');
  assert.equal(await link.getAttribute('target'),'_blank');
  assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
  const box=canvas.locator('[data-form-information]');
  assert.equal(await box.textContent(),note);assert.equal(await box.locator('em').count(),0);
  assert.equal(await canvas.getByRole('spinbutton',{name:'First number'}).inputValue(),'17');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.reload();await library();await open('sample');
  assert.equal(await box.textContent(),note);
  assert.equal(await link.getAttribute('href'),'https://reference.example.test/path?q=one#part');
  await page.getByRole('button',{name:'Design',exact:true}).click();
  await address.fill('https://name:password@reference.example.test/');
  assert.equal(await link.getAttribute('href'),null);
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await link.isVisible(),false);
  assert.ok(await canvas.getByText('Enter a full address starting with https:// or http://.').isVisible());
  assert.deepEqual(outbound,[]);assert.deepEqual(errors,[]);
  assert.equal(Object.values(await entries()).includes(note),true);
  await page.close();
  console.log(name+': links, information, safe preview, unchanged answers and reload passed');
 }
}finally{await browser.close();}

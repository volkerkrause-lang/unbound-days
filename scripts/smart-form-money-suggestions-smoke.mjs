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
   if(sessionStorage.getItem('form-money-suggestions-fixture'))return;
   sessionStorage.setItem('form-money-suggestions-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Money plan',[{id:'a',type:'currency',title:'Insurance'},{id:'b',type:'currency',title:'Storage',unit:'GBP'},{id:'c',type:'currency',title:'Travelling',unit:'EUR'},{id:'rate',type:'percentage',title:'Discount'}]);
   const base='form:sample:custom:';
   Object.assign(entries,{[base+'a:value']:'120',[base+'b:value']:'5',[base+'c:value']:'500',[base+'rate:value']:'10'});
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
  const field=id=>page.locator(`[data-custom-component="${id}"]`);
  const disclosure=id=>field(id).locator('.custom-money-suggestions');
  const expand=async id=>{const details=disclosure(id);if(await details.getAttribute('open')===null)await details.locator('summary').click();return details;};
  const add=async (id,op)=>(await expand(id)).locator(`[data-money-suggestion="${op}"]`).click();
  assert.equal(await page.locator('[data-custom-result]').count(),0);
  assert.equal(await (await expand('c')).locator('[data-money-suggestion="sum"]').count(),0);
  assert.equal(await (await expand('a')).getByRole('button',{name:'Calculate Discount of this amount',exact:true}).count(),1);
  for(const op of ['annual','monthly','sum'])await add('a',op);
  assert.equal(await (await expand('a')).locator('[data-money-suggestion]').count(),0);
  assert.equal(await (await expand('b')).locator('[data-money-suggestion="sum"]').count(),0);
  const definition=async()=>JSON.parse((await entries())['form:sample:custom-definition']);
  const all=(await definition()).components.filter(c=>c.type==='calculation');
  assert.equal(all.length,3);
  const calc=op=>field(all.find(c=>c.formula.op===op).id).locator('[data-custom-result]');
  assert.equal(await calc('annual').textContent(),'1,440');assert.equal(await calc('monthly').textContent(),'10');
  assert.equal(await calc('sum').textContent(),'125');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  assert.equal(await page.locator('.custom-money-suggestions').count(),0);
  await field('a').locator('input[data-custom-number]').fill('240');
  assert.equal(await calc('annual').textContent(),'2,880');assert.equal(await calc('monthly').textContent(),'20');
  assert.equal(await calc('sum').textContent(),'245');
  await page.reload();await library();await open('sample');
  assert.equal(await calc('sum').textContent(),'245');
  assert.equal((await definition()).components.filter(c=>c.type==='calculation').length,3);
  assert.deepEqual(errors,[]);
  console.log(name+': one-click monthly, annual and same-currency total; deduplication and reopen passed.');
  await page.close();
 }
}finally{await browser.close();}

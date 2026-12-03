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
   if(sessionStorage.getItem('form-row-filter-fixture'))return;
   sessionStorage.setItem('form-row-filter-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Travel records',[{id:'record',type:'table',title:'Travel items',columns:[
    {id:'name',type:'text',label:'Item'},
    {id:'state',type:'status',label:'Status'},{id:'follow',type:'status',label:'Follow-up'},
    {id:'amount',type:'number',label:'Amount',aggregate:'sum'},
    {id:'private',type:'text',label:'Hidden label',hidden:true}
   ]}]);
   const base='form:sample:custom:record:table';
   entries[base+':order']=JSON.stringify(['a','b','c','d']);
   for(const [id,name,state,amount,hidden] of [
    ['a','Café booking','done','19','ignore-me'],
    ['b','Rail refund','todo','40','cafeteria'],
    ['c','Hotel deposit','done','60','secret-filter'],['d','Other costs','','0','hidden']
   ])for(const [column,value] of Object.entries({name,state,amount,private:hidden}))entries[base+':cell:'+id+':'+column]=value;
   entries[base+':cell:b:follow']='done';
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
  const canvas=page.locator('[data-custom-page]'),search=canvas.getByRole('searchbox',{name:'Find records'});
  const filter=canvas.getByRole('combobox',{name:'Filter by status',exact:true});
  const visible=()=>canvas.locator('[data-smart-row]:visible').evaluateAll(rows=>rows.map(row=>row.dataset.smartRow));
  const count=canvas.locator('[data-table-search-count]'),total=canvas.locator('[data-custom-table-total]');
  const snapshot=await entries();
  assert.deepEqual(await visible(),['a','b','c','d']);
  assert.deepEqual(await filter.locator('optgroup').evaluateAll(groups=>groups.map(group=>group.label)),['Status','Follow-up']);
  await filter.selectOption('state:done');
  assert.deepEqual(await visible(),['a','c']);assert.match(await count.textContent(),/2 of 4 records/);
  await search.fill('hotel');assert.deepEqual(await visible(),['c']);
  assert.equal(await total.textContent(),'119');
  assert.deepEqual(await entries(),snapshot,'the filters are not a notebook write');
  await canvas.getByRole('button',{name:'Cards',exact:true}).click();
  assert.equal(await search.inputValue(),'hotel');assert.equal(await filter.inputValue(),'state:done');
  await search.fill('');await filter.selectOption('follow:done');assert.deepEqual(await visible(),['b']);
  await filter.selectOption('state:none');assert.deepEqual(await visible(),['d']);
  await filter.selectOption('state:done');
  const row=canvas.locator('[data-smart-row="c"]');
  await row.locator('[data-table-filter-column="state"]').focus();
  await row.locator('[data-table-filter-column="state"]').selectOption('doing');
  assert.equal(await row.isVisible(),true);
  await search.focus();assert.deepEqual(await visible(),['a']);
  await canvas.getByRole('button',{name:'Clear',exact:true}).click();
  assert.deepEqual(await visible(),['a','b','c','d']);assert.equal(await filter.inputValue(),'');
  await filter.selectOption('state:done');
  await page.reload();await library();await open('sample');
  assert.equal(await filter.inputValue(),'');assert.deepEqual(await visible(),['a','b','c','d']);
  assert.equal(await row.locator('[data-table-filter-column="state"]').inputValue(),'doing');
  assert.equal(await total.textContent(),'119');
  assert.deepEqual(errors,[]);
  console.log(name+': precise status filters, two columns, search, edits, view switch and intact totals passed.');
  await page.close();
 }
}finally{await browser.close();}

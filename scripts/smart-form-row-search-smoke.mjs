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
   if(sessionStorage.getItem('form-row-search-fixture'))return;
   sessionStorage.setItem('form-row-search-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Travel records',[{id:'record',type:'table',title:'Travel items',columns:[
    {id:'name',type:'text',label:'Item'},
    {id:'state',type:'status',label:'Status'},
    {id:'amount',type:'number',label:'Amount',aggregate:'sum'},
    {id:'private',type:'text',label:'Hidden label',hidden:true}
   ]}]);
   const base='form:sample:custom:record:table';
   entries[base+':order']=JSON.stringify(['a','b','c']);
   for(const [id,name,state,amount,hidden] of [
    ['a','Café booking','done','19','ignore-me'],
    ['b','Rail refund','todo','40','cafeteria'],
    ['c','Hotel deposit','done','60','secret-filter']
   ])for(const [column,value] of Object.entries({name,state,amount,private:hidden}))entries[base+':cell:'+id+':'+column]=value;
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
  const rows=canvas.locator('[data-smart-row]'),visible=()=>canvas.locator('[data-smart-row]:visible').count();
  const count=canvas.locator('[data-table-search-count]'),total=canvas.locator('[data-custom-table-total]');
  const snapshot=await entries();
  assert.equal(await visible(),3);
  assert.equal(await total.textContent(),'119');
  await search.fill('cafe done');assert.equal(await visible(),1);
  assert.match(await count.textContent(),/1 of 3 records/);
  assert.equal(await total.textContent(),'119');
  assert.deepEqual(await entries(),snapshot,'search is not a notebook write');
  await search.fill('secret-filter');assert.equal(await visible(),0);
  assert.match(await count.textContent(),/No matching records/);
  await search.fill('RAIL');
  await canvas.getByRole('button',{name:'Cards',exact:true}).click();
  assert.equal(await search.inputValue(),'RAIL');
  assert.equal(await visible(),1);
  assert.equal(await canvas.locator('[data-custom-table-action="add-row"]').isVisible(),false);
  const item=canvas.getByRole('textbox',{name:'Item, row 2'});
  await item.fill('Regional train');assert.equal(await item.isVisible(),true,'active edit is not hidden on input');
  await search.focus();assert.equal(await visible(),0);
  await canvas.getByRole('button',{name:'Clear',exact:true}).click();
  assert.equal(await visible(),3);
  assert.equal(await canvas.locator('[data-custom-table-action="add-row"]').isVisible(),true);
  assert.equal(await item.inputValue(),'Regional train');
  await search.fill('train');assert.equal(await visible(),1);
  await page.reload();await library();await open('sample');
  assert.equal(await search.inputValue(),'');
  assert.equal(await visible(),3);
  assert.equal(await item.inputValue(),'Regional train');
  assert.equal(await total.textContent(),'119');
  assert.deepEqual(errors,[]);
  console.log(name+': row search, hidden columns, view switch, edits and unfiltered totals passed.');
  await page.close();
 }
}finally{await browser.close();}

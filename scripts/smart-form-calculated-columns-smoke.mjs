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
   if(sessionStorage.getItem('form-col-calc-fixture'))return;
   sessionStorage.setItem('form-col-calc-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Project estimates',[{id:'record',type:'table',title:'Cost rows',columns:[
    {id:'name',type:'text',label:'Item'},
    {id:'qty',type:'number',label:'Quantity'},
    {id:'price',type:'number',label:'Price'},
    {id:'line',type:'number',label:'Line total',aggregate:'sum'}
   ]},{id:'overall',type:'calculation',title:'Projected total'}]);
   const base='form:sample:custom:record:table';
   entries[base+':order']=JSON.stringify(['a','b']);
   for(const [id,name,qty,price] of [['a','Notebook','2','12.5'],['b','Binder','0','19']])
    for(const [column,value] of Object.entries({name,qty,price}))entries[base+':cell:'+id+':'+column]=value;
   entries['form:sample:custom:record:table:cell:a:line']='99';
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
  const canvas=page.locator('[data-custom-page]'),column=canvas.locator('[data-table-column-design="line"]');
  await canvas.locator('.custom-table-design summary').click();
  await column.getByRole('combobox',{name:'Column type',exact:true}).selectOption('calculated');
  await column.getByRole('combobox',{name:'Row calculation'}).selectOption('multiply');
  await column.getByRole('combobox',{name:'First number column'}).selectOption('qty');
  await column.getByRole('combobox',{name:'Second number column'}).selectOption('price');
  const result=row=>canvas.locator(`[data-table-calculated][data-table-row="${row}"]`);
  const total=canvas.locator('[data-custom-table-total][data-table-column="line"]');
  const formCalc=canvas.locator('[data-custom-component="overall"]'),projected=formCalc.locator('[data-custom-result]');
  await formCalc.getByRole('combobox',{name:'Operation',exact:true}).selectOption('annual');
  await formCalc.getByRole('combobox',{name:'Source field',exact:true}).selectOption('table:record:line');
  assert.equal(await result('a').textContent(),'25');assert.equal(await result('b').textContent(),'0');
  assert.equal(await total.textContent(),'25');assert.equal(await projected.textContent(),'300');
  const qty=canvas.getByRole('spinbutton',{name:'Quantity, row 1',exact:true});
  await qty.fill('3');assert.equal(await result('a').textContent(),'37.5');assert.equal(await projected.textContent(),'450');
  await qty.fill('');assert.equal(await result('a').textContent(),'—');assert.equal(await total.textContent(),'0');
  await qty.fill('3');
  if(await canvas.locator('.custom-table-design').getAttribute('open')===null)await canvas.locator('.custom-table-design summary').click();
  await column.getByRole('combobox',{name:'Row calculation'}).selectOption('divide');
  await column.getByRole('combobox',{name:'First number column'}).selectOption('price');
  await column.getByRole('combobox',{name:'Second number column'}).selectOption('qty');
  assert.equal(await result('b').textContent(),'Cannot divide by zero.');
  await column.getByRole('combobox',{name:'Row calculation'}).selectOption('multiply');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await canvas.getByRole('button',{name:'Cards',exact:true}).click();
  assert.equal(await result('a').textContent(),'37.5');
  await canvas.getByRole('button',{name:'Chart',exact:true}).click();
  await canvas.getByRole('combobox',{name:'Chart number column'}).selectOption('line');
  assert.equal(await canvas.locator('[data-chart-stat="total"]').textContent(),'37.5');
  await canvas.getByRole('button',{name:'Dashboard',exact:true}).click();
  assert.equal(await canvas.locator('[data-dashboard-stat="numeric-line"]').textContent(),'37.5');
  await page.reload();await library();await open('sample');
  assert.equal(await projected.textContent(),'450');
  await canvas.getByRole('button',{name:'Table',exact:true}).click();
  assert.equal(await result('a').textContent(),'37.5');
  const persisted=await entries();
  assert.equal(persisted['form:sample:custom:record:table:cell:a:line'],'99','existing manual answer is preserved');
  assert.equal(persisted['form:sample:custom:record:table:cell:b:line'],undefined,'derived answers are not stored');
  assert.deepEqual(errors,[]);
  console.log(name+': calculated rows, blank/zero, chart, dashboard and saved original data passed.');
  await page.close();
 }
}finally{await browser.close();}

import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox'],...(proxy?{proxy:{server:proxy}}:{})});
const photo=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aJJ0AAAAASUVORK5CYII=','base64');
try{
 for(const [width,height] of [[320,690],[375,790],[820,1180],[1180,820],[1366,930]]){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  page.setDefaultTimeout(15000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   const key='unbound-days-v1';localStorage.setItem(key+'-backup-onboarding','deferred');
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[
    {id:'milk',title:'Milk',listId:'shop',done:false,shoppingQuantity:'2 bottles'},
    {id:'apple',title:'Apples',listId:'shop',done:true,shoppingVoiceChecked:true},
    {id:'bread',title:'Bread',listId:'shop',done:true},
    {id:'unrelated',title:'Call Alex',listId:'todo',done:true},
    {id:'linked',title:'Google item',listId:'gt:shopping',done:true,googleTask:{id:'abcd'}}
   ],notes:[],habits:[],entries:{savedCopy:'Preserve this'},ink:{},settings:{cover:45,shoppingCalendarDate:'2027-02-05',taskLists:[{id:'shop',title:'Shopping List'},{id:'todo',title:'My Tasks'},{id:'gt:shopping',title:'Shopping',googleList:'shopping'}]}}));
  });
  const url=new URL('?shopping=1',base);
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  const shop=page.locator('.shopping-sheet'), modal=page.locator('dialog#modal');
  const by=(name,root=shop)=>root.getByRole('button',{name,exact:true});
  const cover=shop.getByRole('img',{name:'Shopping list cover'});
  const item=name=>shop.getByRole('checkbox',{name,exact:true});
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const options=shop.locator('.shopping-options summary');
  await by('Add cover photo').click();
  const camera=modal.getByLabel('Take cover photo',{exact:true});
  assert.equal(await camera.getAttribute('capture'),'environment');
  await modal.getByLabel('Choose photo or file',{exact:true}).setInputFiles({name:'cover.png',mimeType:'image/png',buffer:photo});
  await cover.waitFor();
  const [binRect,coverRect]=await Promise.all([shop.locator('.shopping-heading [data-shopping-clear-list]').boundingBox(),cover.boundingBox()]);assert.ok(binRect.y+binRect.height<=coverRect.y+1&&binRect.width>=44&&binRect.height>=44,'clear bin is above cover, reachable on small screen');
  assert.match(await cover.getAttribute('src'),/^data:image\/jpeg;base64,/);
  await page.goto(url.href,{waitUntil:'domcontentloaded'});await cover.waitFor();
  assert.equal(await shop.locator('.shopping-add').isVisible(),false);
  const add=shop.locator('.shopping-add-panel summary'),share=by('Share list');
  const sameRow=async()=>{const [a,b]=await Promise.all([add.boundingBox(),share.boundingBox()]);assert.ok(Math.abs(a.width-b.width)<=1&&Math.abs(a.height-b.height)<=1&&Math.abs(a.y-b.y)<=1&&a.x+a.width<=b.x+1,JSON.stringify({a,b}));};
  await sameRow();await add.click();await sameRow();
  assert.ok(await shop.locator('.shopping-add').evaluate(el=>el.getBoundingClientRect().width>=.9*el.closest('.shopping-toolbar').getBoundingClientRect().width));
  await add.click();
  await options.click();assert.equal(await by('Use at a supermarket').count(),0);await options.click();
  const beforeShare=(await read()).tasks;
  await share.click();await modal.getByText('Sign in to Ringbound first to create a shared checklist.').waitFor();await by('Close',modal).click();
  assert.deepEqual((await read()).tasks,beforeShare);
  await page.screenshot({path:'/tmp/shopping-share-layout-'+width+'.png'});

  assert.ok(await shop.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await by('Untick all').click();
  assert.equal(await item('Apples').isChecked(),false);
  assert.equal(await item('Bread').isChecked(),false);
  assert.equal(await item('Milk · 2 bottles').isChecked(),false);
  let state=await read();
  assert.equal(state.tasks.find(t=>t.id==='apple').shoppingVoiceChecked,undefined);
  assert.equal(state.tasks.find(t=>t.id==='unrelated').done,true);
  await by('Undo').click();assert.equal(await item('Apples').isChecked(),true);
  await by('Redo').click();assert.equal(await item('Apples').isChecked(),false);
  await by('Undo').click();assert.equal(await item('Apples').isChecked(),true);
  await by('Clear list').click();await by('Cancel',modal).click();
  await item('Milk · 2 bottles').waitFor();
  await by('Clear list').click();await by('Clear list',modal).click();
  await item('Milk · 2 bottles').waitFor({state:'hidden'});
  assert.equal(await shop.getByRole('checkbox').count(),0);
  state=await read();
  assert.equal(state.tasks.filter(t=>t.listId==='shop'&&t.archived).length,3);
  assert.equal(state.tasks.filter(t=>t.listId!=='shop'&&t.archived).length,0);
  assert.equal(state.settings.shoppingCalendarDate,'2027-02-05');
  assert.equal(state.entries.savedCopy,'Preserve this');
  await cover.waitFor();
  await by('Undo').click();await item('Milk · 2 bottles').waitFor();
  assert.equal(await item('Apples').isChecked(),true);
  await by('Change cover photo').click();await by('Remove cover photo',modal).click();
  await cover.waitFor({state:'hidden'});await by('Add cover photo').waitFor();
  await page.goto(url.href,{waitUntil:'domcontentloaded'});await by('Add cover photo').waitFor();
  assert.equal(await cover.count(),0);
  console.log(width+'×'+height+': cover selection, reload/removal, untick and undo, confirmed clear and undo, and unrelated data preservation passed.');
  await page.close();
 }
}finally{await browser.close();}

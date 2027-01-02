import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const access of ['edit','view']){
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
 await page.addInitScript(()=>{window.SpeechRecognition=class{constructor(){window.fixtureMic=this;}start(){}abort(){}};});
 const model={title:'Fixture · shopping list',access,mode:'note',parents:{},entries:[{id:'a',kind:'check',body:'2 apples',version:1,done:false},{id:'b',kind:'check',body:'Milk',version:1,done:true},{id:'c',kind:'check',body:'USB cable',version:1,done:false}]};
 let writes=0;
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());if(u.origin===url.origin)return route.continue();
  if(u.pathname.includes('/rpc/unbound_shared_cover'))return route.fulfill({json:{jpeg:null}});
  if(u.pathname.includes('/rpc/unbound_shared_guest_items')){
   const {a,p}=route.request().postDataJSON();
   if(a==='read')return route.fulfill({json:model});
   if(a==='tick'){assert.equal(access,'edit');const item=model.entries.find(x=>x.id===p.entry);assert.equal(item.version,p.version);item.done=p.done;item.version++;writes++;return route.fulfill({json:{entry:item.id}});}
   if(a==='delete_entry'){assert.equal(access,'edit');const index=model.entries.findIndex(x=>x.id===p.entry&&x.version===p.version);assert.ok(index>=0);model.entries.splice(index,1);writes++;return route.fulfill({json:{receipt:'test-receipt'}});}
  }
  return route.abort();
 });
 await page.goto(new URL('shared-note.html#'+'a'.repeat(64),url).href);
 const groups=page.locator('.shared-shopping-aisle');await groups.first().waitFor();
 assert.deepEqual(await groups.locator('h3').allTextContents(),['Fruit & vegetables','Dairy & eggs','Electronics']);
 await page.getByLabel('Hide completed items').check();assert.equal(await page.getByText('Milk',{exact:true}).count(),0);
 await page.getByLabel('Hide completed items').uncheck();assert.ok(await page.getByText('Milk',{exact:true}).isVisible());
 if(access==='edit'){
  const category=page.locator('[data-entry=c] .shared-shopping-category');await category.locator('summary').click();await category.locator('select').selectOption('household');
  assert.ok(await groups.filter({hasText:'Household'}).getByText('USB cable').isVisible());
  await page.getByRole('button',{name:'Voice tick-off'}).click();
  await page.evaluate(()=>window.fixtureMic.onresult({resultIndex:0,results:[Object.assign([{transcript:'apples'}],{isFinal:true})]}));
  await page.waitForFunction(()=>document.querySelector('[aria-label="Tick 2 apples"]')?.getAttribute('aria-pressed')==='true');
  assert.equal(writes,1);
  const clear=page.getByRole('button',{name:'Clear list',exact:true});
  page.once('dialog',async dialog=>{assert.match(dialog.message(),/Clear the whole shopping list/);await dialog.dismiss();});
  await clear.click();assert.equal(model.entries.length,3);
  page.once('dialog',async dialog=>{assert.match(dialog.message(),/Everyone with access/);await dialog.accept();});
  await clear.click();await page.waitForFunction(()=>document.querySelectorAll('.shared-shopping-aisle').length===0);
  assert.equal(model.entries.length,0);assert.equal(writes,4);
 }else{assert.equal(await page.getByRole('button',{name:'Voice tick-off'}).count(),0);assert.equal(await page.getByRole('button',{name:'Clear list',exact:true}).count(),0);assert.equal(writes,0);}
 assert.equal(await page.getByText('In Pantry',{exact:true}).count(),0,'guest link cannot reveal private pantry');
 assert.deepEqual(errors,[]);await page.close();console.log(access+' guest shopping grouping, hide and permissions passed');
}}finally{await browser.close();}

import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
const rows=new Map();let serial=0,uploads=0;
function request(path,options={}){
 if(path.startsWith('drive/v3/files?')&&new URLSearchParams(path.split('?')[1]).get('q')?.includes("name = 'Ringbound'"))return {files:[{id:'fixture-ringbound-folder',name:'Ringbound',mimeType:'application/vnd.google-apps.folder',ownedByMe:true,shared:false,trashed:false,capabilities:{canAddChildren:true},permissions:[{type:'user',role:'owner'}]}]};
  if(path.includes('generateIds'))return {ids:['recipefile'+(++serial)]};
 if(path.startsWith('upload/')){
  uploads++;const bytes=Buffer.from(options.body),boundary=options.headers['Content-Type'].split('boundary=')[1];
  const first=bytes.indexOf('\r\n\r\n'),metaEnd=bytes.indexOf('\r\n--'+boundary,first+4),metadata=JSON.parse(bytes.subarray(first+4,metaEnd).toString());
  assert.equal(metadata.appProperties.ringboundCookbook,'1');assert.deepEqual(metadata.parents,['fixture-ringbound-folder']);
  const mediaStart=bytes.indexOf('\r\n\r\n',metaEnd)+4,mediaEnd=bytes.lastIndexOf('\r\n--'+boundary),blob=bytes.subarray(mediaStart,mediaEnd);
  const record={...metadata,size:String(blob.length),sha256Checksum:createHash('sha256').update(blob).digest('hex')};
  rows.set(metadata.id,{record,blob});return record;
 }
 if(path.startsWith('drive/v3/files?'))return {files:[...rows.values()].map(x=>x.record)};
 if(path.includes('?alt=media')){const file=rows.get(path.split('/').at(-1).split('?')[0]);return file.record.mimeType==='application/json'?JSON.parse(file.blob.toString()):{blob:Array.from(file.blob)};}
 throw Error('Unexpected cookbook endpoint '+path);
}
const recipe=(id,title)=>({id,title,ingredients:[{raw:'100 g rice'}],instructions:['Cook'],yield:2});
async function device(width,height,recipes){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await page.exposeFunction('cookbookTestDrive',request);
 await page.addInitScript(recipes=>{
  if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[{id:'kept',title:'Keep me'}],notes:[],habits:[],entries:{'meal-planner:data':JSON.stringify({recipes,meals:[],view:'cookbook'})},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  window.addEventListener('unbound:cookbook-drive-session',e=>{e.stopImmediatePropagation();const d=e.detail;d.handled=true;d.resolve({identity:'same-fixture-google',active:d.active,request:async(path,opts={})=>{const body=opts.body instanceof Blob?Array.from(new Uint8Array(await opts.body.arrayBuffer())):opts.body;const r=await window.cookbookTestDrive(path,{...opts,body});return r.blob?new Blob([new Uint8Array(r.blob)]):r;}})},true);
 },recipes);
 await page.goto(url);await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('[data-library-open=meal-week]').click();await page.locator('.mp-cookbook-cloud').waitFor();
 return {page,errors};
}
async function sync(page){
 const panel=page.locator('.mp-cookbook-cloud');if(!await panel.evaluate(el=>el.open))await panel.locator('summary').click();
 await panel.locator('[data-mp-cloud-sync]').click();
 await page.waitForFunction(()=>document.querySelector('.mp-cookbook-cloud [data-mp-cloud-status]')?.textContent==='Cookbook synced privately with Google Drive.');
}
try{
 const recipes=[recipe('a','Rice'),recipe('b','Soup'),{...recipe('c','Salad'),image:'data:image/jpeg;base64,'+readFileSync(new URL('../assets/recipe-thai-red-curry-paste.jpg',import.meta.url)).toString('base64')}];
 const phone=await device(390,844,recipes),ipad=await device(834,1194,[]),desktop=await device(1440,1024,[recipes[0]]);
 await sync(phone.page);assert.equal(uploads,4);
 await sync(ipad.page);
 // Desktop uses the compact sync button directly in Day page meal editor.
 await desktop.page.locator('.bookmark-today').click();
 await desktop.page.getByRole('button',{name:'Plan a meal',exact:true}).click();
 const editor=desktop.page.locator('.meal-event-form');
 await editor.locator('[data-mp-calendar-sync]').click();
 await desktop.page.waitForFunction(()=>document.querySelector('.meal-event-form [data-mp-cloud-status]')?.textContent==='Cookbook synced privately with Google Drive.');
 assert.equal(await editor.locator('[data-meal-pick-recipe]').count(),3);
 await editor.getByRole('button',{name:'Cancel',exact:true}).click();
 await desktop.page.locator('.section-tabs [data-section=goals]').click();
 await desktop.page.locator('[data-library-open=meal-week]').click();
 assert.equal(uploads,4);
 for(const {page,errors} of [phone,ipad,desktop]){
  assert.equal(await page.locator('.mp-recipe-card').count(),3);
  const local=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.deepEqual(local.tasks.map(t=>t.id),['kept']);assert.equal(JSON.parse(local.entries['meal-planner:data']).recipes.find(r=>r.id==='c').image,recipes[2].image);assert.deepEqual(errors,[]);
 }
 // Delete directly from the Day-page recipe selector without touching the meal form.
 await desktop.page.locator('.bookmark-today').click();
 await desktop.page.getByRole('button',{name:'Plan a meal',exact:true}).click();
 const picker=desktop.page.locator('.meal-event-form');
 await picker.locator('[data-meal-remove-recipe="a"]').click();
 await picker.locator('[data-meal-picker-count]').filter({hasText:'2 saved recipes'}).waitFor();
 assert.equal(await picker.locator('[data-meal-pick-recipe="a"]').count(),0);
 await picker.locator('[data-mp-calendar-sync]').click();
 await desktop.page.waitForFunction(()=>document.querySelector('.meal-event-form [data-mp-cloud-status]')?.textContent==='Cookbook synced privately with Google Drive.');
 await sync(phone.page);await sync(ipad.page);
 for(const {page,errors} of [phone,ipad]){
  assert.equal(await page.locator('.mp-recipe-card').count(),2);
  const local=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.equal(JSON.parse(local.entries['meal-planner:data']).recipes.find(r=>r.id==='a').removedFromCookbook,true);
  assert.deepEqual(local.tasks.map(t=>t.id),['kept']);assert.deepEqual(errors,[]);
 }
 const stale=await device(390,844,[recipes[0]]);
 await sync(stale.page);
 assert.equal(await stale.page.locator('.mp-recipe-card').count(),2);
 assert.equal(await stale.page.locator('.mp-recipe-card').filter({hasText:'Rice'}).count(),0);
 // One private file can add an entire cookbook without replacing the notebook.
 const imported={format:'ringbound-cookbook-import-v1',removals:[{id:'b',title:'Soup'}],recipes:Array.from({length:17},(_,i)=>({id:'private-import-'+i,createdAt:'2026-12-30T09:00:00Z',title:'Fixture recipe '+i,yield:2,category:i===0?'Sauces':'Dinner',sourceUrl:'https://example.invalid/recipe/'+i,ingredients:['1 onion'],instructions:['Simmer.']}))};
 const file={name:'fixture-cookbook.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(imported))};
 const panel=stale.page.locator('.mp-cookbook-cloud');
 if(!await panel.evaluate(el=>el.open))await panel.locator('summary').click();
 await panel.locator('[data-mp-import-cookbook]').setInputFiles(file);
 await stale.page.waitForFunction(()=>document.querySelectorAll('.mp-recipe-card').length===18);
 const data1=await stale.page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
 assert.equal(JSON.parse(data1.entries['meal-planner:data']).recipes.find(r=>r.id==='b').removedFromCookbook,true);
 assert.deepEqual(data1.tasks.map(t=>t.id),['kept']);
 // Reopening and reimporting the same file must not add duplicates.
 await stale.page.reload();await stale.page.locator('[data-action=open]').first().click();await stale.page.locator('.section-tabs [data-section=goals]').click();await stale.page.locator('[data-library-open=meal-week]').click();
 await stale.page.locator('.mp-recipe-card').first().waitFor();assert.equal(await stale.page.locator('.mp-recipe-card').count(),18);
 const reloadPanel=stale.page.locator('.mp-cookbook-cloud');if(!await reloadPanel.evaluate(el=>el.open))await reloadPanel.locator('summary').click();
 await reloadPanel.locator('[data-mp-import-cookbook]').setInputFiles(file);await stale.page.waitForTimeout(300);
 assert.equal(await stale.page.locator('.mp-recipe-card').count(),18);
 // Photo-only re-import must enrich existing recipes without duplicating them.
 const illustrated={...imported,recipes:imported.recipes.map(r=>({...r,image:recipes[2].image}))};
 const photoFile={name:'illustrated-fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(illustrated))};
 assert.ok(photoFile.buffer.length<2*1024*1024);
 const illustratedPanel=stale.page.locator('.mp-cookbook-cloud');if(!await illustratedPanel.evaluate(el=>el.open))await illustratedPanel.locator('summary').click();
 await illustratedPanel.locator('[data-mp-import-cookbook]').setInputFiles(photoFile);
 await stale.page.waitForFunction(()=>document.querySelectorAll('.mp-recipe-card img').length===18);
 const withPhotos=await stale.page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
 assert.equal(JSON.parse(withPhotos.entries['meal-planner:data']).recipes.filter(r=>r.id.startsWith('private-import-')&&r.image).length,17);
 assert.equal(await stale.page.locator('.mp-recipe-card').count(),18);
 assert.deepEqual(withPhotos.tasks.map(t=>t.id),['kept']);
 // Offer an explicit recovery of only a missing recipe from this device's saved notebook history.
 const recovery=await device(390,844,[recipe('keep','Keep')]);
 await recovery.page.evaluate(()=>{
  const book=JSON.parse(localStorage.getItem('unbound-days-v1'));
  const data=JSON.parse(book.entries['meal-planner:data']);
  data.recipes.push({id:'recover',title:'Recovered fixture',ingredients:[{raw:'100 g rice'}],instructions:['Cook.'],yield:2});
  book.entries['meal-planner:data']=JSON.stringify(data);
  localStorage.setItem('unbound-days-v1-history',JSON.stringify([{time:new Date().toISOString(),data:book}]));
 });
 const recoveryPanel=recovery.page.locator('.mp-cookbook-cloud');await recoveryPanel.locator('summary').click();
 await recoveryPanel.locator('[data-mp-recover-recipes]').click();
 await recovery.page.getByRole('button',{name:/Recovered fixture/}).click();
 await recovery.page.waitForFunction(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['meal-planner:data']).recipes.some(r=>r.id==='recover'));
 assert.equal(await recovery.page.locator('.mp-recipe-card').count(),2);
 console.log('Cookbook sync: phone, iPad and desktop; Day-page removal, stale-device recovery, 17-card batch and photo-only reimport, local history recovery, photos and notebook tasks preserved.');
}finally{await browser.close();}

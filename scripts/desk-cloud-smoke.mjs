import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const rows=new Map();let serial=0,uploads=0,downloads=0,edits=0,lists=0;
const notebook={version:1,events:[],tasks:[{id:'preserved-task',title:'Keep me'}],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41'}};
function request(path,options){
 if(path.startsWith('drive/v3/files?')&&new URLSearchParams(path.split('?')[1]).get('q')?.includes("name = 'Ringbound'"))return {files:[{id:'fixture-ringbound-folder',name:'Ringbound',mimeType:'application/vnd.google-apps.folder',ownedByMe:true,shared:false,trashed:false,capabilities:{canAddChildren:true},permissions:[{type:'user',role:'owner'}]}]};
  if(path.includes('generateIds'))return {ids:['remote'+(++serial)]};
 if(path.startsWith('upload/')){
  uploads++;const bytes=Buffer.from(options.body),boundary=options.headers['Content-Type'].split('boundary=')[1];
  const first=bytes.indexOf('\r\n\r\n'),metaEnd=bytes.indexOf('\r\n--'+boundary,first+4),metadata=JSON.parse(bytes.subarray(first+4,metaEnd).toString());
  assert.deepEqual(metadata.parents,['fixture-ringbound-folder']);
  const mediaStart=bytes.indexOf('\r\n\r\n',metaEnd)+4,mediaEnd=bytes.lastIndexOf('\r\n--'+boundary),blob=bytes.subarray(mediaStart,mediaEnd);
  const record={...metadata,size:String(blob.length),sha256Checksum:createHash('sha256').update(blob).digest('hex')};
  rows.set(metadata.id,{record,blob});return record;
 }
 if(path.startsWith('drive/v3/files?')&&options.method==='POST'){
  edits++;const metadata=JSON.parse(options.body);assert.deepEqual(metadata.parents,['fixture-ringbound-folder']);rows.set(metadata.id,{record:metadata});return metadata;
 }
 if(path.startsWith('drive/v3/files?')){lists++;return {files:[...rows.values()].map(x=>x.record)};}
 if(path.includes('?alt=media')){downloads++;return {blob:Array.from(rows.get(path.split('/').at(-1).split('?')[0]).blob)};}
 throw Error('Unexpected test endpoint: '+path);
}
async function device(viewport){
 const page=await browser.newPage({viewport,hasTouch:viewport.width<1200,serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
 await page.exposeFunction('deskTestDrive',request);
 await page.addInitScript(notebook=>{
  if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(notebook));
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  window.addEventListener('unbound:desk-drive-session',e=>{
   e.stopImmediatePropagation();const d=e.detail;d.handled=true;
   d.resolve({identity:'same-test-google-account',active:d.active,request:async(path,options)=>{const body=options.body instanceof Blob?Array.from(new Uint8Array(await options.body.arrayBuffer())):options.body;const result=await window.deskTestDrive(path,{...options,body});return result.blob?new Blob([new Uint8Array(result.blob)]):result;}});
  },true);
 },notebook);
 await page.goto(origin.href,{waitUntil:'domcontentloaded'});await page.locator('.cover-scene .cover-book').waitFor();
 return {page,errors};
}
const gallery='.desk-personal-choices';
async function open(page){if(await page.locator('.desk-menu').isHidden())await page.getByRole('button',{name:'Choose desk background'}).click();}
async function sync(page){await open(page);const panel=page.locator('.desk-sync-panel');if(!await panel.evaluate(n=>n.open))await panel.locator('summary').click();const prior=lists;await panel.locator('[data-desk-sync=run]').click();for(let n=0;n<100&&lists===prior;n++)await new Promise(r=>setTimeout(r,100));assert.ok(lists>prior,'Drive list requested');await page.waitForFunction(()=>document.querySelector('[data-desk-sync-status]')?.textContent==='Desk photographs synced with Google Drive.'&&!document.querySelector('[data-desk-sync=run]')?.disabled);}
try{
 const phone=await device({width:390,height:844}),ipad=await device({width:834,height:1194}),desktop=await device({width:1440,height:1024});
 await open(phone.page);
 assert.ok(await phone.page.locator('.desk-sync-panel').evaluate(el=>Boolean(el.compareDocumentPosition(el.parentElement.querySelector('.desk-personal'))&Node.DOCUMENT_POSITION_FOLLOWING)));
 const image=await phone.page.evaluate(()=>{const c=document.createElement('canvas');c.width=640;c.height=450;const ctx=c.getContext('2d');ctx.fillStyle='#8b6442';ctx.fillRect(0,0,640,450);return c.toDataURL('image/jpeg');});
 await phone.page.locator('.desk-menu input[type=file]').setInputFiles({name:'Private test desk.jpg',mimeType:'image/jpeg',buffer:Buffer.from(image.split(',')[1],'base64')});
 await phone.page.locator('.desk-menu').waitFor({state:'hidden'});
 await sync(phone.page);assert.equal(uploads,1);
 await sync(ipad.page);await ipad.page.locator(gallery).getByRole('button',{name:'Private test desk',exact:true}).waitFor();
 await sync(desktop.page);await desktop.page.locator(gallery).getByRole('button',{name:'Private test desk',exact:true}).waitFor();
 assert.equal(uploads,1);assert.equal(downloads,2);
 await ipad.page.getByRole('button',{name:'Edit Private test desk',exact:true}).click();await ipad.page.locator('.desk-photo-dialog input[name=photoName]').fill('Renamed desk');await ipad.page.locator('.desk-photo-dialog').getByRole('button',{name:'Save',exact:true}).click();
 await sync(ipad.page);await sync(phone.page);await phone.page.locator(gallery).getByRole('button',{name:'Renamed desk',exact:true}).waitFor();
 assert.equal(uploads,1);assert.equal(edits,1);
 // Exercise actual deletion confirmation and replica tombstone, retaining private originals.
 await phone.page.getByRole('button',{name:'Edit Renamed desk',exact:true}).click();
 const dialog=phone.page.locator('.desk-photo-dialog');await dialog.getByRole('button',{name:'Delete',exact:true}).click();await dialog.getByRole('button',{name:'Delete',exact:true}).click();
 await sync(phone.page);await sync(ipad.page);await sync(desktop.page);
 for(const d of [phone,ipad,desktop]){
  assert.equal(await d.page.locator(gallery+' [data-photo-id]').count(),0);
  await d.page.reload({waitUntil:'domcontentloaded'});await open(d.page);
  assert.equal(await d.page.locator(gallery+' [data-photo-id]').count(),0);
  assert.deepEqual(d.errors,[]);
 }
 assert.equal(edits,2);assert.equal(uploads,1);assert.equal(downloads,2);
 console.log('Desk sync passed: phone, iPad and desktop; one image upload, two downloads, rename and deletion metadata only; reload and local preservation.');
}finally{await browser.close();}

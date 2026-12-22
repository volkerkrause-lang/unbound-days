import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const notebook={version:1,events:[],tasks:[{id:'preserved-task',title:'Keep me'}],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41'}};
try{
 for(const [width,height] of [[390,844],[844,390],[834,1194],[1194,834],[1440,1024]].filter(([w])=>!process.env.DESK_VIEWPORT||w===Number(process.env.DESK_VIEWPORT))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block'});
  page.setDefaultTimeout(45000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
  await page.addInitScript(notebook=>{
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(notebook));
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  },notebook);
  await page.goto(origin.href,{waitUntil:'domcontentloaded'});
  await page.locator('.cover-scene .cover-book').waitFor();
  // Simulate the exact selected key saved by the old version, even when the
  // owner has since chosen a built-in desk. Only synthetic pictures are used.
  const images=await page.evaluate(async()=>{
   const canvas=document.createElement('canvas');canvas.width=640;canvas.height=450;
   const ctx=canvas.getContext('2d');
   const image=color=>{ctx.fillStyle=color;ctx.fillRect(0,0,640,450);return canvas.toDataURL('image/jpeg');};
   const legacy=await(await fetch(image('#335577'))).blob();
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('unbound-desk-images',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').put(legacy,'selected');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});db.close();
   return [image('#aa5533'),image('#557733')];
  });
  const picker=page.getByRole('button',{name:'Choose desk background'});
  const gallery=page.locator('.desk-personal-choices');
  const show=async()=>{await picker.click();await gallery.getByRole('button',{name:'Previously saved photograph'}).waitFor();};
  const upload=async(index,name)=>{
   await page.locator('.desk-menu input[type=file]').setInputFiles({name:name+'.jpg',mimeType:'image/jpeg',buffer:Buffer.from(images[index].split(',')[1],'base64')});
   await page.locator('.desk-menu').waitFor({state:'hidden'});
   await page.waitForFunction(()=>document.body.classList.contains('desk-custom'));
  };
  await show();assert.equal(await gallery.getByRole('button').count(),1);
  await upload(0,'Autumn desk');
  await show();await gallery.getByRole('button',{name:'Autumn desk'}).waitFor();assert.equal(await gallery.getByRole('button').count(),2);
  await upload(1,'Garden desk');
  await show();await gallery.getByRole('button',{name:'Garden desk'}).waitFor();assert.equal(await gallery.getByRole('button').count(),3);
  assert.equal(await gallery.getByRole('button',{name:'Garden desk'}).getAttribute('aria-pressed'),'true');
  await page.locator('[data-desk="kyoto"]').click();await page.waitForFunction(()=>document.body.dataset.deskPreset==='kyoto');
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.dataset.deskPreset==='kyoto');
  await show();assert.equal(await gallery.getByRole('button').count(),3);
  const autumn=gallery.getByRole('button',{name:'Autumn desk'});
  await autumn.click();await page.locator('.desk-menu').waitFor({state:'hidden'});
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.classList.contains('desk-custom'));
  await show();assert.equal(await autumn.getAttribute('aria-pressed'),'true');
  await upload(0,'Autumn desk duplicate');
  await show();assert.equal(await gallery.getByRole('button').count(),3,'reuploading identical bytes does not make duplicates');
  await gallery.getByRole('button',{name:'Previously saved photograph'}).click();
  await page.locator('.desk-menu').waitFor({state:'hidden'});
  await show();assert.equal(await gallery.getByRole('button',{name:'Previously saved photograph'}).getAttribute('aria-pressed'),'true');
  await page.locator('[data-desk="none"]').click();
  await show();assert.equal(await gallery.getByRole('button').count(),3);
  await gallery.getByRole('button',{name:'Garden desk'}).click();
  await page.locator('.desk-menu').waitFor({state:'hidden'});await show();
  await page.screenshot({path:'/tmp/desk-gallery-'+width+'.png'});
  const notebookState=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.ok(notebookState.tasks.some(t=>t.id==='preserved-task'));
  assert.equal(notebookState.settings.deskBackground?.data,undefined,'photo bytes stay in private browser storage');
  assert.deepEqual(errors,[]);console.log(width,height,'legacy migration, two uploads, deduplication, reload, re-selection, no background and notebook persistence passed');
  await page.close();
 }
}finally{await browser.close();}

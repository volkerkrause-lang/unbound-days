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
  // Simulate an older selected-only record within the same notebook, even when the
  // owner has since chosen a built-in desk. Only synthetic pictures are used.
  const images=await page.evaluate(async()=>{
   const canvas=document.createElement('canvas');canvas.width=640;canvas.height=450;
   const ctx=canvas.getContext('2d');
   const image=color=>{ctx.fillStyle=color;ctx.fillRect(0,0,640,450);return canvas.toDataURL('image/jpeg');};
   const legacy=await(await fetch(image('#335577'))).blob();
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('unbound-desk-images-v2:unbound-days-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').put(legacy,'selected');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});db.close();
   return [image('#aa5533'),image('#557733')];
  });
  const picker=page.getByRole('button',{name:'Choose desk background'});
  const gallery=page.locator('.desk-personal-choices');
  const show=async()=>{await picker.click();await gallery.getByRole('button',{name:'Previously saved photograph',exact:true}).waitFor();};
  const upload=async(index,name)=>{
   await page.locator('.desk-menu input[type=file]').setInputFiles({name:name+'.jpg',mimeType:'image/jpeg',buffer:Buffer.from(images[index].split(',')[1],'base64')});
   await page.locator('.desk-menu').waitFor({state:'hidden'});
   await page.waitForFunction(()=>document.body.classList.contains('desk-custom'));
  };
  await show();assert.equal(await gallery.locator('[data-photo-id]').count(),1);
  await upload(0,'Autumn desk');
  await show();await gallery.getByRole('button',{name:'Autumn desk',exact:true}).waitFor();assert.equal(await gallery.locator('[data-photo-id]').count(),2);
  await upload(1,'Garden desk');
  await show();await gallery.getByRole('button',{name:'Garden desk',exact:true}).waitFor();assert.equal(await gallery.locator('[data-photo-id]').count(),3);
  assert.equal(await gallery.getByRole('button',{name:'Garden desk',exact:true}).getAttribute('aria-pressed'),'true');
  await page.locator('[data-desk="kyoto"]').click();await page.waitForFunction(()=>document.body.dataset.deskPreset==='kyoto');
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.dataset.deskPreset==='kyoto');
  await show();assert.equal(await gallery.locator('[data-photo-id]').count(),3);
  const autumn=gallery.getByRole('button',{name:'Autumn desk',exact:true});
  await autumn.click();await page.locator('.desk-menu').waitFor({state:'hidden'});
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.classList.contains('desk-custom'));
  await show();assert.equal(await autumn.getAttribute('aria-pressed'),'true');
  await upload(0,'Autumn desk duplicate');
  await show();assert.equal(await gallery.locator('[data-photo-id]').count(),3,'reuploading identical bytes does not make duplicates');
  await gallery.getByRole('button',{name:'Previously saved photograph',exact:true}).click();
  await page.locator('.desk-menu').waitFor({state:'hidden'});
  await show();assert.equal(await gallery.getByRole('button',{name:'Previously saved photograph',exact:true}).getAttribute('aria-pressed'),'true');
  await page.locator('[data-desk="none"]').click();
  await show();assert.equal(await gallery.locator('[data-photo-id]').count(),3);
  await gallery.getByRole('button',{name:'Garden desk',exact:true}).click();
  await page.locator('.desk-menu').waitFor({state:'hidden'});await show();
  await page.screenshot({path:'/tmp/desk-gallery-'+width+'.png'});
  // Rename the selected photo without changing its identity or image.
  const id=await gallery.getByRole('button',{name:'Garden desk',exact:true}).getAttribute('data-photo-id');
  await gallery.getByRole('button',{name:'Edit Garden desk',exact:true}).click();
  const dialog=page.locator('.desk-photo-dialog');
  await dialog.getByRole('textbox',{name:'Title'}).fill('Summer terrace');
  await dialog.getByRole('textbox',{name:'Description'}).fill('A sunny garden table');
  await dialog.getByRole('button',{name:'Save',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  const renamed=gallery.getByRole('button',{name:'Summer terrace',exact:true});
  await renamed.waitFor();
  assert.equal(await renamed.getAttribute('data-photo-id'),id);
  assert.equal(await renamed.getAttribute('aria-pressed'),'true');
  assert.equal(await renamed.getAttribute('aria-description'),'A sunny garden table');
  // Escape and Cancel are both non-destructive, with Cancel initially focused.
  await gallery.getByRole('button',{name:'Edit Summer terrace',exact:true}).click();await dialog.getByRole('button',{name:'Delete',exact:true}).click();
  assert.equal(await dialog.getByRole('button',{name:'Cancel'}).evaluate(e=>e===document.activeElement),true);
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});await renamed.waitFor();
  await gallery.getByRole('button',{name:'Edit Summer terrace',exact:true}).click();await dialog.getByRole('button',{name:'Delete',exact:true}).click();
  await dialog.getByRole('button',{name:'Cancel'}).click();await dialog.waitFor({state:'hidden'});await renamed.waitFor();
  await page.screenshot({path:'/tmp/desk-manage-'+width+'.png'});
  // An explicit deletion of the active photograph resets the desk but not
  // other entries or images. The removed photo must not reappear on reload.
  await gallery.getByRole('button',{name:'Edit Summer terrace',exact:true}).click();await dialog.getByRole('button',{name:'Delete',exact:true}).click();
  await dialog.getByRole('button',{name:'Delete',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  await page.waitForFunction(()=>!document.body.classList.contains('desk-custom'));
  await gallery.getByRole('button',{name:'Autumn desk',exact:true}).waitFor();
  assert.equal(await gallery.locator('[data-photo-id]').count(),2);
  await page.reload({waitUntil:'domcontentloaded'});await show();
  assert.equal(await gallery.locator('[data-photo-id]').count(),2);
  await gallery.getByRole('button',{name:'Previously saved photograph',exact:true}).click();
  await page.locator('.desk-menu').waitFor({state:'hidden'});
  await show();await page.locator('[data-desk="kyoto"]').click();
  await show();await gallery.getByRole('button',{name:'Edit Previously saved photograph',exact:true}).click();await dialog.getByRole('button',{name:'Delete',exact:true}).click();
  await dialog.getByRole('button',{name:'Delete',exact:true}).click();
  await dialog.waitFor({state:'hidden'});await gallery.getByRole('button',{name:'Autumn desk',exact:true}).waitFor();
  assert.equal(await gallery.locator('[data-photo-id]').count(),1);
  assert.equal(await page.evaluate(()=>document.body.dataset.deskPreset),'kyoto');
  await page.reload({waitUntil:'domcontentloaded'});await picker.click();
  await gallery.getByRole('button',{name:'Autumn desk',exact:true}).waitFor();
  assert.equal(await gallery.locator('[data-photo-id]').count(),1,'deleted selection must not migrate back into gallery');
  assert.match(await gallery.evaluate(e=>getComputedStyle(e.querySelector('[data-photo-id] b')).fontFamily),/^Georgia/);
  // Every desk (including the original wooden table) has exactly one
  // edit button and a description. Built-in IDs stay stable after rename.
  const builtin=page.locator('.desk-choices');
  assert.equal(await builtin.locator('.desk-photo-row').count(),6);
  assert.ok(await page.locator('.desk-photo-row').evaluateAll(rows=>rows.every(row=>row.querySelectorAll('[data-photo-action]').length===1&&row.querySelector('.desk-choice small')?.textContent)));
  const walnut=builtin.locator('[data-desk=walnut]');
  await builtin.getByRole('button',{name:'Edit Walnut library',exact:true}).click();
  await dialog.getByRole('textbox',{name:'Title'}).fill('My library');
  await dialog.getByRole('textbox',{name:'Description'}).fill('A cosy walnut reading desk');
  await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'hidden'});
  await builtin.getByRole('button',{name:'My library',exact:true}).waitFor();
  assert.equal(await walnut.getAttribute('aria-description'),'A cosy walnut reading desk');
  await walnut.click();await page.waitForFunction(()=>document.body.dataset.deskPreset==='walnut');
  await picker.click();
  await builtin.getByRole('button',{name:'Edit My library',exact:true}).click();
  await dialog.getByRole('button',{name:'Delete',exact:true}).click();
  assert.equal(await dialog.getByRole('button',{name:'Cancel'}).evaluate(e=>e===document.activeElement),true);
  await dialog.getByRole('button',{name:'Delete',exact:true}).click();
  await dialog.waitFor({state:'hidden'});await walnut.waitFor({state:'detached'});
  await page.reload({waitUntil:'domcontentloaded'});await picker.click();
  assert.equal(await walnut.count(),0,'hidden built-in stays removed after refresh');
  // An incoming older synced mode must not resurrect a locally removed desk.
  await page.evaluate(()=>dispatchEvent(new CustomEvent('unbound:desk-state',{detail:{mode:'walnut',x:50,y:50}})));
  assert.notEqual(await page.evaluate(()=>document.body.dataset.deskPreset),'walnut');
  await page.getByRole('button',{name:'Restore removed desks'}).click();
  await walnut.waitFor();assert.equal(await walnut.getAttribute('aria-label'),'My library');
  // Original default is removable too; No background always remains.
  await builtin.getByRole('button',{name:'Edit Light wooden table',exact:true}).click();
  await dialog.getByRole('button',{name:'Delete',exact:true}).click();
  await dialog.getByRole('button',{name:'Delete',exact:true}).click();await dialog.waitFor({state:'hidden'});
  await builtin.locator('[data-desk=wood]').waitFor({state:'detached'});
  await page.getByRole('button',{name:'Restore removed desks'}).click();await builtin.locator('[data-desk=wood]').waitFor();
  await page.screenshot({path:'/tmp/desk-unified-'+width+'.png'});
  const notebookState=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.ok(notebookState.tasks.some(t=>t.id==='preserved-task'));
  assert.equal(notebookState.settings.deskBackground?.data,undefined,'photo bytes stay in private browser storage');
  assert.deepEqual(errors,[]);console.log(width,height,'legacy migration, two uploads, deduplication, reload, re-selection, editable titles/descriptions, one edit control, delete/restore built-ins, persistence and font passed');
  await page.close();
 }
}finally{await browser.close();}

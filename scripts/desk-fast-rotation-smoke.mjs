import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const notebook={version:1,events:[],tasks:[{id:'keep-task',title:'Keep me'}],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41',deskBackground:{mode:'walnut',x:50,y:50}}};
try{
 for(const [width,height,landWidth,landHeight] of [[390,844,844,390],[834,1194,1194,834]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
  page.setDefaultTimeout(45000);
  const errors=[],art=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{const url=new URL(r.url());if(/\/(?:assets\/(?:collection\/)?cover-|assets\/desks\/|a_clean_warmly_lit)/.test(url.pathname))art.push(url.pathname+url.search);});
  let requested=false,release;const gate=new Promise(resolve=>release=resolve);
  await page.route('**/*',async r=>{
   const url=new URL(r.request().url());if(url.origin!==origin.origin){await r.abort();return;}
   if(url.pathname.endsWith('/assets/desks/walnut-photo.webp')){requested=true;await gate;}
   await r.continue();
  });
  await page.addInitScript(notebook=>{
   localStorage.setItem('unbound-days-v1',JSON.stringify(notebook));
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-desk-background-v1','walnut');
   localStorage.setItem('unbound-active-cover-art-v1','assets/collection/cover-45.webp?v=4');
  },notebook);
  await page.goto(origin.href,{waitUntil:'domcontentloaded'});await page.locator('.cover-scene .cover-book').waitFor();
  const state=()=>page.evaluate(()=>({body:getComputedStyle(document.body).backgroundImage,photo:getComputedStyle(document.body,'::before').backgroundImage,scene:getComputedStyle(document.querySelector('.cover-scene')).backgroundImage,photoID:document.body.dataset.deskPhoto,props:document.querySelectorAll('.desk-scene-item:not([hidden])').length,cover:document.querySelector('.cover-art').style.backgroundImage}));
  if(landHeight>520){
   await page.waitForFunction(()=>document.querySelector('.desk-scene-items[data-layout="portrait-tablet"] .desk-scene-item:not([hidden])'));
   const first=await state();assert.match(first.body,/walnut-table/);assert.equal(first.scene,'none');assert.ok(first.props>0);assert.equal(first.photoID,undefined);
   release();
   await page.setViewportSize({width:landWidth,height:landHeight});await page.waitForFunction(()=>document.querySelector('.desk-scene-items[data-layout="landscape-tablet"] .desk-scene-item:not([hidden])'));
   assert.ok((await state()).props>0);assert.equal((await state()).photoID,undefined);
   await page.setViewportSize({width,height});await page.waitForFunction(()=>document.querySelector('.desk-scene-items[data-layout="portrait-tablet"] .desk-scene-item:not([hidden])'));
   assert.ok((await state()).props>0);assert.deepEqual(errors,[]);console.log(width,height,'proportional photos in both orientations without competing full background');await page.close();continue;
  }
  for(let i=0;i<100&&!requested;i++)await page.waitForTimeout(50);
  assert.ok(requested,'warm the chosen landscape photo during idle portrait');
  assert.match((await state()).body,/walnut-table/);
  assert.match((await state()).cover,/cover-45.webp/);
  assert.ok(art.every(p=>p.includes('walnut-table.webp')||p.includes('walnut-photo.webp')||p.includes('cover-45.webp')),JSON.stringify(art));
  // Interrupt the download by rotating before it completes. The waiting
  // screen must contain only the current tabletop, never a second photo.
  await page.setViewportSize({width:landWidth,height:landHeight});
  await page.waitForFunction(()=>innerWidth>innerHeight);
  if(landHeight>520){
   await page.waitForFunction(()=>document.querySelector('.desk-scene-item:not([hidden])')&&!document.body.classList.contains('desk-photo-ready'));
   release();
   const first=await state();assert.match(first.body,/walnut-table/);assert.equal(first.scene,'none');assert.ok(first.props>0);assert.ok(!first.photo.includes('walnut-photo.webp'));
   await page.setViewportSize({width,height});await page.waitForFunction(()=>!document.querySelector('.desk-scene-items')&&!document.body.classList.contains('desk-photo-ready'));
   await page.setViewportSize({width:landWidth,height:landHeight});await page.waitForFunction(()=>document.querySelector('.desk-scene-item:not([hidden])'));
   const warm=await state();assert.equal(warm.photoID,undefined);assert.ok(warm.props>0);assert.match(warm.body,/walnut-table/);assert.deepEqual(errors,[]);
   console.log(width,height,'balanced measured accessories on both rotations, no competing photograph');
   await page.close();continue;
  }
  const waiting=await state();
  assert.match(waiting.body,/walnut-table/);assert.equal(waiting.scene,'none');assert.equal(waiting.props,0);assert.ok(!waiting.photo.includes('walnut-photo.webp'));
  release();
  await page.waitForFunction(()=>document.body.dataset.deskPhoto==='walnut');
  const loaded=await state();assert.equal(loaded.body,'none');assert.match(loaded.photo,/walnut-photo.webp/);assert.equal(loaded.scene,'none');assert.equal(loaded.props,0);
  await page.setViewportSize({width,height});await page.waitForFunction(()=>!document.body.classList.contains('desk-photo-ready'));
  assert.match((await state()).body,/walnut-table/);
  const start=Date.now();await page.setViewportSize({width:landWidth,height:landHeight});await page.waitForFunction(()=>document.body.dataset.deskPhoto==='walnut');
  const elapsed=Date.now()-start;const warm=await state();assert.equal(warm.body,'none');assert.match(warm.photo,/walnut-photo.webp/);assert.equal(warm.props,0);
  assert.ok(art.every(p=>p.includes('walnut-table.webp')||p.includes('walnut-photo.webp')||p.includes('cover-45.webp')),JSON.stringify(art));
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-active-cover-art-v1')),'assets/collection/cover-45.webp?v=4');
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'/tmp/desk-fast-rotation-'+width+'.png'});
  console.log(width,height,'selected artwork only; no competing photo during delayed download; warm rotation',elapsed,'ms', [...new Set(art)]);
  await page.close();
 }

 // The user-supplied portrait and landscape scenes need different cached
 // image identities even though their selected preset stays the same.
 const page=await browser.newPage({viewport:{width:834,height:1194},hasTouch:true,serviceWorkers:'block'});
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
 await page.addInitScript(notebook=>{
  localStorage.setItem('unbound-days-v1',JSON.stringify(notebook));
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
 },notebook);
 await page.goto(origin.href,{waitUntil:'domcontentloaded'});await page.locator('.cover-scene .cover-book').waitFor();
 for(const [id,suffix] of [['kyoto','v2'],['traveller','v1']]){
  await page.getByRole('button',{name:'Choose desk background'}).click();
  await page.locator('[data-desk="'+id+'"]').click();
  for(const [width,height,orientation] of [[834,1194,'portrait'],[1194,834,'landscape'],[834,1194,'portrait'],[1194,834,'landscape'],[834,1194,'portrait']]){
   await page.setViewportSize({width,height});
   const filename=id+'-'+orientation+'-'+suffix+'.webp';
   await page.waitForFunction(({id,filename})=>document.body.dataset.deskPhoto===id&&getComputedStyle(document.body,'::before').backgroundImage.includes(filename),{id,filename});
   const state=await page.evaluate(()=>({photo:getComputedStyle(document.body,'::before').backgroundImage,size:getComputedStyle(document.body,'::before').backgroundSize,props:document.querySelectorAll('.desk-scene-item').length,mode:localStorage.getItem('unbound-desk-background-v1')}));
   assert.equal(state.mode,id);assert.equal(state.size,'cover');assert.equal(state.props,0);
   await page.screenshot({path:'/tmp/desk-oriented-'+id+'-'+orientation+'.png'});
  }
 }
 console.log('Kyoto and Traveller repeated rotation: correct dedicated photograph, no cut-outs or stretching');
 await page.close();
}finally{await browser.close();}

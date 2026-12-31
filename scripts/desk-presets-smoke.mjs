import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {DESK_PRESETS,deskSceneItems,DESK_PHOTO_SCENES,deskPhotoFits,isTabletDeskLandscape,isTabletDeskPortrait,tabletDeskSceneItems,deskPhotoFor,dedicatedDeskPhoto,portraitDeskBounds} from '../desk-presets.js';

const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const notebook={version:1,events:[],tasks:[{id:'keep-task',title:'Keep me'}],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41'}};
try{
 for(const [width,height] of [[390,844],[760,390],[844,390],[768,1024],[834,1194],[1024,1366],[1024,768],[1194,834],[1366,1024],[1440,1024]].filter(([w])=>!process.env.DESK_VIEWPORT||w===Number(process.env.DESK_VIEWPORT))){
  const hasTouch=width<1200||width===1366,balanced=isTabletDeskLandscape(width,height,hasTouch?1:0),portraitTablet=isTabletDeskPortrait(width,height,hasTouch?1:0);
  const page=await browser.newPage({viewport:{width,height},hasTouch,serviceWorkers:'block'});
  let referenceBook;
  page.setDefaultTimeout(90000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const artRequests=[];page.on('request',r=>{if(r.url().includes('/assets/desks/'))artRequests.push(r.url());});
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
  await page.addInitScript(notebook=>{
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(notebook));
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  },notebook);
  await page.goto(origin.href,{waitUntil:'domcontentloaded',timeout:90000});await page.locator('.cover-scene .cover-book').waitFor();
  assert.equal(artRequests.length,0,'no new desk assets fetched by default');
  for(const preset of DESK_PRESETS){
   await page.getByRole('button',{name:'Choose desk background'}).click();
   await page.locator(`[data-desk="${preset.id}"]`).click();
   await page.waitForFunction(id=>document.body.dataset.deskPreset===id,preset.id);
   const dedicated=dedicatedDeskPhoto(preset.id),layered=!dedicated&&(portraitTablet||(balanced&&preset.id!=='marble'));
   if(layered){await page.waitForFunction(id=>document.querySelector('.desk-scene-items')?.dataset.preset===id&&!!document.querySelector('.desk-scene-item:not([hidden])')&&!document.body.classList.contains('desk-photo-ready'),preset.id);}
   else if(width>height||dedicated){await page.waitForFunction(id=>document.body.dataset.deskPhoto===id&&document.body.classList.contains('desk-photo-ready'),preset.id);}
   else await page.waitForFunction(()=>!document.querySelector('.desk-scene-items')&&!document.body.classList.contains('desk-photo-ready'));
   const result=await page.evaluate(()=>{
    const book=document.querySelector('.cover-scene .cover-book'),br=book.getBoundingClientRect();
    const blocks=[book,...document.querySelectorAll('.cover-tab,.ribbon,.cover-bookmarks,.binding-rear,.page-block,.cover-controls,.app-bar')].map(el=>el.getBoundingClientRect()).filter(x=>x.width&&x.height);
    const clipTop=Math.max(document.querySelector('.app-bar').getBoundingClientRect().bottom,innerHeight>innerWidth?(document.querySelector('.cover-controls')?.getBoundingClientRect().bottom||0):0);
    const positions=[...document.querySelectorAll('.desk-scene-item')].filter(img=>!img.hidden).map(img=>{const r=img.getBoundingClientRect(),v={left:Math.max(0,r.left),right:Math.min(innerWidth,r.right),top:Math.max(clipTop,r.top),bottom:Math.min(innerHeight,r.bottom)};return {id:img.dataset.deskItem,left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,visible:v.right>v.left&&v.bottom>v.top,intersect:blocks.some(x=>v.left<x.right-.5&&v.right>x.left+.5&&v.top<x.bottom-.5&&v.bottom>x.top+.5)};});
    const style=getComputedStyle(document.body);const controls=document.querySelector('.cover-controls');const header=document.querySelector('.app-bar');const rows=[...header.querySelectorAll('.bar-actions button:not([hidden]),.brand,.home-button')].filter(e=>getComputedStyle(e).display!=='none').map(e=>{const r=e.getBoundingClientRect();return {x:r.left,right:r.right,y:r.top+r.height/2};});
    const scale=Number(getComputedStyle(book).scale)||1;
    const silhouette=[book,...book.parentElement.querySelectorAll('.cover-tab,.ribbon,.page-block,.binding-rear,.cover-bookmarks')].map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0);
    return {scale,ratio:book.offsetWidth/book.offsetHeight,silhouette:silhouette.map(r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom})),positions,photo:getComputedStyle(document.body,'::before').backgroundImage,photoId:document.body.dataset.deskPhoto,headerZ:getComputedStyle(header).zIndex,headerPosition:getComputedStyle(header).position,book:{left:br.left,right:br.right,width:br.width,height:br.height,top:br.top,bottom:br.bottom,headerBottom:header.getBoundingClientRect().bottom},controlsInHeader:header.contains(controls),rows,surface:style.backgroundImage,scene:getComputedStyle(document.querySelector('.cover-scene')).backgroundImage};
   });
   if(width>height){assert.ok(result.scale>0.65&&result.scale<=1.201,JSON.stringify(result));assert.ok(Math.abs(result.ratio-1.28)<.025,JSON.stringify(result));assert.ok(deskPhotoFits(DESK_PHOTO_SCENES[balanced?'marble':preset.id],width,height,result.silhouette[0],result.silhouette.slice(1)),JSON.stringify(result));assert.ok(result.silhouette.every(r=>r.left>=-1&&r.right<=width+1&&r.top>=result.book.headerBottom-1&&r.bottom<=height+1),JSON.stringify(result));if(layered){assert.equal(result.photoId,undefined);assert.ok(!result.photo.includes('-photo.webp'));assert.ok(result.positions.length>0,'visible measured accessories');for(const p of result.positions){assert.ok(p.visible&&!p.intersect,JSON.stringify(p));assert.ok(p.width>=result.book.width*.35-1&&p.width<=result.book.width*.65+1,JSON.stringify(p));}}else{assert.equal(result.photoId,preset.id);assert.ok(result.photo.includes(deskPhotoFor(preset.id).src.slice(2)),JSON.stringify(result));assert.equal(result.positions.length,0,'do not layer cut-outs on the integrated photograph');assert.ok(Number(result.headerZ)>=3&&result.headerPosition!=='static','controls painted above photo');}if(balanced){referenceBook??=result.book;for(const k of ['left','right','top','bottom','width','height'])assert.ok(Math.abs(result.book[k]-referenceBook[k])<=1, 'all tablet presets share the same proportions '+JSON.stringify({referenceBook,book:result.book}));}if(height===390){assert.ok(result.book.height>215,JSON.stringify(result));assert.ok(result.book.top>=result.book.headerBottom-1,JSON.stringify(result));}assert.ok(result.controlsInHeader,JSON.stringify(result));assert.ok(await page.getByRole('button',{name:'Personalise cover',exact:true}).isVisible(),'personalisation stays visible in the single row');assert.ok(result.rows.every(r=>r.x>=-1&&r.right<=width+1),JSON.stringify(result));assert.ok(Math.max(...result.rows.map(r=>r.y))-Math.min(...result.rows.map(r=>r.y))<12,JSON.stringify(result));}
   else {if(dedicated&&portraitTablet){const safe=portraitDeskBounds(preset.id,width,height,result.book.headerBottom);assert.ok(result.scale>.65&&result.scale<=1);assert.ok(result.silhouette.every(r=>r.left>=safe.left-1&&r.right<=safe.right+1&&r.top>=safe.top-1&&r.bottom<=safe.bottom+1),JSON.stringify({safe,result}));}else assert.equal(result.scale,1,'other portrait notebook size unchanged');assert.equal(result.positions.length,layered?tabletDeskSceneItems(preset.id,true).length:0);if(portraitTablet&&!dedicated){referenceBook??=result.book;for(const k of ['left','right','top','bottom','width','height'])assert.ok(Math.abs(result.book[k]-referenceBook[k])<=1);for(const p of result.positions){assert.ok(p.visible&&!p.intersect,JSON.stringify(p));assert.ok(p.width>=result.book.width*.35-1&&p.width<=result.book.width*.65+1);}}if(dedicated){assert.equal(result.photoId,preset.id);assert.ok(result.photo.includes(deskPhotoFor(preset.id,true).src.slice(2)));}else assert.equal(result.photoId,undefined);assert.equal(result.controlsInHeader,false);}
   if(dedicated||(width>height&&!layered))assert.equal(result.surface,'none','only one photographic layer');else assert.ok(result.surface.includes(preset.surface.slice(2)));
   assert.equal(result.scene,'none','one continuous table surface');
   console.log(width,height,preset.id,result.photo,width>height?'landscape photograph':'clean portrait','scale',result.scale);
   await page.screenshot({path:`/tmp/desk-photo-${width}-${preset.id}.png`});
  }
  // The continuity/rotation regression below deliberately uses Slate.
  await page.getByRole('button',{name:'Choose desk background'}).click();
  await page.locator('[data-desk="slate"]').click();
  await page.waitForFunction(()=>document.body.dataset.deskPreset==='slate');
  if(width===390){
   await page.setViewportSize({width:844,height:390});
   await page.waitForFunction(()=>document.body.dataset.deskPhoto==='slate'&&document.querySelector('.app-bar .desk-cover-actions'));
   assert.equal(await page.evaluate(()=>document.body.dataset.deskPreset),'slate');
   await page.setViewportSize({width,height});await page.waitForFunction(()=>!document.querySelector('.desk-scene-items')&&!document.body.classList.contains('desk-photo-ready')&&document.querySelector('.cover-scene > .cover-controls'));
   assert.equal(await page.evaluate(()=>document.body.dataset.deskPreset),'slate');
  }
  // Stress the actual header layout with signed-in labels (synthetic only).
  if(width>height){
   await page.evaluate(()=>{const account=document.querySelector('.account-buttons');account.innerHTML='<button class="text-action" id="account-open">My Account</button><button class="text-action" id="account-logout">Log Out</button>';});
   const row=await page.evaluate(()=>[...document.querySelectorAll('.app-bar .bar-actions button:not([hidden]),.app-bar .brand,.app-bar .home-button')].filter(e=>getComputedStyle(e).display!=='none').map(e=>{const r=e.getBoundingClientRect();return {title:e.textContent.trim(),left:r.left,right:r.right,y:r.top+r.height/2}}));
   assert.ok(row.every(r=>r.left>=-1&&r.right<=width+1),JSON.stringify(row));assert.ok(Math.max(...row.map(r=>r.y))-Math.min(...row.map(r=>r.y))<12,JSON.stringify(row));
   await page.screenshot({path:`/tmp/desk-photo-signed-${width}.png`});
  }
  // Both local preference and synced notebook preference retain the scene.
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-desk-background-v1')),'slate');
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.deskPreset==='slate');
  await page.locator('.cover-open').click();await page.locator('.book-shell').waitFor();
  assert.equal(await page.locator('.desk-scene-item').count(),0,'decorations never cover open pages');await page.waitForFunction(()=>!document.body.classList.contains('desk-photo-ready'));
  await page.getByRole('button',{name:'Home — show notebook cover'}).click();
  await page.locator('.cover-scene .cover-book').waitFor();
  await page.getByRole('button',{name:'Choose desk background'}).click();
  assert.equal(await page.locator('[data-desk="slate"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-desk="wood"]').click();
  assert.equal(await page.evaluate(()=>document.body.dataset.deskPreset),undefined);
  assert.match(await page.evaluate(()=>getComputedStyle(document.body).backgroundImage),/top_down_angled/);
  await page.getByRole('button',{name:'Choose desk background'}).click();
  await page.locator('[data-desk="none"]').click();
  assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('desk-enabled')),false);
  await page.evaluate(()=>dispatchEvent(new CustomEvent('unbound:desk-state',{detail:{mode:'kyoto',x:50,y:50}})));
  await page.waitForFunction(()=>document.body.dataset.deskPreset==='kyoto');
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-desk-background-v1')),'kyoto');
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close();}

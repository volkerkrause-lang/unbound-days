import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {DESK_PRESETS,deskSceneItems} from '../desk-presets.js';

const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const notebook={version:1,events:[],tasks:[{id:'keep-task',title:'Keep me'}],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41'}};
try{
 for(const [width,height] of [[390,844],[760,390],[844,390],[834,1194],[1194,834],[1440,1024]].filter(([w])=>!process.env.DESK_VIEWPORT||w===Number(process.env.DESK_VIEWPORT))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block'});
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
   if(width>height){await page.waitForFunction(({id,n})=>document.querySelector('.desk-scene-items')?.dataset.preset===id&&[...document.querySelectorAll('.desk-scene-item')].filter(img=>!img.hidden&&img.complete&&img.naturalWidth>0).length===n,{id:preset.id,n:deskSceneItems(preset.id).length});}
   else await page.waitForFunction(()=>!document.querySelector('.desk-scene-items'));
   const result=await page.evaluate(()=>{
    const book=document.querySelector('.cover-scene .cover-book'),br=book.getBoundingClientRect();
    const blocks=[book,...document.querySelectorAll('.cover-tab,.ribbon,.cover-bookmarks,.binding-rear,.page-block,.cover-controls,.app-bar')].map(el=>el.getBoundingClientRect()).filter(x=>x.width&&x.height);
    const positions=[...document.querySelectorAll('.desk-scene-item')].filter(img=>!img.hidden).map(img=>{const r=img.getBoundingClientRect();return {id:img.dataset.deskItem,left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,intersect:blocks.some(x=>r.left<x.right&&r.right>x.left&&r.top<x.bottom&&r.bottom>x.top),within:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1};});
    const style=getComputedStyle(document.body);const controls=document.querySelector('.cover-controls');const header=document.querySelector('.app-bar');const rows=[...header.querySelectorAll('.bar-actions button:not([hidden]),.brand,.home-button')].filter(e=>getComputedStyle(e).display!=='none').map(e=>{const r=e.getBoundingClientRect();return {x:r.left,right:r.right,y:r.top+r.height/2};});
    return {positions,book:{left:br.left,right:br.right,width:br.width,height:br.height,top:br.top,bottom:br.bottom,headerBottom:header.getBoundingClientRect().bottom},controlsInHeader:header.contains(controls),rows,surface:style.backgroundImage,scene:getComputedStyle(document.querySelector('.cover-scene')).backgroundImage};
   });
   if(width>height){const expected=deskSceneItems(preset.id);assert.deepEqual(result.positions.map(x=>x.id),expected.map(x=>x.id));assert.ok(result.positions.every((p,i)=>!p.intersect&&p.within&&(expected[i].side==='left'?p.right<result.book.left:p.left>result.book.right)),JSON.stringify(result));assert.ok(result.positions.every(p=>p.width<=result.book.width),JSON.stringify(result));if(height===390){assert.ok(result.book.height>270,JSON.stringify(result));assert.ok(result.book.top>=result.book.headerBottom-1,JSON.stringify(result));}for(let i=0;i<result.positions.length;i++)for(let j=i+1;j<result.positions.length;j++){const a=result.positions[i],b=result.positions[j];assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,JSON.stringify(result));}assert.ok(result.controlsInHeader,JSON.stringify(result));assert.ok(await page.getByRole('button',{name:'Personalise cover',exact:true}).isVisible(),'personalisation stays visible in the single row');assert.ok(result.rows.every(r=>r.x>=-1&&r.right<=width+1),JSON.stringify(result));assert.ok(Math.max(...result.rows.map(r=>r.y))-Math.min(...result.rows.map(r=>r.y))<12,JSON.stringify(result));}
   else {assert.equal(result.positions.length,0);assert.equal(result.controlsInHeader,false);}
   assert.ok(result.surface.includes(preset.id+'-table.webp'));
   assert.equal(result.scene,'none','one continuous table surface');
   console.log(width,height,preset.id,JSON.stringify(result.positions),width>height?'landscape accessories':'clean portrait');
   await page.screenshot({path:`/tmp/desk-variety-${width}-${preset.id}.png`});
  }
  if(width===390){
   await page.setViewportSize({width:844,height:390});
   await page.waitForFunction(()=>[...document.querySelectorAll('.desk-scene-item')].filter(img=>!img.hidden&&img.complete&&img.naturalWidth>0).length===3&&document.querySelector('.app-bar .desk-cover-actions'));
   assert.equal(await page.evaluate(()=>document.body.dataset.deskPreset),'slate');
   await page.setViewportSize({width,height});await page.waitForFunction(()=>!document.querySelector('.desk-scene-items')&&document.querySelector('.cover-scene > .cover-controls'));
   assert.equal(await page.evaluate(()=>document.body.dataset.deskPreset),'slate');
  }
  // Stress the actual header layout with signed-in labels (synthetic only).
  if(width>height){
   await page.evaluate(()=>{const account=document.querySelector('.account-buttons');account.innerHTML='<button class="text-action" id="account-open">My Account</button><button class="text-action" id="account-logout">Log Out</button>';});
   const row=await page.evaluate(()=>[...document.querySelectorAll('.app-bar .bar-actions button:not([hidden]),.app-bar .brand,.app-bar .home-button')].filter(e=>getComputedStyle(e).display!=='none').map(e=>{const r=e.getBoundingClientRect();return {title:e.textContent.trim(),left:r.left,right:r.right,y:r.top+r.height/2}}));
   assert.ok(row.every(r=>r.left>=-1&&r.right<=width+1),JSON.stringify(row));assert.ok(Math.max(...row.map(r=>r.y))-Math.min(...row.map(r=>r.y))<12,JSON.stringify(row));
   await page.screenshot({path:`/tmp/desk-variety-signed-${width}.png`});
  }
  // Both local preference and synced notebook preference retain the scene.
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-desk-background-v1')),'slate');
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.deskPreset==='slate');
  await page.locator('.cover-open').click();await page.locator('.book-shell').waitFor();
  assert.equal(await page.locator('.desk-scene-item').count(),0,'decorations never cover open pages');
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

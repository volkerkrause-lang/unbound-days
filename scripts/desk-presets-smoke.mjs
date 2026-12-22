import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {DESK_PRESETS} from '../desk-presets.js';

const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const notebook={version:1,events:[],tasks:[{id:'keep-task',title:'Keep me'}],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41'}};
try{
 for(const [width,height] of [[390,844],[844,390],[834,1194],[1194,834],[1440,1024]].filter(([w])=>!process.env.DESK_VIEWPORT||w===Number(process.env.DESK_VIEWPORT))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const artRequests=[];page.on('request',r=>{if(r.url().includes('/assets/desks/'))artRequests.push(r.url());});
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
  await page.addInitScript(notebook=>{
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(notebook));
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  },notebook);
  await page.goto(origin.href);await page.locator('.cover-scene .cover-book').waitFor();
  assert.equal(artRequests.length,0,'no new desk assets fetched by default');
  for(const preset of DESK_PRESETS){
   await page.getByRole('button',{name:'Choose desk background'}).click();
   await page.locator(`[data-desk="${preset.id}"]`).click();
   await page.waitForFunction(id=>document.body.dataset.deskPreset===id,preset.id);
   await page.waitForFunction(id=>{
    const img=document.querySelector('.desk-preset-props');
    return img?.dataset.preset===id&&img.complete&&img.naturalWidth>0;
   },preset.id);
   await page.waitForTimeout(150);
   const result=await page.evaluate(()=>{
    const img=document.querySelector('.desk-preset-props'),clip=document.querySelector('.desk-preset-clip'),book=document.querySelector('.cover-scene .cover-book'),r=clip.getBoundingClientRect(),ir=img.getBoundingClientRect(),br=book.getBoundingClientRect();
    const blocks=[book,...document.querySelectorAll('.cover-scene .cover-controls,.cover-tab,.ribbon,.cover-bookmarks,.binding-rear,.page-block')].map(el=>el.getBoundingClientRect()).filter(x=>x.width&&x.height);
    const intersect=blocks.some(x=>r.left<x.right&&r.right>x.left&&r.top<x.bottom&&r.bottom>x.top);
    const style=getComputedStyle(document.body);
    return {visible:!clip.hidden,realWidth:ir.width,bookWidth:Math.min(br.width,br.height*.84),cropped:clip.dataset.cropped==='true',rect:{x:r.x,y:r.y,width:r.width,height:r.height},intersect,within:r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,surface:style.backgroundImage,
      ink:style.getPropertyValue('--desk-surface-ink'),scene:getComputedStyle(document.querySelector('.cover-scene')).backgroundImage};
   });
   if(result.visible){assert.ok(!result.intersect&&result.within,JSON.stringify({width,height,id:preset.id,result}));assert.ok(result.realWidth>=Math.min(560,Math.max(125,result.bookWidth*1.15))*.79,JSON.stringify({width,height,id:preset.id,result}));}
   if(width===844||width===1440)assert.ok(result.visible,JSON.stringify({width,height,id:preset.id,result}));
   assert.ok(result.surface.includes(preset.id+'-table.webp'));
   assert.equal(result.scene,'none','one continuous table surface');
   console.log(width,height,preset.id,JSON.stringify(result.rect),result.visible?'visible':'hidden');
   await page.screenshot({path:`/tmp/desk-after-${width}-${preset.id}.png`});
  }
  // Both local preference and synced notebook preference retain the scene.
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-desk-background-v1')),'slate');
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.deskPreset==='slate');
  await page.locator('.cover-open').click();await page.locator('.book-shell').waitFor();
  assert.equal(await page.locator('.desk-preset-props').count(),0,'decorations never cover open pages');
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

// Keep the everyday header clean without losing actual settings or recovery.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
for(const [name,width,height,touch] of [['small-phone',320,720,true],['phone',390,844,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false],['phone-landscape',844,390,true]]){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:process.env.CHROMIUM_EXECUTABLE_PATH?['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--disable-gpu-sandbox','--in-process-gpu']:[]});
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   window.guideSpeech={spoken:[],stopped:0};
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{paused:false,speak(u){window.guideSpeech.spoken.push(u.text);u.onstart?.();},cancel(){window.guideSpeech.stopped++;}}});
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const header=page.locator('.app-bar'),cover=page.locator('.cover-controls');
  await cover.locator('[data-action="gallery"]').waitFor();assert.equal(await cover.locator('[data-action="gallery"]').count(),1);
  assert.equal(await header.locator('.bar-actions > [data-action="gallery"]').count(),0);
  assert.equal(await page.locator('#save-status').isVisible(),false);
  await page.locator('[data-action="open"]').click();
  assert.equal(await header.locator('[data-action="gallery"]').count(),0);
  assert.ok(await header.locator('[data-action="search"]').isVisible());assert.ok(await header.locator('[data-action="settings"]').isVisible());
  assert.ok(await header.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'header does not overflow');
  const guideButton=header.getByRole('button',{name:'How to use Ringbound'});assert.ok(await guideButton.isVisible());
  await guideButton.click();const guide=page.getByRole('dialog',{name:'How to use Ringbound'});
  await guide.getByText('Start here',{exact:true}).waitFor();
  assert.equal(await guide.locator('.guide-card').count(),8);
  const first=guide.locator('.guide-card').filter({has:page.getByText('Calendar & appointments',{exact:true})});await first.locator('summary').click();await first.getByRole('button',{name:'Listen',exact:true}).click();
  await page.waitForFunction(()=>window.guideSpeech.spoken.length===1);
  assert.match(await page.evaluate(()=>window.guideSpeech.spoken[0]),/^Calendar & appointments/);
  await first.locator('summary').click();await page.waitForFunction(()=>window.guideSpeech.stopped>0);
  const next=guide.locator('.guide-card').filter({has:page.getByText('Tasks, reminders & rituals',{exact:true})});await next.locator('summary').click();await next.getByRole('button',{name:'Listen',exact:true}).click();
  await guide.getByRole('button',{name:'Back to my notebook'}).click();await page.waitForFunction(()=>window.guideSpeech.stopped>=2);

  await header.getByRole('button',{name:'Log In',exact:false}).waitFor();
  const edit=page.getByRole('button',{name:'Manage notebook tabs',exact:true});
  assert.equal(await edit.innerText(),'');assert.equal(await edit.locator('svg').count(),1);
  const rail=page.locator('.section-tabs');
  const geometry=await rail.evaluate(el=>{
    el.scrollLeft=0;
    const manage=el.querySelector('.section-tab-manage'),tabs=[...el.querySelectorAll('[data-nav-tab-id]')];
    const b=manage.getBoundingClientRect(),frame=el.getBoundingClientRect();
    return {last:el.lastElementChild===manage,position:getComputedStyle(manage).position,width:b.width,overlap:tabs.some(t=>{const r=t.getBoundingClientRect();return r.left<b.right-1&&r.right>b.left+1}),overflow:el.scrollWidth>el.clientWidth+2,offscreen:b.left>=frame.right-1};
  });
  assert.ok(geometry.last&&geometry.position==='relative'&&geometry.width>=44&&geometry.width<=48&&!geometry.overlap,JSON.stringify(geometry));
  if(geometry.overflow&&width<=390)assert.ok(geometry.offscreen,JSON.stringify(geometry));
  await edit.scrollIntoViewIfNeeded();
  assert.ok(await edit.isVisible());
  await edit.click();await page.locator('.navigation-tab-manager').waitFor();
  await page.locator('#modal .modal-head [data-action="close-modal"]').click();
  await header.locator('[data-action="settings"]').click();
  const status=page.locator('.notebook-status-details');await status.locator('summary').click();
  assert.ok(await status.locator('[data-saving-status]').isVisible());
  assert.match(await status.locator('[data-saving-status]').innerText(),/saved|cloud|offline|checking/i);
  assert.equal(await page.locator('#save-status').isVisible(),false);
  await page.getByRole('button',{name:'About Ringbound',exact:true}).click();
  const about=page.getByRole('dialog',{name:'About Ringbound'});await about.getByRole('heading',{name:'Why I created Ringbound'}).waitFor();
  const note=await about.locator('.about-founder-note').innerText();assert.match(note,/I have always liked the idea of a notebook/);assert.match(note,/They all belong\./);assert.match(note,/And that story is yours\./);assert.match(note,/— Volker/);
  const portrait=about.locator('img');await page.waitForFunction(el=>el.complete&&el.naturalWidth===600&&el.naturalHeight===800,await portrait.elementHandle());
  const photo=await portrait.evaluate(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {ratio:r.width/r.height,fit:s.objectFit};});
  assert.ok(Math.abs(photo.ratio-.75)<.03&&photo.fit==='contain',JSON.stringify(photo));
  assert.ok(await about.locator('.ringbound-about').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  await about.getByRole('button',{name:'Back to settings'}).click();
  await page.getByRole('button',{name:'How to Use',exact:true}).click();await page.getByRole('dialog',{name:'How to use Ringbound'}).waitFor();
  await page.getByRole('button',{name:'Back to my notebook'}).click();
  await page.locator('.home-button').click();assert.ok(await cover.locator('[data-action="gallery"]').isVisible());
  assert.deepEqual(errors,[]);
  console.log(name+': non-overlapping tab icon, hidden routine status, accessible saving details, uncropped About portrait, and cover controls passed');
 }finally{await browser.close();}
}

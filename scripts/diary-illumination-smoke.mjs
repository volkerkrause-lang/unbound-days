import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,copyFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',day='2026-12-25',pass='A long test passphrase';
const fixture={version:1,events:[],tasks:[],notes:[],habits:[],entries:{'day:2026-12-25:notes':'A walk in the park','day:2026-12-25:intention':'Be present','day:2026-12-25:evening-note':'A lovely evening','note:diary:2026-12-24':JSON.stringify({date:'2026-12-24',text:'Previously saved diary',title:'Old memory',attachments:[],snapshots:[]})},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]};
for(const [name,width,height,touch] of [['desktop',1440,1000,false],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['small-phone',320,720,true],['phone-landscape',844,390,true]]){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_EXECUTABLE_PATH?['--no-zygote','--single-process']:[])]});
 try{
  const opts={viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'};
  const page=await browser.newPage(opts),errors=[];page.on('pageerror',e=>errors.push(e.message));let allowRemoval=false,confirmations=0,allowPageRemoval=false,pageConfirmations=0;page.on('dialog',d=>{if(d.message().includes('Are you sure you want to delete this page?')){pageConfirmations++;return allowPageRemoval?d.accept():d.dismiss();}if(d.message().includes('Are you sure you want to delete this entry?')){confirmations++;return allowRemoval?d.accept():d.dismiss();}return d.accept();});
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  if(name==='desktop')await page.clock.install({time:new Date('2026-12-25T12:00:00Z')});else await page.clock.setFixedTime(new Date('2026-12-25T12:00:00Z'));
  await page.addInitScript(f=>{
   const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(f));
   // Exercise the real shared on-device controller with simulated microphone frames.
   window.localTracks=[];
   Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{
    window.nextTranscript='';const track={stopped:false,stop(){this.stopped=true;}};window.localTracks.push(track);return {getTracks:()=>[track]};
   }});
   class Context {
    constructor(){this.sampleRate=16000;this.destination={};}
    resume(){return Promise.resolve();}
    close(){return Promise.resolve();}
    createMediaStreamSource(){return {connect(node){queueMicrotask(()=>node.onaudioprocess?.({inputBuffer:{numberOfChannels:1,sampleRate:16000,length:128,getChannelData:()=>new Float32Array(128)}}));},disconnect(){}};}
    createGain(){return {gain:{value:1},connect(){},disconnect(){}};}
    createScriptProcessor(){const node={connect(){},disconnect(){}};window.localCapture=node;return node;}
   }
   window.AudioContext=Context;
   window.localSpeak=value=>{window.nextTranscript=value;for(const [count,amp] of [[4000,.1],[6000,0]])window.localCapture.onaudioprocess?.({inputBuffer:{numberOfChannels:1,sampleRate:16000,length:count,getChannelData:()=>new Float32Array(count).fill(amp)}});};
   const RealWorker=window.Worker;window.Worker=class{
    constructor(url,...args){if(!String(url).includes('/speech/vosk/worker.js'))return new RealWorker(url,...args);}
    postMessage(msg){queueMicrotask(()=>{
     if(msg.action==='load')this.onmessage?.({data:{event:'load',result:true}});
     if(msg.action==='audioChunk')this.onmessage?.({data:{event:'partialresult',recognizerId:msg.recognizerId,result:{partial:window.nextTranscript||''}}});
     if(msg.action==='remove')this.onmessage?.({data:{event:'result',recognizerId:msg.recognizerId,result:{text:window.nextTranscript||''},terminal:true}});
    });}
    terminate(){}
   };
  },fixture);
  const enter=async()=>{await page.locator('[data-action=open]').first().click();await page.locator('.bookmark-today').click();};
  const book=page.locator('.rb-personal-diary'),field=book.locator('textarea[name=text]'),act=x=>book.locator('[data-book="'+x+'"]'),note=page.locator('.day-ink-section');
  const disclose=async id=>{const d=book.locator('details[data-book-disclosure="'+id+'"]');if(id!=='navigation'&&await d.locator('xpath=ancestor::details[@data-book-disclosure="navigation"]').count()){const nav=book.locator('details[data-book-disclosure=navigation]');if(!await nav.evaluate(e=>e.open))await nav.locator('summary').first().click();}if(!await d.evaluate(e=>e.open))await d.locator('summary').first().click();};
  const go=async x=>{
   if(x==='settings'){
    if(await book.locator('[data-book-prefs]').count())return;
    if(await book.locator('.rb-diary-top-back').count()){await act('cover').first().click();await book.filter({has:page.locator('.rb-book-cover-scene')}).waitFor();}
    await act('settings').click();return;
   }
   if(x==='cover'){if(await book.filter({has:page.locator('.rb-book-cover-scene')}).count())return;await act('cover').first().click();return;}
   if(x==='latest'&&await act('back-to-diary').count()){await act('back-to-diary').click();await book.locator('[data-book-prefs]').waitFor({state:'detached'});if(await book.locator('[data-book=open]').count()){await book.locator('[data-book=open]').click();await field.waitFor();}}
   if(await book.locator('.rb-writing-menu').count()&&x!=='lock'){await disclose('navigation');if(['latest','timeline','new','calendar','prev','next','export-entry'].includes(x))await disclose('diary-navigation');else if(x==='remove-page')await disclose('page-options');else if(x==='add-page'&&!await book.locator('.rb-new-page-options').isVisible())await book.locator('[data-book-page-picker]').click();}
   else if(['latest','timeline'].includes(x)&&await book.locator('.rb-book-menu').count())await disclose('navigation');
   await act(x).first().click();
  };
  const goConfirmed=async x=>{await Promise.all([page.waitForEvent('dialog'),go(x)]);};
  const saved=async()=>{await book.locator('[data-diary-status]').filter({hasText:/Saved (privately|on this device)/}).waitFor();};

  await page.goto(base,{waitUntil:'domcontentloaded'});await enter();
  await note.getByText('Be present',{exact:true}).waitFor();await note.getByText('A lovely evening',{exact:true}).waitFor();
  await note.locator('[data-action=copy-day-to-diary]').click();
  // No password setup before writing: fresh copy opens an encrypted vault immediately.
  await book.getByRole('button',{name:'Copy selected sections'}).waitFor();assert.equal(await book.locator('[data-book-unlock]').count(),0);
  const recovery=await page.evaluate(async()=>{const m=await import('./diary-vault.js?v=0.4.411'),s=m.createVaultStorage('unbound-days-v1'),cfg=await s.get('config'),p=await s.get('local-protection'),k=await m.openProtection(cfg,p);return await m.revealLocalRecovery(k,cfg,await s.get('local-recovery'));});
  await book.getByRole('button',{name:'Copy selected sections'}).click();await field.waitFor();
  assert.equal(await book.locator('.rb-facing-page,.rb-book-ribbon,.rb-page-number').count(),0);assert.equal(await book.locator('[name=mood],[name=tags],[name=favourite]').count(),0);assert.equal(await book.locator('.rb-writing-menu').evaluate(e=>e.open),false);assert.match(await field.inputValue(),/Be present/);assert.match(await field.inputValue(),/A lovely evening/);assert.match(await field.inputValue(),/A walk in the park/);
  const original=await field.inputValue();
  const openIllumination=async()=>{const shortcut=book.locator('.rb-illumination-shortcut'),controls=book.locator('.rb-diary-controlbar');if(await controls.evaluate(e=>e.open))await controls.locator('summary').first().click();await shortcut.waitFor();assert.equal(await shortcut.getAttribute('aria-label'),'Illumination style');assert.ok(await shortcut.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.parentElement.querySelector('.rb-control-summary').getBoundingClientRect();return a.width>=44&&a.height>=44&&Math.abs(a.top-b.top)<2&&a.left>=b.right&&a.right<=innerWidth+1}));await shortcut.click();};
  await openIllumination();
  const form=book.locator('[data-book-illumination]'),style=form.locator('[name=style]'),paper=form.locator('[name=paper]'),preview=form.locator('[data-illumination-preview]');
  await form.waitFor();
  for(const id of ['celtic','lindisfarne','botanical','royal','gothic','renaissance','victorian','japanese','celestial','linen']){
   await style.selectOption(id);
   assert.equal(await paper.inputValue(),id);
   assert.equal(await preview.locator('svg').count(),1);
   assert.equal(await preview.locator('.rb-illumination-preview-heading svg').count(),0);
   assert.equal(await preview.locator('.rb-illumination-preview-body [data-illumination-initial] text').textContent(),'T');
   assert.equal(await preview.locator('.rb-illumination-continuation').textContent(),'oday the sunlight fell across the kitchen table. I paused to enjoy a quiet cup of tea and the beautiful ordinariness of the morning.');
   if(name==='desktop'&&process.env.RB_ART_SCREENSHOTS)await preview.screenshot({path:'/tmp/rb-dropcap-art-'+id+'.png'});
   assert.ok(await preview.locator('.rb-illumination-paper-'+id).count());
   assert.ok(await preview.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'preview fits '+name+' '+id);
  }
  await style.selectOption('celestial');await form.getByRole('button',{name:'Apply style'}).click();
  await field.waitFor();assert.equal(await field.inputValue(),original);
  assert.equal(await book.locator('.rb-active-page.rb-illumination-paper-celestial').count(),1);
  assert.equal(await book.locator('[data-illumination-initial] text').textContent(),original.match(/\p{L}/u)[0].toUpperCase());
  assert.equal(await book.locator('.rb-page-date [data-illumination-initial]').count(),0,'the initial belongs in the paragraph, not beside the date');
  const reading=book.locator('[data-illuminated-reading]');
  assert.equal(await reading.getAttribute('aria-hidden'),'true');
  assert.ok(await book.locator('.rb-active-page').evaluate(el=>{const cap=el.querySelector('[data-illumination-initial]'),r=el.querySelector('[data-illuminated-reading]'),c=cap.getBoundingClientRect(),b=r.getBoundingClientRect(),range=document.createRange(),node=el.querySelector('.rb-illumination-continuation').firstChild;range.setStart(node,0);range.setEnd(node,1);const glyph=range.getBoundingClientRect();return getComputedStyle(r).visibility==='visible'&&c.top>=b.top-1&&c.top<b.top+35&&glyph.left>=c.right-1&&glyph.top<c.bottom&&c.right<=el.getBoundingClientRect().right+1;}),'text wraps next to initial');
  assert.equal(await field.evaluate(el=>getComputedStyle(el).opacity),'0');
  await field.click();assert.equal(await reading.evaluate(el=>getComputedStyle(el).visibility),'hidden');assert.equal(await field.evaluate(el=>getComputedStyle(el).opacity),'1');
  await field.fill('“Élan” and a lovely day');await saved();
  assert.equal(await book.locator('[data-illumination-initial] text').textContent(),'É');
  assert.equal(await book.locator('.rb-illumination-continuation').textContent(),'lan” and a lovely day');
  await field.blur();assert.equal(await reading.evaluate(el=>getComputedStyle(el).visibility),'visible');
  assert.equal(await field.inputValue(),'“Élan” and a lovely day');
  if(name==='desktop'&&process.env.RB_ART_SCREENSHOTS)await book.locator('.rb-active-page').screenshot({path:'/tmp/rb-dropcap-page.png'});
  await openIllumination();
  await form.locator('[name=scope]').selectOption('entry');await form.locator('[name=inherit]').uncheck();
  await style.selectOption('royal');await style.selectOption('off');assert.equal(await paper.inputValue(),'royal');
  await form.getByRole('button',{name:'Apply style'}).click();await field.waitFor();
  assert.equal(await book.locator('.rb-active-page.rb-illumination-paper-royal').count(),1);
  assert.equal(await book.locator('[data-illumination-initial]').count(),0);
  await act('cover').first().click();await act('open').click();await field.waitFor();
  assert.equal(await field.inputValue(),'“Élan” and a lovely day');assert.equal(await book.locator('.rb-active-page.rb-illumination-paper-royal').count(),1);
  // Verify persisted encrypted entry and preference data without reading any real account.
  const savedStyles=await page.evaluate(async()=>{const m=await import('./diary-vault.js'),s=m.createVaultStorage('unbound-days-v1'),cfg=await s.get('config'),p=await s.get('local-protection'),key=await m.openProtection(cfg,p);const rows=await s.list();return Promise.all(rows.filter(r=>r.id.startsWith('record:')).map(async r=>({id:r.id,plaintextAbsent:!JSON.stringify(r.value).includes('Élan'),style:(await m.decryptRecord(key,cfg.id,r.id.slice(7),r.value.envelope)).illumination})));});
  assert.ok(savedStyles.every(r=>r.plaintextAbsent));assert.ok(savedStyles.some(r=>r.style?.style==='celestial'));assert.ok(savedStyles.some(r=>r.style?.style==='off'&&r.style?.paper==='royal'));
  await openIllumination();
  await form.locator('[name=scope]').selectOption('entry');await form.locator('[name=inherit]').check();await form.getByRole('button',{name:'Apply style'}).click();await field.waitFor();
  assert.equal(await book.locator('.rb-active-page.rb-illumination-paper-celestial').count(),1);
  await go('add-page');await book.locator('.rb-control-page').filter({hasText:'Page 2 / 2'}).waitFor();await field.waitFor();assert.equal(await book.locator('[data-illumination-initial]').count(),0);
  await field.fill('Second page');await saved();
  await openIllumination();await form.locator('[name=frequency]').selectOption('page');await form.getByRole('button',{name:'Apply style'}).click();await field.waitFor();
  assert.equal(await book.locator('[data-illumination-initial] text').textContent(),'S');
  assert.equal(await field.inputValue(),'Second page');
  // All decoration works with the network disabled after the app is loaded.
  await page.context().setOffline(true);
  await openIllumination();await style.selectOption('botanical');await form.getByRole('button',{name:'Apply style'}).click();await field.waitFor();
  assert.equal(await book.locator('.rb-active-page.rb-illumination-paper-botanical').count(),1);
  await page.context().setOffline(false);
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('diary');await page.locator('[data-library-open=diary]').click();await act('open').click();await field.waitFor();
  assert.equal(await book.locator('.rb-active-page.rb-illumination-paper-botanical').count(),1);
  assert.ok((await field.inputValue()).includes('Second page')||(await field.inputValue()).includes('Élan'));
  assert.deepEqual(errors,[]);
  console.log('Illumination passed '+name);
 }finally{await browser.close();}
}

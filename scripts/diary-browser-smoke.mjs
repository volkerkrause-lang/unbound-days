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
  const title=book.locator('[name=title]'),toolbar=book.getByRole('toolbar',{name:'Writing controls'}),dict=toolbar.locator('[data-action=dictate]'),bar=book.locator('.rb-diary-controlbar'),header=bar.locator(':scope>summary'),pageCount=bar.locator('.rb-control-page');
  const tap=async el=>touch?el.tap():el.click();
  const toggle=async()=>await tap(header);
  const expectBar=async value=>assert.equal(await bar.evaluate(e=>e.open),value);
  const row=book.locator('[data-diary-writing-row]');
  const selectField=async input=>{
   await input.scrollIntoViewIfNeeded();await tap(input);await toolbar.waitFor({state:'visible'});await expectBar(false);
   assert.equal(await book.locator('.rb-active-page .shared-write-tools').count(),0,'nothing floats inside paper');
   assert.equal(await book.locator('[data-diary-writing-host] .shared-write-tools').count(),1,'one shared controller');assert.ok(await row.evaluate(el=>{const status=el.querySelector('[data-diary-control-status]'),hint=el.querySelector('.native-dictation-hint'),buttons=[...el.querySelectorAll('.shared-write-tools>button')].filter(b=>!b.hidden&&b.getClientRects().length).map(b=>b.getBoundingClientRect());return buttons.every(b=>Math.abs(b.top-buttons[0].top)<2)&&(el.getBoundingClientRect().height<=70||!status?.hidden||hint&&!hint.hidden);}), 'one compact button row; temporary recording/review state may use a second label line');assert.ok(await toolbar.locator(':scope>button:visible').evaluateAll(buttons=>buttons.every(el=>{const b=el.getBoundingClientRect();return b.width>=44&&b.height>=44;})),'44px touch targets');assert.equal(await page.locator('.shared-write-tools').count(),1,'no duplicate global controller');
   const targetName=await input.getAttribute('name');assert.equal(await row.locator('[data-diary-target-label]').innerText(),'Writing: '+(targetName==='title'?'Title':'Entry'));
   if(name==='small-phone'||name==='ipad-portrait'){
    // Independent writing strip sits above the sheet and stays on-screen.
    await page.waitForFunction(()=>{const bar=document.querySelector('[data-diary-writing-row]'),tools=bar.querySelector('.shared-write-tools'),paper=document.querySelector('.rb-active-page');const b=bar.getBoundingClientRect(),t=tools.getBoundingClientRect(),p=paper.getBoundingClientRect(),v=visualViewport;return b.left>=-1&&b.right<=v.width+1&&b.bottom<=p.top+2&&t.top>=b.top&&t.bottom<=b.bottom&&t.top>=v.offsetTop-1&&t.bottom<=v.offsetTop+v.height+1;},null,{timeout:4000}).catch(async error=>{const geometry=await page.evaluate(()=>Object.fromEntries(['.rb-diary-controlbar','[data-diary-writing-row] .shared-write-tools','.rb-active-page','[data-book-writing] textarea'].map(x=>[x,document.querySelector(x).getBoundingClientRect().toJSON()])));await page.screenshot({path:'/tmp/rb415-geometry-'+name+'.png'});throw Error('Focused diary control geometry '+JSON.stringify(geometry),{cause:error});});
   }
  };
  const startSpeech=async(input,phrase)=>{await selectField(input);await input.evaluate(el=>el.setSelectionRange(el.value.length,el.value.length));await tap(dict);await page.waitForFunction(()=>window.localCapture?.onaudioprocess&&window.localTracks.at(-1)&&!window.localTracks.at(-1).stopped&&document.querySelector('[data-diary-control-status]')?.textContent==='Listening');await speech(phrase);};
  const speech=async phrase=>{await page.evaluate(value=>window.localSpeak(value),phrase);await page.waitForFunction(value=>Array.from(document.querySelectorAll('[data-book-writing] input,[data-book-writing] textarea')).some(el=>el.value.toLowerCase().includes(value.toLowerCase())),phrase);};
  const stopSpeech=async()=>{await tap(dict);await page.waitForFunction(()=>window.localTracks.at(-1).stopped);};
  const dictate=async(input,phrase)=>{await startSpeech(input,phrase);await stopSpeech();};
  // Initial read/cover opening never expands the bar. Every action is inside it.
  await expectBar(false);for(const action of ['undo','redo','remove-entry','prev','next'])assert.ok(!await act(action).isVisible());assert.ok(await act('cover').isVisible());
  assert.ok(!await book.locator('[data-book-page-picker]').isVisible());assert.ok(!await toolbar.isVisible());
  await title.fill('Private Christmas memory');await saved();await expectBar(false);await toggle();await expectBar(true);
  for(const action of ['undo','redo','remove-entry'])assert.ok(await act(action).isVisible());
  const controls=await book.locator('.rb-diary-quick-actions').evaluate(el=>[...el.querySelectorAll('button')].map(b=>({label:b.getAttribute('aria-label'),icon:!!b.querySelector('svg'),rect:b.getBoundingClientRect().toJSON(),text:b.textContent.trim()})));
  assert.deepEqual(controls.map(b=>b.label),['Undo','Redo','Add page','Delete entry']);
  assert.ok(controls.every(b=>b.icon&&!b.text&&b.rect.height>=44&&b.rect.width>=44&&Math.abs(b.rect.top-controls[0].rect.top)<1));
  const submenu=await book.locator('.rb-control-submenu>summary').evaluateAll(list=>list.map(b=>({icon:!!b.querySelector('svg'),top:b.getBoundingClientRect().top,right:b.getBoundingClientRect().right})));
  assert.ok(submenu.every(b=>b.icon&&Math.abs(b.top-submenu[0].top)<1&&b.right<=width+1),'compact submenu row');
  const groupGeometry=()=>book.locator('.rb-control-submenus').evaluate(el=>{const panel=el.getBoundingClientRect();return [...el.querySelectorAll(':scope > details > summary')].map(b=>{const r=b.getBoundingClientRect();return {x:r.left-panel.left,y:r.top-panel.top,w:r.width,h:r.height,colour:getComputedStyle(b).backgroundImage};});});
  const stable=await groupGeometry();assert.equal(new Set(stable.map(x=>x.colour)).size,5,'distinct metallic colours');
  for(const group of ['writing-format','handwriting','media','page-options','diary-navigation']){
   await disclose(group);await page.waitForFunction(()=>document.querySelectorAll('.rb-control-submenu[open]').length===1);
   const placed=await groupGeometry();
   assert.ok(placed.every((r,i)=>['x','y','w','h'].every(k=>Math.abs(r[k]-stable[i][k])<=1)),name+' '+group+' stays in place: '+JSON.stringify(placed));
   if(group==='writing-format'&&['desktop','small-phone'].includes(name))await page.screenshot({path:'/tmp/rb442-toolbar-'+name+'.png'});
  }
  await book.locator('.rb-control-submenu[open] > summary').click();
  assert.equal(await book.locator('.rb-control-submenu[open]').count(),0);

  if(name==='small-phone')await page.screenshot({path:'/tmp/rb439-diary-controls.png'});

  await book.locator('[data-book-page-picker]').click();assert.equal(await book.locator('[data-book-new-paper]').inputValue(),'cream');assert.equal(await book.locator('[data-book-new-rule]').inputValue(),'lined');
  await book.locator('[data-book-new-paper]').selectOption('cotton');await book.locator('[data-book-new-rule]').selectOption('squared');
  await go('add-page');await page.waitForFunction(()=>document.querySelector('.rb-personal-diary textarea[name=text]')?.value==='');assert.equal(await field.inputValue(),'');assert.equal(await book.locator('.rb-active-page.paper-cotton.rule-squared').count(),1);
  await book.locator('[data-book-page-picker]').click();assert.equal(await book.locator('[data-book-new-paper]').inputValue(),'cotton');assert.equal(await book.locator('[data-book-new-rule]').inputValue(),'squared');await book.locator('[data-book-page-cancel]').click();
  await go('add-page');await pageCount.filter({hasText:'Page 3 / 3'}).waitFor();assert.equal(await book.locator('.rb-active-page.paper-cotton.rule-squared').count(),1);
  await goConfirmed('remove-page');assert.equal(pageConfirmations,1);assert.equal(await pageCount.innerText(),'Page 3 / 3');allowPageRemoval=true;await goConfirmed('remove-page');await pageCount.filter({hasText:'Page 2 / 2'}).waitFor();assert.equal(pageConfirmations,2);
  await go('undo');await pageCount.filter({hasText:'Page 2 / 3'}).waitFor();await go('redo');await pageCount.filter({hasText:'Page 2 / 2'}).waitFor();
  await expectBar(true);await toggle();await expectBar(false);
  await selectField(field);assert.ok(await row.isVisible());const priorText=await field.inputValue();
  await tap(book.locator('.rb-page-date'));await row.waitFor({state:'hidden'});assert.equal(await field.inputValue(),priorText);
  await selectField(field);await row.waitFor();await tap(row.locator('[data-diary-hide-writing]'));await row.waitFor({state:'hidden'});
  await selectField(field);await row.waitFor();await page.keyboard.press('Escape');await row.waitFor({state:'hidden'});
  // Opening and closing the independent page toolbox must not interrupt
  // recording, conceal Stop or alter the selected target.
  await startSpeech(field,'First private thought');const trackCount=await page.evaluate(()=>window.localTracks.length);if(touch)await toggle();else{await header.focus();await page.keyboard.press('Space');}await expectBar(true);assert.ok(await dict.isVisible());
  assert.equal(await page.evaluate(()=>window.localTracks.at(-1).stopped),false);assert.equal(await row.locator('[data-diary-control-status]').innerText(),'Listening');
  await speech('First private thought continued');assert.match(await field.inputValue(),/continued/i);
  if(touch)await toggle();else await page.keyboard.press('Space');await expectBar(false);assert.equal(await page.evaluate(()=>window.localTracks.length),trackCount);assert.equal(await dict.getAttribute('aria-label'),'Stop dictation');await tap(book.locator('.rb-page-date'));assert.ok(await dict.isVisible());assert.equal(await page.evaluate(()=>window.localTracks.at(-1).stopped),false);await stopSpeech();
  await dictate(field,'Second private thought');assert.match(await field.inputValue(),/First private thought.*Second private thought/i);
  await dictate(title,'Temporary title');assert.match(await title.inputValue(),/Temporary title/i);assert.ok(!(await field.inputValue()).toLowerCase().includes('temporary title'));
  await title.fill('Private Christmas memory');await saved();
  await selectField(field);await (touch?toolbar.getByRole('button',{name:'Type',exact:true}).tap():toolbar.getByRole('button',{name:'Type',exact:true}).click());await field.fill('Strictly private writing 012345');assert.equal(await field.getAttribute('data-private-dictation'),'');
  await saved();
  // Type mode survives a collapse. The next keystroke must still reach the
  // same field, without popping the bar back open by itself.
  await field.evaluate(el=>el.setSelectionRange(el.value.length,el.value.length));await toggle();await expectBar(true);await toggle();await expectBar(false);assert.equal(await field.evaluate(el=>document.activeElement===el),true);await page.keyboard.insertText(' X');assert.equal(await field.inputValue(),'Strictly private writing 012345 X');await expectBar(false);
  await toggle();await field.fill('Strictly private writing 012345');await saved();
  await go('undo');await page.waitForFunction(()=>document.querySelector('[data-book-writing] textarea')?.value.toLowerCase().includes('first private thought'));await go('redo');await page.waitForFunction(()=>document.querySelector('[data-book-writing] textarea')?.value==='Strictly private writing 012345');await saved();
  await disclose('media');await book.locator('input[data-book-attach]').first().setInputFiles({name:'private-memory.txt',mimeType:'text/plain',buffer:Buffer.from('Secret attachment bytes 998877')});
  await book.getByRole('button',{name:'private-memory.txt',exact:true}).waitFor();assert.equal(await book.locator('.rb-active-page [data-book-remove-media]').count(),0);assert.equal(await book.locator('.rb-diary-controlbar [data-book-remove-media]').count(),1);
  await disclose('media');const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j+QAAAABJRU5ErkJggg==','base64');await book.locator('input[data-book-attach]').first().setInputFiles({name:'private-photo.png',mimeType:'image/png',buffer:png});await book.locator('.rb-active-page [data-book-media]:not([hidden])').waitFor();
  assert.equal(await book.locator('.rb-active-page [data-book-media-setting]').count(),0);assert.equal(await book.locator('.rb-diary-controlbar [data-book-media-setting]').count(),3);
  // Test actual private handwriting input and save, not a fake DOM state.
  if(await bar.evaluate(e=>e.open))await toggle();await expectBar(false);await selectField(field);await tap(toolbar.getByRole('button',{name:'Pen',exact:true}));const canvas=book.locator('[data-book-ink]');await canvas.waitFor();assert.ok(await book.locator('[data-book-writing-surface]').evaluate(el=>el.classList.contains('rb-pen-active')));await expectBar(false);await toggle();await expectBar(true);await toggle();await expectBar(false);assert.ok(await canvas.isVisible());assert.ok(await book.locator('[data-book-writing-surface]').evaluate(el=>el.classList.contains('rb-pen-active')));await canvas.scrollIntoViewIfNeeded();
  const box=await canvas.boundingBox();await page.mouse.move(box.x+box.width*.2,box.y+box.height*.3);await page.mouse.down();await page.mouse.move(box.x+box.width*.7,box.y+box.height*.65,{steps:8});await page.mouse.up();
  await page.waitForTimeout(400);
  await toggle();await expectBar(true);await act('undo').click();await act('redo').click();await page.waitForTimeout(400);
  // Encrypted local store contains no plaintext; decrypt explicitly in this isolated test to verify.
  const verified=await page.evaluate(async pass=>{
   const m=await import('./diary-vault.js?v=0.4.411'),s=m.createVaultStorage('unbound-days-v1'),cfg=await s.get('config'),k=await m.openProtection(cfg,await s.get('local-protection')),rows=await s.list(),entries=[];
   for(const row of rows.filter(r=>r.id.startsWith('record:')&&r.id!=='record:preferences'))entries.push(await m.decryptRecord(k,cfg.id,row.id.slice(7),row.value.envelope));
   const e=entries.find(e=>e.title==='Private Christmas memory'),p=e.pages[1];const encrypted=await s.get('media:'+p.media[0].id),plain=await m.decryptMedia(k,cfg.id,p.media[0].id,encrypted,'text/plain');const ink=await s.get('media:'+p.ink.id),strokes=JSON.parse(await (await m.decryptMedia(k,cfg.id,p.ink.id,ink,'application/json')).text());
   return {text:p.text,media:await plain.text(),raw:JSON.stringify(rows.filter(r=>r.id.startsWith('record:'))),cipherText:await encrypted.text(),strokes:strokes.length,legacy:JSON.parse(localStorage.getItem('unbound-days-v1')).entries['note:diary:2026-12-24']};
  },pass);
  assert.equal(verified.text,'Strictly private writing 012345');assert.equal(verified.media,'Secret attachment bytes 998877');assert.ok(!verified.raw.includes('Strictly private writing'));assert.ok(!verified.cipherText.includes('Secret attachment bytes'));assert.ok(verified.strokes>0);assert.match(verified.legacy,/Previously saved diary/);
  await go('new');await page.waitForFunction(()=>document.querySelector('.rb-personal-diary textarea[name=text]')?.value==='');assert.ok(await field.getAttribute('placeholder'),'inspiration is a placeholder, not permanent text');assert.equal(await book.locator('.rb-first-prompt').count(),0);await field.fill('Another entry on Christmas Day');assert.equal(await field.getAttribute('placeholder'),null);assert.equal(await title.getAttribute('placeholder'),null);await saved();
  await goConfirmed('remove-entry');assert.equal(confirmations,1);assert.equal(await field.inputValue(),'Another entry on Christmas Day');
  allowRemoval=true;await goConfirmed('remove-entry');await book.locator('.rb-memory-sheet').waitFor();assert.equal(confirmations,2);assert.equal(await book.locator('[data-book-entry]').count(),1);await act('trash').click();await book.locator('[data-book-restore-entry]').click();await field.waitFor();assert.equal(await field.inputValue(),'Another entry on Christmas Day');
  await disclose('navigation');await disclose('diary-navigation');
  const more=book.locator('[data-book-disclosure=diary-navigation]'),moreRow=more.locator('.rb-more-icon-row');
  assert.equal(await moreRow.locator('button').count(),7);assert.equal(await more.locator('[data-book=cover],[data-book=settings],[data-book=help],[data-book=print]').count(),0);
  assert.ok(await moreRow.evaluate(el=>{const r=el.getBoundingClientRect(),buttons=[...el.querySelectorAll('button')].map(b=>b.getBoundingClientRect());return buttons.every(b=>b.left>=r.left-1&&b.right<=r.right+1&&Math.abs(b.top-buttons[0].top)<2);}));
  assert.equal(await page.locator('[data-planner-root]:visible').count(),0);
  const exportPromise=page.waitForEvent('download');await go('export-entry');const entryExport=await exportPromise;assert.match(entryExport.suggestedFilename(),/^Ringbound-entry/);
  await go('timeline');await book.locator('.rb-memory-sheet').waitFor();assert.ok(await book.locator('[data-book-print-entry]').count());assert.ok(await act('cover').isVisible());
assert.equal(await book.locator('[data-book-entry]').count(),2);
  await book.locator('[data-book-entry]').filter({hasText:'Private Christmas memory'}).click();await field.waitFor();await go('next');await page.waitForFunction(()=>document.querySelector('.rb-personal-diary textarea[name=text]')?.value==='Strictly private writing 012345');assert.equal(await field.inputValue(),'Strictly private writing 012345');
  assert.ok(await book.evaluate(el=>el.scrollWidth<=el.clientWidth+3),'diary fits viewport');
  if(name==='ipad-portrait'||name==='small-phone')await page.screenshot({path:'/tmp/rb408-diary-'+name+'.png',fullPage:true});
  await go('settings');await disclose('settings-paper');await book.locator('[name=paper]').selectOption('parchment');await disclose('settings-covers');await book.locator('[name=ribbon]').selectOption('sage');await book.locator('[data-book-lettering-status][data-state=saved]').waitFor();
  await go('cover');await book.locator('.rb-book-cover').waitFor();assert.ok(await book.locator('.rb-book-cover').isVisible());if(name==='ipad-portrait'||name==='small-phone')await page.screenshot({path:'/tmp/rb408-cover-'+name+'.png',fullPage:true});
  await go('settings');await book.getByText('Privacy, backup & recovery',{exact:true}).click();const downloadPromise=page.waitForEvent('download');await go('backup');const downloaded=await downloadPromise,archivePath=await downloaded.path(),archive=JSON.parse(await readFile(archivePath,'utf8'));
  assert.equal(archive.format,'ringbound-diary-encrypted');assert.ok(Object.keys(archive.media).length>=2);assert.ok(!JSON.stringify(archive).includes('Strictly private writing'));assert.equal(archive.missing.length,0);
  // Enable PIN from the same encrypted diary; data never moves.
  await go('settings');await book.getByText(/Diary protection · No additional lock/).click();
  let security=book.locator('[data-book-protection]');await security.locator('[name=mode]').selectOption('pin');await security.locator('[name=newCredential]').fill('123456');await security.locator('[name=confirmCredential]').fill('123456');await security.getByRole('button',{name:'Save protection'}).click();
  await book.getByText(/Diary protection · PIN protection/).waitFor();await go('cover');await book.locator('[data-book-unlock]').waitFor();assert.equal(await field.count(),0);
  await book.locator('[name=credential]').fill('654321');await book.getByRole('button',{name:'Unlock diary',exact:true}).click();await book.getByText(/Incorrect PIN/).waitFor();
  await book.locator('[name=credential]').fill('123456');await book.getByRole('button',{name:'Unlock diary',exact:true}).click();await book.locator('.rb-book-nav-compact').waitFor();
  // Change to password, then disable. All original records stay readable.
  await go('cover');await book.locator('[name=credential]').fill('123456');await book.getByRole('button',{name:'Unlock to personalise'}).click();await book.getByText(/Diary protection · PIN protection/).click();
  security=book.locator('[data-book-protection]');await security.locator('[name=currentCredential]').fill('123456');await security.locator('[name=mode]').selectOption('password');await security.locator('[name=newCredential]').fill(pass);await security.locator('[name=confirmCredential]').fill(pass);await security.locator('[name=lockMinutes]').selectOption('1');await security.getByRole('button',{name:'Save protection'}).click();
  await book.getByText(/Diary protection · Password protection/).waitFor();if(name==='desktop')await page.clock.fastForward(61000);else{await book.getByText(/Diary protection · Password protection/).click();await go('lock');}await book.locator('[data-book-unlock]').waitFor();await book.locator('[name=credential]').fill(pass);await book.getByRole('button',{name:'Unlock to personalise'}).click();await book.getByText(/Diary protection · Password protection/).click();
  security=book.locator('[data-book-protection]');await security.locator('[name=currentCredential]').fill(pass);await security.locator('[name=mode]').selectOption('none');await security.getByRole('button',{name:'Save protection'}).click();
  await book.getByText(/Diary protection · No additional lock/).waitFor();assert.equal(await act('lock').count(),0);
  await go('latest');await field.waitFor();await go('calendar');await note.waitFor();const marker=note.locator('[data-action=open-diary-date]');await marker.waitFor();await marker.click();await field.waitFor();
  // Closing and reopening without a password, including browser reload.
  await page.reload();await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('diary');await page.locator('[data-library-open=diary]').click();await book.locator('.rb-book-cover').waitFor();await book.locator('.rb-book-cover').click();await field.waitFor();assert.equal(await book.locator('[data-book-unlock]').count(),0);
  // Restore actual backup into a fresh browser profile (desktop only).
  if(name==='desktop'){
   const folder=await mkdtemp(join(tmpdir(),'rbdiary-test-')),restoredArchive=join(folder,'backup.rbdiary');await copyFile(archivePath,restoredArchive);await browser.close();
   const restoreBrowser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_EXECUTABLE_PATH?['--no-zygote','--single-process']:[])]});
   try{const restore=await restoreBrowser.newPage(opts);await restore.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());await restore.clock.setFixedTime(new Date('2026-12-25T12:00:00Z'));await restore.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
   await restore.goto(base);await restore.locator('[data-action=open]').first().click();await restore.locator('.section-tabs [data-section=goals]').click();await restore.locator('#planner-search').fill('diary');await restore.locator('[data-library-open=diary]').click();
   const b=restore.locator('.rb-personal-diary');await b.locator('[data-book-restore]').setInputFiles(restoredArchive);await b.locator('[data-book-restore-unlock] [name=credential]').fill(recovery);await b.getByRole('button',{name:'Restore without replacing existing entries'}).click();await b.locator('[data-book-entry]').first().waitFor();assert.equal(await b.locator('[data-book-entry]').count(),2);await restore.close();}finally{await restoreBrowser.close();await rm(folder,{recursive:true,force:true});}
  }
  assert.deepEqual(errors,[]);console.log(name+': encrypted diary, independent calendar copy, two dated entries, pages, handwriting, attachments, lock, backup'+(name==='desktop'?', actual restore':'')+' passed');
 }finally{await browser.close();}
}

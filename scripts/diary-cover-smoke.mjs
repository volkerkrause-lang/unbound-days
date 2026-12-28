import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {heritageDiaryCovers,originalDiaryCovers} from '../diary-covers.js';
import {createUnprotectedVault,encryptRecord,vaultConfigKey,vaultRecordKey} from '../diary-vault.js';
import {newDiaryEntry,diaryPrefs} from '../diary-book.js';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const day='2026-12-26',scope='unbound-days-v1';
const opts=[['desktop',1440,1000,false],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['small-phone',320,720,true],['phone-landscape',844,390,true]];
async function launch(){return chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_EXECUTABLE_PATH?['--no-zygote','--single-process']:[])]});}
async function openDiary(page){await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('diary');await page.locator('[data-library-open=diary]').click();return page.locator('.rb-personal-diary');}
async function globalsSettings(book){
 if(await book.locator('[data-book-prefs]').count())return;
 const menu=book.locator('.rb-book-menu');if(await menu.count()&&!await menu.locator('summary').first().isVisible())throw Error('Menu is not visible');
 if(await menu.count()&&!(await menu.evaluate(el=>el.open)))await menu.locator('summary').first().click();
 if(await book.locator('.rb-writing-menu').count())await disclose(book,'diary-navigation');await book.locator('[data-book=settings]').click();await book.locator('[data-book-prefs]').waitFor();
}
async function disclose(book,id){const d=book.locator('details[data-book-disclosure="'+id+'"]');if(!await d.evaluate(el=>el.open))await d.locator('summary').first().click();}
async function toCover(book){if(await book.locator('[data-book=back-to-diary]').count()){await book.locator('[data-book=back-to-diary]').click();await book.locator('[data-book-prefs]').waitFor({state:'detached'});}if(await book.locator('[data-book=cover]').count()){if(await book.locator('.rb-writing-menu').count()){await disclose(book,'navigation');await disclose(book,'diary-navigation');}await book.locator('[data-book=cover]').click();}}
async function saved(book){await book.locator('[data-book-lettering-status][data-state=saved]').waitFor();}
for(const [name,width,height,touch] of opts){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await launch();
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:name==='desktop'?'no-preference':'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
  await page.clock.setFixedTime(new Date(day+'T12:00:00Z'));
  const book=await openDiary(page),cover=book.locator('[data-book=open]');await cover.waitFor();assert.equal(await book.locator('[data-book-unlock]').count(),0,'fresh diary does not require setup');
  assert.equal(await cover.locator('.rb-book-open').count(),0,'no obstructing open button');
  assert.equal(await cover.locator('.rb-cover-surface.theme-pepys').count(),1);
  await page.waitForFunction(()=>{const b=document.querySelector('.rb-book-cover'),r=b?.querySelector('.rb-book-cover-ribbon');if(!b||!r)return false;const x=b.getBoundingClientRect(),y=r.getBoundingClientRect();return x.width>0&&getComputedStyle(r).position==='absolute'&&(y.left-x.left)/x.width<.2;});
  const ribbon=await cover.locator('.rb-book-cover-ribbon').evaluate(el=>({left:el.getBoundingClientRect().left,book:el.parentElement.getBoundingClientRect().left,w:el.parentElement.getBoundingClientRect().width}));
  assert.ok((ribbon.left-ribbon.book)/ribbon.w<.2,'ribbon is near the spine');
  if(name==='small-phone'){await globalsSettings(book);await book.locator('[data-book-cover-preview]').waitFor();assert.equal(await book.locator('textarea[name=text]').count(),0);await book.locator('[data-book=back-to-diary]').click();await cover.waitFor();assert.equal(await book.locator('[data-book-unlock]').count(),0);}
  await cover.click();
  if(name==='desktop'){await cover.locator('[aria-busy=true]').count();await page.waitForFunction(()=>document.querySelector('.rb-book-cover')?.getAttribute('aria-busy')==='true');const anim=await cover.locator('.rb-cover-surface').evaluate(el=>el.getAnimations()[0]?.effect.getTiming().duration);assert.ok(anim>=2000,'cover opens slowly');}
  const field=book.locator('textarea[name=text]');await field.waitFor();assert.equal(await book.locator('[data-book-unlock]').count(),0);assert.equal(await book.locator('details[data-book-disclosure=media]').evaluate(e=>e.open),false);assert.equal(await book.locator('details[data-book-disclosure=page-options]').evaluate(e=>e.open),false);assert.ok(await field.evaluate(e=>e.getBoundingClientRect().height>=200));assert.equal(await book.locator('.rb-facing-page,.rb-book-ribbon,.rb-page-number').count(),0);assert.equal(await book.locator('.rb-writing-menu').evaluate(e=>e.open),false);assert.equal(await book.locator('.rb-active-page article,.rb-active-page img').count(),0);assert.equal(await book.locator('[name=mood],[name=tags],[name=favourite]').count(),0);await field.fill('A private memory in my own writing.');await disclose(book,'navigation');await disclose(book,'writing-format');await book.locator('[data-book-writing-pref][name=font]').selectOption('patrick');await book.locator('.rb-active-page.font-patrick').waitFor();await book.locator('[data-book-page-format=paper]').selectOption('rose');await book.locator('.rb-active-page.paper-rose').waitFor();assert.equal(await field.inputValue(),'A private memory in my own writing.');await book.locator('details[data-book-disclosure=navigation]>summary').click();
  await page.screenshot({path:'/tmp/rb413-single-'+name+'.png',fullPage:true});await book.locator('[data-diary-status]').filter({hasText:/Saved (privately|on this device)/}).waitFor();
  await globalsSettings(book);const settings=book.locator('form[data-book-prefs]');await settings.waitFor();
  assert.equal(await settings.locator('.rb-heritage-grid .rb-heritage-choice').count(),5);
  assert.equal(await settings.locator('[data-book-cover-preview] .theme-pepys').count(),1);
  assert.equal(await settings.locator('button:has-text("Save personalisation")').count(),0);
  assert.equal(await settings.locator('details[data-book-disclosure=settings-lettering]').evaluate(e=>e.open),false);
  assert.equal(await settings.locator('.rb-cover-choice').count(),5);assert.ok(originalDiaryCovers.length>0,'original notebook assets not removed');
  for(const c of heritageDiaryCovers){const tile=settings.locator('.rb-heritage-choice').filter({has:page.getByText(c.name,{exact:true})});assert.equal(await tile.count(),1);await tile.locator('.rb-book-cover-art').evaluate(el=>el.decode());assert.ok(await tile.locator('.rb-heritage-ornament').count());}
  if(['desktop','ipad-portrait','small-phone'].includes(name)){await settings.locator('.rb-heritage-fieldset').screenshot({path:'/tmp/rb412-gallery-'+name+'.png'});await settings.locator('[data-book-cover-preview]').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/rb412-personalisation-'+name+'.png'});}
  // Tap the artwork itself, rather than the distant Save personalisation button.
  await disclose(book,'settings-covers');const garden=settings.locator('.rb-heritage-choice').filter({has:page.getByText('The Garden Journal',{exact:true})});
  if(touch)await garden.tap();else await garden.click();
  await settings.getByText('The Garden Journal saved on this device.',{exact:true}).waitFor();assert.equal(await settings.locator('[data-book-cover-preview] .theme-potter').count(),1);await saved(book);
  await toCover(book);await cover.waitFor();assert.equal(await cover.locator('.theme-potter').count(),1,'immediate cover selection without form submit');
  await globalsSettings(book);await settings.waitFor();
  assert.equal(await settings.locator('[name=cover][value="1004"]').isChecked(),true);
  await disclose(book,'settings-lettering');await settings.locator('[name=title]').fill('A life in pages');
  await settings.locator('[name=coverName]').fill('My own inscription');
  await settings.locator('[name=coverInk]').selectOption('gold');
  await settings.locator('[name=coverFont]').selectOption('hand');assert.equal(await settings.locator('[data-book-cover-preview] .theme-potter.ink-gold.lettering-hand').count(),1);assert.equal(await settings.locator('[data-book-cover-preview] .rb-book-lettering').innerText(),'A life in pages');
  await saved(book);
  await toCover(book);await cover.waitFor();
  assert.equal(await cover.locator('.rb-book-lettering').innerText(),'A life in pages');
  assert.equal(await cover.locator('small').innerText(),'My own inscription');
  assert.equal(await cover.locator('.theme-potter.ink-gold.lettering-hand').count(),1);
  await globalsSettings(book);await settings.waitFor();
  assert.equal(await settings.locator('[name=coverName]').inputValue(),'My own inscription');
  await disclose(book,'settings-writing');await settings.locator('[name=font]').selectOption('kalam');await settings.locator('[name=penInk]').selectOption('#1c4363');await settings.locator('[name=penSize]').fill('5');
  assert.match(await settings.locator('[data-book-font-preview]').getAttribute('class'),/font-kalam/);
  await settings.locator('[data-book-font-preview]').evaluate(el=>document.fonts.load('24px "Ringbound Kalam"'));
  await disclose(book,'settings-paper');await settings.locator('[name=paper]').selectOption('sage');await settings.locator('[name=rule]').selectOption('dotted');assert.match(await settings.locator('[data-book-font-preview]').getAttribute('class'),/paper-sage rule-dotted/);await saved(book);await toCover(book);await cover.waitFor();assert.equal(await cover.locator('.theme-potter').count(),1);
  assert.ok(await cover.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1;}));
  if(['desktop','ipad-portrait','small-phone'].includes(name))await page.screenshot({path:'/tmp/rb408-cover-'+name+'.png',fullPage:true});
  await cover.click();await field.waitFor();assert.equal(await field.inputValue(),'A private memory in my own writing.');assert.match(await field.evaluate(el=>getComputedStyle(el).fontFamily),/Ringbound Kalam/);assert.equal(await book.locator('[data-book-ink-colour]').inputValue(),'#1c4363');assert.equal(await book.locator('[data-book-ink-size]').inputValue(),'5');
  await globalsSettings(book);await disclose(book,'settings-lettering');await settings.locator('[name=coverName]').fill('Rapid edit');await settings.locator('[name=coverName]').fill('My own inscription');await book.locator('[data-book=back-to-diary]').click();await field.waitFor();assert.equal(await field.inputValue(),'A private memory in my own writing.','Back returns to the same page without submitting');
  assert.equal(await book.locator('details[data-book-disclosure=page-options]').evaluate(e=>e.open),false);

  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('diary');await page.locator('[data-library-open=diary]').click();await cover.waitFor();await cover.locator('.theme-potter.ink-gold.lettering-hand').waitFor();assert.equal(await cover.locator('.rb-book-lettering').innerText(),'A life in pages');assert.equal(await cover.locator('small').innerText(),'My own inscription');await cover.click();await field.waitFor();assert.equal(await field.inputValue(),'A private memory in my own writing.');assert.equal(await book.locator('[data-book-unlock]').count(),0);
  if(name==='small-phone'){
   // A saved personal photo should not mask a newly selected design, but it
   // must remain available to switch back to without uploading again.
   await globalsSettings(book);
   const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j+QAAAABJRU5ErkJggg==','base64');
   await disclose(book,'settings-covers');await book.locator('input[data-book-cover-upload]').setInputFiles({name:'personal-cover.png',mimeType:'image/png',buffer:png});
   await book.getByRole('button',{name:'Use a designed cover instead'}).waitFor();
   await toCover(book);await cover.locator('[data-book-cover-photo]:not([hidden])').waitFor();
   await globalsSettings(book);
   await disclose(book,'settings-covers');const royal=book.locator('.rb-heritage-choice').filter({has:page.getByText('The Royal Journal',{exact:true})});
   await royal.tap();await toCover(book);await cover.locator('.theme-victoria').waitFor();assert.equal(await cover.locator('[data-book-cover-photo]').count(),0);
   await globalsSettings(book);await disclose(book,'settings-covers');await book.getByRole('button',{name:'Use my saved cover photo'}).tap();
   await toCover(book);await cover.locator('[data-book-cover-photo]:not([hidden])').waitFor();
   await globalsSettings(book);await disclose(book,'settings-covers');await book.getByRole('button',{name:'Use a designed cover instead'}).tap();
   await toCover(book);await cover.locator('.theme-victoria').waitFor();assert.equal(await cover.locator('[data-book-cover-photo]').count(),0);
   console.log('small-phone: uploaded photo retained and switched to/from an instantly saved design');
  }
  assert.deepEqual(errors,[]);console.log(name+': open without lock, five original covers, spine ribbon, font choice and reload passed');
 }finally{await browser.close();}
}
// A real encrypted diary originating elsewhere cannot be opened by a new
// browser without its key. Link it once, then verify no daily lock on iPad.
if(!process.env.UNBOUND_TEST_LAYOUT||process.env.UNBOUND_TEST_LAYOUT==='ipad-portrait'){
 const made=await createUnprotectedVault(),e=newDiaryEntry(day,diaryPrefs(),'existing-diary-entry');e.pages[0].text='Existing encrypted memory';
 const envelope=await encryptRecord(made.key,made.config.id,e.id,e);
 const browser=await launch();try{
 const page=await browser.newPage({viewport:{width:834,height:1194},hasTouch:true,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());await page.addInitScript(({config,record,scope,configKey,recordKey})=>{localStorage.setItem(scope+'-backup-onboarding','deferred');if(!localStorage.getItem(scope))localStorage.setItem(scope,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{[configKey]:JSON.stringify(config),[recordKey]:JSON.stringify(record)},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));},{config:made.config,record:envelope,scope,configKey:vaultConfigKey,recordKey:vaultRecordKey(e.id)});
 const book=await openDiary(page);await book.getByText('Open an existing encrypted diary instead',{exact:true}).click();await book.getByText('Link existing diary once',{exact:true}).waitFor();assert.equal(await book.locator('textarea[name=text]').count(),0);
 await book.locator('[data-book-unlock] [name=credential]').fill(made.recoveryCode);await book.getByRole('button',{name:'Link this device',exact:true}).click();await book.locator('textarea[name=text]').waitFor();assert.equal(await book.locator('textarea[name=text]').inputValue(),'Existing encrypted memory');
 await page.reload();await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('diary');await page.locator('[data-library-open=diary]').click();await book.locator('.rb-book-cover').waitFor();await book.locator('.rb-book-cover').click();await book.locator('textarea[name=text]').waitFor();assert.equal(await book.locator('textarea[name=text]').inputValue(),'Existing encrypted memory');assert.equal(await book.locator('[data-book-unlock]').count(),0);
 console.log('iPad existing vault: one-time link preserves data, next opening needs no recovery or lock');
 }finally{await browser.close();}
}

// Regression for the actual reported iPad: a copied encrypted notebook has
// an existing vault and entry but no device key. Start a fresh encrypted
// diary only on explicit confirmation; the old ciphertext is preserved.
if(!process.env.UNBOUND_TEST_LAYOUT||process.env.UNBOUND_TEST_LAYOUT==='ipad-portrait'){
 const made=await createUnprotectedVault(),e=newDiaryEntry(day,diaryPrefs(),'old-diary-entry');e.pages[0].text='Old private memory';
 const envelope=await encryptRecord(made.key,made.config.id,e.id,e);
 const browser=await launch();try{
 const page=await browser.newPage({viewport:{width:834,height:1194},hasTouch:true,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());await page.addInitScript(({config,record,scope,configKey,recordKey})=>{localStorage.setItem(scope+'-backup-onboarding','deferred');if(!localStorage.getItem(scope))localStorage.setItem(scope,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{[configKey]:JSON.stringify(config),[recordKey]:JSON.stringify(record)},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));},{config:made.config,record:envelope,scope,configKey:vaultConfigKey,recordKey:vaultRecordKey(e.id)});
 const book=await openDiary(page),restart=book.locator('[data-book=restart-unlinked]');await restart.waitFor();
 assert.equal(await book.locator('[data-book-unlock]').isVisible(),false,'no forced recovery form');
 page.once('dialog',d=>d.dismiss());await restart.click();assert.equal(await book.locator('textarea[name=text]').count(),0,'cancel does not reset');
 page.once('dialog',d=>d.accept());await restart.click();const field=book.locator('textarea[name=text]');await field.waitFor();assert.equal(await field.inputValue(),'');
 await field.fill('New iPad diary entry');await book.locator('[data-diary-status]').filter({hasText:/Saved (privately|on this device)/}).waitFor();
 await page.waitForFunction(({id,scope,key})=>{try{return JSON.parse(JSON.parse(localStorage.getItem(scope)).entries[key]).id!==id;}catch{return false;}},{id:made.config.id,scope,key:vaultConfigKey},{timeout:15000});
 const result=await page.evaluate(async({id,scope,recordKey,configKey})=>{
 const m=await import('./diary-vault.js'),s=m.createVaultStorage(scope),c=await s.get('config'),p=await s.get('local-protection'),k=await m.openProtection(c,p),a=await s.get('retired-setup:'+id),rows=await s.list();
 const entry=rows.find(r=>r.id.startsWith('record:')&&r.id!=='record:preferences'&&r.value?.envelope?.vault===c.id);
 const state=JSON.parse(localStorage.getItem(scope));
 return {fresh:c.id!==id,mode:p.mode,text:(await m.decryptRecord(k,c.id,entry.id.slice(7),entry.value.envelope)).pages[0].text,old:a.remoteRecords[recordKey],mirror:state.entries[recordKey],archive:state.entries[m.retiredVaultKey(id,'record:old-diary-entry')],current:state.entries[configKey],rows:JSON.stringify(rows.filter(r=>r.id.startsWith('record:')))};
 },{id:made.config.id,scope,recordKey:vaultRecordKey(e.id),configKey:vaultConfigKey});
 assert.equal(result.fresh,true);assert.equal(result.mode,'none');assert.equal(result.text,'New iPad diary entry');assert.deepEqual(JSON.parse(result.old),envelope);
 assert.ok(!result.rows.includes('New iPad diary entry'));
 assert.deepEqual(JSON.parse(result.archive),envelope);assert.equal(JSON.parse(result.mirror).retired,true);
 await page.reload();await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('diary');await page.locator('[data-library-open=diary]').click();await book.locator('.rb-book-cover').waitFor();await book.locator('.rb-book-cover').click();await field.waitFor();assert.equal(await field.inputValue(),'New iPad diary entry');assert.equal(await book.locator('[data-book-unlock]').count(),0);
 console.log('iPad explicit fresh start: preserved earlier ciphertext, no recovery, new encrypted entry and reload passed');
 }finally{await browser.close();}
}

// Fresh edition regression: a real older vault descriptor, old encrypted
// entry, legacy calendar diary and previous device-local storage must not
// open another diary or demand a code. They remain untouched for rollback.
if(!process.env.UNBOUND_TEST_LAYOUT||process.env.UNBOUND_TEST_LAYOUT==='ipad-portrait'){
 const made=await createUnprotectedVault(),e=newDiaryEntry(day,diaryPrefs(),'older-generation');e.pages[0].text='Earlier test journal';
 const envelope=await encryptRecord(made.key,made.config.id,e.id,e),browser=await launch();
 try{
 const page=await browser.newPage({viewport:{width:834,height:1194},hasTouch:true,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 await page.addInitScript(({scope,config,record})=>{localStorage.setItem(scope+'-backup-onboarding','deferred');if(!localStorage.getItem(scope))localStorage.setItem(scope,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'note:diary:vault:config':JSON.stringify(config),'note:diary:vault:record:older-generation':JSON.stringify(record),'note:diary:2026-12-25':'{"text":"Old legacy entry"}'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));},{scope,config:made.config,record:envelope});
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.evaluate(async({scope,config,record})=>new Promise((resolve,reject)=>{const req=indexedDB.open('ringbound-diary-encrypted-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('objects');req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('objects','readwrite'),store=tx.objectStore('objects');store.put(config,JSON.stringify([scope,'config']));store.put({envelope:record,pending:false},JSON.stringify([scope,'record:older-generation']));tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};}),{scope,config:made.config,record:envelope});
 await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('diary');await page.locator('[data-library-open=diary]').click();
 const book=page.locator('.rb-personal-diary');await book.locator('.rb-book-cover').waitFor();
 assert.equal(await book.getByText('Previous diary',{exact:true}).count(),0);assert.equal(await book.locator('[data-book-unlock]').count(),0);
 await book.locator('.rb-book-cover').tap();const field=book.locator('textarea[name=text]');await field.waitFor();assert.equal(await field.inputValue(),'');
 await field.fill('First fresh diary entry');await book.locator('[data-diary-status]').filter({hasText:/Saved (privately|on this device)/}).waitFor();
 await globalsSettings(book);assert.equal(await book.getByText('Previous diary',{exact:true}).count(),0);
 await book.getByText('Diary protection · No additional lock',{exact:true}).waitFor();
 const preserved=await page.evaluate(({scope})=>JSON.parse(localStorage.getItem(scope)).entries['note:diary:vault:record:older-generation'],{scope});
 assert.deepEqual(JSON.parse(preserved),envelope);
 console.log('iPad fresh edition: prior diary generations hidden, encrypted older records retained, no PIN/recovery, fresh writing and settings passed');
 }finally{await browser.close();}
}

// The animation itself is exercised at real viewport geometries, even on
// touch devices. The long-running personalisation tests above use reduced
// motion on touch for speed; the actual closing/opening still respects it.
for(const [name,width,height,touch] of opts){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await launch();try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'no-preference',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
  const book=await openDiary(page),cover=book.locator('[data-book=open]');await cover.waitFor();
  await cover.click();
  const scene=book.locator('[data-book-opening-phase=spread]');
  await scene.waitFor({state:'attached'});
  const geometry=await scene.evaluate(el=>{
   const l=el.querySelector('.rb-opening-left').getBoundingClientRect(),r=el.querySelector('.rb-opening-right').getBoundingClientRect(),s=el.getBoundingClientRect();
   return {left:l.left,leftRight:l.right,right:r.left,rightRight:r.right,lw:l.width,rw:r.width,sceneLeft:s.left,sceneRight:s.right,scroll:document.documentElement.scrollWidth,screen:innerWidth};
  });
  assert.ok(geometry.lw>50&&geometry.rw>50,'two real page surfaces');
  assert.ok(geometry.leftRight<=geometry.right+12&&geometry.left<geometry.right,'left page precedes right page: '+JSON.stringify(geometry));
  assert.ok(geometry.left>=geometry.sceneLeft-2&&geometry.rightRight<=geometry.sceneRight+2,'entire spread fits the available width: '+JSON.stringify(geometry));
  assert.ok(geometry.scroll<=geometry.screen+2,'no horizontal scroll in spread');
  if(['desktop','small-phone','ipad-portrait'].includes(name)){
   // Freeze only the brief hold while capturing a screenshot, not the opening.
   const paused=await scene.evaluate(el=>{const a=el.querySelector('.rb-book-cover').getAnimations().find(a=>a.playState==='running');if(!a)return false;a.pause();return true;});
   try{if(paused)await page.screenshot({path:'/tmp/rb421-spread-'+name+'.png'});}finally{if(paused)await scene.evaluate(el=>el.querySelector('.rb-book-cover').getAnimations().find(a=>a.playState==='paused')?.play());}
  }
  await page.waitForFunction(previous=>{
   const left=document.querySelector('[data-book-opening-phase=zoom] .rb-opening-left');
   return left&&left.getBoundingClientRect().width>previous*1.27;
  },geometry.rw);
  const zoom=await page.locator('[data-book-opening-phase=zoom]').evaluate(el=>{
   const a=el.querySelector('.rb-book-cover').getAnimations().find(a=>a.playState==='running');
   if(!a)return null;
   a.pause(); a.currentTime=a.effect.getTiming().duration*.98;
   const l=el.querySelector('.rb-opening-left').getBoundingClientRect(),r=el.querySelector('.rb-opening-right').getBoundingClientRect(),s=el.getBoundingClientRect();
   const center=(s.left+s.right)/2,result={left:Math.abs((l.left+l.right)/2-center),right:Math.abs((r.left+r.right)/2-center),width:l.width};
   a.play();return result;
  });
  assert.ok(zoom && zoom.left<zoom.right && zoom.left<zoom.width*.15,'camera targets left page: '+JSON.stringify(zoom));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'zoom is clipped to stage');
  if(['desktop','small-phone'].includes(name))await page.screenshot({path:'/tmp/rb421-zoom-'+name+'.png'});
  const field=book.locator('textarea[name=text]');await field.waitFor();
  assert.equal(await book.locator('.rb-opening-paper,.rb-opening-leaf,[data-book-opening-phase]').count(),0,'transition removes decorative leaves');
  assert.equal(await book.locator('.rb-active-page').count(),1,'one real writing page');
  await field.fill('Written after the zoom.');assert.equal(await field.inputValue(),'Written after the zoom.');
  assert.deepEqual(errors,[]);
  console.log(name+': full spread → left page zoom → single editable page');
 }finally{await browser.close();}
}

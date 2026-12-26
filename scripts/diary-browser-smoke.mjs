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
  const page=await browser.newPage(opts),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  if(name==='desktop')await page.clock.install({time:new Date('2026-12-25T12:00:00Z')});else await page.clock.setFixedTime(new Date('2026-12-25T12:00:00Z'));
  await page.addInitScript(f=>{const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(f));},fixture);
  const enter=async()=>{await page.locator('[data-action=open]').first().click();await page.locator('.bookmark-today').click();};
  const book=page.locator('.rb-personal-diary'),field=book.locator('textarea[name=text]'),act=x=>book.locator('[data-book="'+x+'"]'),note=page.locator('.day-ink-section');
  const disclose=async id=>{const d=book.locator('details[data-book-disclosure="'+id+'"]');if(id!=='navigation'&&await d.locator('xpath=ancestor::details[@data-book-disclosure="navigation"]').count()){const nav=book.locator('details[data-book-disclosure=navigation]');if(!await nav.evaluate(e=>e.open))await nav.locator('summary').first().click();}if(!await d.evaluate(e=>e.open))await d.locator('summary').first().click();};
  const go=async x=>{if(x==='settings'&&await book.locator('[data-book-prefs]').count())return;if(x==='latest'&&await act('back-to-diary').count()){await act('back-to-diary').click();await book.locator('[data-book-prefs]').waitFor({state:'detached'});if(await book.locator('[data-book=open]').count()){await book.locator('[data-book=open]').click();await field.waitFor();}}if(x==='cover'&&await act('back-to-diary').count()){await act('back-to-diary').click();await book.locator('[data-book-prefs]').waitFor({state:'detached'});if(await book.locator('[data-book=open]').count())return;}if(await book.locator('.rb-writing-menu').count()){if(['latest','timeline','settings','lock','new','calendar'].includes(x))await disclose('diary-navigation');else if(x==='add-page')await disclose('navigation');}else if(['latest','timeline','settings','lock'].includes(x)&&await book.locator('.rb-book-menu').count())await disclose('navigation');await act(x).click();};
  const saved=async()=>{await book.locator('[data-diary-status]').filter({hasText:/Saved (privately|on this device)/}).waitFor();};

  await page.goto(base,{waitUntil:'domcontentloaded'});await enter();
  await note.getByText('Be present',{exact:true}).waitFor();await note.getByText('A lovely evening',{exact:true}).waitFor();
  await note.locator('[data-action=copy-day-to-diary]').click();
  // No password setup before writing: fresh copy opens an encrypted vault immediately.
  await book.getByRole('button',{name:'Copy selected sections'}).waitFor();assert.equal(await book.locator('[data-book-unlock]').count(),0);
  const recovery=await page.evaluate(async()=>{const m=await import('./diary-vault.js?v=0.4.411'),s=m.createVaultStorage('unbound-days-v1'),cfg=await s.get('config'),p=await s.get('local-protection'),k=await m.openProtection(cfg,p);return await m.revealLocalRecovery(k,cfg,await s.get('local-recovery'));});
  await book.getByRole('button',{name:'Copy selected sections'}).click();await field.waitFor();
  assert.equal(await book.locator('.rb-facing-page,.rb-book-ribbon,.rb-page-number').count(),0);assert.equal(await book.locator('[name=mood],[name=tags],[name=favourite]').count(),0);assert.equal(await book.locator('.rb-writing-menu').evaluate(e=>e.open),false);assert.match(await field.inputValue(),/Be present/);assert.match(await field.inputValue(),/A lovely evening/);assert.match(await field.inputValue(),/A walk in the park/);
  await book.locator('[name=title]').fill('Private Christmas memory');
  await saved();
  await go('add-page');await page.waitForFunction(()=>document.querySelector('.rb-personal-diary textarea[name=text]')?.value==='');assert.equal(await field.inputValue(),'');
  await field.fill('Strictly private writing 012345');assert.equal(await field.getAttribute('data-private-dictation'),'');
  await saved();
  await disclose('media');await book.locator('input[data-book-attach]').first().setInputFiles({name:'private-memory.txt',mimeType:'text/plain',buffer:Buffer.from('Secret attachment bytes 998877')});
  await book.getByRole('button',{name:'private-memory.txt',exact:true}).waitFor();
  // Test actual private handwriting input and save, not a fake DOM state.
  await disclose('handwriting');const canvas=book.locator('[data-book-ink]');await canvas.waitFor();await canvas.scrollIntoViewIfNeeded();
  const box=await canvas.boundingBox();await page.mouse.move(box.x+box.width*.2,box.y+box.height*.3);await page.mouse.down();await page.mouse.move(box.x+box.width*.7,box.y+box.height*.65,{steps:8});await page.mouse.up();
  await page.waitForTimeout(400);
  // Encrypted local store contains no plaintext; decrypt explicitly in this isolated test to verify.
  const verified=await page.evaluate(async pass=>{
   const m=await import('./diary-vault.js?v=0.4.411'),s=m.createVaultStorage('unbound-days-v1'),cfg=await s.get('config'),k=await m.openProtection(cfg,await s.get('local-protection')),rows=await s.list(),entries=[];
   for(const row of rows.filter(r=>r.id.startsWith('record:')&&r.id!=='record:preferences'))entries.push(await m.decryptRecord(k,cfg.id,row.id.slice(7),row.value.envelope));
   const e=entries.find(e=>e.title==='Private Christmas memory'),p=e.pages[1];const encrypted=await s.get('media:'+p.media[0].id),plain=await m.decryptMedia(k,cfg.id,p.media[0].id,encrypted,'text/plain');const ink=await s.get('media:'+p.ink.id),strokes=JSON.parse(await (await m.decryptMedia(k,cfg.id,p.ink.id,ink,'application/json')).text());
   return {text:p.text,media:await plain.text(),raw:JSON.stringify(rows.filter(r=>r.id.startsWith('record:'))),cipherText:await encrypted.text(),strokes:strokes.length,legacy:JSON.parse(localStorage.getItem('unbound-days-v1')).entries['note:diary:2026-12-24']};
  },pass);
  assert.equal(verified.text,'Strictly private writing 012345');assert.equal(verified.media,'Secret attachment bytes 998877');assert.ok(!verified.raw.includes('Strictly private writing'));assert.ok(!verified.cipherText.includes('Secret attachment bytes'));assert.ok(verified.strokes>0);assert.match(verified.legacy,/Previously saved diary/);
  await go('new');await page.waitForFunction(()=>document.querySelector('.rb-personal-diary textarea[name=text]')?.value==='');await field.fill('Another entry on Christmas Day');await saved();
  await go('timeline');await book.locator('.rb-memory-sheet').waitFor();assert.equal(await book.locator('[data-book-entry]').count(),2);
  await book.getByRole('button',{name:/Private Christmas memory/}).click();await field.waitFor();await go('next');await page.waitForFunction(()=>document.querySelector('.rb-personal-diary textarea[name=text]')?.value==='Strictly private writing 012345');assert.equal(await field.inputValue(),'Strictly private writing 012345');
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
  await go('settings');await book.getByText(/Diary protection · PIN protection/).click();
  security=book.locator('[data-book-protection]');await security.locator('[name=currentCredential]').fill('123456');await security.locator('[name=mode]').selectOption('password');await security.locator('[name=newCredential]').fill(pass);await security.locator('[name=confirmCredential]').fill(pass);await security.locator('[name=lockMinutes]').selectOption('1');await security.getByRole('button',{name:'Save protection'}).click();
  await book.getByText(/Diary protection · Password protection/).waitFor();if(name==='desktop')await page.clock.fastForward(61000);else{await book.getByText(/Diary protection · Password protection/).click();await go('lock');}await book.locator('[data-book-unlock]').waitFor();await book.locator('[name=credential]').fill(pass);await book.getByRole('button',{name:'Unlock diary',exact:true}).click();await book.locator('.rb-book-nav-compact').waitFor();
  await go('settings');await book.getByText(/Diary protection · Password protection/).click();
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

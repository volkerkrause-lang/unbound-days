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
for(const [name,width,height,touch] of opts){
 if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
 const browser=await launch();
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:name==='desktop'?'no-preference':'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
  await page.clock.setFixedTime(new Date(day+'T12:00:00Z'));
  const book=await openDiary(page),cover=book.locator('.rb-book-cover');await cover.waitFor();assert.equal(await book.locator('[data-book-unlock]').count(),0,'fresh diary does not require setup');
  assert.equal(await cover.locator('.rb-book-open').count(),0,'no obstructing open button');
  assert.equal(await cover.locator('.rb-cover-surface.theme-pepys').count(),1);
  const ribbon=await cover.locator('.rb-book-cover-ribbon').evaluate(el=>({left:el.getBoundingClientRect().left,book:el.parentElement.getBoundingClientRect().left,w:el.parentElement.getBoundingClientRect().width}));
  assert.ok((ribbon.left-ribbon.book)/ribbon.w<.2,'ribbon is near the spine');
  await cover.click();
  if(name==='desktop'){await cover.locator('[aria-busy=true]').count();await page.waitForFunction(()=>document.querySelector('.rb-book-cover')?.getAttribute('aria-busy')==='true');const anim=await cover.locator('.rb-cover-surface').evaluate(el=>el.getAnimations()[0]?.effect.getTiming().duration);assert.ok(anim>=2000,'cover opens slowly');}
  const field=book.locator('textarea[name=text]');await field.waitFor();assert.equal(await book.locator('[data-book-unlock]').count(),0);await field.fill('A private memory in my own writing.');await book.getByRole('button',{name:'Save entry'}).click();
  await book.locator('[data-book=settings]').click();const settings=book.locator('form[data-book-prefs]');await settings.waitFor();
  assert.equal(await settings.locator('.rb-heritage-grid .rb-heritage-choice').count(),5);
  assert.equal(await settings.locator('.rb-other-covers .rb-cover-choice').count(),originalDiaryCovers.length);
  for(const c of heritageDiaryCovers){const tile=settings.locator('.rb-heritage-choice').filter({has:page.getByText(c.name,{exact:true})});assert.equal(await tile.count(),1);await tile.locator('.rb-book-cover-art').evaluate(el=>el.decode());assert.ok(await tile.locator('.rb-heritage-ornament').count());}
  if(['desktop','ipad-portrait','small-phone'].includes(name)){await settings.locator('.rb-heritage-fieldset').screenshot({path:'/tmp/rb408-gallery-'+name+'.png'});}
  await settings.locator('[name=cover][value="1004"]').check();await settings.locator('[name=font]').selectOption('kalam');
  assert.match(await settings.locator('[data-book-font-preview]').getAttribute('class'),/font-kalam/);
  await settings.locator('[data-book-font-preview]').evaluate(el=>document.fonts.load('24px "Ringbound Kalam"'));
  await settings.getByRole('button',{name:'Save personalisation'}).click();await book.locator('[data-book=cover]').click();await cover.waitFor();assert.equal(await cover.locator('.theme-potter').count(),1);
  assert.ok(await cover.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1;}));
  if(['desktop','ipad-portrait','small-phone'].includes(name))await page.screenshot({path:'/tmp/rb408-cover-'+name+'.png',fullPage:true});
  await cover.click();await field.waitFor();assert.equal(await field.inputValue(),'A private memory in my own writing.');assert.match(await field.evaluate(el=>getComputedStyle(el).fontFamily),/Ringbound Kalam/);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('diary');await page.locator('[data-library-open=diary]').click();await cover.waitFor();await cover.click();await field.waitFor();assert.equal(await field.inputValue(),'A private memory in my own writing.');assert.equal(await book.locator('[data-book-unlock]').count(),0);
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
 const book=await openDiary(page);await book.getByText('Link existing diary once',{exact:true}).waitFor();assert.equal(await book.locator('textarea[name=text]').count(),0);
 await book.locator('[data-book-unlock] [name=credential]').fill(made.recoveryCode);await book.getByRole('button',{name:'Link this device',exact:true}).click();await book.locator('textarea[name=text]').waitFor();assert.equal(await book.locator('textarea[name=text]').inputValue(),'Existing encrypted memory');
 await page.reload();await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('diary');await page.locator('[data-library-open=diary]').click();await book.locator('.rb-book-cover').waitFor();await book.locator('.rb-book-cover').click();await book.locator('textarea[name=text]').waitFor();assert.equal(await book.locator('textarea[name=text]').inputValue(),'Existing encrypted memory');assert.equal(await book.locator('[data-book-unlock]').count(),0);
 console.log('iPad existing vault: one-time link preserves data, next opening needs no recovery or lock');
 }finally{await browser.close();}
}

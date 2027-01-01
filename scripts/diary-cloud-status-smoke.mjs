// Two independent synthetic vaults; never read a real user's diary.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
assert.match(base.hostname,/^(localhost|127\.0\.0\.1)$/,'Run against an isolated local build');
const scope='unbound-days-v1';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[320,720],[390,844],[834,1194],[1194,834],[1440,1000]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);await page.clock.setFixedTime(new Date('2026-12-30T12:00:00Z'));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base.origin)return r.abort();if(u.pathname==='/diary-status-fixture')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Isolated fixture</title>'});return r.continue();});
  try{
   await page.goto(new URL('diary-status-fixture',base).href);
   const initial=await page.evaluate(async scope=>{
    const v=await import('/diary-vault.js'),d=await import('/diary-book.js'),local=await v.createUnprotectedVault(),cloud=await v.createUnprotectedVault();
    const e=d.newDiaryEntry('2026-12-30',d.diaryPrefs(),'local-test-entry');e.pages[0].text='Local writing stays here';
    const other=d.newDiaryEntry('2026-12-30',d.diaryPrefs(),'cloud-test-entry');other.pages[0].text='Separate cloud writing';
    const localEnvelope=await v.encryptRecord(local.key,local.config.id,e.id,e),cloudEnvelope=await v.encryptRecord(cloud.key,cloud.config.id,other.id,other);
    await v.createVaultStorage(scope).putMany({'config':local.config,'local-protection':local.protection,'local-recovery':local.recoverySeal,['record:'+e.id]:{envelope:localEnvelope,pending:true}});
    const entries={[v.vaultConfigKey]:JSON.stringify(cloud.config),[v.vaultRecordKey(other.id)]:JSON.stringify(cloudEnvelope)};
    localStorage.setItem(scope,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
    localStorage.setItem(scope+'-backup-onboarding','deferred');
    return {entries,localId:local.config.id,cloudId:cloud.config.id};
   },scope);
   assert.notEqual(initial.localId,initial.cloudId);
   const book=page.locator('.rb-personal-diary'),field=book.locator('textarea[name=text]');
   const enter=async()=>{
    await page.goto(base.href,{waitUntil:'domcontentloaded'});
    await page.locator('[data-action=open]').first().click();
    await page.locator('.section-tabs [data-section=goals]').click();
    await page.locator('#planner-search').fill('diary');
    await page.locator('[data-library-open=diary]').click();
    await book.locator('.rb-book-cover').waitFor();
    await book.locator('[data-book=settings]').waitFor();
   };
   const noWarning=async()=>{
    assert.equal(await book.getByText(/separate vault exists|cloud copying is paused|different diary on another device/i).count(),0);
    assert.equal(await book.locator('[data-book-cloud-copy-status]').count(),0);
   };
   await enter();await noWarning();
   await book.locator('.rb-book-cover').click();await field.waitFor();
   assert.equal(await field.inputValue(),'Local writing stays here');await noWarning();
   await field.fill('Edited local writing remains private');
   await book.locator('[data-diary-status]').filter({hasText:/Saved privately on this device/}).waitFor();
   await page.waitForTimeout(2200);await noWarning();
   // No overwrite: the distinct cloud descriptor and encrypted record are byte-identical.
   const actual=await page.evaluate(async ({scope,keys})=>{
    const v=await import('/diary-vault.js'),s=v.createVaultStorage(scope),cfg=await s.get('config'),k=await v.openProtection(cfg,await s.get('local-protection')),record=await s.get('record:local-test-entry'),e=await v.decryptRecord(k,cfg.id,'local-test-entry',record.envelope);
    const all=JSON.parse(localStorage.getItem(scope)).entries;return {entries:Object.fromEntries(keys.map(key=>[key,all[key]])),text:e.pages[0].text,localId:cfg.id,pending:record.pending};
   },{scope,keys:Object.keys(initial.entries)});
   assert.deepEqual(actual.entries,initial.entries);assert.equal(actual.localId,initial.localId);assert.equal(actual.text,'Edited local writing remains private');assert.equal(actual.pending,true);
   await book.locator('[data-book=cover]').first().click();await book.locator('.rb-book-cover').waitFor();await noWarning();
   await book.locator('[data-book=settings]').click();await book.locator('[data-book-prefs]').waitFor();
   const notice=book.locator('[data-book-cloud-copy-status]');assert.equal(await notice.count(),1);assert.equal(await notice.isVisible(),false);
   await book.getByText('Privacy, backup & recovery',{exact:true}).click();assert.equal(await notice.isVisible(),true);assert.match(await notice.innerText(),/neither copy will be overwritten/);
   await book.locator('[data-book=back-to-diary]').click();await book.locator('.rb-book-cover').waitFor();await noWarning();
   await enter();await noWarning();await book.locator('.rb-book-cover').click();await field.waitFor();assert.equal(await field.inputValue(),'Edited local writing remains private');await noWarning();
   assert.deepEqual(errors,[]);
   console.log(width+'x'+height+': writing and cover quiet, cloud status only in settings, both encrypted vaults preserved after edit and reload');
  }finally{await context.close();}
 }
}finally{await browser.close();}

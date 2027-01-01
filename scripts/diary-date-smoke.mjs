// Synthetic diary only; cross-year navigation and persistence through the actual app.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
assert.match(base.hostname,/^(localhost|127\.0\.0\.1)$/);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[390,844],[834,1194],[1440,1000]]){
  const page=await browser.newPage({viewport:{width,height},timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   await page.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
   await page.clock.setFixedTime(new Date('2026-12-31T23:50:00Z'));
   await page.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
   const book=page.locator('.rb-personal-diary'),field=book.locator('textarea[name=text]'),date=book.locator('.rb-page-date');
   const enter=async()=>{await page.goto(base.href,{waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('#planner-search').fill('diary');await page.locator('[data-library-open=diary]').click();await book.locator('[data-book=open]').click();await field.waitFor();};
   const saved=async phrase=>{for(let n=0;n<50;n++){if(await page.evaluate(async phrase=>{const v=await import('/diary-vault.js'),s=v.createVaultStorage('unbound-days-v1'),cfg=await s.get('config'),key=await v.openProtection(cfg,await s.get('local-protection'));for(const r of await s.list()){if(r.id.startsWith('record:')&&r.id!=='record:preferences'){const x=await v.decryptRecord(key,cfg.id,r.id.slice(7),r.value.envelope);if(x.pages[0].text===phrase)return true;}}return false;},phrase))return;await page.waitForTimeout(100);}throw Error('Diary entry never reached encrypted local storage');};
   await enter();assert.match(await date.innerText(),/31 December 2026/);
   await field.fill('Synthetic old year entry');await saved('Synthetic old year entry');
   // Date changes while diary is closed; existing entry must retain its date and text.
   await book.locator('[data-book=cover]').first().click();await book.locator('[data-book=open]').waitFor();
   await page.clock.setFixedTime(new Date('2027-01-01T00:05:00Z'));
   await book.locator('[data-book=open]').click();await field.waitFor();
   assert.match(await date.innerText(),/1 January 2027/);assert.equal(await field.inputValue(),'');
   await field.fill('Synthetic new year entry');await saved('Synthetic new year entry');
   await enter();assert.match(await date.innerText(),/1 January 2027/);assert.equal(await field.inputValue(),'Synthetic new year entry');
   await book.locator('details[data-book-disclosure=navigation]>summary').click();
   await book.locator('details[data-book-disclosure=diary-navigation]>summary').click();
   await book.locator('[data-book=timeline]').click();
   await book.locator('[data-book-entry]').filter({hasText:'Synthetic old year entry'}).click();
   await field.waitFor();assert.match(await date.innerText(),/31 December 2026/);assert.equal(await field.inputValue(),'Synthetic old year entry');
   if(width===1440){
    // A deliberate link from an older calendar day must still reopen that day.
    for(const id of ['navigation','diary-navigation']){const d=book.locator('details[data-book-disclosure='+id+']');if(!await d.evaluate(e=>e.open))await d.locator(':scope>summary').click();}
    await book.locator('[data-book=calendar]').click();
    await page.locator('[data-action=open-diary-date][data-diary-date="2026-12-31"]').click();
    await field.waitFor();assert.match(await date.innerText(),/31 December 2026/);assert.equal(await field.inputValue(),'Synthetic old year entry');
    // PIN-protected opening follows the new day too, without altering older entries.
    await book.locator('[data-book=cover]').first().click();
    await book.locator('[data-book=settings]').click();
    await book.getByText(/Diary protection · No additional lock/).click();
    const settings=book.locator('[data-book-protection]');
    await settings.locator('[name=mode]').selectOption('pin');
    await settings.locator('[name=newCredential]').fill('123456');
    await settings.locator('[name=confirmCredential]').fill('123456');
    await settings.getByRole('button',{name:'Save protection'}).click();
    await book.getByText(/Diary protection · PIN protection/).waitFor();
    await book.locator('[data-book=back-to-diary]').click();
    await book.locator('[data-book-unlock]').waitFor();
    await page.clock.setFixedTime(new Date('2027-01-02T00:05:00Z'));
    await book.locator('[name=credential]').fill('123456');
    await book.getByRole('button',{name:'Unlock diary',exact:true}).click();
    await field.waitFor();assert.match(await date.innerText(),/2 January 2027/);assert.equal(await field.inputValue(),'');
    console.log('Historical calendar entry and PIN-protected local-day opening passed');
   }
   console.log(width+'x'+height+': calendar rollover, saved entry reopening, previous year accessible');
  }finally{await page.close();}
 }
}finally{await browser.close();}

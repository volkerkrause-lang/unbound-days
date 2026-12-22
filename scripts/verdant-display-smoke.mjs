import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
async function navigate(page){
 const cover=page.locator('[data-action=open]');if(await cover.isVisible())await cover.click();
 await page.locator('.section-tabs [data-section=goals]').click();
 const forms=page.locator('[data-planner-choice=forms]').first();if(await forms.isVisible())await forms.click();
 await page.locator('[data-planner-category=home]').first().click();
 await page.locator('[data-planner-choice=verdant]').click();
 await page.locator('.verdant').getByRole('heading',{name:'Today’s tasks',exact:true}).waitFor();
}
const seed={version:1,events:[],tasks:[],notes:[],habits:[],entries:{sentinel:'intact'},settings:{cover:0,favorites:[],selectedCalendars:[]},ink:{},trash:[],bookmarks:[]};
try{
 for(const [width,height] of [[390,844],[834,1194],[1194,834],[1440,1024]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.addInitScript(seed=>{const key='unbound-days-v1';localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},seed);
  await page.goto(origin);await page.locator('#app .cover-book').waitFor();await navigate(page);
  const vd=page.locator('.verdant'),fold=vd.locator('[data-vd-fold=today-upcoming]');
  assert.equal(await fold.getAttribute('open'),null);
  await fold.locator('> summary').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1-verdant-display-v1')||'{}')['today-upcoming']===true);
  await page.reload();await page.locator('#app .cover-book').or(page.locator('.section-tabs')).first().waitFor();await navigate(page);
  assert.notEqual(await fold.getAttribute('open'),null);
  await fold.locator('> summary').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1-verdant-display-v1')||'{}')['today-upcoming']===false);
  await vd.getByRole('button',{name:'Help: Plant care checks'}).click();
  await page.locator('.feature-help-panel').getByText(/Verdant reminds you to inspect each plant/).waitFor();
  await page.locator('[data-help-close]').click();
  await vd.locator('.vd-nav [data-vd-tab=identify]').click();
  await vd.getByRole('button',{name:'Help: Analyse with your own AI'}).click();
  await page.locator('.feature-help-panel').getByText(/Copy the structured reply/).waitFor();
  await page.locator('[data-help-close]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.sentinel),'intact');
  assert.deepEqual(errors,[]);console.log(width+'px Verdant opens today, remembers expanded state, written help and intact notebook passed');await page.close();
 }
}finally{await browser.close();}

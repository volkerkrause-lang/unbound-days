import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
async function navigate(page){
 const cover=page.locator('[data-action=open]');if(await cover.isVisible())await cover.click();
 await page.locator('.section-tabs [data-section=goals]').click();
 const forms=page.locator('[data-planner-choice=forms]').first();if(await forms.isVisible())await forms.click();
 await page.locator('[data-planner-category=home]').first().click();
 const tile=page.locator('[data-planner-choice=verdant]');
 assert.match(await tile.innerText(),/Plant by Plant/);
 await tile.click();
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
  const vd=page.locator('.verdant');
  await vd.getByRole('heading',{name:'Plant by Plant.',exact:true}).waitFor();
  assert.ok(await vd.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'renamed header does not overflow');
  const fold=vd.locator('[data-vd-fold=today-upcoming]');
  assert.equal(await fold.getAttribute('open'),null);
  assert.equal(await vd.locator('.vd-preview-plant').count(),0);
  const identify=vd.locator('[data-vd-fold=home-identify]'),diagnose=vd.locator('[data-vd-fold=home-diagnose]');
  assert.equal(await identify.getAttribute('open'),null);assert.equal(await diagnose.getAttribute('open'),null);
  assert.ok(await identify.evaluate((e)=>e.getBoundingClientRect().top<document.querySelector('.vd-garden-preview').getBoundingClientRect().top));
  if(width===390)await page.screenshot({path:'/tmp/verdant345-home.png',fullPage:false});
  await identify.locator('> summary').click();await diagnose.locator('> summary').click();
  await identify.locator('[data-vd-fold=identify-paste] > summary').click();
  await diagnose.locator('[data-vd-fold=diagnose-paste] > summary').click();
  await identify.locator('[data-vd-ai-text]').fill('identification draft');
  await diagnose.locator('[data-vd-ai-text]').fill('diagnosis draft');
  await identify.locator('[data-vd-part=identify]').count(); // no photos required for draft input
  await vd.getByRole('button',{name:'Plant by Plant settings'}).click(); // rerender must preserve both drafts
  assert.equal(await identify.locator('[data-vd-ai-text]').inputValue(),'identification draft');
  assert.equal(await diagnose.locator('[data-vd-ai-text]').inputValue(),'diagnosis draft');
  await vd.getByRole('button',{name:'Plant by Plant settings'}).click();
  await identify.locator('> summary').click();await diagnose.locator('> summary').click();

  await fold.locator('> summary').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1-verdant-display-v1')||'{}')['today-upcoming']===true);
  await page.reload();await page.locator('#app .cover-book').or(page.locator('.section-tabs')).first().waitFor();await navigate(page);
  assert.notEqual(await fold.getAttribute('open'),null);
  await fold.locator('> summary').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1-verdant-display-v1')||'{}')['today-upcoming']===false);
  await vd.getByRole('button',{name:'Help: Plant care checks'}).click();
  await page.locator('.feature-help-panel').getByText(/Plant by Plant reminds you to inspect each plant/).waitFor();
  await page.locator('[data-help-close]').click();
  await vd.locator('.vd-nav [data-vd-tab=identify]').click();
  await vd.getByRole('button',{name:'Help: Analyse with your own AI'}).click();
  await page.locator('.feature-help-panel').getByText(/Copy the structured reply/).waitFor();
  await page.locator('[data-help-close]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.sentinel),'intact');
  assert.deepEqual(errors,[]);console.log(width+'px Plant by Plant opens today, remembers expanded state, written help and intact notebook passed');await page.close();
 }
}finally{await browser.close();}

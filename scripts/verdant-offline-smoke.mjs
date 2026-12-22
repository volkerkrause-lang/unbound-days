import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=new URL(process.env.UNBOUND_TEST_URL||'http://localhost:4173/');
assert.match(url.hostname,/^(localhost|127\.0\.0\.1)$/);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow',hasTouch:true});
 await context.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 await context.addInitScript(()=>{const key='unbound-days-v1';localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{sentinel:'keep'},settings:{cover:0,favorites:[],selectedCalendars:[]},ink:{},trash:[],bookmarks:[]}));});
 const page=await context.newPage();page.setDefaultTimeout(90000);
 await page.goto(url.href);await page.locator('#app .cover-book').waitFor();
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
 await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-action=open]').click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('[data-planner-choice=forms]').first().click();
 await page.locator('[data-planner-category=home]').first().click();await page.locator('[data-planner-choice=verdant]').click();
 const vd=page.locator('.verdant');await vd.getByRole('heading',{name:'Today’s tasks',exact:true}).waitFor();assert.equal(await vd.locator('.vd-preview-plant').count(),0);
 await vd.locator('[data-vd-action=add-plant-menu]').click();
 await vd.locator('[data-vd-new-species]').selectOption('spider-plant');
 await vd.locator('[data-vd-action=add-known]').click();
 await vd.locator('[data-vd-edit=name]').fill('My own spider plant');
 await vd.locator('[data-vd-action=save-plant]').click();
 await vd.getByRole('heading',{name:'My own spider plant'}).waitFor();
 await vd.locator('.vd-nav [data-vd-tab=tasks]').click();await vd.locator('[data-vd-action=care-snooze]').first().click();
 await page.waitForFunction(()=>Object.entries(JSON.parse(localStorage.getItem('unbound-days-v1')).entries).some(([k,v])=>k.startsWith('verdant:plant:')&&JSON.parse(v).dueOverrides.water));
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.sentinel),'keep');
 console.log('Offline first Plant by Plant open and local damp-soil snooze verified.');
}finally{await browser.close();}

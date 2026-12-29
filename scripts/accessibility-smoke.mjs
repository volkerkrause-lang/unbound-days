import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const fixture={version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]};
try{
for(const [w,h] of [[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
 const page=await browser.newPage({viewport:{width:w,height:h},reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await page.addInitScript(f=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(f));},fixture);
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').waitFor();
 const focused=async selector=>assert.ok(await page.locator(selector).evaluate(e=>e===document.activeElement),selector+' should hold focus');
 const activate=async loc=>{await loc.focus();await page.keyboard.press('Enter')};
 const audit=async label=>{
   const s=await page.context().newCDPSession(page);const {nodes}=await s.send('Accessibility.getFullAXTree');await s.detach();
   const bad=nodes.filter(n=>!n.ignored&&['button','link','textbox','combobox','checkbox','radio','slider','spinbutton','switch','searchbox'].includes(n.role?.value)&&!n.name?.value?.trim());
   assert.deepEqual(bad.map(n=>n.role?.value),[],label+' accessible control names');
 };
 await audit('cover');
 await page.keyboard.press('Tab');await focused('.notebook-skip-link');
 const skipRect=await page.locator('.notebook-skip-link').boundingBox();assert.ok(skipRect.y>=0);
 await page.keyboard.press('Enter');await focused('[data-action=open]');assert.equal(new URL(page.url()).hash,'');
 await page.keyboard.press('Enter');await page.locator('.book-head h1').waitFor();await focused('.book-head h1');
 await audit('calendar day');
 await activate(page.locator('.section-tabs [data-section=tasks]'));await focused('.section-tabs [data-section=tasks]');await audit('to-do');
 await activate(page.locator('.section-tabs [data-section=goals]'));await focused('.section-tabs [data-section=goals]');await audit('planning library');
 const settings=page.locator('[data-action=settings]').first();await activate(settings);
 await page.getByRole('dialog').waitFor();await audit('settings');
 await activate(page.getByRole('button',{name:'About Ringbound',exact:true}));await page.getByRole('dialog',{name:'About Ringbound'}).waitFor();await focused('#modal-title');await audit('about');
 await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.querySelector('#modal').contains(document.activeElement)),'tab remains inside dialog');
 // A visible keyboard tooltip consumes one Escape before the dialog closes.
 await page.keyboard.press('Escape');
 if(await page.locator('#modal').evaluate(e=>e.open)){assert.equal(await page.locator('.unbound-control-help').count(),0);await page.keyboard.press('Escape');}
 await page.locator('#modal').waitFor({state:'hidden'});await focused('.app-bar [data-action=settings]');
 await activate(page.locator('.app-bar [data-action=search]'));await focused('#search-input');await page.keyboard.press('Escape');await focused('.app-bar [data-action=search]');
 assert.deepEqual(errors,[]);
 console.log(w+'x'+h+': cover skip link, keyboard navigation, dialog replacement/return, search focus, named AX controls passed');
 await page.close();
}
}finally{await browser.close()}

// Synthetic local-only Reading Room fixture; no real provider calls.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const key='unbound-days-v1-reading-room-v1';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 await context.addInitScript(()=>{const k='unbound-days-v1';if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));localStorage.setItem(k+'-backup-onboarding','deferred');});
 async function open(){const p=await context.newPage();p.setDefaultTimeout(15000);await p.goto(base);await p.locator('[data-action=open]').first().click();await p.locator('.section-tabs [data-section=goals]').click();await p.locator('[data-library-open=reading-room]').click();await p.locator('.rr-banner').waitFor();return p;}
 async function draft(p,title,url){const rr=p.locator('[data-reading-room]');await rr.getByRole('button',{name:'+ Add a book',exact:true}).click();await rr.locator('[data-provider=audible]').click();await rr.locator('[name=url]').fill(url);await rr.locator('[name=title]').fill(title);}
 async function save(p,title){const rr=p.locator('[data-reading-room]');await rr.getByRole('button',{name:'Save book',exact:true}).click();await rr.getByRole('heading',{name:title,exact:true}).waitFor();}
 const a=await open(),b=await open();
 await draft(a,'First fixture','https://www.audible.co.uk/pd/B012345678');
 await draft(b,'Second fixture','https://www.audible.co.uk/pd/B012345679');
 await save(a,'First fixture');await save(b,'Second fixture');
 const data=await b.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 assert.deepEqual(data.books.filter(x=>!x.deleted).map(x=>x.title).sort(),['First fixture','Second fixture']);
 console.log('Two independent tab drafts both preserved');
 const c=await open(),d=await open();
 async function edit(p,title){const rr=p.locator('[data-reading-room]');await rr.locator('.rr-book').filter({hasText:'First fixture'}).getByRole('button',{name:'Details',exact:true}).click();await rr.locator('.rr-book-options summary').click();await rr.getByRole('button',{name:'Edit details'}).click();await rr.locator('[name=title]').fill(title);}
 await edit(c,'First edit');await edit(d,'Conflicting draft');
 await save(c,'First edit');
 const dr=d.locator('[data-reading-room]');await dr.getByRole('button',{name:'Save book',exact:true}).click();
 await dr.locator('[data-rr-notice]').filter({hasText:'changed in another tab'}).waitFor();
 assert.equal(await dr.locator('[name=title]').inputValue(),'Conflicting draft');
 const result=await d.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 assert.deepEqual(result.books.map(x=>x.title).sort(),['First edit','Second fixture']);
 console.log('Conflicting draft kept on screen and newer stored book preserved');

 await context.close();
} finally {await browser.close();}

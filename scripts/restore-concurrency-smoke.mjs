import {chromium} from 'playwright';import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const scenario=process.env.RESTORE_SCENARIO||'before-confirm';
const original={version:1,events:[],tasks:[{id:'synthetic',title:'Prior task',done:false}],notes:[],collections:[],habits:[],entries:{writing:'Prior writing'},ink:{},trash:[],bookmarks:[],cachedGoogle:[],googleCalendars:[],settings:{cover:0,ink:'#313a41',favorites:[],selectedCalendars:[],backupProvider:'google'},savedAt:'2026-12-31T12:00:00Z'};
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?(new URL(r.request().url()).pathname==='/synthetic-other-tab'?r.fulfill({contentType:'text/html',body:'<title>Synthetic competing tab</title>'}):r.continue()):r.abort());
 const p=await ctx.newPage();
 await p.addInitScript(({original:s,scenario})=>{
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(s));
  if(scenario==='during-cas'){
   const put=IDBObjectStore.prototype.put,held=new WeakSet(),d=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete');
   IDBObjectStore.prototype.put=function(value,key){if(typeof key==='string'&&key.endsWith('-before-restore'))held.add(this.transaction);return put.call(this,value,key);};
   Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...d,set(callback){if(held.has(this))d.set.call(this,function(event){window.__releasePrior=()=>callback.call(this,event);});else d.set.call(this,callback);}});
  }
 },{original,scenario});
 await p.goto(origin);await p.waitForFunction(()=>!!document.querySelector('#backup-file')&&!document.querySelector('.app-bar')?.inert);
 const imported={...original,entries:{writing:'Old backup'}};
 await p.locator('#backup-file').setInputFiles({name:'synthetic-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(imported))});
 await p.getByRole('heading',{name:'Restore notebook?',exact:true}).waitFor();
 const other=await ctx.newPage();await other.goto(new URL('/synthetic-other-tab',origin).href);
 const newer={...original,savedAt:'2099-01-01T00:00:00Z',entries:{writing:'Newer competing device writing'}};
 if(scenario==='during-cas'){await p.locator('#confirm-action').click();await p.waitForFunction(()=>typeof window.__releasePrior==='function');}
 await other.evaluate(async next=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('unbound-days-recovery',1);r.onupgradeneeded=()=>r.result.createObjectStore('copies');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  await new Promise((resolve,reject)=>{const t=db.transaction('copies','readwrite');t.objectStore('copies').put(next,'latest');t.oncomplete=resolve;t.onerror=()=>reject(t.error)});db.close();
 },newer);
 if(scenario==='during-cas')await p.evaluate(()=>window.__releasePrior());else await p.locator('#confirm-action').click();
 await p.waitForFunction(()=>!document.querySelector('#modal')?.open||document.querySelector('.confirm-error:not([hidden])'),{},{timeout:20000});
 const mirrored=await other.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('unbound-days-recovery',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const result=await new Promise((resolve,reject)=>{const t=db.transaction('copies'),r=t.objectStore('copies').get('latest');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});db.close();return result;
 });
 assert.equal(mirrored.entries.writing,newer.entries.writing,'restore must preserve newer transactional notebook written during confirmation');
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.writing),original.entries.writing,'current primary remains unchanged');
 assert.match(await p.locator('.confirm-error').innerText(),/newer|changed/i);
 console.log(scenario+': actual backup restore protects a genuinely newer IndexedDB copy in a second tab.');
}finally{await browser.close();}

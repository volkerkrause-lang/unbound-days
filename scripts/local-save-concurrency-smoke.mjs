import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const original={version:1,events:[],tasks:[],notes:[],collections:[],habits:[],entries:{writing:'Prior synthetic writing'},ink:{},trash:[],bookmarks:[],cachedGoogle:[],googleCalendars:[],settings:{cover:0,ink:'#313a41',favorites:[],selectedCalendars:[],backupProvider:'google'},savedAt:'2026-12-31T12:00:00Z'};
const competing='Newer competing tab writing';
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?(new URL(r.request().url()).pathname==='/synthetic-other-tab'?r.fulfill({contentType:'text/html',body:'<title>Synthetic competing tab</title>'}):r.continue()):r.abort());
 const p=await ctx.newPage();
 await p.addInitScript(s=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(s));},original);
 await p.goto(origin);
 await p.locator('[data-action=open]').click();await p.locator('.bookmark-today').click();
 await p.getByRole('button',{name:'+ Task',exact:true}).click();
 await p.locator('#task-form [name=title]').fill('New synthetic task in older tab');
 const other=await ctx.newPage();await other.goto(new URL('/synthetic-other-tab',origin).href);
 const newer={...original,savedAt:new Date().toISOString(),entries:{writing:competing}};
 await other.evaluate(async next=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('unbound-days-recovery',1);r.onupgradeneeded=()=>r.result.createObjectStore('copies');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  await new Promise((resolve,reject)=>{const t=db.transaction('copies','readwrite');t.objectStore('copies').put(next,'latest');t.oncomplete=resolve;t.onerror=()=>reject(t.error)});db.close();
 },newer);
 await p.locator('#task-form').getByRole('button',{name:'Save task',exact:true}).click();
 await p.waitForTimeout(1000);
 const mirrored=await other.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('unbound-days-recovery',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const result=await new Promise((resolve,reject)=>{const t=db.transaction('copies'),r=t.objectStore('copies').get('latest');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});db.close();return result;
 });
 assert.equal(mirrored.entries.writing,competing,'Ordinary local save must not destroy newer writing in another tab');
 await p.waitForFunction(()=>document.querySelector('#toast')?.textContent.includes('Recent saved copies'));
 const history=await other.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('unbound-days-recovery',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const result=await new Promise((resolve,reject)=>{const t=db.transaction('copies'),r=t.objectStore('copies').get('unbound-days-v1-history');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});db.close();return result;
 });
 assert.ok(history.records.some(row=>row.data.tasks.some(task=>task.title==='New synthetic task in older tab')),'The unmerged task is retained in verified Recent saved copies');
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.writing),competing,'The legacy cache now points to the newer durable writing');
 await p.reload();await p.waitForFunction(()=>!document.querySelector('.app-bar')?.inert);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.writing),competing);
 console.log('Ordinary local save preserves the newer mirror and archives the competing task before reload.');
}finally{await browser.close();}

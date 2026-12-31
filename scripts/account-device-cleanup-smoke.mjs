import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const mod=await readFile(new URL('../account-device-cleanup.js',import.meta.url));
const server=createServer((req,res)=>{if(req.url==='/account-device-cleanup.js'){res.setHeader('Content-Type','text/javascript');res.end(mod);}else{res.setHeader('Content-Type','text/html');res.end('<html><body>Private synthetic account test</body></html>');}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
 for(const [label,width,height] of [['desktop',1440,900],['tablet',834,1194],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height}});try{
   const page=await context.newPage();await page.goto('http://127.0.0.1:'+server.address().port);
   const result=await page.evaluate(async()=>{
    const {eraseAccountDeviceData,accountCleanupPlan}=await import('/account-device-cleanup.js');
    const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',a=accountCleanupPlan(A).scope,b=accountCleanupPlan(B).scope;
    const dbs=accountCleanupPlan(A).stores.map(([n,s])=>[n,s]);
    const open=(name,store)=>new Promise((resolve,reject)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{if(name.includes('calendar-cache'))r.result.createObjectStore(store,{keyPath:'key'});else r.result.createObjectStore(store);};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    const keys=(name,scope,id)=>name.includes('recovery')?scope+'-history':name.includes('plant-media')?scope+':image:test':name.includes('reading-room-media')?scope+':fixture':name.includes('calendar-cache')?JSON.stringify([1,id,'test']):name.includes('desk-images')?'photo:test':JSON.stringify([scope,'fixture']);
    const write=async(name,store,rows)=>{const db=await open(name,store);await new Promise((resolve,reject)=>{const tx=db.transaction(store,'readwrite'),s=tx.objectStore(store);for(const key of rows){if(name.includes('calendar-cache'))s.put({key,scope:'synthetic',value:'test'});else s.put('synthetic',key);}tx.oncomplete=resolve;tx.onerror=reject;});db.close();};
    const get=async(name,store)=>{const db=await open(name,store);const result=await new Promise((resolve,reject)=>{const tx=db.transaction(store),req=tx.objectStore(store).getAllKeys();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});db.close();return result;};
    for(const [name,store] of dbs){const ak=keys(name,a,A),bk=keys(name,b,B);await write(name,store,name.includes('desk-images')?[ak]:[ak,bk,'ownerless-legacy']);}
    // Reading Room media uses scope:id (not the diary's JSON tuple).
    // Its private revision cache shares the plant DB but has a distinct prefix.
    const readingA='reading-room:'+a+':sync:fixture',readingB='reading-room:'+b+':sync:fixture';
    await write('ringbound-plant-media-v1','records',[readingA,readingB]);
    const bdesk='unbound-desk-images-v2:'+b;await write(bdesk,'images',['photo:test']);
    for(const k of [a,a+'-history',b,b+'-history','unbound-days-v1','unbound-desk-background-v1:'+a,'unbound-desk-background-v1:'+b,'ringbound:diary:draft:'+JSON.stringify([a,'2026-01-01'])])localStorage.setItem(k,'synthetic');
    for(const scope of [a,b,'unbound-days-v1'])localStorage.setItem('diy-workshop-resume:'+scope,'synthetic');
    const publicDownloads=await caches.open('ringbound-nightfall-media-v1');
    await publicDownloads.put('/public-audio.mp3',new Response('synthetic download'));
    sessionStorage.setItem(a+'-google-independent-pending-v1','synthetic');sessionStorage.setItem(b+'-google-independent-pending-v1','synthetic');
    const r=await eraseAccountDeviceData(A);
    let isolated=r.complete&&localStorage.getItem(a)===null&&localStorage.getItem(b)!==null&&localStorage.getItem('unbound-days-v1')!==null&&sessionStorage.getItem(b+'-google-independent-pending-v1')!==null&&!sessionStorage.getItem(a+'-google-independent-pending-v1');
    for(const [name,store] of dbs){const rows=await get(name,store),ak=keys(name,a,A),bk=keys(name,b,B);isolated&&=!rows.includes(ak)&&(name.includes('desk-images')?rows.length===0:rows.includes(bk)&&rows.includes('ownerless-legacy'));}
    isolated&&=localStorage.getItem('diy-workshop-resume:'+a)===null&&localStorage.getItem('diy-workshop-resume:'+b)==='synthetic'&&localStorage.getItem('diy-workshop-resume:unbound-days-v1')==='synthetic';
    isolated&&=(await (await publicDownloads.match('/public-audio.mp3')).text())==='synthetic download';
    const revisions=await get('ringbound-plant-media-v1','records');
    isolated&&=!revisions.includes(readingA)&&revisions.includes(readingB);
    isolated&&=(await get(bdesk,'images')).includes('photo:test');
    const second=await eraseAccountDeviceData(A);return {complete:r.complete,removed:r.removed,isolated,repeat:second.complete&&second.removed===0};
   });
   assert.ok(result.complete&&result.isolated&&result.repeat,JSON.stringify(result));console.log(label+': '+result.removed+' synthetic account records removed; second account, guest and legacy copies retained.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}

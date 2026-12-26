import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto,createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {createNightfallOffline,nightfallMediaURL,NIGHTFALL_MEDIA_CACHE,NIGHTFALL_HASH_HEADER} from '../nightfall-offline.js';
const base='https://example.test/preview/';
const data=new TextEncoder().encode('0123456789'),sha256=createHash('sha256').update(data).digest('hex');
const asset={id:'test',ready:true,src:'./assets/nightfall/audio/test-123abc.mp3',version:1,bytes:data.length,sha256};
function storageMock(){
 const groups=new Map();
 const cacheStorage={async open(name){if(!groups.has(name)){const values=new Map();groups.set(name,{values,async match(key){return values.get(typeof key==='string'?key:key.url)?.clone();},async put(key,response){values.set(typeof key==='string'?key:key.url,response.clone());},async delete(key){return values.delete(typeof key==='string'?key:key.url)},async keys(){return [...values.keys()].map(x=>new Request(x));}});}return groups.get(name);},async delete(name){return groups.delete(name)},async keys(){return [...groups.keys()]}};
 return {cacheStorage,groups};
}
test('offline download is full, integrity checked and cached only after successful verification',async()=>{
 const {cacheStorage,groups}=storageMock();let requests=0,progress=[],notifications=0;
 const offline=createNightfallOffline({base,cacheStorage,cryptoImpl:webcrypto,fetcher:async(url,options)=>{requests++;assert.equal(options.cache,'no-store');assert.equal(url,nightfallMediaURL(asset,base));return new Response(data,{headers:{'Content-Length':'10','Content-Type':'audio/mpeg'}});},onChange(){notifications++}});
 assert.equal(await offline.isDownloaded(asset),false);
 await offline.download(asset,{onProgress:x=>progress.push(x)});
 assert.ok(await offline.isDownloaded(asset));assert.equal(progress.at(-1),1);assert.equal(notifications,1);
 assert.equal(await offline.download(asset),true);assert.equal(requests,1);
 assert.equal((await offline.list())[0].bytes,10);
 const response=await groups.get(NIGHTFALL_MEDIA_CACHE).match(nightfallMediaURL(asset,base));
 assert.equal(response.headers.get(NIGHTFALL_HASH_HEADER),sha256);assert.equal(await response.text(),'0123456789');
 assert.equal(await offline.remove(asset),true);assert.equal(await offline.isDownloaded(asset),false);
});
test('partial, corrupted, wrong length, cancelled or quota-limited downloads never persist',async()=>{
 for(const [response,pattern] of [
   [()=>new Response(data,{status:206}),/complete recording/],
   [()=>new Response('abcdefghij'),/integrity/],
   [()=>new Response('12345'),/incomplete/],
   [()=>new Response('01234567890'),/larger/],
 ]){
   const {cacheStorage}=storageMock();
   const offline=createNightfallOffline({base,cacheStorage,cryptoImpl:webcrypto,fetcher:async()=>response()});
   await assert.rejects(offline.download(asset),pattern);assert.equal(await offline.isDownloaded(asset),false);
 }
 const {cacheStorage}=storageMock();const c=new AbortController();c.abort();
 const cancelled=createNightfallOffline({base,cacheStorage,cryptoImpl:webcrypto,fetcher:async()=>{throw Error('must not fetch')}});
 await assert.rejects(cancelled.download(asset,{signal:c.signal}),{name:'AbortError'});
 const quota=createNightfallOffline({base,cacheStorage,cryptoImpl:webcrypto,storage:{estimate:()=>({quota:100,usage:95})},fetcher:async()=>{throw Error('must not fetch')}});
 await assert.rejects(quota.download(asset),/Not enough space/);
 assert.throws(()=>nightfallMediaURL({...asset,src:'https://thirdparty.test/assets/nightfall/audio/file.mp3'},base),/Invalid/);
 assert.throws(()=>nightfallMediaURL({...asset,ready:false},base),/not ready/);
});
test('service worker never precaches or caches a streaming range, but serves checked download ranges offline',async()=>{
 const {cacheStorage,groups}=storageMock(),listeners={},network=[];
 const self={location:{href:base+'sw.js'},addEventListener(type,fn){listeners[type]=fn}};
 const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
 runInNewContext(source,{self,caches:cacheStorage,URL,Request,Response,fetch:async req=>{network.push(req);return new Response('01',{status:206,headers:{'Content-Range':'bytes 0-1/10'}});}});
 const address=nightfallMediaURL(asset,base);
 const request=async(range,cache)=>{let response;listeners.fetch({request:new Request(address,{headers:range?{Range:range}:{},cache:cache||'default'}),respondWith(p){response=p;},waitUntil(){}});return response;};
 assert.equal((await request('bytes=0-1')).status,206);
 assert.equal(network.length,1);assert.equal(network[0].headers.get('Range'),'bytes=0-1');
 assert.equal(groups.get(NIGHTFALL_MEDIA_CACHE).values.size,0);
 const offline=createNightfallOffline({base,cacheStorage,cryptoImpl:webcrypto,fetcher:async()=>new Response(data)});
 await offline.download(asset);
 const first=await request('bytes=0-1');assert.equal(first.status,206);assert.equal(first.headers.get('Content-Range'),'bytes 0-1/10');assert.equal(await first.text(),'01');
 const seek=await request('bytes=4-');assert.equal(await seek.text(),'456789');
 const tail=await request('bytes=-3');assert.equal(await tail.text(),'789');
 assert.equal((await request('bytes=-0')).status,416);
 assert.equal((await request('bytes=10-')).status,416);
 assert.equal((await request('bytes=0-1,4-5')).status,416);
 assert.equal(await (await request()).text(),'0123456789');assert.equal(network.length,1);
 await request(null,'no-store');assert.equal(network.length,2,'explicit re-download must use network');
});
test('a static host returning full 200 to Range is sliced with bounded transient reuse, never marked downloaded',async()=>{
 const {cacheStorage,groups}=storageMock(),listeners={},network=[];
 const self={location:{href:base+'sw.js'},addEventListener(type,fn){listeners[type]=fn}};
 const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
 runInNewContext(source,{self,caches:cacheStorage,URL,Request,Response,fetch:async req=>{network.push(req);return new Response(data,{status:200,headers:{'Content-Type':'audio/mpeg','Content-Length':String(data.length)}});}});
 const address=nightfallMediaURL(asset,base);
 const request=async range=>{let response;listeners.fetch({request:new Request(address,{headers:{Range:range}}),respondWith(p){response=p;},waitUntil(){}});return response;};
 const first=await request('bytes=0-1');assert.equal(first.status,206);assert.equal(await first.text(),'01');
 const next=await request('bytes=2-4');assert.equal(next.status,206);assert.equal(next.headers.get('Content-Range'),'bytes 2-4/10');assert.equal(await next.text(),'234');
 assert.equal((await request('bytes=-0')).status,416);
 assert.equal(network.length,1,'one full fetch, no repeated network download for a seek');
 assert.equal(groups.get(NIGHTFALL_MEDIA_CACHE).values.size,0,'temporary fallback is not a verified offline download');
});

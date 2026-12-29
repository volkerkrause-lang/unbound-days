import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
const scope='https://example.invalid/unbound-days/';
const url=path=>new URL(path,scope).href;
const image=body=>new Response(body,{headers:{'content-type':'image/webp'}});

// Execute the actual worker in an isolated worker-like environment. No web
// requests, notebook data, authentication or browser state are used here.
function worker({failCopy=false}={}){
  const handlers=new Map(),cacheData=new Map(),downloads=[];
  let network=true,claimed=false,retireAfterListing=null;
  const keyOf=input=>typeof input==='string'?url(input):input.url;
  class Cache{
    constructor(name){this.name=name;this.entries=new Map();}
    async addAll(paths){
      downloads.push(...paths);
      for(const path of paths)this.entries.set(keyOf(path),new Response('core'));
    }
    async keys(){return [...this.entries.keys()].map(x=>new Request(x));}
    async match(request){return this.entries.get(keyOf(request))?.clone();}
    async delete(request){return this.entries.delete(keyOf(request));}
    async put(request,response){
      if(failCopy&&this.name==='unbound-days-cover-artwork-v1')throw new Error('Synthetic quota failure');
      this.entries.set(keyOf(request),response.clone());
    }
  }
  const caches={
    async open(name){
      if(!cacheData.has(name))cacheData.set(name,new Cache(name));
      return cacheData.get(name);
    },
    async keys(){const listed=[...cacheData.keys()];if(retireAfterListing){cacheData.delete(retireAfterListing);retireAfterListing=null;}return listed;},
    async delete(name){return cacheData.delete(name);},
    async match(request,{cacheName}={}){
      if(cacheName)return cacheData.get(cacheName)?.match(request);
      for(const cache of cacheData.values()){
        const response=await cache.match(request);
        if(response)return response;
      }
    },
  };
  const self={
    location:{href:url('sw.js')},
    addEventListener(type,handler){handlers.set(type,handler);},
    skipWaiting:async()=>{},
    clients:{claim:async()=>{claimed=true;}},
  };
  vm.runInNewContext(source,{self,caches,URL,Request,Response,Set,fetch:async request=>{
    downloads.push(keyOf(request));
    if(!network)throw Error('Offline');
    return image('actual artwork');
  }},{filename:'sw.js'});
  async function lifecycle(type,extra={}){
    const waiting=[];
    handlers.get(type)({...extra,waitUntil:promise=>waiting.push(promise)});
    await Promise.all(waiting);
  }
  async function fetchCover(relative){
    const waiting=[];
    let response;
    handlers.get('fetch')({request:new Request(url(relative)),respondWith:promise=>{response=promise;},waitUntil:promise=>waiting.push(promise)});
    const result=await response;
    await Promise.all(waiting);
    return result;
  }
  return {caches,downloads,lifecycle,fetchCover,retireAfterListing(name){retireAfterListing=name;},offline(){network=false;},online(){network=true;},get claimed(){return claimed;}};
}

test('initial installation downloads core modules and lightweight offline Plant by Plant artwork only',async()=>{
  const sw=worker();
  await sw.lifecycle('install');
  assert.ok(sw.downloads.includes(url('index.html')));
  assert.ok(sw.downloads.some(path=>path.includes('/unbound-days/app.js?v=')));
  assert.ok(sw.downloads.some(path=>path.includes('/unbound-days/templates.js?v=')));
  assert.ok(sw.downloads.some(path=>path.includes('/unbound-days/backup-reminder.js?v=')));
  assert.ok(sw.downloads.includes(url('assets/caveat.ttf')));
  assert.deepEqual(sw.downloads.filter(path=>/\/assets\/.*\.webp(?:\?|$)/.test(path)).sort(),[url('assets/planner-art/verdant.webp')]);
  assert.ok(!sw.downloads.includes(url('a_clean_warmly_lit_top_down_angled_overhead_stil.webp')));
  assert.ok(sw.downloads.every(path=>new URL(path).pathname.startsWith('/unbound-days/')));
});

test('existing cover cache survives application updates without downloading artwork',async()=>{
  const sw=worker(),selected=url('assets/collection/cover-40.webp?v=4');
  const old=await sw.caches.open('unbound-days-previous');
  await old.put(selected,image('previous artwork'));
  await old.put(url('app.js'),new Response('old app'));
  await sw.lifecycle('install');
  sw.downloads.length=0;
  await sw.lifecycle('activate');
  assert.ok(sw.claimed);
  assert.deepEqual(sw.downloads,[]);
  assert.equal((await sw.caches.keys()).includes('unbound-days-previous'),false);
  const current=await sw.caches.open('unbound-days-cover-artwork-v1');
  assert.equal(await (await current.match(selected)).text(),'previous artwork');
  assert.equal(await current.match(url('app.js')),undefined);
  sw.offline();
  assert.equal(await (await sw.fetchCover('assets/collection/cover-40.webp?v=4')).text(),'previous artwork');
  assert.deepEqual(sw.downloads,[]);
});

test('artwork is loaded on demand, cached, and available without a connection',async()=>{
  const sw=worker(),cover='assets/cover-01-premium-v3.webp';
  await sw.lifecycle('install');
  sw.downloads.length=0;
  assert.equal(await (await sw.fetchCover(cover)).text(),'actual artwork');
  assert.deepEqual(sw.downloads,[url(cover)]);
  sw.offline();
  assert.equal(await (await sw.fetchCover(cover)).text(),'actual artwork');
  assert.deepEqual(sw.downloads,[url(cover)]);
});

test('first visit warm-up caches only registered active artwork',async()=>{
  const sw=worker(),cover='assets/collection/cover-106-premium-v4.webp?v=4';
  await sw.lifecycle('install');
  sw.downloads.length=0;
  await sw.lifecycle('message',{data:{type:'CACHE_ACTIVE_COVER',url:cover}});
  for(const invalid of ['https://external.invalid/image.webp','data:image/webp;base64,Zm9v','assets/made-up.webp','assets/collection/cover-41.webp?v=999']){
    await sw.lifecycle('message',{data:{type:'CACHE_ACTIVE_COVER',url:invalid}});
  }
  assert.deepEqual(sw.downloads,[url(cover)]);
  sw.offline();
  assert.equal(await (await sw.fetchCover(cover)).text(),'actual artwork');
});

test('unseen offline cover uses neutral fallback without poisoning the real artwork cache',async()=>{
  const sw=worker(),cover='assets/collection/cover-41.webp?v=4';
  sw.offline();
  const response=await sw.fetchCover(cover);
  assert.match(response.headers.get('Content-Type'),/^image\/svg\+xml/);
  assert.match(await response.text(),/<svg/);
  const cache=await sw.caches.open('unbound-days-cover-artwork-v1');
  assert.equal(await cache.match(url(cover)),undefined);
  sw.online();
  assert.equal(await (await sw.fetchCover(cover)).text(),'actual artwork');
  sw.offline();
  assert.equal(await (await sw.fetchCover(cover)).text(),'actual artwork');
});

test('if migration cannot copy artwork, the old recovery cache remains readable',async()=>{
  const sw=worker({failCopy:true}),cover='assets/cover-00-premium-v3.webp';
  const old=await sw.caches.open('unbound-days-previous');
  await old.put(url(cover),image('previous artwork'));
  await sw.lifecycle('activate');
  assert.equal((await sw.caches.keys()).includes('unbound-days-previous'),true);
  sw.offline();
  assert.equal(await (await sw.fetchCover(cover)).text(),'previous artwork');
});

test('default artwork is only loaded when selected, stays available offline and survives updates',async()=>{
 const sw=worker(),cover='assets/cover-00-premium-v3.webp',desk='a_clean_warmly_lit_top_down_angled_overhead_stil.webp';
 await sw.lifecycle('install');
 assert.equal(sw.downloads.filter(path=>path===url(cover)||path===url(desk)).length,0);
 // Simultaneous CSS/preload and active-artwork request must share one download.
 await Promise.all([sw.fetchCover(cover),sw.fetchCover(cover),sw.lifecycle('message',{data:{type:'CACHE_ACTIVE_COVER',url:cover}})]);
 await Promise.all([sw.fetchCover(desk),sw.lifecycle('message',{data:{type:'CACHE_ACTIVE_COVER',url:desk}})]);
 assert.equal(sw.downloads.filter(path=>path===url(cover)).length,1);
 assert.equal(sw.downloads.filter(path=>path===url(desk)).length,1);
 sw.offline();
 assert.equal(await (await sw.fetchCover(cover)).text(),'actual artwork');
 assert.equal(await (await sw.fetchCover(desk)).text(),'actual artwork');
 sw.online();sw.downloads.length=0;await sw.lifecycle('install');
 assert.equal(sw.downloads.filter(path=>path===url(cover)||path===url(desk)).length,0);
});

test('chosen desk assets are cached on demand and retained across app updates',async()=>{
 const sw=worker(),desk='assets/desks/walnut-props.webp';
 const old=await sw.caches.open('unbound-days-previous');
 await old.put(url(desk),image('saved desk props'));
 await sw.lifecycle('install');
 assert.ok(!sw.downloads.some(path=>path.includes('/assets/desks/')));
 await sw.lifecycle('activate');
 sw.offline();
 assert.equal(await (await sw.fetchCover(desk)).text(),'saved desk props');
 const unseen=await sw.fetchCover('assets/desks/slate-table.webp');
 assert.equal(unseen.type,'error','unseen desk falls back to its solid colour, never unrelated cover art');
 sw.online();
 assert.equal(await (await sw.fetchCover('assets/desks/slate-table.webp')).text(),'actual artwork');
 sw.offline();
 assert.equal(await (await sw.fetchCover('assets/desks/slate-table.webp')).text(),'actual artwork');
});

test('artwork fallback cannot recreate a retired cache during concurrent activation',async()=>{
 const sw=worker(),retired='unbound-days-v0.4.460';
 const old=await sw.caches.open(retired);
 await old.put(url('api/link-preview?url=synthetic-old-private-link'),new Response('synthetic obsolete metadata'));
 // Simulate an activation deleting a cache just after another request lists it.
 // CacheStorage.match(cacheName) reads an existing cache without creating one.
 sw.retireAfterListing(retired);
 assert.equal(await (await sw.fetchCover('assets/collection/cover-40.webp?v=4')).text(),'actual artwork');
 assert.equal((await sw.caches.keys()).includes(retired),false,'retired cache must not be recreated');
});

test('private preview metadata is purged even when old artwork must be retained',async()=>{
 const sw=worker({failCopy:true}),retired='unbound-days-v0.4.460',cover='assets/cover-00-premium-v3.webp';
 const old=await sw.caches.open(retired);
 const preview=url('api/link-preview?url=synthetic-old-private-link');
 await old.put(url(cover),image('previous artwork'));
 await old.put(preview,new Response('synthetic obsolete metadata'));
 await sw.lifecycle('activate');
 assert.ok((await sw.caches.keys()).includes(retired),'artwork migration failed safely');
 assert.equal(await old.match(preview),undefined,'private preview removed despite artwork copy failure');
 sw.offline();
 assert.equal(await (await sw.fetchCover(cover)).text(),'previous artwork');
});

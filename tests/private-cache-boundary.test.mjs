import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
const scope='https://example.test/preview/';
const path=p=>new URL(p,scope).href;
function fixture(){
 const cachesByName=new Map(),listeners={},network=[];
 let online=true,response=()=>new Response('public',{headers:{'Cache-Control':'public,max-age=0'}}),claimed=false;
 const key=req=>typeof req==='string'?req:req.url;
 const cacheStorage={async open(name){if(!cachesByName.has(name)){
  const entries=new Map();cachesByName.set(name,{entries,async keys(){return [...entries.keys()].map(x=>new Request(x))},async addAll(urls){for(const u of urls)entries.set(u,new Response('shell'));},
   async put(req,res){entries.set(key(req),res.clone())},async match(req){return entries.get(key(req))?.clone()},async delete(req){return entries.delete(key(req))}});}
  return cachesByName.get(name);},async keys(){return [...cachesByName.keys()]},async delete(name){return cachesByName.delete(name)},async match(){throw Error('Cross-cache fallback is forbidden')}};
 const self={location:{href:path('sw.js')},addEventListener(type,fn){listeners[type]=fn},skipWaiting:async()=>{},clients:{claim:async()=>{claimed=true}}};
 runInNewContext(source,{self,caches:cacheStorage,URL,Request,Response,fetch:async req=>{network.push(req.url);if(!online)throw Error('offline');return response(req)}});
 async function lifecycle(type){let p;listeners[type]({waitUntil(value){p=value}});await p;}
 async function fetchPath(relative,init={},nav=false){const request=new Request(path(relative),init);
  const req=nav?{url:request.url,headers:request.headers,method:request.method,cache:request.cache,mode:'navigate'}:request;
  let pending;const waits=[];listeners.fetch({request:req,respondWith(p){pending=p},waitUntil(p){waits.push(p)}});
  if(!pending)return null;
  const result=await pending;await Promise.all(waits);return result;
 }
 return {cacheStorage,cachesByName,network,lifecycle,fetchPath,setResponse(fn){response=fn},offline(){online=false},online(){online=true},get claimed(){return claimed},
 async core(){const name=(await cacheStorage.keys()).find(k=>/^unbound-days-v/.test(k));return cacheStorage.open(name);}};
}
test('all present and future API paths, auth headers, sensitive query strings and unknown routes are network-only',async()=>{
 const f=fixture();
 for(const url of ['api','api/owner-progress','api/weather?lat=1&lon=2','api/link-preview','api/google-oauth/callback','api/reminders','api/recipe-import','api/premium-audio/demo.mp3','api/future','/api/future','unknown-route','assets/planner-art/diary.webp?token=fake','?code=example','?state=example','?unknown=private','shared-note','shared-note.html']){
  assert.equal(await f.fetchPath(url),null,url);
 }
 assert.equal(await f.fetchPath('assets/planner-art/reading-room.webp?art=20261230',{headers:{Authorization:'Bearer synthetic'}}),null);
 assert.equal(await f.fetchPath('https://media.example.test/api/premium-audio/demo.mp3'),null);
 assert.equal(f.network.length,0);
});
test('normal core and lazy public art are cached and served offline, but no-store network fetch is not cached',async()=>{
 const f=fixture();await f.lifecycle('install');
 const art='assets/planner-art/reading-room.webp?art=20261230',extra='assets/planner-art/new.png';
 assert.equal(await (await f.fetchPath(art)).text(),'public');
 assert.equal(await (await f.fetchPath(extra,{cache:'no-store'})).text(),'public');
 const c=await f.core();assert.ok(await c.match(path(art)));assert.equal(await c.match(path(extra)),undefined);
 f.offline();assert.equal(await (await f.fetchPath(art)).text(),'public');
 assert.equal(await (await f.fetchPath(extra)).type,'error');
 assert.equal(await (await f.fetchPath('')).text(),'shell');
});
test('private/no-store, Vary Authorization/Cookie/star, redirect and 401 never enter shared core cache',async()=>{
 const f=fixture();await f.lifecycle('install');
 const targets=['private','no-store','auth','cookie','star','redirect','forbidden'];
 const headers=[{'Cache-Control':'private, max-age=600'},{'Cache-Control':'public, no-store'},{Vary:'Accept-Encoding, Authorization'},{Vary:'Cookie'},{Vary:'*'},null,null];
 for(let i=0;i<targets.length;i++){
  const item='assets/'+targets[i]+'.json';
  f.setResponse(()=>i===5?Response.redirect('https://other.test/login'):i===6?new Response('denied',{status:401}):new Response('synthetic private',{headers:headers[i]}));
  await f.fetchPath(item);assert.equal(await (await f.core()).match(path(item)),undefined,item);
 }
 f.offline();for(const item of targets)assert.equal((await f.fetchPath('assets/'+item+'.json')).type,'error');
});
test('a previously cached static URL becoming private loses only exact cached copy',async()=>{
 const f=fixture();await f.lifecycle('install');const a='assets/example.json',b='assets/other.json';
 await f.fetchPath(a);await f.fetchPath(b);f.setResponse(()=>new Response('private',{headers:{'Cache-Control':'private,no-store'}}));await f.fetchPath(a);
 const c=await f.core();assert.equal(await c.match(path(a)),undefined);assert.ok(await c.match(path(b)));
});
test('launch shortcuts and reminder tap load exact public shells offline without caching query URLs',async()=>{
 const f=fixture();await f.lifecycle('install');f.offline();
 for(const url of ['?quickCapture=1','?shopping=1','?quickNotes=1','?saveToIdeas=1','?shareIntakeError=1','?planning=categories','?reminderDay=2027-01-14','shared-photo-picker?use=cover','shared-photo-picker.html?use=cover','quick-capture','surveys']){
  assert.equal(await (await f.fetchPath(url,{},true)).text(),'shell',url);
  assert.equal(await (await f.core()).match(path(url)),undefined,url);
 }
 assert.equal(await f.fetchPath('?reminderDay=2027-01-14&token=synthetic',{},true),null);
});
test('activation selectively removes obsolete API and private-query entries and preserves public downloaded media',async()=>{
 const f=fixture();await f.lifecycle('install');
 const old=await f.cacheStorage.open('unbound-days-previous'),media=await f.cacheStorage.open('ringbound-nightfall-media-v1');
 await old.put(path('api/private-future'),new Response('synthetic'));
 await old.put(path('assets/fake.json?token=synthetic'),new Response('synthetic'));
 await old.put(path('assets/cover-01-premium-v3.webp'),new Response('art',{headers:{'Content-Type':'image/webp'}}));
 await media.put(path('assets/nightfall/audio/synthetic.mp3'),new Response('download'));
 await f.lifecycle('activate');assert.equal(f.claimed,true);
 assert.equal(await old.match(path('api/private-future')),undefined);
 assert.equal(await old.match(path('assets/fake.json?token=synthetic')),undefined);
 assert.equal(await (await media.match(path('assets/nightfall/audio/synthetic.mp3'))).text(),'download');
 assert.equal(await (await (await f.cacheStorage.open('unbound-days-cover-artwork-v1')).match(path('assets/cover-01-premium-v3.webp'))).text(),'art');
});
test('stale cached private responses are never returned even for known static path',async()=>{
 const f=fixture();await f.lifecycle('install');const item='assets/old.json';
 await (await f.core()).put(path(item),new Response('synthetic',{headers:{'Cache-Control':'private,no-store'}}));
 f.offline();assert.equal((await f.fetchPath(item)).type,'error');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const root='https://example.test/preview/';
const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');

async function installedResourceURLs(){
 const listeners={},core=new Set(),artwork=new Set(),cacheData=new Map();
 let installed=false;
 const self={location:{href:root+'sw.js'},addEventListener(type,handler){listeners[type]=handler},skipWaiting(){installed=true}};
 const caches={async open(key){
  assert.match(key,/^(?:unbound-days-|ringbound-narration-)/);
  if(!cacheData.has(key)){
   const entries=new Map();
   cacheData.set(key,{
    async addAll(assets){
     assert.equal(new Set(assets).size,assets.length,'Cache.addAll rejects repeated request URLs');
     for(const url of assets){core.add(url);entries.set(url,new Response('core'));}
     assert.equal(installed,false);
    },
    async match(request){return entries.get(request.url)?.clone();},
    async put(request,response){entries.set(request.url,response.clone());}
   });
  }
  return cacheData.get(key);
 }, async keys(){return [...cacheData.keys()];}};
 runInNewContext(source,{self,caches,URL,Request,Response,fetch:async request=>{
  artwork.add(request.url);
  if(request.url.includes('/narration/')){assert.equal(request.headers.get('Range'),null,'network obtains the whole recording');return new Response(request.url.includes('close-the-day')?'abcdefghij':'0123456789',{headers:{'Content-Type':'audio/mpeg'}});}
  return new Response('cover',{headers:{'Content-Type':'image/webp'}});
 }});
 let pending;listeners.install({waitUntil(promise){pending=promise}});
 await pending;
 assert.equal(installed,true);
 return {core,artwork,listeners};
}

test('offline shell precaches each absolute core URL once; no desk or cover artwork is requested',async()=>{
 const {core,artwork}=await installedResourceURLs();
 assert.ok(core.has(root));
 assert.ok([...core].some(url=>url.startsWith(root+'app.js?v=')));
 assert.ok([...core].some(url=>url.startsWith(root+'planning-builder.js?v=')));
 assert.ok([...core].some(url=>url.startsWith(root+'styles.css?v=')));
 assert.deepEqual([...artwork],[]);
});

test('offline shell contains exactly the active relative resource graph, without dead version aliases',async()=>{
 const {core}=await installedResourceURLs();
 const entries=['index.html','quick-capture.html','surveys.html','shared-note.html','shared-photo-picker.html','microsoft-calendar-return.html','onedrive-return.html'];
 const expected=new Set();
 const builtModules=new Set(['supabase-client.js','travel-extractor.js','survey-qr.js','writing-proofreader-runtime.js']);
 async function visit(specifier,base=root){
  const url=new URL(specifier,base);
  if(!url.href.startsWith(root)||expected.has(url.href))return;
  expected.add(url.href);
  if(!url.pathname.endsWith('.js'))return;
  const path=url.pathname.slice(new URL(root).pathname.length);
  if(builtModules.has(path))return; // esbuild inlines the source dependencies
  const js=await readFile(new URL('../'+path,import.meta.url),'utf8');
  // Browser-native ESM: import statements, exports from sibling modules, and
  // literal dynamic import routes. Match actual requested query strings.
  for(const match of js.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.\.?\/[^'"]+)['"]/g))await visit(match[1],url);
  for(const match of js.matchAll(/new\s+URL\(\s*['"](\.\.?\/[^'"]+\.css(?:\?v=[\w.-]+)?)['"]\s*,\s*import\.meta\.url\s*\)/g))await visit(match[1],url);
  for(const match of js.matchAll(/new\s+URL\(\s*['"](\.\/writing-proofreader-runtime\.js(?:\?v=[\w.-]+)?)['"]\s*,\s*import\.meta\.url\s*\)/g))await visit(match[1],url);
 }
 for(const entry of entries){
  await visit(entry);
  const html=await readFile(new URL('../'+entry,import.meta.url),'utf8');
  for(const match of html.matchAll(/\b(?:src|href)\s*=\s*['"]([^'"]+)['"]/g)){
   const specifier=match[1];
   // Decorative images are lazy; scripts, styles, manifests and app icons
   // are required by the shell.
   if(/\.(js|css|webmanifest)(?:\?|$)/.test(specifier)||/(?:^|\/)assets\/icon[^/]*\.(?:png|svg)(?:\?|$)/.test(specifier))await visit(specifier);
  }
 }
 // Non-import resources used by the offline shell or its existing tools:
 // manifest icons, notebook font, travel datasets
 // and the PDF worker.
 for(const specifier of ['','manifest.webmanifest','quick-capture.webmanifest','assets/recipe-thai-red-curry-paste.jpg','assets/planner-art/verdant.svg','assets/planner-art/verdant.webp','assets/plants/poinsettia.jpg','assets/plants/poinsettia-thumb.jpg','assets/plants/flaming-katy.jpg','assets/plants/flaming-katy-thumb.jpg','assets/icon-leather.svg','assets/icon-leather-192.png','assets/icon-leather-512.png','assets/caveat.ttf','data/countries.json','data/destination-stories.json','data/weather-cities.json?v=1','pdf.worker.min.mjs','third-party-notices.txt'])await visit(specifier);
 const missing=[...expected].filter(url=>!core.has(url));
 const obsolete=[...core].filter(url=>!expected.has(url));
 assert.deepEqual(missing,[],'Missing in offline precache');
 assert.deepEqual(obsolete,[],'Unused or obsolete offline precache entries');
 const modules=[...core].map(url=>new URL(url)).filter(url=>/\.(?:js|css)$/.test(url.pathname));
 assert.equal(new Set(modules.map(url=>url.pathname)).size,modules.length,'Duplicate module/style identities');
 const version=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
 assert.ok(modules.every(url=>url.searchParams.get('v')===version),'Release version drift');

});

test('travel PDF and OCR code is deferred until document extraction, but remains in the offline package',async()=>{
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.doesNotMatch(app,/^import[^\n]*from\s+['"][^'"]*travel-extractor\.js/m);
 assert.match(app,/extractor: async[^\n]*await import\(['"]\.\/travel-extractor\.js\?v=/);
 const {core}=await installedResourceURLs();
 assert.ok([...core].some(url=>url.startsWith(root+'travel-extractor.js?v=')));
 assert.ok(core.has(root+'pdf.worker.min.mjs'));
});

test('the desk availability probe does not request a second version of the image at boot',async()=>{
 const desk=await readFile(new URL('../desk-background.js',import.meta.url),'utf8');
 assert.doesNotMatch(desk,/deskProbe\.src\s*=\s*deskAsset\s*\+/);
 assert.match(desk,/button\.addEventListener\('click',\(\)=>\{if\(!deskProbe\.hasAttribute\('src'\)\)deskProbe\.src=deskAsset;/);
});

test('OAuth callback, broker and private link preview routes never use service-worker response cache',async()=>{
 const {listeners}=await installedResourceURLs();
 for(const path of ['api/google-oauth/callback?code=one&state=two','api/google-oauth/callback','?google-broker=connected','onedrive-return.html?code=one&state=two','api/link-preview?url=https%3A%2F%2Fexample.org%2Fprivate']){
  let intercepted=false;listeners.fetch({request:new Request(root+path),respondWith(){intercepted=true;}});assert.equal(intercepted,false,path);
 }
});


test('the founder portrait is only downloaded on demand and cached for repeat viewing',async()=>{
 const {core,artwork,listeners}=await installedResourceURLs(),portrait=root+'assets/ringbound-founder.webp';
 assert.equal(core.has(portrait),false);
 assert.equal(artwork.has(portrait),false);
 for(let i=0;i<2;i++){
  let response;listeners.fetch({request:new Request(portrait),respondWith(value){response=value;},waitUntil(){}});
  assert.equal((await response).headers.get('Content-Type'),'image/webp');
 }
 assert.deepEqual([...artwork],[portrait]);
 assert.ok((await readFile(new URL('../assets/ringbound-founder.webp',import.meta.url))).length<120*1024);
});

test('Open the Day recording is fetched lazily once and serves valid cached byte ranges',async()=>{
 const {core,artwork,listeners}=await installedResourceURLs();
 const audio=root+'assets/narration/open-the-day.mp3?v=580c3d04';
 assert.equal(core.has(audio),false);assert.equal(artwork.has(audio),false);
 const request=async range=>{let pending;listeners.fetch({request:new Request(audio,{headers:range?{Range:range}:{}}),respondWith(value){pending=value;}});return await pending;};
 const first=await request('bytes=0-1');assert.equal(first.status,206);assert.equal(first.headers.get('Content-Range'),'bytes 0-1/10');assert.equal(await first.text(),'01');
 const seek=await request('bytes=4-');assert.equal(seek.status,206);assert.equal(seek.headers.get('Content-Length'),'6');assert.equal(await seek.text(),'456789');
 const tail=await request('bytes=-3');assert.equal(tail.status,206);assert.equal(await tail.text(),'789');
 const invalid=await request('bytes=10-');assert.equal(invalid.status,416);assert.equal(invalid.headers.get('Content-Range'),'bytes */10');
 const full=await request();assert.equal(full.status,200);assert.equal(await full.text(),'0123456789');
 assert.deepEqual([...artwork],[audio],'one whole audio fetch; subsequent range reads use the cache');
});

test('Open and Close recordings are lazy, cache independently, and never share in-flight data',async()=>{
 const {core,artwork,listeners}=await installedResourceURLs();
 const open=root+'assets/narration/open-the-day.mp3?v=580c3d04',close=root+'assets/narration/close-the-day.mp3?v=716d7242';
 assert.equal(core.has(open),false);assert.equal(core.has(close),false);
 const request=url=>{let pending;listeners.fetch({request:new Request(url,{headers:{Range:'bytes=0-2'}}),respondWith(value){pending=value;}});return pending;};
 const [a,b]=await Promise.all([request(open),request(close)]);
 assert.equal(a.status,206);assert.equal(b.status,206);assert.equal(await a.text(),'012');assert.equal(await b.text(),'abc');
 assert.equal(await (await request(close)).text(),'abc');
 assert.deepEqual(new Set(artwork),new Set([open,close]));
});

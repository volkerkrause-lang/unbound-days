import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

test('offline shell precaches each absolute URL once before activating',async()=>{
 const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
 const listeners={},requests=[];
 let installed=false;
 const root='https://example.test/preview/';
 const self={location:{href:root+'sw.js'},addEventListener(type,handler){listeners[type]=handler},skipWaiting(){installed=true}};
 const caches={async open(key){
  assert.match(key,/^unbound-days-/);
  return {async addAll(assets){
   assert.equal(new Set(assets).size,assets.length,'Cache.addAll rejects repeated request URLs');
   requests.push(...assets);
   assert.equal(installed,false);
  }};
 }};
 runInNewContext(source,{self,caches,URL});
 let result;listeners.install({waitUntil(promise){result=promise}});
 await result;
 assert.equal(installed,true);
 assert.ok(requests.includes(root));
 assert.ok(requests.some(url=>url.startsWith(root+'app.js?v=')));
 assert.ok(requests.some(url=>url.startsWith(root+'planning-builder.js?v=')));
 assert.ok(requests.some(url=>url.startsWith(root+'styles.css?v=')));
});

test('offline precache contains the versioned notebook startup module graph',async()=>{
 const root='https://example.test/';
 const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
 const cache=new Set(),listeners={};
 const self={location:{href:root+'sw.js'},addEventListener(type,handler){listeners[type]=handler},skipWaiting(){}};
 runInNewContext(source,{self,URL,caches:{open:async()=>({addAll:async assets=>assets.forEach(url=>cache.add(url))})}});
 let pending;listeners.install({waitUntil(promise){pending=promise}});await pending;
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const roots=[...html.matchAll(/<script type="module" src="([^"]+)"/g)].map(m=>m[1]);
 assert.ok(roots.length>0);
 const visited=new Set();
 async function visit(url){
  if(visited.has(url.href))return;
  visited.add(url.href);
  assert.ok(cache.has(url.href),'Missing in offline precache: '+url.pathname+url.search);
  if(['/supabase-client.js','/travel-extractor.js'].includes(url.pathname))return; // Self-contained build outputs.
  const js=await readFile(new URL('..'+url.pathname,import.meta.url),'utf8');
  // Notebook modules are browser-native; include versioned static imports and literal lazy routes.
  for(const match of js.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.\.?\/[^'"]+)['"]/g))await visit(new URL(match[1],url));
 }
 for(const specifier of roots)await visit(new URL(specifier,root));
});

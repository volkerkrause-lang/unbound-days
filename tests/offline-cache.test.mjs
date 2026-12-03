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

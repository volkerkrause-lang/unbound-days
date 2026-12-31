import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {nightfallVideoScenes} from '../nightfall-video-scenes.js';
import {nightfallSounds,nightfallStories} from '../nightfall-catalogue.js';

test('all original stories and sounds have exact bounded video assets',()=>{
 assert.deepEqual(Object.keys(nightfallVideoScenes).sort(),[...nightfallSounds,...nightfallStories].map(a=>a.id).sort());
 let total=0;
 for(const [id,clip] of Object.entries(nightfallVideoScenes)){
  assert.equal(clip.url,'./assets/nightfall/video/'+id+'-loop-v1.mp4');
  const file=new URL('../'+clip.url.slice(2),import.meta.url);
  assert.equal(statSync(file).size,clip.bytes);assert.ok(clip.bytes>0&&clip.bytes<5*1024*1024);
  assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),clip.sha256);
  assert.ok(clip.seconds>=12&&clip.seconds<=42);total+=clip.bytes;
 }
 assert.ok(nightfallVideoScenes['night-train'].seconds>=30);
 assert.ok(nightfallVideoScenes['midnight-express'].seconds>=24);
 assert.ok(nightfallVideoScenes.selene.seconds>=24);
 assert.ok(total<50*1024*1024,'bounded compact aggregate');
});
test('service worker video allowlist exactly matches playback and never pre-caches the clips',()=>{
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 const match=sw.match(/\/\* NIGHTFALL_VIDEO_ALLOWLIST_BEGIN \*\/\s*const NIGHTFALL_VIDEO_BYTES=Object\.freeze\((\{[^\n]*\})\);/);
 assert.ok(match);
 const allowlist=JSON.parse(match[1]);
 assert.deepEqual(allowlist,Object.fromEntries(Object.values(nightfallVideoScenes).map(v=>[v.url,v.bytes])));
 const beforeFetch=sw.slice(0,sw.indexOf('/* NIGHTFALL_VIDEO_ALLOWLIST_BEGIN */'))+sw.slice(sw.indexOf('/* NIGHTFALL_VIDEO_ALLOWLIST_END */'),sw.indexOf('const scopeURL'));
 for(const url of Object.keys(allowlist))assert.ok(!beforeFetch.includes(url));
});

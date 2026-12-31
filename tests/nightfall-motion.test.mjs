import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nightfallMotion,animatedNightfallIds} from '../nightfall-motion.js';
import {nightfallSounds,nightfallStories} from '../nightfall-catalogue.js';
const all=[...nightfallSounds,...nightfallStories];
test('all twenty original illustrations have distinct, bounded, silent motion with exact local artwork',()=>{
 assert.deepEqual([...animatedNightfallIds].sort(),all.map(a=>a.id).sort());
 for(const a of all){
  const full=nightfallMotion(a,{full:true}),inline=nightfallMotion(a);
  assert.match(full,new RegExp('data-nf-motion="'+a.id+'"'));assert.match(full,/viewBox="0 0 512 512" preserveAspectRatio="xMidYMid meet"/);assert.match(inline,/xMidYMid slice/);
  assert.match(full,/nf-cine-moving/);assert.doesNotMatch(full,/<(?:audio|video|canvas|script)\b|https?:\/\//);
  assert.ok(full.length<18000,a.id+' motion markup stays small');
  for(const match of full.matchAll(/href="([^"]+)"/g))assert.equal(match[1],a.cover);
  const ids=[...full.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
  const other=new Set([...inline.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]));assert.ok(ids.every(x=>!other.has(x)),'inline and screen masks never collide');
 }
});
test('key natural scenes contain the expected animated local regions',()=>{
 const motion=id=>nightfallMotion(all.find(a=>a.id===id));
 assert.match(motion('rain-window'),/nf-cine-drop/);assert.match(motion('rain-window'),/<clipPath/);
 assert.match(motion('hearth'),/nf-cine-fire/);assert.match(motion('hearth'),/nf-cine-ember/);
 assert.match(motion('moonlit-ocean'),/nf-cine-water/);assert.match(motion('moonlit-ocean'),/nf-cine-drift/);
 assert.match(motion('bookshop'),/nf-cine-drop/);assert.match(motion('whispering-fountains'),/nf-cine-ring/);
 assert.equal(nightfallMotion({id:'rain-window',cover:'https://untrusted.invalid/image.webp'}),'<div class="nf-motion" aria-hidden="true"></div>');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {nightfallStories,nightfallSounds} from '../nightfall-catalogue.js';
const root=new URL('../',import.meta.url);
const hash=b=>createHash('sha256').update(b).digest('hex');
const all=[...nightfallStories,...nightfallSounds];
test('Nightfall has ten distinct story and ten genuine sound catalogue records',async()=>{
 assert.equal(nightfallStories.length,10);assert.equal(nightfallSounds.length,10);
 assert.equal(new Set(all.map(x=>x.id)).size,20);assert.equal(new Set(all.map(x=>x.cover)).size,20);
 for(const item of all){
  assert.ok(item.title&&item.description&&item.theme&&item.cover);
  const image=await readFile(new URL(item.cover,root));assert.equal(image.toString('ascii',0,4),'RIFF');assert.equal(image.toString('ascii',8,12),'WEBP');
  if(item.ready){assert.match(item.sha256,/^[a-f0-9]{64}$/);assert.ok(item.duration>0&&item.bytes>0&&item.provenance);
   const audio=await readFile(new URL(item.src,root));assert.equal(audio.length,item.bytes);assert.equal(hash(audio),item.sha256);
   assert.ok(audio.toString('ascii',0,3)==='ID3'||audio[0]===255,'real MP3 header');
  }else{assert.equal(item.src,'','pending titles do not reference unavailable/dummy sound');assert.equal(item.bytes,0);}
 }
 assert.ok(nightfallSounds.every(x=>x.ready&&x.loop));
 for(const story of nightfallStories){assert.ok(story.transcript&&story.behind&&story.words>0,'reviewed story manuscript available');const transcript=await readFile(new URL(story.transcript,root));assert.equal(hash(transcript),story.provenance.story?.scriptSha256||story.provenance.scriptSha256);}

});
test('material is on demand and not part of the service-worker install graph',async()=>{
 const worker=await readFile(new URL('sw.js',root),'utf8');
 const precache=worker.split('/* CORE_ASSET_LIST_BEGIN */')[1].split('/* CORE_ASSET_LIST_END */')[0];
 assert.doesNotMatch(precache,/assets\/nightfall\/audio\//);
 assert.doesNotMatch(precache,/assets\/nightfall\/covers\//);
});

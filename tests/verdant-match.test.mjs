import assert from 'node:assert/strict';
import test from 'node:test';
import {findPerfectPlants,plantMatchCatalog,plantMatchSafetyNote} from '../verdant-match.js';

test('plant finder profiles cover indoor, balcony and garden with source links and care data',()=>{
 assert.ok(plantMatchCatalog.length>=12);
 assert.equal(new Set(plantMatchCatalog.map(p=>p.id)).size,plantMatchCatalog.length);
 for(const p of plantMatchCatalog){
  for(const k of ['common','scientific','light','humidity','temperature','soil','growth','repot','toxicity','icon'])assert.ok(p[k],k);
  assert.ok(p.waterDays>0);
  assert.ok(p.sources.some(s=>/^https:\/\/www\.rhs\.org\.uk\//.test(s)));
  if(p.petSafe)assert.ok(p.sources.some(s=>s.includes('aspca.org')));
 }
 assert.match(plantMatchSafetyNote,/not safe to eat/);
 assert.match(plantMatchSafetyNote,/UK climate/);
});
test('filtering by actual daylight, experience and room fit',()=>{
 const result=findPerfectPlants({location:'indoor',light:'low light',experience:'beginner',room:'bedroom'});
 assert.ok(result.length>=3);
 assert.ok(result.every(p=>p.lights.includes('low')&&p.locations.includes('indoor')&&p.difficulty==='beginner'));
 assert.equal(result.some(p=>p.id==='jade'),false);
 assert.equal(result.some(p=>p.id==='orchid'),false);
 assert.ok(result[0].matchReasons.length>=2);
 assert.deepEqual(findPerfectPlants({location:'indoor',light:'no daylight'}),[]);
 assert.deepEqual(findPerfectPlants({room:'windowless bathroom'}),[]);
});
test('pet-friendly matching excludes toxic and unknown profiles rather than guessing',()=>{
 for(const request of [
  {location:'indoor',light:'low light'},
  {location:'balcony',light:'full sun'},
  {location:'garden',light:'partial shade'},
  {location:'balcony',light:'shade'}
 ]){
  const result=findPerfectPlants({...request,petSafe:true});
  assert.ok(result.length>0);
  assert.ok(result.every(p=>p.petSafe===true&&p.sources.some(s=>s.includes('aspca.org'))));
  assert.ok(result.every(p=>!['snake-plant','peace-lily','english-lavender','hart-tongue'].includes(p.id)));
 }
});
test('balcony sun and shaded garden return different, relevant matches',()=>{
 const sun=findPerfectPlants({location:'balcony',light:'full sun'});
 const shade=findPerfectPlants({location:'garden',light:'shade'});
 assert.ok(sun.some(p=>p.id==='rosemary'));
 assert.ok(shade.some(p=>p.id==='hart-tongue'));
 assert.ok(!shade.some(p=>p.id==='rosemary'));
 assert.ok(!sun.some(p=>p.locations.includes('indoor')));
 assert.ok(sun.every(p=>p.matchReasons.includes('Suitable for container growing.')));
});
test('results are deterministic, limited, and do not mutate original catalogue',()=>{
 const opts={location:'indoor',light:'indirect',experience:'experienced',limit:2};
 const before=JSON.stringify(plantMatchCatalog);
 const a=findPerfectPlants(opts),b=findPerfectPlants(opts);
 assert.deepEqual(a,b);
 assert.equal(a.length,2);
 assert.ok(a[0].score>=a[1].score);
 assert.equal(JSON.stringify(plantMatchCatalog),before);
 assert.deepEqual(findPerfectPlants({...opts,limit:0}),[]);
});

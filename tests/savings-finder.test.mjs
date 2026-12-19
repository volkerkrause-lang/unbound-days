import test from 'node:test';
import assert from 'node:assert/strict';
import {resources,groups,profileFlags} from '../savings-finder-data.js';
import {matchesProfile} from '../savings-finder.js';
const byId=id=>resources.find(item=>item.id===id);
test('the directory links to official HTTPS resources and uses unique stable IDs',()=>{
 assert.equal(new Set(resources.map(r=>r.id)).size,resources.length);
 for(const resource of resources){
  assert.ok(Object.hasOwn(groups,resource.group));assert.equal(new URL(resource.url).protocol,'https:');
  assert.ok(resource.requires.every(flag=>Object.hasOwn(profileFlags,flag)));
  assert.ok(resource.terms&&resource.summary&&resource.title&&resource.badge);
 }
 assert.equal(resources.filter(r=>r.group==='testing').length,4);
 assert.ok(resources.filter(r=>r.group==='research').length>=8);
});
test('membership, state pension and London residence are separate eligibility filters',()=>{
 assert.equal(matchesProfile(byId('asda-blue'),{nhs:true}),false);
 assert.equal(matchesProfile(byId('asda-blue'),{blue:true}),true);
 assert.match(byId('asda-blue').terms,/10% discount was not verified/);
 assert.equal(matchesProfile(byId('oyster60'),{age60:true,greenwich:true}),false);
 assert.equal(matchesProfile(byId('oyster60'),{age60:true,london:true}),true);
 assert.equal(matchesProfile(byId('oyster60'),{age60:true,london:true,pension:true}),false);
 assert.equal(matchesProfile(byId('freedom-pass'),{age60:true,london:true}),false);
 assert.equal(matchesProfile(byId('freedom-pass'),{london:true,pension:true}),true);
 assert.equal(matchesProfile(byId('senior-railcard'),{pension:true}),true);
 assert.equal(matchesProfile(byId('student-oyster'),{student:true}),false);
 assert.equal(matchesProfile(byId('student-oyster'),{student:true,london:true}),true);
});

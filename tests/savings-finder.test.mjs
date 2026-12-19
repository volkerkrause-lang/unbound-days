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

test('actual savings and income stay separate by period and category',async()=>{
 const {trackerTotals}=await import('../savings-finder.js');
 assert.deepEqual(trackerTotals([
  {date:'2026-12-16',pence:300,kind:'saving',group:'free'},
  {date:'2026-07-01',pence:1500,kind:'saving',group:'bills'},
  {date:'2026-12-11',pence:2400,kind:'income',group:'research'},
  {date:'2027-01-01',pence:9999,kind:'saving',group:'free'}
 ],'2026-12-19'),{month:300,year:1800,earnings:2400,categories:{free:300,bills:1500}});
});
test('separate savings edits and deterministic calendar IDs merge across notebook copies',async()=>{
 const {notebookContent,mergeNotebook}=await import('../sync.js');
 const base=notebookContent({entries:{'savings:shortlist:x':'yes'},settings:{}});
 const local=structuredClone(base),remote=structuredClone(base);
 local.entries['savings:profile:nhs']='yes';
 remote.entries['savings:actual:x:2026-12-19:saving']='{"pence":500}';
 const task={id:'savings-x-2026-12-29-expiry',date:'2026-12-29',title:'Offer expiry',listId:'local'};
 local.tasks.push(task);remote.tasks.push(task);
 const merged=mergeNotebook(base,local,remote);
 assert.equal(merged.conflicts.length,0);
 assert.equal(merged.data.entries['savings:profile:nhs'],'yes');
 assert.equal(merged.data.entries['savings:actual:x:2026-12-19:saving'],'{"pence":500}');
 assert.equal(merged.data.tasks.length,1);
});

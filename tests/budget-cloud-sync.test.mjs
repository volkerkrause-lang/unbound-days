import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudContent,reconcile} from '../account-sync.js';

const budgetKey='budget:household-budget:data';
const baseBudget={version:1,active:'2026-11',months:{'2026-11':{name:'November',categories:[{id:'bills',name:'Bills',kind:'expense',items:[{id:'rent',name:'Rent',planned:90000,frequency:'Monthly'}]}]}},goals:[],debts:[]};
const stateWith=budget=>({version:1,events:[],tasks:[],notes:[],collections:[],habits:[],travel:{trips:[],bookings:[],activities:[],ideaLinks:[],checklists:[],budgetEntries:[],attachments:[]},entries:{[budgetKey]:JSON.stringify(budget)},ink:{},trash:[],bookmarks:[],settings:{}});
const empty=()=>({version:1,events:[],tasks:[],notes:[],collections:[],habits:[],travel:{trips:[],bookings:[],activities:[],ideaLinks:[],checklists:[],budgetEntries:[],attachments:[]},entries:{},ink:{},trash:[],bookmarks:[],settings:{}});

test('budget snapshots are decoded into structured values for ID-based cloud merging',()=>{
 const content=cloudContent(stateWith(baseBudget));
 assert.deepEqual(content.entries[budgetKey],baseBudget);
});

test('an offline deletion merges against an unchanged cloud copy without restoring the deleted entry',()=>{
 const local=stateWith({...baseBudget,months:{...baseBudget.months,'2026-11':{...baseBudget.months['2026-11'],categories:[{...baseBudget.months['2026-11'].categories[0],items:[]}]}}});
 local._cloud={base:cloudContent(stateWith(baseBudget))};
 const remote={data:cloudContent(stateWith(baseBudget)),revision:8};
 const merged=reconcile(local,remote,empty());
 assert.deepEqual(merged.data.entries[budgetKey].months['2026-11'].categories[0].items,[]);
 assert.equal(merged.conflicts.length,0);
});

test('simultaneous edits to the same budget field remain explicit conflicts',()=>{
 const localBudget=structuredClone(baseBudget),remoteBudget=structuredClone(baseBudget);
 localBudget.months['2026-11'].categories[0].items[0].planned=95000;
 remoteBudget.months['2026-11'].categories[0].items[0].planned=100000;
 const local=stateWith(localBudget);local._cloud={base:cloudContent(stateWith(baseBudget))};
 const merged=reconcile(local,{data:cloudContent(stateWith(remoteBudget)),revision:9},empty());
 assert.equal(merged.conflicts.length,1);
 assert.deepEqual(merged.conflicts[0].path,['entries',budgetKey,'months','2026-11','categories','bills','items','rent','planned']);
});

test('budget reorder survives when the other device still has the base order',()=>{
 const base=structuredClone(baseBudget),localBudget=structuredClone(baseBudget),items=localBudget.months['2026-11'].categories[0].items;
 items.push({id:'water',name:'Water',planned:5000,frequency:'Monthly'});items.reverse();
 const local=stateWith(localBudget);local._cloud={base:cloudContent(stateWith(base))};
 const merged=reconcile(local,{data:cloudContent(stateWith(base)),revision:10},empty());
 assert.deepEqual(merged.data.entries[budgetKey].months['2026-11'].categories[0].items.map(x=>x.id),['water','rent']);
});

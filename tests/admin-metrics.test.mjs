import test from 'node:test';import assert from 'node:assert/strict';
import {buildAdminMetrics} from '../scripts/admin-metrics.mjs';
import {validateAdminSummary} from '../functions/lib/admin-summary.js';
const now='2026-12-30T07:00:00Z';
const previous={schema:1,updatedAt:now,services:Object.fromEntries(['r2','d1','supabase','github'].map(k=>[k,{status:'unavailable',asOf:null,metrics:{}}])),messages:[],costs:{},users:{active:null,registered:null,sessions:null,heartbeatAt:null}};
test('measured usage stays separate from invoice and unverified totals',()=>{
 const next=buildAdminMetrics({previous,now,cloudflare:{observedAt:now,r2:{storageBytes:5e7,classA:100,classB:200},d1:{databaseBytes:65536,rowsRead:0,rowsWritten:0}},github:{observedAt:now,repository:{private:false,archived:false,disabled:false},rate:{remaining:4999,limit:5000},artifacts:5e8,cache:{bytes:1e8},billing:null}});
 assert.ok(validateAdminSummary(next));assert.equal(next.services.r2.status,'healthy');assert.equal(next.services.d1.status,'watch');assert.match(next.costs.estimated,/Total unavailable/);assert.match(next.services.github.metrics.actions,/unavailable/);assert.equal(next.users.active,null);
});
test('thresholds give warnings without asserting a charge; failures retain last observed data',()=>{
 const first=buildAdminMetrics({previous,now,cloudflare:{observedAt:now,r2:{storageBytes:11e9,classA:2,classB:3},d1:{databaseBytes:65536,rowsRead:4500000,rowsWritten:0}},github:{observedAt:now,repository:{private:false},artifacts:54e9,cache:{bytes:11e9},rate:{remaining:2,limit:5000},billing:[{unit:'minutes',quantity:100,net:1.25}]}});
 assert.equal(first.services.r2.status,'action-needed');assert.ok(first.messages.some(m=>m.id==='github-metered-spend'));assert.ok(first.messages.some(m=>m.id==='r2-usage-threshold'));assert.match(first.costs.overage,/unavailable/);
 const next=buildAdminMetrics({previous:first,now:'2026-12-30T08:00:00Z',cloudflare:null,github:null});
 assert.ok(validateAdminSummary(next));assert.equal(next.services.r2.asOf,now);assert.equal(next.services.r2.status,'action-needed');assert.ok(next.messages.some(m=>m.id==='r2-metrics-unavailable'));assert.ok(next.messages.some(m=>m.id==='r2-usage-threshold'));
});

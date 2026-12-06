import test from 'node:test';
import assert from 'node:assert/strict';
import {packingLuggage,cabinLiquidCheck} from '../pack-go.js';

test('luggage selections remain separate by trip and traveller',()=>{
 const entries={'form:a:pack:luggage-person-1':'personal,cabin','form:a:pack:luggage-person-2':'checked,unknown'};
 assert.deepEqual(packingLuggage(entries,'a','person-1'),['personal','cabin']);
 assert.deepEqual(packingLuggage(entries,'a','person-2'),['checked']);
 assert.deepEqual(packingLuggage(entries,'b','person-1'),[]);
});

test('liquid check uses container capacity and does not assume every toiletry is liquid',()=>{
 assert.deepEqual(cabinLiquidCheck('Shampoo'),{ml:null,over100:false});
 assert.deepEqual(cabinLiquidCheck('Shampoo 100ml'),{ml:100,over100:false});
 assert.deepEqual(cabinLiquidCheck('Shampoo 0.15 L',{bag:'personal'}),{ml:150,over100:true});
 assert.deepEqual(cabinLiquidCheck('Perfume',{bag:'cabin',capacity:'120'}),{ml:120,over100:true});
 for(const name of ['Solid shampoo','Reusable water bottle','Toothbrush','Antihistamine tablets'])assert.equal(cabinLiquidCheck(name),null);
 assert.equal(cabinLiquidCheck('Toothpaste',{bag:'checked'}),null);
});

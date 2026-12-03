import test from 'node:test';
import assert from 'node:assert/strict';
import {addComponent,blankDefinition,parseDefinition,serialiseDefinition} from '../planning-builder.js';
test('new choice defaults round-trip with stable option identities, regardless of their labels',()=>{
 let def=blankDefinition();
 for(const type of ['dropdown','multiple-choice','status','checkbox','short-text','slider','date','time'])def=addComponent(def,type,type+'-one');
 const status=def.components.find(c=>c.type==='status');
 const id=status.items[0].id;
 status.items[0].label='Waiting for confirmation';
 assert.deepEqual(parseDefinition(serialiseDefinition(def)),def);
 assert.equal(status.items[0].id,id);
 assert.equal(def.components.find(c=>c.type==='time').items.length,0);
 status.items.push({...status.items[0]});
 assert.equal(parseDefinition(serialiseDefinition(def)),null);
});

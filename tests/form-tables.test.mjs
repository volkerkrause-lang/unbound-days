import test from 'node:test';
import assert from 'node:assert/strict';
import {readTableOrder,tableVisibleRows,tableAggregate,tableBase,tableCell} from '../form-tables.js';
import {parseDefinition,serialiseDefinition,addComponent,blankDefinition} from '../planning-builder.js';

test('repeatable rows distinguish empty, intentionally removed and malformed structures',()=>{
 assert.deepEqual(readTableOrder(undefined),[]);
 assert.deepEqual(readTableOrder('[]'),[]);
 assert.equal(readTableOrder('{"rows":[]}'),null);
 assert.equal(readTableOrder('["row-1","row-1"]'),null);
 assert.equal(readTableOrder('["unsafe id"]'),null);
 const base=tableBase('form-1','table-1'),order=readTableOrder('["row-1","row-2"]');
 const entries={[base+':removed:row-1']:'yes',[tableCell(base,'row-1','col-1')]:'Keep old answer'};
 assert.deepEqual(tableVisibleRows(order,base,key=>entries[key]),['row-2']);
 assert.equal(entries[tableCell(base,'row-1','col-1')],'Keep old answer');
 assert.equal(addComponent(blankDefinition(),'table','t').components[0].columns.length,2);
});

test('table summaries calculate over numeric values without treating blanks as zero',()=>{
 const values=['2.5','',0,'3.5'];
 for(const [op,value] of Object.entries({sum:6,average:2,min:0,max:3.5,count:3})){
  assert.deepEqual(tableAggregate(values,op),{ok:true,value});
 }
 assert.equal(tableAggregate([''],'sum').message,'—');
 assert.match(tableAggregate(['invalid'],'sum').message,/Check numeric/);
});

test('stable column identities and hidden columns are kept in reusable structure',()=>{
 const definition=addComponent(blankDefinition(),'table','items');
 definition.components[0].columns[0].hidden=true;
 assert.deepEqual(parseDefinition(serialiseDefinition(definition)),definition);
 assert.ok(!JSON.stringify(definition).includes(':cell:'));
});

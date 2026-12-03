import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateFormResults,displayFormCalculation,readFormNumber} from '../form-calculations.js';
const num=(id,type='number')=>({type,id});
const calc=(id,op,left,right)=>({type:'calculation',id,formula:{op,left,right}});
const evaluate=(fields,answers={})=>calculateFormResults(fields,id=>answers[id]);

test('numeric fields handle decimals, zero and finite signed values distinctly from missing data',()=>{
 assert.deepEqual(readFormNumber('0'),{ok:true,value:0});
 assert.deepEqual(readFormNumber('-10.25'),{ok:true,value:-10.25});
 assert.equal(readFormNumber('').code,'empty');
 assert.equal(readFormNumber(' ' ).code,'empty');
 assert.equal(readFormNumber('£9').code,'invalid');
 assert.equal(readFormNumber('0x10').code,'invalid');
 assert.equal(readFormNumber('1e999').code,'range');
});

test('calculations use field identities, chain results and never alter source data',()=>{
 const fields=[num('price','currency'),num('tax','percentage'),num('qty'),calc('subtotal','multiply','price','qty'),
  calc('tax-amount','percentOf','tax','subtotal'),calc('total','add','subtotal','tax-amount'),
  calc('difference','subtract','total','subtotal'),calc('unit-cost','divide','total','qty')];
 const answers={price:'20.50',tax:'10',qty:'3'},results=evaluate(fields,answers);
 assert.equal(results.get('subtotal').value,61.5);
 assert.equal(results.get('tax-amount').value,6.15);
 assert.equal(displayFormCalculation(results.get('total')),'67.65');
 assert.equal(displayFormCalculation(results.get('difference')),'6.15');
 assert.equal(displayFormCalculation(results.get('unit-cost')),'22.55');
 assert.equal(displayFormCalculation(evaluate([...fields].reverse(),{...answers,qty:'4'}).get('total')),'90.2');
 assert.deepEqual(answers,{price:'20.50',tax:'10',qty:'3'});
});

test('removed inputs, blank inputs, zero division and circular references never show a misleading result',()=>{
 const fields=[num('a'),num('zero'),calc('one','divide','a','zero'),calc('removed','add','absent','zero'),
  calc('empty','add','a','zero'),calc('loop-a','add','loop-b','a'),calc('loop-b','multiply','loop-a','zero'),
  calc('unsupported','constructor','a','zero'),calc('unconfigured','add','','')];
 const blank=evaluate(fields,{zero:'0'}),filled=evaluate(fields,{a:'2',zero:'0'});
 assert.equal(blank.get('empty').code,'empty');
 assert.equal(filled.get('removed').code,'removed');
 assert.equal(filled.get('one').code,'zero');
 assert.equal(filled.get('loop-a').code,'cycle');
 assert.equal(filled.get('loop-b').code,'cycle');
 assert.equal(filled.get('unsupported').code,'operation');
 assert.equal(filled.get('unconfigured').code,'missing');
});

test('calendar-day arithmetic is strict and independent of daylight-saving changes',()=>{
 const fields=[num('out','date'),num('return','deadline'),num('ordinary'),calc('days','daysBetween','out','return')];
 assert.equal(evaluate(fields,{out:'2027-03-27',return:'2027-03-29'}).get('days').value,2);
 assert.equal(evaluate(fields,{out:'2027-03-29',return:'2027-03-27'}).get('days').value,-2);
 assert.equal(evaluate(fields,{out:'2027-02-30',return:'2027-03-01'}).get('days').code,'date');
 assert.equal(evaluate([...fields,calc('bad','daysBetween','out','ordinary')],{}).get('bad').code,'type');
});

test('monthly and annual equivalents use one source and can depend on a live table result',()=>{
 let summary=20;
 const fields=[{type:'table-summary',id:'table:prices:cost',read:()=>({ok:true,value:summary})},calc('year','annual','table:prices:cost',''),calc('month','monthly','year','')];
 assert.equal(evaluate(fields).get('year').value,240);
 assert.equal(evaluate(fields).get('month').value,20);
 summary=17.5;
 assert.equal(evaluate(fields).get('year').value,210);
});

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

test('savings and repayment forecasts use three sources and remain chainable numeric values',()=>{
 const savings={...calc('savings','monthsToSave','saved','target'),formula:{op:'monthsToSave',left:'saved',right:'target',third:'monthly'}};
 const debt={...calc('debt','monthsToRepay','balance','payment'),formula:{op:'monthsToRepay',left:'balance',right:'payment',third:'apr'}};
 const fields=[...['saved','target','monthly','balance','payment'].map(id=>num(id,'currency')),num('apr','percentage'),savings,debt,calc('sum','add','savings','debt')];
 const answers={saved:'200',target:'1000',monthly:'200',balance:'1200',payment:'300',apr:'12'};
 let results=evaluate(fields,answers);
 assert.equal(results.get('savings').value,4);assert.equal(results.get('debt').value,5);assert.equal(results.get('sum').value,9);
 results=evaluate(fields,{...answers,saved:'1000',monthly:'0',payment:'1'});
 assert.equal(results.get('savings').value,0);assert.equal(results.get('debt').code,'forecastInterest');
 results=evaluate(fields,{...answers,apr:''});
 assert.equal(results.get('debt').code,'empty');
 debt.formula.third='';
 assert.equal(evaluate(fields,answers).get('debt').value,4);
 fields[1].unit='USD';
 assert.equal(evaluate(fields,answers).get('savings').code,'currency');
 fields[1].unit='GBP';
 savings.formula.third='sum';
 assert.equal(evaluate(fields,answers).get('savings').code,'cycle');
});

test('visual conditional results evaluate just the selected branch and detect active cycles',()=>{
 const choice={id:'choice',type:'calculation',formula:{op:'ifGreater',left:'actual',right:'limit',third:'above',fourth:'otherwise'}};
 const cyc=calc('otherwise','add','choice','limit');
 const fields=[num('actual'),num('limit'),num('above'),choice,cyc];
 const selected=evaluate(fields,{actual:'31',limit:'30',above:'8'});
 assert.deepEqual(selected.get('choice'),{ok:true,value:8});
 assert.equal(evaluate(fields,{actual:'30',limit:'30',above:'8'}).get('choice').code,'cycle');
 assert.equal(evaluate(fields,{actual:'',limit:'30',above:'8'}).get('choice').code,'empty');
 const mixed=[{...num('actual','currency'),unit:'GBP'},{...num('limit','currency'),unit:'EUR'},num('above'),choice,cyc];
 assert.equal(evaluate(mixed,{actual:'31',limit:'30',above:'8'}).get('choice').code,'currency');
});
test('conditional layouts retain four safe numeric references and do not require inactive values',async()=>{
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 const choice={id:'choice',type:'calculation',formula:{op:'ifGreater',left:'actual',right:'limit',third:'above',fourth:'otherwise'}};
 const fields=[num('actual'),num('limit'),num('above'),num('otherwise'),choice];
 assert.equal(evaluate(fields,{actual:'0',limit:'0',above:'',otherwise:'7'}).get('choice').value,7);
 assert.equal(evaluate(fields,{actual:'1',limit:'0',above:'',otherwise:'7'}).get('choice').code,'empty');
 assert.deepEqual(templateDefinitionForTransfer({version:1,components:fields},'Example').components[4].formula,choice.formula);
});

test('selected-field summaries skip blanks, keep zero, deduplicate and preserve template references',async()=>{
 const summary=(op,sources)=>({id:'summary',type:'calculation',formula:{op,sources}});
 const sources=['a','b','c','a'],base=[num('a'),num('b'),num('c')],answers={a:'8',b:'0',c:''};
 for(const [op,expected] of [['sum',8],['average',4],['min',0],['max',8],['count',2]]){
  assert.deepEqual(evaluate([...base,summary(op,sources)],answers).get('summary'),{ok:true,value:expected});
 }
 assert.equal(evaluate([...base,summary('count',['c'])],answers).get('summary').value,0);
 assert.equal(evaluate([...base,summary('sum',['a','absent'])],answers).get('summary').code,'removed');
 assert.equal(evaluate([...base,summary('sum',['summary'])],answers).get('summary').code,'cycle');
 const circular=calc('circle','add','a','summary');
 assert.equal(evaluate([...base,circular,summary('average',['a','circle'])],answers).get('summary').code,'cycle');
 const currencies=[{...num('a','currency'),unit:'GBP'},{...num('b','currency'),unit:'EUR'}];
 assert.equal(evaluate([...currencies,summary('sum',['a','b'])],answers).get('summary').code,'currency');
 assert.equal(evaluate([...currencies,summary('count',['a','b'])],answers).get('summary').value,2);
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 const clean=templateDefinitionForTransfer({version:1,components:[...base,summary('sum',[...sources,'absent','summary'])]},'Totals');
 assert.deepEqual(clean.components[3].formula,{op:'sum',sources:['a','b','c']});
});

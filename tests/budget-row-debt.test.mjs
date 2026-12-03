import test from 'node:test';
import assert from 'node:assert/strict';
import {createBudgetPlanner,monthTotals} from '../budget-planner.js';

test('tracking debt from a budget row preserves its identity and totals, including after recording a dated balance',()=>{
 const month='2026-12',key='budget:debt-test:data';
 const bag={[key]:JSON.stringify({version:1,active:month,months:{[month]:{name:'December Budget',categories:[
  {id:'salary-cat',name:'Income',kind:'income',items:[{id:'salary',name:'Salary',planned:100000,frequency:'Monthly'}]},
  {id:'costs',name:'Commitments',kind:'expense',items:[
   {id:'other-loan',name:'Loan',planned:5000,frequency:'Monthly',fixed:true},
   {id:'specific-loan',recurringId:'specific-recurring',name:'Loan',planned:10000,frequency:'Monthly',fixed:true}
  ]}
 ]}},goals:[],debts:[]})};
 const events={},inputs={},preview={textContent:''},notices=[];
 let modal,closed=0;
 const doc=globalThis.document,FormData=globalThis.FormData;
 globalThis.document={querySelector:()=>({elements:inputs,addEventListener:(key,handler)=>{events[key]=handler;},querySelector:()=>preview})};
 globalThis.FormData=class {get(name){return inputs[name]?.value??null;}};
 try{
  const planner=createBudgetPlanner({entries:()=>bag,form:()=>'debt-test',save:()=>true,render:()=>{},
   openModal:(title,markup)=>{modal={title,markup};},closeModal:()=>{closed++;},toast:message=>notices.push(message)});
  const before=JSON.parse(bag[key]),totals=monthTotals(before.months[month]),initial=planner.render();
  assert.equal((initial.match(/data-budget-action="add-row-debt"/g)||[]).length,2,'income rows cannot acquire an inline debt');
  planner.handle({budgetAction:'add-row-debt',budgetItem:'specific-loan'});
  assert.match(modal.markup,/name="name"[^>]* value="Loan"/);
  assert.match(modal.markup,/name="repayment"[^>]* value="100.00" readonly/);
  assert.doesNotMatch(modal.markup,/name="linkedBudgetItemId"/,'a row action cannot choose or create a different repayment row');
  Object.assign(inputs,{name:{value:'Loan'},category:{value:'Personal loan'},balance:{value:'250.00'},balanceDate:{value:'2027-01-05'},nextPaymentDate:{value:'2027-02-05'}});
  events.input();
  assert.match(preview.textContent,/3 payments/);
  events.submit({preventDefault(){},stopPropagation(){}});
  assert.equal(closed,1);
  const saved=JSON.parse(bag[key]),debt=saved.debts[0];
  assert.equal(debt.linkedBudgetItemId,'specific-recurring');
  assert.equal(debt.repaymentAmount,10000);
  assert.equal(saved.months[month].categories[1].items.length,2);
  assert.equal(saved.months[month].categories[1].items[0].linkedDebtId,undefined);
  assert.equal(saved.months[month].categories[1].items[1].linkedDebtId,debt.id);
  assert.deepEqual(monthTotals(saved.months[month]),totals);
  assert.match(planner.render(),/data-budget-row-debt-summary="specific-loan">Balance owed: £250.00 as of 5 Jan 2027 · Estimated payoff: 5 Apr 2027 · 3 payments/);
  assert.doesNotMatch(planner.render(),/data-budget-row-debt-summary="other-loan"/);
  planner.handle({budgetAction:'add-row-debt',budgetItem:'specific-loan'});
  assert.equal(notices.length,1,'an already-linked row cannot acquire a second debt');

  planner.handle({budgetAction:'record-row-debt-balance',budgetDebt:debt.id});
  assert.match(modal.markup,/Balance as of/);
  Object.assign(inputs,{balance:{value:'150.00'},date:{value:'2027-02-01'}});
  events.submit({preventDefault(){},stopPropagation(){}});
  assert.equal(closed,2);
  const reopened=JSON.parse(bag[key]);
  assert.equal(reopened.debts[0].balanceDate,'2027-02-01');
  assert.equal(reopened.debts[0].payments.at(-1).balanceAfter,15000);
  assert.match(planner.render(),/Balance owed: £150.00 as of 1 Feb 2027 · Estimated payoff: 5 Mar 2027 · 2 payments/);
  assert.deepEqual(monthTotals(reopened.months[month]),totals);
 }finally{
  globalThis.FormData=FormData;
  if(doc===undefined)delete globalThis.document;else globalThis.document=doc;
 }
});

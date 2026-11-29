import test from 'node:test';
import assert from 'node:assert/strict';
import {projectDebt,monthlyRepayment,debtOverview,repaymentTimeline} from '../debt-tracker.js';

const asOf=new Date('2026-01-01T12:00:00');
const debt=overrides=>({id:'loan-1',name:'Loan',currentBalance:10000,balanceDate:'2026-01-01',repaymentAmount:3000,frequency:'Monthly',annualRate:0,status:'active',...overrides});

test('interest-free projections adjust the final payment and never go negative',()=>{
 const result=projectDebt(debt(),{asOf});
 assert.equal(result.repaymentCount,4);
 assert.equal(result.finalPayment,1000);
 assert.equal(result.totalInterest,0);
 assert.equal(result.totalPaid,10000);
 assert.equal(result.remainingBalance,0);
 assert.equal(result.rows.at(-1).balance,0);
 assert.equal(result.completionDate.toISOString().slice(0,10),'2026-05-01');
});

test('interest-bearing projections compound period interest and warn when repayments cannot reduce principal',()=>{
 const paying=projectDebt(debt({currentBalance:100000,repaymentAmount:10000,annualRate:12}),{asOf});
 assert.equal(paying.rows[0].interest,1000);
 assert.ok(paying.totalInterest>0);
 const stalled=projectDebt(debt({currentBalance:10000,repaymentAmount:100,annualRate:24}),{asOf});
 assert.match(stalled.warning,/does not cover/);
 assert.equal(stalled.completionDate,null);
});

test('a one-off payment reduces the projected principal without changing the stored balance',()=>{
 const input=debt({currentBalance:100000,repaymentAmount:10000});
 const result=projectDebt(input,{oneOff:25000,asOf});
 assert.equal(result.oneOff,25000);
 assert.equal(result.initialBalanceAfterLump,75000);
 assert.equal(result.totalPaid,100000);
 assert.equal(input.currentBalance,100000);
});

test('repayment frequencies convert to monthly equivalents',()=>{
 assert.equal(monthlyRepayment(2000,'Weekly'),8667);
 assert.equal(monthlyRepayment(2000,'Fortnightly'),4333);
 assert.equal(monthlyRepayment(2000,'Quarterly'),667);
});

test('overview and timeline retain confirmed balances and add released income cumulatively',()=>{
 const debts=[debt({id:'a',name:'A',currentBalance:5000,repaymentAmount:2500}),debt({id:'b',name:'B',currentBalance:10000,repaymentAmount:5000})];
 const overview=debtOverview(debts,asOf),timeline=repaymentTimeline(debts,asOf);
 assert.equal(overview.totalOutstanding,15000);
 assert.equal(overview.monthlyRepayments,7500);
 assert.equal(timeline.length,2);
 assert.equal(timeline.at(-1).totalMonthlyReleased,7500);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { lastWeekdayOfMonth, paydayCycleTimeline, paydayBalanceAt } from '../payday-cycle.js';

const item = (id, values = {}) => ({ id, name: id, planned: 1000, fixed: true, frequency: 'Monthly', ...values });
const month = (openingBalance, income = [], costs = []) => ({ openingBalance, categories: [
 { kind: 'income', items: income }, { kind: 'expense', items: costs }
] });

test('last weekday is calendar-safe at weekend ends, leap years and year boundaries and ignores bank holidays', () => {
 assert.equal(lastWeekdayOfMonth('2027-02'), '2027-02-26');
 assert.equal(lastWeekdayOfMonth('2027-05'), '2027-05-31'); // Monday, including when a bank holiday.
 assert.equal(lastWeekdayOfMonth('2028-02'), '2028-02-29');
 assert.equal(lastWeekdayOfMonth('2028-12'), '2028-12-29');
 const cycle = paydayCycleTimeline({}, '2028-12');
 assert.equal(cycle.startDate, '2028-12-29');
 assert.equal(cycle.endDate, '2029-01-31');
});

test('includes opening payday but allocates next payday expenses and salary to next cycle', () => {
 const data = {
  '2027-01': month(0, [item('salary', { planned: 100000 })], [item('january payday bill', { dueDay: 29 })]),
  '2027-02': month(1000, [item('salary', { planned: 100000 })], [item('february payday bill', { dueDay: 26 }), item('rent', { dueDay: 1, planned: 25000 }), item('scheduled expense', { dueDay: 5, fixed: false }), item('flexible estimate', { fixed: false })])
 };
 const startingState = JSON.stringify(data);
 const cycle = paydayCycleTimeline(data, '2027-01', { today: '2027-02-12' });
 assert.deepEqual(cycle.rows.map(row => row.dateKey), ['2027-01-29', '2027-02-01', '2027-02-05']);
 assert.deepEqual(cycle.rows[0].events.map(event => event.item.id), ['salary', 'january payday bill']);
 assert.equal(cycle.income, 100000);
 assert.equal(cycle.projectedEnd, 73000);
 assert.equal(cycle.currentBalance, 73000);
 assert.equal(cycle.futureCosts, 0);
 assert.equal(paydayBalanceAt(cycle, '2027-02-26'), null);
 assert.deepEqual(paydayBalanceAt(cycle, '2027-01-30'), {
  dateKey: '2027-01-30', balance: 99000, futureCosts: 26000, projectedEnd: 73000
 });
 const next = paydayCycleTimeline(data, '2027-02', { today: '2027-02-26' });
 assert.deepEqual(next.rows[0].events.map(event => event.item.id), ['salary', 'february payday bill']);
 assert.equal(next.currentBalance, 100000);
 assert.equal(JSON.stringify(data), startingState, 'forecast leaves month data unchanged');
});

test('missing next month projects known recurrence only, and an explicitly empty next month remains empty', () => {
 const current = month(0, [], [
  item('rent', { dueDay: 1 }),
  item('one-off', { dueDay: 2, frequency: 'One-off', dueDate: '2027-01-02' }),
  item('custom', { dueDay: 3, frequency: 'Custom' }),
  item('weekly', { dueDay: 4, frequency: 'Weekly' }),
  item('stopped', { dueDay: 5, endDate: '2027-02-04' }),
  item('quarterly', { dueDay: 6, frequency: 'Quarterly', recurringStartMonth: '2026-11' }),
  item('quarterly-inactive', { dueDay: 7, frequency: 'Quarterly', recurringStartMonth: '2027-01' })
 ]);
 let cycle = paydayCycleTimeline({ '2027-01': current }, '2027-01');
 assert.deepEqual(cycle.events.map(event => event.item.id), ['rent', 'quarterly']);
 assert.ok(cycle.events.every(event => event.projected));
 assert.deepEqual(cycle.missingMonths, ['2027-02']);
 assert.deepEqual(cycle.projectedMonths, ['2027-02']);
 cycle = paydayCycleTimeline({ '2027-01': current, '2027-02': month(null) }, '2027-01');
 assert.deepEqual(cycle.events, []);
 assert.deepEqual(cycle.missingMonths, []);
});

test('uses an existing date, clamps recurring bill days, ignores skipped rows and marks unscheduled without assuming an opening balance', () => {
 const data = {
  '2027-01': month(undefined, [item('dated', { dueDate: '2027-01-31', planned: 100000 })], [
   item('bill', { dueDay: 31, frequency: 'One-off' }),
   item('skipped', { dueDay: 31, status: 'skipped' }),
   item('cleared', { dueDayOverridden: true, dueDate: '2027-01-31' }),
   item('undated'), item('savings', { dueDay: 31, flow: 'savings' })
  ]),
  '2027-02': month(null)
 };
 const cycle = paydayCycleTimeline(data, '2027-01', { today: '2027-01-31' });
 assert.equal(cycle.rows[0].dateKey, '2027-01-31');
 assert.deepEqual(cycle.rows[0].events.map(event => event.item.id), ['dated', 'bill']);
 assert.equal(cycle.openingBalance, null);
 assert.equal(cycle.rows[0].balance, null);
 assert.equal(cycle.currentBalance, null);
 assert.equal(cycle.projectedEnd, null);
 assert.equal(cycle.futureCosts, 0);
 assert.deepEqual(cycle.unscheduled.map(event => event.item.id), ['cleared', 'undated']);
 const clamped = paydayCycleTimeline({ '2027-02': month(-1000, [], [item('day 31', { dueDay: 31 })]) },
  '2027-02', { today: '2027-02-28' });
 assert.equal(clamped.rows[0].dateKey, '2027-02-28');
 assert.equal(clamped.currentBalance, -2000);
 assert.equal(paydayBalanceAt(clamped, '2027-02-27').balance, -1000);
});

test('preserves saved fixed-day scheduling through a legacy business-date callback', () => {
 const calls = [];
 const legacyPaydayDate = (year, month, day) => {
  calls.push([year, month, day]);
  return new Date(year, month - 1, day - 1, 12);
 };
 const cycle = paydayCycleTimeline({}, '2027-01', { mode: 'fixed-day', paydayDay: 20, legacyPaydayDate });
 assert.deepEqual(calls, [[2027, 1, 20], [2027, 2, 20]]);
 assert.equal(cycle.startDate, '2027-01-19');
 assert.equal(cycle.endDate, '2027-02-19');
});


test('clearing an explicit income date puts that income back on payday',()=>{
 const salary=item('salary',{dueDayOverridden:true,dueDate:'2027-02-15',dueDay:null,planned:240000});
 const cycle=paydayCycleTimeline({'2027-02':month(0,[salary])},'2027-02');
 assert.equal(cycle.events[0].dateKey,'2027-02-26');
 assert.equal(cycle.income,240000);
});

test('a payday-linked expense follows the configured payday while numbered dates stay fixed',()=>{
 const months={
  '2027-05':month(0,[item('salary',{planned:200000})],[item('kids',{paymentTiming:'payday',dueDay:26}),item('fixed-26',{dueDay:26})]),
  '2027-06':month(0,[item('salary-june',{planned:200000})],[item('kids-june',{paymentTiming:'payday',dueDay:26}),item('fixed-26-june',{dueDay:26})])
 };
 const lastWorkingDay=(y,m)=>new Date(y,m-1,m===5?28:m===6?30:26,12);
 const cycle=paydayCycleTimeline(months,'2027-05',{mode:'fixed-day',paydayDay:31,legacyPaydayDate:lastWorkingDay});
 assert.equal(cycle.startDate,'2027-05-28');assert.equal(cycle.endDate,'2027-06-30');
 assert.deepEqual(cycle.rows.map(row=>row.dateKey),['2027-05-28','2027-06-26']);
 assert.deepEqual(cycle.rows[0].events.map(event=>event.item.id),['salary','kids']);
 assert.deepEqual(cycle.rows[1].events.map(event=>event.item.id),['fixed-26-june']);
 const next=paydayCycleTimeline(months,'2027-06',{mode:'fixed-day',paydayDay:31,legacyPaydayDate:lastWorkingDay});
 assert.deepEqual(next.rows[0].events.map(event=>event.item.id),['salary-june','kids-june']);
});

test('a November balance already including salary does not add that salary again; the cycle still reports it',()=>{
 const data={
  '2026-11':{...month(220000,[item('salary',{planned:220000})],[item('payday bill',{paymentTiming:'payday',planned:10000})]),openingBalanceTiming:'after-income'},
  '2026-12':month(0,[item('next salary',{planned:220000}),item('separate income',{planned:2000,dueDay:16,frequency:'One-off'})],[item('broadband',{dueDay:9,planned:5000})])
 };
 const cycle=paydayCycleTimeline(data,'2026-11',{today:'2026-12-04'});
 assert.equal(cycle.income,222000);
 assert.equal(cycle.currentBalance,210000);
 assert.equal(cycle.projectedEnd,207000);
 assert.equal(cycle.events.find(x=>x.item.id==='salary').includedInOpening,true);
 assert.equal(cycle.events.find(x=>x.item.id==='separate income').includedInOpening,false);
 data['2026-11'].openingBalanceTiming='before-income';
 assert.equal(paydayCycleTimeline(data,'2026-11',{today:'2026-12-04'}).currentBalance,430000);
});

test('linked December bills can use saved timing without replacing explicit dates or intentionally cleared dates',()=>{
 const data={
  '2026-11':month(0,[],[
   item('rent',{dueDay:9}),item('utility'),item('cleared',{dueDay:12}),item('changed',{dueDay:11}),item('stored date',{dueDate:'2026-11-13'}),
   item('unrelated',{dueDay:16,name:'Same label'})
  ]),
  '2026-12':month(null,[],[
   item('rent dec',{recurringId:'rent'}),item('utility dec',{recurringId:'utility',dueDay:10}),
   item('cleared dec',{recurringId:'cleared',dueDayOverridden:true}),item('changed dec',{recurringId:'changed',dueDay:22}),
   item('old dated copy',{recurringId:'stored date',dueDate:'2026-11-13'}),
   item('different',{name:'Same label'})
  ])
 };
 const source=JSON.stringify(data);
 const cycle=paydayCycleTimeline(data,'2026-11',{today:'2026-12-04'});
 assert.deepEqual(cycle.events.map(e=>[e.dateKey,e.item.id]),[
  ['2026-12-09','rent dec'],['2026-12-10','utility dec'],['2026-12-13','old dated copy'],['2026-12-22','changed dec']
 ]);
 assert.deepEqual(cycle.unscheduled.map(e=>[e.monthKey,e.item.id]),[['2026-12','cleared dec'],['2026-12','different']]);
 assert.equal(paydayBalanceAt(cycle,'2026-12-30').balance,-4000);
 assert.equal(paydayBalanceAt(cycle,'2026-12-30').futureCosts,0);
 assert.equal(JSON.stringify(data),source);
});

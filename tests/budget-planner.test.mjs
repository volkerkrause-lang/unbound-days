import test from 'node:test';
import assert from 'node:assert/strict';
import {moneyToMinor,moneyFromMinor,monthTotals,cashflowTimeline,paydayCycleTimeline,csvForMonth,savedBudgetRows,plannedBudgetReview,createBudgetPlanner,recurrenceApplies} from '../budget-planner.js';

test('money conversion uses integer minor units and rounds by entered pence',()=>{
 assert.equal(moneyToMinor('22.80'),2280);
 assert.equal(moneyToMinor('1,234.56'),123456);
 assert.equal(moneyToMinor(''),0);
 assert.equal(moneyFromMinor(1003),'10.03');
});
test('recurring entries honor start/end dates and frequency intervals',()=>{
 const quarterly={frequency:'Quarterly',recurringStartMonth:'2026-09'};
 assert.equal(recurrenceApplies(quarterly,'2026-09','2026-08'),true);
 assert.equal(recurrenceApplies(quarterly,'2026-10','2026-09'),false);
 assert.equal(recurrenceApplies(quarterly,'2026-12','2026-11'),true);
 assert.equal(recurrenceApplies({frequency:'Monthly',startDate:'2026-11-15',endDate:'2027-01-01'},'2026-10'),false);
 assert.equal(recurrenceApplies({frequency:'Monthly',startDate:'2026-11-15',endDate:'2027-01-01'},'2027-02'),false);
 assert.equal(recurrenceApplies({frequency:'One-off'},'2026-11'),false);
});
test('synthetic category totals reconcile without duplicating expenditure',()=>{
 const month={categories:[
  {kind:'income',items:[{planned:300000,actual:300000}]},
  {kind:'expense',items:[{planned:80000,actual:80000}]},
  {kind:'expense',items:[{planned:25000,actual:25000}]},
  {kind:'expense',items:[{planned:45000,actual:45000}]},
  {kind:'expense',items:[{planned:15000,actual:15000}]},
  {kind:'expense',items:[{planned:35000,actual:35000}]}
 ]};
 const result=monthTotals(month);
 assert.equal(result.remaining,100000);
 assert.equal(result.planned,200000);
});
test('transfers are excluded from cash expenditure while savings and debt are separately visible',()=>{
 const month={categories:[{kind:'income',items:[{planned:100000,actual:100000}]},{kind:'expense',items:[{planned:20000,actual:18000,flow:'cash'},{planned:5000,actual:5000,flow:'transfer'},{planned:10000,actual:10000,flow:'savings'},{planned:4000,actual:4000,flow:'debt'}]}]};
 const result=monthTotals(month);
 assert.equal(result.planned,24000);
 assert.equal(result.actual,22000);
 assert.equal(result.remaining,66000);
 assert.equal(result.actualCashflow,68000);
 assert.equal(result.savings,10000);
 assert.equal(result.debt,4000);
});
test('CSV output quotes values safely',()=>{
 const csv=csvForMonth({categories:[{name:'Home, bills',items:[{name:'Mum "support"',planned:17200,actual:0,dueDate:'',status:'planned',frequency:'Monthly',flow:'cash',notes:''}]}]});
 assert.match(csv,/"Home, bills","Mum ""support""",/);
});

test('new budget is a neutral zero-value template, never contains personal finances',()=>{
 const bag={};let writes=0;
 const planner=createBudgetPlanner({entries:()=>bag,form:()=>'starter',now:()=>new Date(2026,8,16,12),save:()=>writes++,render:()=>{},esc:value=>String(value),toast:()=>{},schedule:()=>{}});
 planner.initialise();
 const data=JSON.parse(bag['budget:starter:data']),month=data.months[data.active];
 const totals=monthTotals(month);
 assert.equal(month.sourceFigures,null);
 assert.ok(month.confirmed);
 assert.equal(month.openingBalance,null);
 assert.ok(month.categories.length>=4);
 assert.ok(month.categories.flatMap(c=>c.items).every(row=>row.planned===0&&(!row.actual||row.actual===0)));
 assert.equal(totals.income,0);assert.equal(totals.planned,0);
 assert.ok(writes>0);
 assert.doesNotMatch(planner.render(),/Check the handwritten figures/);
});
test('private saved budget remains byte-identical on initialization and rendering',()=>{
 const fixture={version:1,active:'2026-09',months:{'2026-09':{name:'Private example',currency:'GBP',openingBalance:12345,confirmed:true,mode:'planned',categories:[{id:'existing',name:'Private category',kind:'income',items:[{id:'saved-item',name:'Private saved entry',planned:98765,actual:321,fixed:false,frequency:'One-off'}]}],sourceFigures:{income:98765}}},goals:[],debts:[],updatedAt:'2026-09-16T12:00:00Z'};
 const raw=JSON.stringify(fixture),bag={'budget:private:data':raw};let writes=0;
 const planner=createBudgetPlanner({entries:()=>bag,form:()=>'private',now:()=>new Date(2026,8,16,12),save:()=>{writes++;return true;},render:()=>{},esc:String,toast:()=>{},schedule:()=>{}});
 planner.initialise();planner.render();
 assert.equal(bag['budget:private:data'],raw);assert.equal(writes,0);
});
test('savings reduce available money but are not counted as expenditure',()=>{
 const totals=monthTotals({categories:[{kind:'income',items:[{planned:200000,actual:200000}]},{kind:'expense',items:[{planned:50000,actual:40000,flow:'cash'},{planned:30000,actual:20000,flow:'savings'}]}]});
 assert.equal(totals.planned,50000);assert.equal(totals.savings,30000);assert.equal(totals.remaining,120000);assert.equal(totals.actualCashflow,140000);
});

test('cash-flow timeline includes opening balance, dated income and fixed costs, and flags missing days',()=>{
 const timeline=cashflowTimeline({openingBalance:10000,categories:[
  {name:'Income',kind:'income',items:[{name:'Salary',planned:200000,dueDay:25}]},
  {name:'Fixed commitments',kind:'expense',items:[{name:'Rent',planned:80000,fixed:true,dueDay:1},{name:'Water',planned:5000,fixed:true,dueDate:'2026-11-12'}]},
  {name:'Other',kind:'expense',items:[{name:'Flexible spending',planned:40000,fixed:false},{name:'Council tax',planned:10000,fixed:true}]}
 ]},'2026-11');
 assert.deepEqual(timeline.rows.map(x=>x.day),[1,12,25]);
 assert.equal(timeline.rows[0].balance,-70000,'balance includes the opening amount and bills paid by this date');
 assert.equal(timeline.rows[0].futureCosts,5000,'later fixed costs remain visible');
 assert.equal(timeline.rows[0].projectedEnd,125000,'forecast includes later income and fixed costs');
 assert.equal(timeline.monthEnd,125000);
 assert.equal(timeline.unscheduledCosts,10000);
 assert.equal(timeline.unscheduled.length,1);
 const explicitlyUnscheduled=cashflowTimeline({categories:[{name:'Fixed',kind:'expense',items:[{name:'Old dated bill',planned:7000,fixed:true,dueDate:'2026-11-05',dueDay:null,dueDayOverridden:true}]}]},'2026-11');
 assert.equal(explicitlyUnscheduled.rows.length,0,'clearing the day overrides a legacy full-date value');
 assert.equal(explicitlyUnscheduled.unscheduledCosts,7000);
});

test('fixed-day payday forecast aligns linked payments to the configured payday, not their stale day number',()=>{
 const months={
  '2027-05':{openingBalance:100000,categories:[
   {kind:'income',items:[{id:'salary',planned:200000}]},
   {kind:'expense',items:[{id:'kids',name:'Kids',planned:50000,fixed:false,paymentTiming:'payday',dueDay:26},{id:'skip-kids',planned:1500,paymentTiming:'payday',status:'skipped'},{id:'fixed-26',name:'Fixed 26th',planned:10000,fixed:true,dueDay:26}]}
  ]},
  '2027-06':{openingBalance:0,categories:[
   {kind:'income',items:[{id:'salary-june',planned:200000}]},
   {kind:'expense',items:[{id:'kids-june',name:'Kids',planned:50000,fixed:true,paymentTiming:'payday',dueDay:26},{id:'fixed-26-june',name:'Fixed 26th',planned:10000,fixed:true,dueDay:26}]}
  ]}
 };
 const cycle=paydayCycleTimeline(months,'2027-05',31,new Date(2027,4,29,12));
 assert.equal(cycle.start.toISOString().slice(0,10),'2027-05-28','May payday 31 rolls to the preceding working day');
 assert.deepEqual(cycle.rows.map(row=>row.date.toISOString().slice(0,10)),['2027-05-28','2027-06-26']);
 assert.deepEqual(cycle.rows[0].events.map(event=>event.item.id),['salary','kids']);
 assert.deepEqual(cycle.rows[1].events.map(event=>event.item.id),['fixed-26-june'],'numbered-day payments stay on the 26th');
 const next=paydayCycleTimeline(months,'2027-06',31,new Date(2027,5,30,12));
 assert.deepEqual(next.rows[0].events.map(event=>event.item.id),['salary-june','kids-june']);
});

test('expense payment timing is opt-in and switches between a fixed day and payday without changing the saved day',()=>{
 const initial={version:1,active:'2027-05',months:{'2027-05':{name:'May 2027',categories:[
  {id:'income',name:'Income',kind:'income',items:[{id:'salary',name:'Salary',planned:200000}]},
  {id:'family',name:'Family',kind:'expense',items:[{id:'kids',name:'Kids',planned:50000,fixed:true,dueDay:26}]}
 ]}},goals:[]};
 const bag={'budget:timing:data':JSON.stringify(initial)},planner=createBudgetPlanner({entries:()=>bag,form:()=> 'timing',save:()=>true,render:()=>{},toast:()=>{}});
 assert.match(planner.render(),/<select data-budget-field="paymentTiming" data-budget-item="kids" aria-label="Payment timing"><option value="day" selected>Day of month<\/option>/);
 planner.changed({dataset:{budgetItem:'kids',budgetField:'paymentTiming'},value:'payday'});
 let saved=JSON.parse(bag['budget:timing:data']);
 assert.equal(saved.months['2027-05'].categories[1].items[0].paymentTiming,'payday');
 assert.equal(saved.months['2027-05'].categories[1].items[0].dueDay,26,'the pre-existing numbered day is retained for switching back');
 let html=planner.render();
 assert.match(html,/class="budget-payday-value"[^>]*>On payday<\/span>/);
 assert.doesNotMatch(html,/data-budget-field="dueDay" data-budget-item="kids"/);
 planner.changed({dataset:{budgetItem:'kids',budgetField:'paymentTiming'},value:'day'});
 saved=JSON.parse(bag['budget:timing:data']);
 assert.equal(saved.months['2027-05'].categories[1].items[0].paymentTiming,'day');
 assert.equal(saved.months['2027-05'].categories[1].items[0].dueDay,26);
 html=planner.render();assert.match(html,/data-budget-field="dueDay" data-budget-item="kids"/);
});

test('monthly summary separates fixed commitments, flexible spending, savings and the unallocated balance',()=>{
 const totals=monthTotals({categories:[
  {kind:'income',items:[{planned:300000}]},
  {kind:'expense',items:[{planned:120000,fixed:true,flow:'cash'},{planned:50000,fixed:false,flow:'cash'},{planned:20000,flow:'savings'},{planned:10000,flow:'transfer'}]}
 ]});
 assert.equal(totals.income,300000);
 assert.equal(totals.fixed,120000);
 assert.equal(totals.availableToAllocate,180000);
 assert.equal(totals.variable,50000);
 assert.equal(totals.savings,20000);
 assert.equal(totals.remaining,110000);
 assert.equal(totals.unallocated,110000);
 assert.equal(totals.planned,170000,'transfers and savings are not counted as expenses');
 assert.equal(monthTotals({categories:[{kind:'income',items:[{planned:0}]},{kind:'expense',items:[{planned:0,fixed:true}]}]}).remaining,0);
 assert.equal(monthTotals({categories:[{kind:'income',items:[{planned:10000}]},{kind:'expense',items:[{planned:10000,fixed:true},{planned:5000}]}]}).remaining,-5000);
});

test('new actual values remain blank until entered and CSV distinguishes missing from zero',()=>{
 const csv=csvForMonth({categories:[{name:'Income',kind:'income',items:[{name:'Salary',planned:100000,actual:null,status:'planned',frequency:'Monthly',flow:'cash'}]},{name:'Bills',kind:'expense',items:[{name:'Water',planned:5000,actual:0,actualEntered:true,status:'paid',frequency:'Monthly',flow:'cash'}]}]},'2026-11');
 assert.match(csv,/"2026-11","Income","Salary","1000\.00","",""/);assert.match(csv,/"Water","50\.00","0\.00","50\.00"/);
});

test('deleting an entry updates totals and Undo restores all saved entry fields',()=>{
 const original={version:1,active:'2026-11',months:{'2026-11':{name:'November 2026 Budget',categories:[{id:'bills',name:'Bills',kind:'expense',items:[{id:'rent',name:'Rent',planned:125000,actual:123000,dueDate:'2026-11-01',status:'paid',frequency:'Monthly',flow:'cash',notes:'standing order',fixed:true}]}]}},goals:[]};
 let redraws=0;const bag={'budget:test:data':JSON.stringify(original)},planner=createBudgetPlanner({entries:()=>bag,form:()=>'test',save:()=>{},render:()=>redraws++,toast:()=>{}});
 planner.handle({budgetAction:'remove',budgetItem:'rent'});
 assert.equal(monthTotals(JSON.parse(bag['budget:test:data']).months['2026-11']).planned,0);
 assert.equal(redraws,1,'delete must redraw the app immediately');
 assert.match(planner.render(),/data-budget-action="undo-delete"/);
 planner.handle({budgetAction:'undo-delete'});
 assert.equal(redraws,2,'undo must redraw the app immediately');
 assert.deepEqual(JSON.parse(bag['budget:test:data']).months['2026-11'].categories[0].items[0],original.months['2026-11'].categories[0].items[0]);
});

test('legacy detailed view opens in the simple view and preserves old entry data',()=>{
 const data={version:1,active:'2026-11',months:{'2026-11':{name:'November',view:'detailed',categories:[{id:'b',name:'Bills',kind:'expense',items:[{id:'water',name:'Water',planned:5000,actual:0,status:'planned',frequency:'Monthly',flow:'cash'}]}]}},goals:[]},bag={'budget:test:data':JSON.stringify(data)},planner=createBudgetPlanner({entries:()=>bag,form:()=>'test',save:()=>{},render:()=>{},toast:()=>{}});
 const html=planner.render();
 assert.match(html,/data-budget-item-name="water"/);
 assert.doesNotMatch(html,/data-budget-view="detailed"|data-budget-field="actual"/);
 const saved=JSON.parse(bag['budget:test:data']);
 assert.equal(saved.months['2026-11'].view,'simple');
 assert.equal(saved.months['2026-11'].categories[0].items[0].actual,0,'legacy actual data is retained');
});

test('planned and actual edits are written back to the notebook before the app save runs',()=>{
 const previousDocument=globalThis.document;globalThis.document={querySelector:()=>null};
 const bag={},planner=createBudgetPlanner({entries:()=>bag,form:()=>'input-save',now:()=>new Date(2026,8,16,12),save:()=>{},render:()=>{},toast:()=>{}});
 try{
  planner.initialise();
  const month=JSON.parse(bag['budget:input-save:data']).months['2026-09'];
  const salary=month.categories[0].items[0];
  planner.input({dataset:{budgetItem:salary.id,budgetField:'planned'},value:'6100.50'});
  let saved=JSON.parse(bag['budget:input-save:data']);
  assert.equal(saved.months['2026-09'].categories[0].items[0].planned,610050);
  planner.input({dataset:{budgetItem:salary.id,budgetField:'actual'},value:'6000'});
  saved=JSON.parse(bag['budget:input-save:data']);
  assert.equal(saved.months['2026-09'].categories[0].items[0].actual,600000);
  assert.equal(saved.months['2026-09'].categories[0].items[0].actualEntered,true);
 }finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
});

test('typing an item or category name updates the cloud-bound budget payload immediately',()=>{
 const previousDocument=globalThis.document;globalThis.document={querySelector:()=>null};
 const bag={},planner=createBudgetPlanner({entries:()=>bag,form:()=>'text-input-save',now:()=>new Date(2026,8,16,12),save:()=>true,render:()=>{},toast:()=>{}});
 try{
  planner.initialise();
  const month=JSON.parse(bag['budget:text-input-save:data']).months['2026-09'];
  const salary=month.categories[0].items[0],income=month.categories[0];
  planner.textInputChanged({dataset:{budgetItemName:salary.id},value:'Renamed income'});
  planner.textInputChanged({dataset:{budgetCategoryName:income.id},value:'Renamed category'});
  const saved=JSON.parse(bag['budget:text-input-save:data']);
  assert.equal(saved.months['2026-09'].categories[0].items[0].name,'Renamed income');
  assert.equal(saved.months['2026-09'].categories[0].name,'Renamed category');
 }finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
});

test('the simple, cash-flow, breakdown, trends and payments views persist; detailed is no longer offered',()=>{
 const data={version:1,active:'2026-11',months:{'2026-11':{name:'November 2026',categories:[{id:'income',name:'Income',kind:'income',items:[{id:'salary',name:'Salary',planned:200000,actual:null,frequency:'Monthly',flow:'cash'}]},{id:'bills',name:'Bills',kind:'expense',items:[{id:'rent',name:'Rent',planned:90000,actual:null,dueDate:'2026-11-30',status:'planned',frequency:'Monthly',flow:'cash',fixed:true}]}]}},goals:[]};
 let redraws=0;const bag={'budget:views:data':JSON.stringify(data)},planner=createBudgetPlanner({entries:()=>bag,form:()=>'views',save:()=>{},render:()=>redraws++,toast:()=>{}});
 assert.doesNotMatch(planner.render(),/data-budget-view="detailed"/);
 for(const [view,marker] of [['simple','data-budget-item-name="rent"'],['cashflow','budget-cashflow'],['breakdown','budget-breakdown'],['trends','budget-trends'],['payments','budget-payments']]){
  planner.handle({budgetAction:'select-view',budgetView:view});
  assert.equal(JSON.parse(bag['budget:views:data']).months['2026-11'].view,view);
  assert.equal(redraws,(['simple','cashflow','breakdown','trends','payments'].indexOf(view)+1),'each view change must redraw the app');
  assert.match(planner.render(),new RegExp(marker));
 }
});

test('cash-flow view shows scheduled bills, future balance and a clear route to add payment days',()=>{
 const data={version:1,active:'2026-11',months:{'2026-11':{name:'November 2026',view:'cashflow',openingBalance:5000,categories:[{id:'income',name:'Income',kind:'income',items:[{id:'salary',name:'Salary',planned:200000,dueDay:25}]},{id:'bills',name:'Fixed commitments',kind:'expense',items:[{id:'rent',name:'Rent',planned:90000,fixed:true,dueDay:1},{id:'water',name:'Water',planned:5000,fixed:true}]}]}},goals:[]};
 const bag={'budget:cashflow:data':JSON.stringify(data)},planner=createBudgetPlanner({entries:()=>bag,form:()=>'cashflow',save:()=>{},render:()=>{},toast:()=>{}});
 const html=planner.render();
 assert.match(html,/Cash flow through November 2026/);
 assert.match(html,/Balance after this day/);
 assert.match(html,/Fixed costs still due/);
 assert.match(html,/Projected after scheduled bills/);
 assert.match(html,/Water/);
 assert.match(html,/data-budget-action="set-payment-days"/);
 assert.match(html,/Starting balance/);
 planner.handle({budgetAction:'set-payment-days'});
 assert.match(planner.render(),/data-budget-field="dueDay"/);
 assert.equal(JSON.parse(bag['budget:cashflow:data']).months['2026-11'].view,'simple');
});

test('budget edits survive leaving and reopening the planner',()=>{
 const previousDocument=globalThis.document;globalThis.document={querySelector:()=>null};
 try{const bag={},save=()=>true,first=createBudgetPlanner({entries:()=>bag,form:()=>'persistent',now:()=>new Date(2026,8,16,12),save,render:()=>{},toast:()=>{}});
  first.initialise();
  const salary=JSON.parse(bag['budget:persistent:data']).months['2026-09'].categories[0].items[0];
  first.input({dataset:{budgetItem:salary.id,budgetField:'planned'},value:'6100.50'});
  const reopened=createBudgetPlanner({entries:()=>bag,form:()=>'persistent',now:()=>new Date(2026,8,16,12),save,render:()=>{},toast:()=>{}});
  assert.match(reopened.render(),/value="6100\.50"/);
  assert.equal(JSON.parse(bag['budget:persistent:data']).months['2026-09'].categories[0].items[0].planned,610050);
 }finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
});

test('a rejected notebook save rolls the budget back instead of showing an unsaved edit as saved',()=>{
 const previousDocument=globalThis.document;globalThis.document={querySelector:()=>null};
 try{const bag={},messages=[];let allowSave=true;const planner=createBudgetPlanner({entries:()=>bag,form:()=>'blocked',now:()=>new Date(2026,8,16,12),save:()=>allowSave,render:()=>{},toast:m=>messages.push(m)});
  planner.initialise();
  allowSave=false;
  const before=bag['budget:blocked:data'],salary=JSON.parse(before).months['2026-09'].categories[0].items[0];
  planner.input({dataset:{budgetItem:salary.id,budgetField:'planned'},value:'9999'});
  assert.equal(bag['budget:blocked:data'],before);
  assert.equal(messages.length,1);
  planner.handle({budgetAction:'save'});
  assert.equal(messages.length,1,'repeated failures do not spam the user');
 }finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
});

test('a failed budget deletion leaves the saved entry visible and offers no false Undo state',()=>{
 const previousDocument=globalThis.document;globalThis.document={querySelector:()=>null};
 try{const bag={},messages=[];let allowSave=true;const planner=createBudgetPlanner({entries:()=>bag,form:()=>'blocked-delete',now:()=>new Date(2026,8,16,12),save:()=>allowSave,render:()=>{},toast:m=>messages.push(m)});
  planner.initialise();
  const before=bag['budget:blocked-delete:data'],rent=JSON.parse(before).months['2026-09'].categories.flatMap(category=>category.items).find(item=>item.name==='Housing');
  allowSave=false;
  planner.handle({budgetAction:'remove',budgetItem:rent.id});
  assert.equal(bag['budget:blocked-delete:data'],before,'the old durable budget remains intact');
  assert.match(planner.render(),/value="Housing"/,'the entry is restored in the visible planner');
  assert.doesNotMatch(planner.render(),/data-budget-action="undo-delete"/,'no Undo is offered for an uncommitted deletion');
  assert.equal(messages.length,1);
 }finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
});

test('budget initialisation waits for the first cloud read instead of seeding over remote data',async()=>{
 const previousDocument=globalThis.document;globalThis.document={querySelector:()=>null};
 try{let resolveReady;const ready=new Promise(resolve=>resolveReady=resolve),bag={},remote={version:1,active:'2026-11',months:{'2026-11':{name:'November',categories:[{id:'bills',name:'Bills',kind:'expense',items:[{id:'rent-cloud',name:'Rent from cloud',planned:88000,frequency:'Monthly'}]}]}},goals:[],debts:[]};
  const planner=createBudgetPlanner({entries:()=>bag,form:()=>'cloud-race',save:()=>true,render:()=>{},toast:()=>{},cloudReady:()=>ready});
  assert.equal(planner.initialise(),null);assert.equal(bag['budget:cloud-race:data'],undefined);assert.match(planner.render(),/Loading your latest budget from the cloud/);
  bag['budget:cloud-race:data']=JSON.stringify(remote);resolveReady();await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(JSON.parse(bag['budget:cloud-race:data']).months['2026-11'].categories[0].items[0].id,'rent-cloud');
 }finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
});

test('new months start with empty planning sections and no prefilled suggestion collection',()=>{
 const bag={'budget:new-month:data':JSON.stringify({version:1,active:'2026-11',months:{'2026-11':{name:'November',categories:[]}},goals:[]})},planner=createBudgetPlanner({entries:()=>bag,form:()=>'new-month',save:()=>{},render:()=>{},toast:()=>{}});
 planner.changed({dataset:{budgetActiveMonth:'2026-12'},value:'2026-12'});
 const month=JSON.parse(bag['budget:new-month:data']).months['2026-12'];
 assert.deepEqual(month.categories.map(c=>c.name),['Income','Fixed commitments','Variable spending','Savings']);
 assert.ok(month.categories.every(c=>c.items.length===0));
 const html=planner.render();
 assert.match(html,/Flexible spending/);
 assert.match(html,/\+ Add entry/);
 assert.doesNotMatch(html,/suggested item|preselected collection|\+ Custom item/);
});

test('adding an entry creates one blank row and reordering preserves its data',()=>{
 const data={version:1,active:'2026-11',months:{'2026-11':{name:'November',categories:[{id:'flex',name:'Variable spending',kind:'expense',items:[{id:'a',name:'Groceries',planned:25000,frequency:'One-off',flow:'cash'},{id:'b',name:'Transport',planned:8000,frequency:'One-off',flow:'cash'}]}]}},goals:[]};
 const bag={'budget:edit:data':JSON.stringify(data)},planner=createBudgetPlanner({entries:()=>bag,form:()=>'edit',save:()=>{},render:()=>{},toast:()=>{}});
 planner.handle({budgetAction:'add-item',budgetCategory:'flex'});
 let month=JSON.parse(bag['budget:edit:data']).months['2026-11'];
 assert.equal(month.categories[0].items.length,3);
 assert.equal(month.categories[0].items[2].name,'');
 assert.equal(month.categories[0].items[2].planned,0);
 planner.handle({budgetAction:'up',budgetItem:'b'});
 month=JSON.parse(bag['budget:edit:data']).months['2026-11'];
 assert.deepEqual(month.categories[0].items.map(i=>i.id),['b','a',month.categories[0].items[2].id]);
 assert.equal(month.categories[0].items.find(i=>i.id==='b').planned,8000);
});

test('a copied month gets independent entries and does not change its historical source',()=>{
 const source={name:'November 2026',categories:[{id:'bills',name:'Fixed commitments',kind:'expense',items:[{id:'rent',name:'Rent',planned:100000,actual:98000,actualEntered:true,dueDate:'2026-11-01',status:'paid',frequency:'Monthly',flow:'cash',fixed:true}]}]};
 const bag={'budget:copy:data':JSON.stringify({version:1,active:'2026-11',months:{'2026-11':structuredClone(source)},goals:[]})};
 const originalPrompt=globalThis.prompt,originalConfirm=globalThis.confirm;let prompts=['2026-12','recurring only'];
 globalThis.prompt=()=>prompts.shift()??'';globalThis.confirm=()=>true;
 try{
  const planner=createBudgetPlanner({entries:()=>bag,form:()=>'copy',save:()=>{},render:()=>{},toast:()=>{}});
  planner.handle({budgetAction:'copy'});
  const data=JSON.parse(bag['budget:copy:data']),copied=data.months['2026-12'].categories[0].items[0];
  assert.equal(data.active,'2026-12');
  assert.equal(copied.name,'Rent');
  assert.equal(copied.planned,100000);
  assert.equal(copied.actual,null);
  assert.equal(copied.status,'planned');
  assert.notEqual(copied.id,'rent');
  assert.equal(data.months['2026-11'].categories[0].items[0].actual,98000);
 }finally{if(originalPrompt===undefined)delete globalThis.prompt;else globalThis.prompt=originalPrompt;if(originalConfirm===undefined)delete globalThis.confirm;else globalThis.confirm=originalConfirm;}
});

test('invalid budget JSON is preserved and shown without overwriting it',()=>{
 const raw='{not valid budget data';const bag={'budget:corrupt:data':raw};let writes=0;
 const planner=createBudgetPlanner({entries:()=>bag,form:()=>'corrupt',save:()=>writes++,render:()=>{},toast:()=>{}});
 planner.initialise();
 assert.equal(bag['budget:corrupt:data'],raw);
 assert.match(planner.render(),/could not be read/);
 assert.equal(writes,0);
});

test('month input with an empty data attribute saves month switches without reseeding one-off entries',()=>{
 const key='budget:month-switch:data',source={version:1,active:'2026-11',months:{'2026-11':{name:'November',categories:[{id:'bills',name:'Bills',kind:'expense',items:[
  {id:'rent',name:'Rent',planned:65000,frequency:'Monthly'},
  {id:'one-off',name:'One-off purchase',planned:1500,frequency:'One-off'}
 ]}]}},goals:[],debts:[]};
 const bag={[key]:JSON.stringify(source)};let writes=0;
 const planner=()=>createBudgetPlanner({entries:()=>bag,form:()=> 'month-switch',save:()=>{writes++;},render:()=>{},esc:String,toast:()=>{}});
 const change=(value)=>planner().changed({dataset:{budgetActiveMonth:''},value});
 change('2026-12');
 assert.equal(JSON.parse(bag[key]).active,'2026-12');
 assert.deepEqual(JSON.parse(bag[key]).months['2026-12'].categories.flatMap(c=>c.items.map(i=>i.name)),['Rent']);
 assert.equal(writes,1);
 change('2026-12');change('');change('2026-13');
 assert.equal(writes,1,'duplicate and invalid month events do not save');
 change('2026-11');
 const saved=JSON.parse(bag[key]);
 assert.equal(saved.active,'2026-11');
 assert.deepEqual(saved.months['2026-11'].categories[0].items.map(i=>i.id),['rent','one-off']);
 assert.equal(writes,2);
});

test('an unchanged budget field does not write a timestamp-only cloud revision',()=>{
 const key='budget:no-op:data',source={version:1,active:'2026-11',months:{'2026-11':{categories:[{id:'bills',items:[{id:'rent',planned:65000,frequency:'Monthly'}]}]}},goals:[],debts:[],updatedAt:'2026-11-01T12:00:00Z'};
 const original=JSON.stringify(source),bag={[key]:original};let writes=0,redraws=0;
 const planner=createBudgetPlanner({entries:()=>bag,form:()=> 'no-op',save:()=>{writes++;},render:()=>{redraws++;},esc:String,toast:()=>{}});
 planner.changed({dataset:{budgetField:'planned',budgetItem:'rent'},value:'650.00'});
 assert.equal(bag[key],original);
 assert.equal(writes,0);
 planner.changed({dataset:{budgetField:'planned',budgetItem:'rent'},value:'650.01'});
 assert.equal(writes,1);
 const item=JSON.parse(bag[key]).months['2026-11'].categories[0].items[0];
 assert.equal(item.planned,65001);
 assert.equal(item.recurringId,'rent');
 assert.equal(redraws,0,'committing an amount keeps adjacent action buttons mounted');
});

test('Smart Forms read only existing, unambiguous saved budget items from exact months',()=>{
 const item={id:'same',name:'Example',planned:3125,actual:0,actualEntered:true,dueDate:'2040-05-03'};
 const raw={version:1,active:'2040-05',months:{
  '2040-05':{categories:[{name:'Travel',items:[item,{id:'hidden',name:'Archived item',archived:true}]}]},
  '2040-06':{categories:[{items:[{...item,name:'Next month',actualEntered:false},{id:'duplicate',name:'One'},{id:'duplicate',name:'Two'}]}]},
  '2040-07':{categories:[{archived:true,items:[item]}]},
  'invalid':{categories:[{items:[item]}]}
 }};
 const rows=savedBudgetRows(raw);
 assert.deepEqual(rows,savedBudgetRows(JSON.stringify(raw)));
 assert.deepEqual(rows.map(({month,id,planned,actual,active})=>({month,id,planned,actual,active})),[
  {month:'2040-06',id:'same',planned:3125,actual:null,active:false},
  {month:'2040-05',id:'same',planned:3125,actual:0,active:true}
 ]);
 assert.deepEqual(savedBudgetRows(undefined),[]);
 assert.deepEqual(savedBudgetRows('broken'),[]);
 assert.strictEqual(raw.months['2040-05'].categories[0].items[0],item);
});

test('account startup does not redraw an already visible budget but does release a waiting sheet',async()=>{
 let resolveReady,resolveRetry,redraws=0,open='saved',checks=0;
 const ready=new Promise(resolve=>resolveReady=resolve),bag={'budget:saved:data':JSON.stringify({version:1,active:'2026-11',months:{'2026-11':{name:'Saved budget',categories:[]}},goals:[],debts:[]})};
 const planner=createBudgetPlanner({entries:()=>bag,form:()=>open,save:()=>true,render:()=>redraws++,toast:()=>{},cloudReady:()=>ready,canInitialise:()=>false,refreshCloud:()=>{checks++;return new Promise(resolve=>resolveRetry=resolve);}});
 assert.match(planner.render(),/data-budget-active-month[^>]+value="2026-11"/);
 open='waiting';assert.match(planner.render(),/Loading your latest budget/);
 resolveReady();await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(redraws,1,'the visible loading sheet transitions out of its placeholder');
 assert.match(planner.render(),/Could not confirm your saved budget/);
 planner.handle({budgetAction:'retry-load'});planner.handle({budgetAction:'retry-load'});
 assert.match(planner.render(),/retry-load" disabled/);
 await Promise.resolve();assert.equal(checks,1);
 resolveRetry();await new Promise(resolve=>setTimeout(resolve,0));
 assert.match(planner.render(),/retry-load"> Retry/);
 assert.equal(bag['budget:waiting:data'],undefined,'an unverified empty account cannot seed a new budget');
 let finish;open='saved';redraws=0;const checking=new Promise(resolve=>finish=resolve);
 const saved=createBudgetPlanner({entries:()=>bag,form:()=>open,save:()=>true,render:()=>redraws++,toast:()=>{},cloudReady:()=>checking});
 assert.match(saved.render(),/data-budget-active-month[^>]+value="2026-11"/);
 finish();await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(redraws,0,'completing a cloud check without changed data keeps existing buttons and fields mounted');
});

test('reviewed form amounts update only the exact active one-off GBP plan',()=>{
 const item={id:'train',name:'Train',planned:5600,actual:4300,actualEntered:true,frequency:'One-off',flow:'cash',notes:'keep',dueDate:'2026-12-09'};
 const other={...item,id:'other',planned:120000,frequency:'Monthly'};
 const data={version:1,active:'2026-12',months:{
  '2026-12':{currency:'GBP',categories:[{name:'Travel',kind:'expense',items:[item,other]}]},
  '2027-01':{currency:'GBP',categories:[{name:'Travel',kind:'expense',items:[{...item}]}]}
 },goals:[],debts:[],extra:'keep'};
 const raw=()=>JSON.stringify(data),run=(value,month=data.active,id='train')=>plannedBudgetReview(raw(),month,id,value,new Date('2026-12-05T00:00:00Z'));
 const change=run('63.50'),updated=JSON.parse(change.raw);
 assert.deepEqual([change.prior,change.amount,change.month],[5600,6350,'2026-12']);
 assert.deepEqual(updated.months['2026-12'].categories[0].items,[{...item,planned:6350},other]);
 assert.deepEqual(updated.months['2027-01'],data.months['2027-01']);
 assert.equal(updated.extra,'keep');assert.equal(item.planned,5600);
 assert.equal(run('.95').amount,95);assert.equal(run('0').amount,0);
 for(const invalid of ['','-1','7.999','56.00','1e10','9999999999999999999'])assert.equal(run(invalid),null);
 assert.equal(run('23','2027-01'),null);assert.equal(run('23','2026-12','other'),null);
 data.debts.push({id:'credit',linkedBudgetItemId:'train'});
 assert.equal(run('23'),null);
 data.debts=[];data.months['2026-12'].categories[0].items.push({...item});
 assert.equal(run('23'),null);
});

test('budget opens on the local current month when new, but saved months and their actuals stay intact',()=>{
 const now=()=>new Date(2026,11,3,12),key='budget:month-navigation:data',bag={};
 const planner=()=>createBudgetPlanner({entries:()=>bag,form:()=> 'month-navigation',now,save:()=>true,render:()=>{},toast:()=>{}});
 planner().initialise();
 assert.equal(JSON.parse(bag[key]).active,'2026-12');
 assert.match(planner().render(),/data-budget-active-month[^>]+value="2026-12"/);
 const entry={id:'rent',name:'Rent',planned:90000,actual:87000,actualEntered:true,status:'paid',frequency:'Monthly',dueDay:1,fixed:true};
 const old={name:'September 2026 — My Budget',openingBalance:12300,view:'cashflow',categories:[{id:'fixed',name:'Fixed costs',kind:'expense',items:[entry,{id:'one',name:'One-off',frequency:'One-off',planned:2500}]}]};
 bag[key]=JSON.stringify({version:1,active:'2026-09',months:{'2026-09':old},paydayMode:'last-working-day',goals:[],debts:[]});
 assert.match(planner().render(),/data-budget-active-month[^>]+value="2026-09"/);
 planner().handle({budgetAction:'this-month'});
 let data=JSON.parse(bag[key]);
 assert.equal(data.active,'2026-12');
 assert.deepEqual(data.months['2026-09'],old);
 assert.equal(data.months['2026-12'].view,'cashflow');
 assert.equal(data.months['2026-12'].openingBalance,null);
 const rows=data.months['2026-12'].categories.flatMap(c=>c.items);
 assert.equal(rows.length,1);assert.equal(rows[0].name,'Rent');
 assert.equal(rows[0].actual,null);assert.equal(rows[0].status,'planned');
 assert.match(planner().render(),/Next payday: <strong>Fri, 29 Jan 2027/);
 planner().handle({budgetAction:'next-month'});
 assert.equal(JSON.parse(bag[key]).active,'2027-01');
 planner().handle({budgetAction:'previous-month'});
 assert.equal(JSON.parse(bag[key]).active,'2026-12');
 planner().changed({dataset:{budgetActiveMonth:''},value:'2026-09'});
 data=JSON.parse(bag[key]);
 assert.deepEqual(data.months['2026-09'],old);
 assert.equal(data.active,'2026-09');
});

test('payday timing updates only unrecorded matching recurring rows in later current or future months',()=>{
 const key='budget:future-timing:data';
 const row={id:'support',name:'Support',planned:25000,dueDay:26,frequency:'Monthly',actual:null};
 const monthly=(rows)=>({name:'Example',categories:[{id:'fixed',kind:'expense',name:'Fixed costs',items:rows}]});
 const data={version:1,active:'2027-03',paydayMode:'last-working-day',months:{
  '2027-03':monthly([row]),
  '2027-04':monthly([{...row,id:'a',recurringId:'support'}]),
  '2027-05':monthly([{...row,id:'future',recurringId:'support',planned:35000,actual:0},{...row,id:'other'}]),
  '2027-06':monthly([{...row,id:'paid',recurringId:'support',actual:25000,actualEntered:true,status:'paid'}])
 },goals:[],debts:[]};
 const bag={[key]:JSON.stringify(data)};
 const planner=createBudgetPlanner({entries:()=>bag,form:()=> 'future-timing',now:()=>new Date(2027,4,3,12),save:()=>true,render:()=>{}});
 planner.changed({dataset:{budgetItem:'support',budgetField:'paymentTiming'},value:'payday'});
 const saved=JSON.parse(bag[key]);
 assert.deepEqual(saved.months['2027-04'],data.months['2027-04']);
 assert.deepEqual(saved.months['2027-05'],monthly([{...row,id:'future',recurringId:'support',planned:35000,actual:0,paymentTiming:'payday'},{...row,id:'other'}]));
 assert.deepEqual(saved.months['2027-06'],data.months['2027-06']);
});

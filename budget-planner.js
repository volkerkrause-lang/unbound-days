import {projectDebt,debtOverview,repaymentTimeline,monthlyRepayment} from './debt-tracker.js?v=0.4.399';
import {paydayCycleTimeline as weekdayPaydayTimeline,paydayBalanceAt} from './payday-cycle.js?v=0.4.399';
const FREQUENCIES=['One-off','Weekly','Fortnightly','Every four weeks','Monthly','Quarterly','Every six months','Annually','Custom'];
const clone=x=>JSON.parse(JSON.stringify(x));
const uuid=()=>crypto.randomUUID();
const monthKeyFor=date=>String(date.getFullYear()).padStart(4,'0')+'-'+String(date.getMonth()+1).padStart(2,'0');
const monthName=key=>new Date(key+'-01T12:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'});
const adjacentMonth=(key,offset)=>{
 const date=new Date(key+'-01T12:00:00');date.setMonth(date.getMonth()+offset);return monthKeyFor(date);
};
export function moneyToMinor(value){
 const s=String(value??'').trim().replace(/[£,\s]/g,'');
 if(!s)return 0;
 if(!/^-?\d+(?:\.\d{0,2})?$/.test(s))return 0;
 const negative=s[0]==='-',clean=negative?s.slice(1):s,[whole,part='']=clean.split('.');
 const result=Number(whole)*100+Number((part+'00').slice(0,2));
 return negative?-result:result;
}
export function moneyFromMinor(value){return (Number(value||0)/100).toFixed(2);}
function actualValue(item){if(item?.actualEntered===true)return Number(item.actual||0);if(item?.actual==null)return null;const value=Number(item.actual);return value===0?null:value;}
export function monthTotals(month){
 const all=(month?.categories||[]).flatMap(c=>(c.items||[]).map(i=>({category:c,item:i})));
 const income=all.filter(x=>x.category.kind==='income').reduce((n,x)=>n+Number(x.item.planned||0),0);
 const planned=all.filter(x=>x.category.kind!=='income'&&x.item.flow!=='transfer'&&x.item.flow!=='savings').reduce((n,x)=>n+Number(x.item.planned||0),0);
 const fixed=all.filter(x=>x.category.kind!=='income'&&x.item.fixed&&x.item.flow!=='transfer'&&x.item.flow!=='savings').reduce((n,x)=>n+Number(x.item.planned||0),0);
 const variable=all.filter(x=>x.category.kind!=='income'&&!x.item.fixed&&x.item.flow!=='transfer'&&x.item.flow!=='savings').reduce((n,x)=>n+Number(x.item.planned||0),0);
 const actual=all.filter(x=>x.category.kind!=='income'&&x.item.flow!=='transfer'&&x.item.flow!=='savings').reduce((n,x)=>n+Number(actualValue(x.item)||0),0);
 const actualIncome=all.filter(x=>x.category.kind==='income').reduce((n,x)=>n+Number(actualValue(x.item)||0),0);
 const savings=all.filter(x=>x.item.flow==='savings').reduce((n,x)=>n+Number(x.item.planned||0),0);
 const actualSavings=all.filter(x=>x.item.flow==='savings').reduce((n,x)=>n+Number(actualValue(x.item)||0),0);
 const debt=all.filter(x=>x.item.flow==='debt').reduce((n,x)=>n+Number(x.item.planned||0),0);
 const availableToAllocate=income-fixed,remaining=income-fixed-variable-savings;
 return {income,fixed,availableToAllocate,variable,planned,actual,actualIncome,remaining,unallocated:remaining,actualCashflow:actualIncome-actual-actualSavings,savings,actualSavings,debt};
}
function paymentDay(item,daysInMonth){
 if(item?.dueDayOverridden&&!(Number.isInteger(Number(item.dueDay))&&Number(item.dueDay)>=1&&Number(item.dueDay)<=31))return null;
 const saved=Number(item?.dueDay),fromDate=Number(String(item?.dueDate||'').slice(-2)),day=Number.isInteger(saved)&&saved>=1&&saved<=31?saved:fromDate;
 return Number.isInteger(day)&&day>=1&&day<=31?Math.min(day,daysInMonth):null;
}
export function cashflowTimeline(month,monthKey=''){
 const [year,monthNumber]=monthKey.split('-').map(Number),daysInMonth=year&&monthNumber?new Date(year,monthNumber,0).getDate():31;
 const scheduled=[],unscheduled=[],all=(month?.categories||[]).filter(c=>!c.archived).flatMap(category=>(category.items||[]).map(item=>({category,item})));
 for(const row of all){
  const isIncome=row.category.kind==='income',isFixed=!isIncome&&row.item.fixed&&row.item.flow!=='transfer'&&row.item.flow!=='savings';
  if(!isIncome&&!isFixed)continue;
  const amount=Number(row.item.planned||0);if(amount<=0)continue;
  const day=paymentDay(row.item,daysInMonth),event={...row,amount,day,type:isIncome?'income':'cost'};
  if(day==null)unscheduled.push(event);else scheduled.push(event);
 }
 const grouped=new Map();for(const event of scheduled){if(!grouped.has(event.day))grouped.set(event.day,[]);grouped.get(event.day).push(event);}
 const days=[...grouped.keys()].sort((a,b)=>a-b);let balance=Number(month?.openingBalance||0);
 const rows=days.map(day=>{
  const events=grouped.get(day).sort((a,b)=>a.type===b.type?0:a.type==='income'?-1:1),income=events.filter(x=>x.type==='income').reduce((n,x)=>n+x.amount,0),costs=events.filter(x=>x.type==='cost').reduce((n,x)=>n+x.amount,0);
  balance+=income-costs;
  const future=scheduled.filter(x=>x.day>day),futureIncome=future.filter(x=>x.type==='income').reduce((n,x)=>n+x.amount,0),futureCosts=future.filter(x=>x.type==='cost').reduce((n,x)=>n+x.amount,0);
  return {day,events,income,costs,balance,futureCosts,projectedEnd:balance+futureIncome-futureCosts};
 });
 const scheduledIncome=scheduled.filter(x=>x.type==='income').reduce((n,x)=>n+x.amount,0),scheduledCosts=scheduled.filter(x=>x.type==='cost').reduce((n,x)=>n+x.amount,0);
 return {rows,unscheduled,unscheduledIncome:unscheduled.filter(x=>x.type==='income').reduce((n,x)=>n+x.amount,0),unscheduledCosts:unscheduled.filter(x=>x.type==='cost').reduce((n,x)=>n+x.amount,0),scheduledIncome,scheduledCosts,openingBalance:balance-rows.reduce((n,r)=>n+r.income-r.costs,0),monthEnd:balance};
}
function calendarDate(year,month,day){return new Date(year,month-1,Math.min(Math.max(1,Number(day)||1),new Date(year,month,0).getDate()),12);}
function easterSunday(year){const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;return new Date(year,month-1,day,12);}
function isEnglandBankHoliday(date){
 const year=date.getFullYear(),key=date.toISOString().slice(0,10),same=x=>x.toISOString().slice(0,10)===key;
 const fixed=[new Date(year,0,1,12),new Date(year,11,25,12),new Date(year,11,26,12)],observed=[];
 for(const holiday of fixed){let observedDate=new Date(holiday);while(observedDate.getDay()===0||observedDate.getDay()===6||observed.some(x=>x.toDateString()===observedDate.toDateString()))observedDate.setDate(observedDate.getDate()+1);observed.push(observedDate);}
 const easter=easterSunday(year),goodFriday=new Date(easter);goodFriday.setDate(goodFriday.getDate()-2);const easterMonday=new Date(easter);easterMonday.setDate(easterMonday.getDate()+1);
 const firstMay=new Date(year,4,1,12);while(firstMay.getDay()!==1)firstMay.setDate(firstMay.getDate()+1);
 const lastMay=new Date(year,5,0,12);while(lastMay.getDay()!==1)lastMay.setDate(lastMay.getDate()-1);
 const lastAugust=new Date(year,8,0,12);while(lastAugust.getDay()!==1)lastAugust.setDate(lastAugust.getDate()-1);
 return [...fixed,...observed,goodFriday,easterMonday,firstMay,lastMay,lastAugust].some(same);
}
function paydayDate(year,month,day=26){
 const date=new Date(year,month-1,Math.min(Math.max(1,Number(day)||26),new Date(year,month,0).getDate()),12);
 // Salaries due on a weekend are normally received on the preceding weekday.
 while(date.getDay()===0||date.getDay()===6||isEnglandBankHoliday(date))date.setDate(date.getDate()-1);
 return date;
}
export function paydayCycleTimeline(months,monthKey,paydayDay=26,today=new Date()){
 const [year,month]=monthKey.split('-').map(Number),start=paydayDate(year,month,paydayDay),[nextYear,nextMonth]=month===12?[year+1,1]:[year,month+1],end=paydayDate(nextYear,nextMonth,paydayDay);
 const nextKey=nextYear+'-'+String(nextMonth).padStart(2,'0'),monthData=months?.[monthKey]||{},nextData=months?.[nextKey]||monthData;
 const rows=[],unscheduled=[];let balance=Number(monthData.openingBalance||0),incomeTotal=0;
 const collect=(data,key,lower,upper,includeIncome=false)=>{
  const all=(data?.categories||[]).filter(c=>!c.archived).flatMap(c=>(c.items||[]).map(item=>({category:c,item})));
  for(const row of all){const onPayday=row.item.paymentTiming==='payday',isIncome=row.category.kind==='income',isFixed=!isIncome&&(row.item.fixed||onPayday)&&row.item.flow!=='transfer'&&row.item.flow!=='savings';if(!isIncome&&!isFixed||onPayday&&row.item.status==='skipped')continue;
   const amount=Number(row.item.planned||0);if(amount<=0)continue;
   if(isIncome&&!includeIncome)continue;
   const day=paymentDay(row.item,new Date(Number(key.slice(0,4)),Number(key.slice(5,7)),0).getDate());
   if(!onPayday&&day==null){unscheduled.push({...row,amount,type:isIncome?'income':'cost'});continue;}
   const date=onPayday?(key===monthKey?start:end):calendarDate(Number(key.slice(0,4)),Number(key.slice(5,7)),day);
   if(date<lower||date>=upper)continue;
   rows.push({...row,amount,date,type:isIncome?'income':'cost'});
  }
 };
 // Income arrives at the selected payday. The rest of this pay period uses
 // this month's bills after payday and next month's bills before payday.
 const incomeRows=(monthData.categories||[]).filter(c=>c.kind==='income'&&!c.archived).flatMap(category=>(category.items||[]).map(item=>({category,item})));
 for(const row of incomeRows){const amount=Number(row.item.planned||0);if(amount>0){rows.push({...row,amount,date:start,type:'income'});incomeTotal+=amount;}}
 collect(monthData,monthKey,start,end,false);
 collect(nextData,nextKey,start,end,false);
 rows.sort((a,b)=>a.date-b.date||(a.type===b.type?0:a.type==='income'?-1:1));
 const grouped=new Map();for(const row of rows){const key=row.date.toISOString().slice(0,10);if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(row);}
 const timeline=[];for(const [key,events] of grouped){const date=new Date(key+'T12:00:00'),income=events.filter(x=>x.type==='income').reduce((n,x)=>n+x.amount,0),costs=events.filter(x=>x.type==='cost').reduce((n,x)=>n+x.amount,0);balance+=income-costs;const future=rows.filter(x=>x.date>date),futureCosts=future.filter(x=>x.type==='cost').reduce((n,x)=>n+x.amount,0);timeline.push({date,events,income,costs,balance,futureCosts,projectedEnd:balance+future.reduce((n,x)=>n+(x.type==='income'?x.amount:-x.amount),0)});}
 const todayNoon=new Date(today.getFullYear(),today.getMonth(),today.getDate(),12),current=timeline.filter(x=>x.date<=todayNoon).at(-1)||{balance:Number(monthData.openingBalance||0),futureCosts:rows.filter(x=>x.type==='cost').reduce((n,x)=>n+x.amount,0),projectedEnd:balance};
 const scheduledCosts=rows.filter(x=>x.type==='cost').reduce((n,x)=>n+x.amount,0),closing=Number(monthData.openingBalance||0)+incomeTotal-scheduledCosts;
 return {start,end,rows:timeline,unscheduled,income:incomeTotal,costs:scheduledCosts,openingBalance:Number(monthData.openingBalance||0),currentBalance:current.balance,futureCosts:current.futureCosts,projectedEnd:closing};
}
function item(name,amount,extra={}){
 return {id:uuid(),name,planned:amount==null?0:amount,actual:null,actualEntered:false,dueDate:'',dueDay:null,startDate:'',endDate:'',status:'planned',frequency:'Monthly',flow:'cash',fixed:false,notes:'',...extra};
}
export function recurrenceApplies(entry,month,previousMonth=''){
 if(entry.frequency==='One-off'||entry.endDate&&entry.endDate.slice(0,7)<month||entry.startDate&&entry.startDate.slice(0,7)>month)return false;
 const interval={Quarterly:3,'Every six months':6,Annually:12}[entry.frequency]||1;
 if(interval===1)return true;
 const anchor=entry.startDate?.slice(0,7)||entry.recurringStartMonth||previousMonth||month;
 const [ay,am]=anchor.split('-').map(Number),[y,m]=month.split('-').map(Number);
 return Number.isFinite(ay)&&Number.isFinite(am)&&((y*12+m)-(ay*12+am))%interval===0;
}
function dateInMonth(value,month){if(!value)return value;const [, ,day]=value.split('-').map(Number),[year,monthNumber]=month.split('-').map(Number);if(!day||!year||!monthNumber)return value;return year+'-'+String(monthNumber).padStart(2,'0')+'-'+String(Math.min(day,new Date(year,monthNumber,0).getDate())).padStart(2,'0');}
function category(name,kind,items=[],extra={}){
 return {id:uuid(),name,kind,colour:'',icon:'',collapsed:false,archived:false,items,...extra};
}
function starterMonth(month){
 return {name:monthName(month)+' — My Budget',currency:'GBP',openingBalance:null,confirmed:false,mode:'simple',categories:[
 category('Income','income',[item('Monthly income',524000,{fixed:true,frequency:'Monthly'})]),
 category('Running Costs','expense',[item('Mum',17200,{fixed:true}),item('Kids',150000,{fixed:true,flow:'debt'}),item('Rent',140000,{fixed:true})]),
 category('Utilities','expense',[item('Thames Water',0,{fixed:true}),item('Council Tax',0,{fixed:true}),item('Octopus Energy',8900,{fixed:true}),item('Hyperoptic',2500,{fixed:true}),item('Phone',1600,{fixed:true}),item('Unclear handwritten utility',2280,{fixed:true,notes:'Handwritten label unclear; amount approximately £22.80'})]),
 category('Debt','expense',[item('RBS Loan',26800,{fixed:true,flow:'debt'}),item('RBS Card',8300,{fixed:true,flow:'debt'}),item('Lloyds',22700,{fixed:true,flow:'debt'}),item('M&S',17600,{fixed:true,flow:'debt'})]),
 category('Transport','expense',[item('Transport',12700)]),
 category('Programmes / Subscriptions','expense',[item('GTC (label to confirm)',4800,{fixed:true}),item('Gemini',1900,{fixed:true}),item('ChatGPT',1900,{fixed:true}),item('Naya (label to confirm)',500,{fixed:true}),item('Amazon Prime',800,{fixed:true})]),
 category('Health','expense',[item('Gym',3400,{fixed:true})])
 ],sourceFigures:{income:524000,categorySubtotals:{'Running Costs':307200,'Utilities':15100,'Debt':75400,'Transport':12700,'Programmes / Subscriptions + Health':13300},intermediateBalance:226800,finalBalance:100200,calculatedFromHandwrittenSubtotals:100300,utilitiesNote:'Written subtotal £151; listed amounts total £152.80 before missing Thames Water and Council Tax.'}};
}
function blankMonth(label){
 return {name:label,currency:'GBP',openingBalance:null,confirmed:true,mode:'simple',categories:[
 category('Income','income',[]),category('Fixed commitments','expense',[]),
 category('Variable spending','expense',[]),category('Savings','expense',[])
 ],sourceFigures:null};
}
const parse=(raw,active)=>{
 if(raw==null||raw==='')return {version:1,active,months:{[active]:starterMonth(active)},goals:[],debts:[],updatedAt:new Date().toISOString()};
 try{const d=typeof raw==='string'?JSON.parse(raw):clone(raw),month=d?.months?.[active];if(d?.version===1&&month&&Array.isArray(month.categories)&&month.categories.every(c=>c&&Array.isArray(c.items))&&(!d.goals||Array.isArray(d.goals)))return d;}catch{}
 return {version:1,active,months:{},goals:[],updatedAt:new Date().toISOString(),corrupt:true};
};
// Inspect already saved rows without the normal planner's starter-month fallback.
const budgetMonthKey=/^\d{4}-(0[1-9]|1[0-2])$/;
function canReviewBudgetAmount(data,month,category,row){
 if(!budgetMonthKey.test(month)||data.active!==month||!['income','expense'].includes(category.kind)||data.months[month].currency&&data.months[month].currency!=='GBP')return false;
 if(row.frequency!=='One-off'||row.recurringId||row.linkedDebtId||row.goalId||!(row.flow==null||row.flow==='cash')||row.deleted||row.archived||category.archived)return false;
 if(data.debts!=null&&!Array.isArray(data.debts))return false;
 return !(data.debts||[]).some(debt=>debt?.status!=='deleted'&&debt?.linkedBudgetItemId===row.id);
}
export function plannedBudgetReview(raw,month,id,value,now=new Date()){
 if(typeof raw!=='string'||!budgetMonthKey.test(month)||typeof id!=='string'||!id||id.length>150)return null;
 const input=String(value??'').trim();
 if(!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(input))return null;
 const amount=moneyToMinor(input.startsWith('.')?'0'+input:input);
 if(!Number.isSafeInteger(amount)||amount<0)return null;
 let data;
 try{data=JSON.parse(raw);}catch{return null;}
 const categories=data?.months?.[month]?.categories;
 if(data?.version!==1||!Array.isArray(categories)||categories.some(category=>!Array.isArray(category?.items)))return null;
 const matches=categories.flatMap(category=>category.items.filter(row=>row?.id===id).map(row=>({category,row})));
 if(matches.length!==1)return null;
 const {category,row}=matches[0],prior=Number(row.planned??0);
 if(!canReviewBudgetAmount(data,month,category,row)||!Number.isSafeInteger(prior)||prior===amount||typeof row.name!=='string'||!row.name.trim())return null;
 row.planned=amount;data.updatedAt=now.toISOString();
 return {name:row.name,category:typeof category.name==='string'?category.name:'',month,prior,amount,raw:JSON.stringify(data)};
}
export function savedBudgetRows(raw){
 let data;
 try{data=typeof raw==='string'?JSON.parse(raw):raw;}catch{return [];}
 if(data?.version!==1||!data.months||typeof data.months!=='object'||Array.isArray(data.months))return [];
 const rows=[];
 for(const month of Object.keys(data.months).filter(key=>budgetMonthKey.test(key)).sort().reverse()){
  const categories=data.months[month]?.categories;
  if(!Array.isArray(categories))continue;
  const seen=new Set(),ambiguous=new Set(),monthRows=[];
  for(const category of categories){
   if(!Array.isArray(category?.items))continue;
   for(const item of category.items){
    if(typeof item?.id!=='string'||!item.id||item.id.length>150)continue;
    if(seen.has(item.id)){ambiguous.add(item.id);continue;}
    seen.add(item.id);
    if(category.archived||item.deleted||item.archived||typeof item.name!=='string'||!item.name.trim())continue;
    const planned=Number(item.planned??0),actual=actualValue(item);
    if(!Number.isSafeInteger(planned)||(actual!==null&&!Number.isSafeInteger(actual)))continue;
    monthRows.push({month,id:item.id,name:item.name,category:typeof category.name==='string'?category.name:'',planned,actual,
      dueDate:typeof item.dueDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)?item.dueDate:'',
      active:month===data.active,canReviewPlanned:canReviewBudgetAmount(data,month,category,item)});
   }
  }
  rows.push(...monthRows.filter(row=>!ambiguous.has(row.id)));
 }
 return rows;
}

function monthlyEquivalent(i){
 const a=Number(i.planned||0);
 switch(i.frequency){case 'Weekly':return Math.round(a*52/12);case 'Fortnightly':return Math.round(a*26/12);case 'Every four weeks':return Math.round(a*13/12);case 'Quarterly':return Math.round(a/3);case 'Every six months':return Math.round(a/6);case 'Annually':return Math.round(a/12);default:return a;}
}
function goalBalance(goal){return Number(goal.startingBalance??goal.saved??0)+(goal.transactions||[]).reduce((total,tx)=>total+Number(tx.amount||0),0);}
export function csvForMonth(m,month=''){
 const lines=[['Month','Category','Item','Planned GBP','Actual GBP','Difference GBP','Due date','Status','Frequency','Flow','Notes']];
 for(const c of m.categories)for(const i of c.items){const actual=actualValue(i),difference=actual==null?'':moneyFromMinor(c.kind==='income'?actual-Number(i.planned):Number(i.planned)-actual);lines.push([month,c.name,i.name,moneyFromMinor(i.planned),actual==null?'':moneyFromMinor(actual),difference,i.dueDate,i.status,i.frequency,i.flow,i.notes||'']);}
 return lines.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
}
const budgetMenuPaths = {
 views:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v5H3zM14 15h7v5h-7z',
 manage:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',
 ledger:'M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5V3zm3 0v18m3-13h6m-6 4h6m-6 4h4',
 flow:'M3 8h16m-4-4 4 4-4 4M21 16H5m4-4-4 4 4 4',
 breakdown:'M11 3a9 9 0 1 0 10 10H11V3zm3-1v8h8a8 8 0 0 0-8-8z',
 trends:'M4 4v15h16M7 15l5-5 3 2 5-6m-4 0h4v4',
 payments:'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm-1 5h16M8 15h3m4 0h1',
 debt:'M3.5 6h17v13h-17zM2 6l2-3h16l2 3M7 11h10m-10 4h5',
 save:'M6 3h12v18l-6-4-6 4V3zm3 7 2 2 4-4',
 month:'M4 6h16v14H4zM8 3v5m8-5v5M4 10h16m-9 4h2v2h-2z',
 copy:'M8 8h12v12H8zM16 8V4H4v12h4',
 add:'M3 6h7l2 2h9v12H3zm9 5v6m-3-3h6',
 calculator:'M6 3h12v18H6zm3 4h6m-6 5h.01m3 0h.01m3 0h.01m-6 4h.01m3 0h.01m3 0h.01',
 download:'M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4',
 print:'M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7zm10-3h.01',
 trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7',
 up:'M12 20V4m-6 6 6-6 6 6', down:'M12 4v16m-6-6 6 6 6-6', move:'M4 6h6l2 2h8v10H4zM8 13h8m-2-2 2 2-2 2',
 chevron:'m6 9 6 6 6-6', check:'m5 12 4 4L19 6'
};
const budgetMenuIcon=(icon)=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${budgetMenuPaths[icon]}"/></svg>`;
const budgetViewOptions=[
 ['simple','Budget','ledger','sage'],['cashflow','Cash flow','flow','petrol'],
 ['breakdown','Breakdown','breakdown','amber'],['trends','Trends','trends','petrol'],
 ['payments','Payments','payments','sage'],['debts','Debt &amp; repayments','debt','copper']
];
const budgetMenuButton=(label,icon,tone,attrs,selected=false)=>`<button type="button" class="budget-menu-button" data-budget-tone="${tone}" ${attrs}><span class="budget-menu-glyph">${budgetMenuIcon(icon)}</span><span class="budget-menu-label">${label}</span>${selected?`<span class="budget-menu-current">${budgetMenuIcon('check')}</span>`:''}</button>`;
const budgetMenuSummary=(label,icon)=>`<summary><span class="budget-menu-glyph">${budgetMenuIcon(icon)}</span><span>${label}</span><span class="budget-menu-chevron">${budgetMenuIcon('chevron')}</span></summary>`;

export function createBudgetPlanner({entries,form,save,render:renderApp,esc,toast,schedule,syncDebtPayoffCalendar,openModal,closeModal,cloudStatus,cloudReady,canInitialise=()=>true,refreshCloud,now=()=>new Date()}){
 const key=()=> 'budget:'+form()+':data';
 let undoRecord=null,undoTimer=null,debtUndoRecord=null,debtUndoTimer=null,editing=false,saveBlockedNotified=false,saveFailed=false;
 const read=()=>parse(entries()[key()],dateOf(entries()[key()]));
 let cloudInitialising=false,waitingBudget='',retryingKey='';
 const ready=cloudReady?.();
 if(ready?.then){
  cloudInitialising=true;
  const finish=()=>{
   cloudInitialising=false;
   const refresh=waitingBudget===key();
   waitingBudget='';
   // Populated budgets already show the local data. A real remote change
   // is rendered by account reconciliation; an unchanged check shouldn't
   // replace fields or action buttons during an edit.
   if(refresh)renderApp();
  };
  ready.then(finish,finish);
 }
 const active=()=>{const d=read();return d.months[d.active];};
 const savedLabel=()=>{const status=cloudStatus?.()||'Saved on this device · log in to sync';if(status==='Saved to cloud')return status;if(!globalThis.navigator?.onLine&&status!=='local')return 'Offline – changes pending';if(/retry needed|failed/i.test(status))return 'Saving failed – retry required';if(/pending|checking|retrying|busy/i.test(status))return 'Saving…';return status;};
 // Input autosaves before blur. Ignore timestamp-only writes on a successful
 // draft, but still allow explicit saves and retries after a failed save.
 const persist=(d,{force=false}={})=>{if(d?.corrupt)return false;const storageKey=key(),previous=entries()[storageKey];if(!force&&!saveFailed&&previous!=null&&previous!==''){const prior=parse(previous,dateOf(previous));const {updatedAt:_old,...before}=prior,{updatedAt:_new,...after}=d;if(!prior.corrupt&&JSON.stringify(before)===JSON.stringify(after))return true;}d.updatedAt=new Date().toISOString();entries()[storageKey]=JSON.stringify(d);const result=save();if(result===false){if(previous===undefined)delete entries()[storageKey];else entries()[storageKey]=previous;saveFailed=true;const status=globalThis.document?.querySelector?.('[data-budget-save-state]');if(status)status.textContent='Not saved';if(!saveBlockedNotified){toast?.('This budget could not be saved. Resolve the notebook’s save or recovery warning, then try again.');saveBlockedNotified=true;}return false;}const payoffEvents=repaymentTimeline(d.debts||[]).map(event=>({debtId:event.id,name:event.name,date:event.date.toISOString().slice(0,10),finalPayment:event.finalPayment,monthlyReleased:event.monthlyReleased}));for(const debt of d.debts||[])if(debt.status==='settled'&&debt.settledDate)payoffEvents.push({debtId:debt.id,name:debt.name,date:debt.settledDate,settled:true});if(syncDebtPayoffCalendar?.({planner:form(),events:payoffEvents}))save();saveFailed=false;const status=globalThis.document?.querySelector?.('[data-budget-save-state]');if(status)status.textContent=savedLabel();saveBlockedNotified=false;return true;};
 function dateOf(raw){try{return (typeof raw==='string'?JSON.parse(raw):raw)?.active||monthKeyFor(now());}catch{return monthKeyFor(now());}}
 const fmt=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(Number(n||0)/100);
 const e=esc||((s)=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])));
 const forecastDates=new Map();
 const calendarPaydayMode=d=>d.paydayMode==='last-weekday'||d.paydayMode==='last-working-day';
 const calendarPaydayTimeline=d=>weekdayPaydayTimeline(d.months,d.active,d.paydayMode==='last-working-day'?{mode:'fixed-day',paydayDay:31,legacyPaydayDate:paydayDate}:{mode:'last-weekday'});
 const dayField=(c,i)=>{
  if(i.flow==='transfer'||i.flow==='savings')return '';
  const income=c.kind==='income',timing=i.paymentTiming==='payday'?'payday':'day';
  const choice=income?'':'<label class="budget-pay-timing"><span>Payment timing</span><select data-budget-field="paymentTiming" data-budget-item="'+i.id+'" aria-label="Payment timing"><option value="day" '+(timing==='day'?'selected':'')+'>Day of month</option><option value="payday" '+(timing==='payday'?'selected':'')+'>On payday</option></select></label>';
  const day=timing==='payday'&&!income?'':'<label class="budget-pay-day"><span>'+(income?'Income day':'Payment day')+'</span><input type="number" min="1" max="31" step="1" data-budget-field="dueDay" data-budget-item="'+i.id+'" value="'+e(String(i.dueDayOverridden?i.dueDay||'':i.dueDay||String(i.dueDate||'').slice(-2)||''))+'" placeholder="'+(income?'Payday':'—')+'" aria-label="'+(income?'Income day (blank uses payday)':'Payment day of month, 1 to 31')+'"></label>';
  const label=timing==='payday'&&!income?'<span class="budget-payday-value" data-budget-payment-timing="'+i.id+'">On payday</span>':'';
  return income?day:'<div class="budget-payment-timing">'+choice+day+label+'</div>';
 };
 const linkedDebt=(debts,i)=>debts.find(debt=>debt.status!=='deleted'&&debt.linkedBudgetItemId&&(debt.linkedBudgetItemId===i.id||debt.linkedBudgetItemId===i.recurringId));
 const canLinkDebt=(c,i)=>!c.archived&&c.kind!=='income'&&i.flow!=='transfer'&&i.flow!=='savings';
 const debtDate=value=>{
  const date=typeof value==='string'?new Date(value+'T12:00:00'):value;
  return date&&!Number.isNaN(date.getTime())?date.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
 };
 const rowDebtSummary=(debt,i)=>{
  const recorded=debtDate(debt.balanceDate),plan=debt.repaymentPlan,planned=Number(i.planned||0);
  const projection=projectDebt(debt,{repayment:planned,oneOff:plan?.oneOffPayment,frequency:plan?.frequency||(!['One-off','Custom'].includes(i.frequency)&&i.frequency)||debt.frequency||'Monthly'});
  const payoff=debt.status==='settled'?'Settled':!Number(debt.currentBalance)?'No outstanding balance':projection.completionDate?'Estimated payoff: '+debtDate(projection.completionDate)+' · '+projection.repaymentCount+' '+(projection.repaymentCount===1?'payment':'payments'):projection.warning;
  return 'Balance owed: '+fmt(debt.currentBalance)+(recorded?' as of '+recorded:'')+' · '+payoff;
 };
 const rowDebt=(c,i,debts)=>{
  const debt=linkedDebt(debts,i);
  if(debt)return '<div class="budget-row-debt"><span data-budget-row-debt-summary="'+e(i.id)+'">'+e(rowDebtSummary(debt,i))+'</span>'+(debt.status==='settled'?'':'<button type="button" data-budget-action="record-row-debt-balance" data-budget-debt="'+e(debt.id)+'">Record balance</button><button type="button" data-budget-action="debt-what-if" data-budget-debt="'+e(debt.id)+'">What-if</button>')+'</div>';
  return canLinkDebt(c,i)?'<div class="budget-row-debt budget-row-debt--setup"><button type="button" data-budget-action="add-row-debt" data-budget-item="'+e(i.id)+'">Track debt</button></div>':'';
 };
 const budgetGroup=c=>c.kind==='income'?'income':(/saving/i.test(c.name)||c.items.length>0&&c.items.every(i=>i.flow==='savings'))?'savings':(/fixed|commitment/i.test(c.name)||c.items.length>0&&c.items.every(i=>i.fixed))?'fixed':'variable';
 const groupLabels={income:'Income',fixed:'Fixed costs',variable:'Flexible spending',savings:'Savings'};
 const visibleGroup=(m,group)=>m.categories.filter(c=>!c.archived&&budgetGroup(c)===group);
 function showCategoryOrder(m,focusId){
  if(!openModal)return;
  const lists=Object.entries(groupLabels).map(([group,label])=>{
   const groupCategories=visibleGroup(m,group);
   if(groupCategories.length<2)return '';
   return `<section class="budget-category-sort-group"><h3>${label}</h3><ol>${groupCategories.map((c,index)=>`<li><span>${e(c.name)}</span><button type="button" data-budget-action="category-up" data-budget-category="${e(c.id)}" aria-label="Move category ${e(c.name)} up" ${index===0?'disabled':''}>Up</button><button type="button" data-budget-action="category-down" data-budget-category="${e(c.id)}" aria-label="Move category ${e(c.name)} down" ${index===groupCategories.length-1?'disabled':''}>Down</button></li>`).join('')}</ol></section>`;
  }).join('');
  openModal('Reorder categories',`<div class="budget-category-sort"><p>Move whole categories within each budget section. To move a single entry, use its own menu.</p>${lists||'<p>There are no sections with more than one category to reorder.</p>'}</div>`);
  if(focusId)[...globalThis.document?.querySelectorAll('.budget-category-sort button:not([disabled])')||[]].find(button=>button.dataset.budgetCategory===focusId)?.focus({preventScroll:true});
 }
 const itemRow=(c,i,mode,index,open,debts)=>{
  const id=e(i.id),panelId='budget-entry-options-'+id;
  const button=(action,label,icon,visible,disabled=false)=>`<button type="button" data-budget-action="${action}" data-budget-item="${id}" ${disabled?'disabled':''} ${action==='remove'?'class="budget-delete-entry"':''} aria-label="${label}" title="${label}">${budgetMenuIcon(icon)}${visible?`<small>${visible}</small>`:''}</button>`;
  const actions=button('up','Move entry up','up','',index===0)+button('down','Move entry down','down','',index===c.items.length-1)+button('move','Move to another category','move','Move')+button('remove','Delete entry','trash','')+(i.frequency!=='One-off'?`<button type="button" class="budget-entry-stop" data-budget-action="stop-recurrence" data-budget-item="${id}">Stop future repeats</button>`:'');
  const compact='<div class="budget-line" data-budget-row="'+i.id+'"><input class="budget-name" data-budget-item-name="'+i.id+'" value="'+e(i.name)+'" aria-label="Item name"><label class="budget-money"><span>£</span><input inputmode="decimal" type="number" min="0" step="0.01" data-budget-field="planned" data-budget-item="'+i.id+'" value="'+(i.name||Number(i.planned||0)!==0?e(moneyFromMinor(i.planned)):'')+'" placeholder="0.00" aria-label="Planned amount"></label>';
  return `<div class="budget-entry-shell" data-budget-entry="${id}">${compact}<button type="button" class="budget-entry-toggle" data-budget-action="entry-options" data-budget-item="${id}" aria-label="Options for ${e(i.name||'new entry')}" aria-controls="${panelId}" aria-expanded="${open}"><svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg></button></div><div class="budget-entry-panel" id="${panelId}" ${open?'':'hidden'}>${dayField(c,i)}${(mode==='detailed'?'<label class="budget-money actual"><span>£</span><input inputmode="decimal" type="number" min="0" step="0.01" data-budget-field="actual" data-budget-item="'+i.id+'" value="'+(actualValue(i)==null?'':e(moneyFromMinor(actualValue(i))))+'" placeholder="Not entered" aria-label="Actual amount"></label><span class="budget-difference '+(actualValue(i)==null?'unknown':((c.kind==='income'?actualValue(i)-Number(i.planned):Number(i.planned)-actualValue(i))>=0?'favourable':'unfavourable'))+'">'+(actualValue(i)==null?'—':fmt(c.kind==='income'?actualValue(i)-Number(i.planned):Number(i.planned)-actualValue(i)))+'</span><div class="budget-due-status"><input type="date" data-budget-field="dueDate" data-budget-item="'+i.id+'" value="'+e(i.dueDate||'')+'" aria-label="Due date"><select data-budget-field="status" data-budget-item="'+i.id+'" aria-label="Payment status">'+['planned','due','paid','skipped'].map(x=>'<option '+(i.status===x?'selected':'')+'>'+x+'</option>').join('')+'</select><select data-budget-field="frequency" data-budget-item="'+i.id+'" aria-label="Recurrence">'+FREQUENCIES.map(x=>'<option '+(i.frequency===x?'selected':'')+'>'+e(x)+'</option>').join('')+'</select><select data-budget-field="flow" data-budget-item="'+i.id+'" aria-label="Financial treatment">'+['cash','savings','debt','transfer'].map(x=>'<option '+(i.flow===x?'selected':'')+'>'+x+'</option>').join('')+'</select><input type="date" data-budget-field="startDate" data-budget-item="'+i.id+'" value="'+e(i.startDate||'')+'" aria-label="Recurrence start date"><input type="date" data-budget-field="endDate" data-budget-item="'+i.id+'" value="'+e(i.endDate||'')+'" aria-label="Recurrence end date"><label class="budget-check"><input type="checkbox" data-budget-field="fixed" data-budget-item="'+i.id+'" '+(i.fixed?'checked':'')+'>Fixed</label><input data-budget-field="notes" data-budget-item="'+i.id+'" value="'+e(i.notes||'')+'" placeholder="Note" aria-label="Notes"></div>':'')}<div class="budget-row-actions" aria-label="Entry actions">${actions}</div></div>${rowDebt(c,i,debts)}</div>`;
 };
 function render({pinControl='',formKey=''}={}){
  if(cloudInitialising&&entries()[key()]==null){
   waitingBudget=key();
   return '<div class="budget-planner"><h1>Budget Planner</h1><p class="budget-cloud-loading" role="status">Loading your latest budget from the cloud…</p></div>';
  }
  waitingBudget='';
  if(entries()[key()]==null){
   if(!canInitialise()){
    const busy=retryingKey===key(),status=cloudStatus?.()||'';
    const message=busy?'Checking for your saved budget…':/conflict/i.test(status)?'The notebook has changes awaiting review. No blank budget has replaced your saved budget.':'Could not confirm your saved budget. Retry when you are connected.';
    return '<div class="budget-planner"><h1>Budget Planner</h1><p role="status">'+e(message)+'</p><button type="button" data-budget-action="retry-load"'+(busy?' disabled':'')+'> '+(busy?'Checking…':'Retry')+'</button></div>';
   }
   if(!persist(read()))return '<div class="budget-planner"><h1>Budget Planner</h1><p role="alert">Budget could not be saved on this device.</p></div>';
  }
  let d=read();if(d.corrupt)return '<div class="budget-planner"><h1>Budget Planner</h1><p role="alert">This budget could not be read. Its saved data has been left untouched. Reload the notebook or restore a saved copy before editing this budget.</p></div>';
  let m=d.months[d.active],tot=monthTotals(m),view=m.view||m.mode||'simple';
  if(view==='detailed'){view='simple';m.view='simple';m.mode='simple';persist(d);}
  if(!['simple','detailed','breakdown','trends','payments','cashflow','debts'].includes(view))view='simple';
  const entryScope=key()+':'+d.active,previousBudget=globalThis.document?.querySelector('[data-budget-entry-scope]');
  const openEntries=new Set(previousBudget?.dataset?.budgetEntryScope===entryScope?[...previousBudget.querySelectorAll('.budget-entry-toggle[aria-expanded="true"]')].map(btn=>btn.dataset.budgetItem):[]);
  const categories=m.categories.filter(c=>!c.archived),income=tot.income,fixedShare=income>0?Math.max(0,Math.min(100,tot.fixed/income*100)):0;
  const monthLabel=m.name?.split(' — ')[0]||monthName(d.active),thisMonth=monthKeyFor(now());
  const dateLabel=date=>date.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
  const period=calendarPaydayMode(d)?calendarPaydayTimeline(d):null;
  const cycleSummary=period?'<p class="budget-cycle-dates" data-budget-active-cycle>Payday: <strong>'+e(dateLabel(period.start))+'</strong> · Next payday: <strong>'+e(dateLabel(period.end))+'</strong></p>':'';
  const monthNavigation='<nav class="budget-month-navigation" aria-label="Change budget month"><div class="budget-month-controls"><button type="button" data-budget-action="previous-month" aria-label="Previous budget month" title="Previous budget month">‹</button><input type="month" aria-label="Budget month" data-budget-active-month min="0001-01" max="9999-12" value="'+e(d.active)+'"><button type="button" data-budget-action="next-month" aria-label="Next budget month" title="Next budget month">›</button></div></nav>';
  const saveStatus='<span class="budget-save-state" role="status" data-budget-save-state>'+((saveFailed)?'Not saved':e(savedLabel()))+'</span>';
  const summary='<section class="budget-summary" aria-label="Monthly financial summary"><div class="budget-summary-income"><span>Income</span><strong data-budget-summary="income">'+fmt(tot.income)+'</strong></div><div class="budget-summary-fixed"><span>Fixed costs</span><strong data-budget-summary="fixed">'+fmt(tot.fixed)+'</strong></div><div class="budget-summary-available"><span>Left after fixed costs</span><strong data-budget-summary="available" class="'+(tot.availableToAllocate<0?'over':'positive')+'">'+fmt(tot.availableToAllocate)+'</strong></div></section>';
  const allocation='<div class="budget-allocation" role="img" aria-label="'+(income?Math.round(fixedShare):0)+'% of income is committed to fixed costs"><div><i style="--allocation-fixed:'+fixedShare+'%"></i></div><small>Fixed costs use '+(income?Math.round(fixedShare):0)+'% of income</small></div>';
  const formAttrs=formKey?e(formKey):'';
  const action=(id,label,icon,tone)=>budgetMenuButton(label,icon,tone,`data-budget-action="${id}"${id==='this-month'&&d.active===thisMonth?' aria-current="date"':''}`);
  const menuTools=`<details class="budget-tools budget-menu budget-manage-menu" name="budget-menus">${budgetMenuSummary('Manage budget','manage')}<div class="budget-menu-content">
   <section class="budget-menu-group" aria-label="Manage this budget"><h3>Organise</h3><div class="budget-menu-grid">${formAttrs?budgetMenuButton('Save form','save','sage',`data-planner-save="${formAttrs}"`):''}${action('this-month','This month','month','sage')}${action('copy','Copy month','copy','petrol')}${action('add-category','Add category','add','sage')}${action('category-order','Reorder categories','trends','petrol')}</div></section>
   <section class="budget-menu-group" aria-label="Planning and export"><h3>Tools &amp; export</h3><div class="budget-menu-grid">${action('what-if','What-if calculator','calculator','amber')}${action('csv','Export CSV','download','petrol')}${action('print','Print','print','petrol')}</div></section>
   <div class="budget-menu-footer">${saveStatus}${formAttrs?budgetMenuButton('Delete form','trash','danger',`data-planner-delete="${formAttrs}"`):''}</div>
  </div></details>`;
  const menuViews=`<details class="budget-tools budget-view-menu budget-menu" name="budget-menus">${budgetMenuSummary('More views','views')}<div class="budget-menu-content budget-menu-grid">${budgetViewOptions.map(([id,label,icon,tone])=>budgetMenuButton(label,icon,tone,`data-budget-action="select-view" data-budget-view="${id}" aria-pressed="${view===id}"`,view===id)).join('')}</div></details>`;
  const header=view==='detailed'?'<div class="budget-columns"><span>Item</span><span>Planned</span><span>Actual</span><span>Difference</span><span>Due / status</span></div>':'';
  const body=categories.map(c=>{
   const amount=c.items.reduce((n,i)=>n+Number(i.planned||0),0),actual=c.items.reduce((n,i)=>n+Number(actualValue(i)||0),0),actualLabel=c.items.some(i=>actualValue(i)==null)?'Actual not fully entered':fmt(actual)+' actual';
   const html='<section class="budget-category budget-category--'+c.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'" style="'+(c.colour?'--budget-accent:'+e(c.colour):'')+'"><header><button type="button" data-budget-action="collapse" data-budget-category="'+c.id+'" aria-expanded="'+(!c.collapsed)+'" aria-label="'+(c.collapsed?'Expand ':'Collapse ')+e(c.name)+'">'+(c.collapsed?'＋':'−')+'</button><span class="budget-category-icon">'+e(c.icon||'◦')+'</span><input data-budget-category-name="'+c.id+'" value="'+e(c.name)+'" aria-label="Category name"><strong data-budget-category-total="'+c.id+'">'+fmt(amount)+'</strong><small>'+actualLabel+'</small></header>'+(c.collapsed?'':header+c.items.map((i,index)=>itemRow(c,i,view,index,openEntries.has(i.id),d.debts||[])).join('')+'<button type="button" class="budget-add-entry" data-budget-action="add-item" data-budget-category="'+c.id+'">+ Add entry</button>' )+'</section>';
   return {group:budgetGroup(c),html};
  });
  const section=(id,title,description)=>{const cards=body.filter(x=>x.group===id).map(x=>x.html).join('');return cards?'<section class="budget-plan-section budget-plan-section--'+id+'"><div class="budget-plan-heading"><h3>'+title+'</h3><p>'+description+'</p></div><div class="budget-plan-categories">'+cards+'</div></section>':'';};
  const budgetBody=['income','fixed','variable','savings'].map((id,index)=>section(id,['Income','Fixed costs','Flexible spending','Savings'][index],['Add the income you expect this month.','Regular bills and commitments reduce the amount left to plan.','Add the amounts you want to spend on day-to-day items.','Add an item here to set aside money for savings.'][index])).join('');
  const goals=(d.goals||[]).filter(g=>!g.archived).map(g=>{const saved=goalBalance(g),progress=g.target>0?Math.min(100,Math.round(saved/g.target*100)):null;return '<li><strong>'+e(g.name)+'</strong><span>'+fmt(saved)+(g.target>0?' of '+fmt(g.target):' saved')+'</span>'+(g.target>0?'<progress max="'+g.target+'" value="'+Math.min(g.target,saved)+'"></progress><small>'+progress+'% achieved</small>':'')+'<small>Planned monthly: '+fmt(g.monthly||0)+' · target '+e(g.date||'not set')+'</small><span class="goal-actions"><button type="button" data-budget-action="goal-deposit" data-budget-goal="'+g.id+'">Deposit</button><button type="button" data-budget-action="goal-withdraw" data-budget-goal="'+g.id+'">Withdraw</button><button type="button" data-budget-action="goal-edit" data-budget-goal="'+g.id+'">Edit</button><button type="button" data-budget-action="goal-archive" data-budget-goal="'+g.id+'">Archive</button></span></li>';}).join('');
  const goalPanel='<details class="budget-goals"><summary>Savings &amp; Goals <span> · '+fmt(tot.savings)+' planned this month</span></summary><button type="button" data-budget-action="add-goal">+ Add savings goal</button><ul>'+goals+'</ul></details>';
  let viewBody=budgetBody;
  if(view==='breakdown'){const basis=m.breakdownBasis||'planned',all=categories.flatMap(c=>c.items),actualIncomplete=basis==='actual'&&all.some(i=>actualValue(i)==null),amountFor=i=>basis==='planned'?Number(i.planned||0):Number(actualValue(i)||0),spendItems=categories.flatMap(c=>c.kind==='income'?[]:c.items.filter(i=>i.flow!=='savings'&&i.flow!=='transfer').map(i=>({c,i}))),expenses=categories.filter(c=>c.kind!=='income').map(c=>({c,n:c.items.filter(i=>i.flow!=='savings'&&i.flow!=='transfer').reduce((a,i)=>a+amountFor(i),0)})).filter(x=>x.n>0),total=expenses.reduce((n,x)=>n+x.n,0),fixed=spendItems.filter(x=>x.i.fixed).reduce((n,x)=>n+amountFor(x.i),0),variable=spendItems.filter(x=>!x.i.fixed).reduce((n,x)=>n+amountFor(x.i),0),largest=spendItems.sort((a,b)=>amountFor(b.i)-amountFor(a.i)).slice(0,5),stops=[];let cursor=0;const colours=['#789477','#cf9a62','#78a3b2','#b77d7d','#9585b1','#6e9b91'];const slices=expenses.map((x,i)=>{const start=cursor;cursor+=total?x.n/total*100:0;stops.push(colours[i%colours.length]+' '+start+'% '+cursor+'%');return '<li><span style="--swatch:'+colours[i%colours.length]+'"></span>'+e(x.c.name)+'<strong>'+fmt(x.n)+'</strong><small>'+(total&&!actualIncomplete?Math.round(x.n/total*100)+'%':'—')+'</small><button type="button" data-budget-action="breakdown-category" data-budget-category="'+x.c.id+'">Entries</button></li>';}).join('');viewBody='<section class="budget-breakdown"><p><button type="button" data-budget-action="breakdown-basis" data-budget-basis="planned" aria-pressed="'+(basis==='planned')+'">Planned</button> <button type="button" data-budget-action="breakdown-basis" data-budget-basis="actual" aria-pressed="'+(basis==='actual')+'">Actual</button> '+(actualIncomplete?'Actual figures are incomplete; percentages are hidden.':'')+'</p><div class="budget-donut" style="--donut:'+(actualIncomplete?'#e7e0d5 0 100%':stops.join(',')||'#e7e0d5 0 100%')+'"><span>'+(actualIncomplete?'Incomplete':fmt(total))+'<small>'+basis+' expenses</small></span></div><ul>'+slices+'</ul><div class="budget-breakdown-insights"><p>Fixed expenses <strong>'+fmt(fixed)+'</strong> · Variable expenses <strong>'+fmt(variable)+'</strong></p><h3>Largest individual expenses</h3>'+largest.map(({c,i})=>'<div><span>'+e(i.name)+' · '+e(c.name)+'</span><strong>'+fmt(amountFor(i))+'</strong></div>').join('')+'</div></section>'}
  if(view==='trends'){const period=m.trendPeriod||6,months=Object.keys(d.months).sort().slice(-period),rows=months.map(k=>{const x=d.months[k],t=monthTotals(x),actual=x.categories.flatMap(c=>c.items).some(i=>actualValue(i)==null)?'—':fmt(t.actual);return '<tr><th>'+e(x.name?.split(' — ')[0]||k)+'</th><td>'+fmt(t.income)+'</td><td>'+fmt(t.planned)+'</td><td>'+actual+'</td><td>'+fmt(t.savings)+'</td><td>'+fmt(t.remaining)+'</td></tr>';}).join('');viewBody='<section class="budget-trends"><p>Historical months are shown only when a budget exists. Select period: '+[3,6,12].map(n=>'<button type="button" data-budget-action="trend-period" data-budget-period="'+n+'" aria-pressed="'+(period===n)+'">'+n+' months</button>').join(' ')+'</p><div class="budget-table-scroll"><table><thead><tr><th>Month</th><th>Income</th><th>Expenses</th><th>Actual expenses</th><th>Savings</th><th>Available</th></tr></thead><tbody>'+rows+'</tbody></table></div></section>'}
  if(view==='payments'){const today=new Date().toISOString().slice(0,10),items=categories.flatMap(c=>c.items.map(i=>({c,i}))).filter(x=>x.i.dueDate||x.i.frequency!=='One-off').sort((a,b)=>(a.i.dueDate||'9999').localeCompare(b.i.dueDate||'9999'));viewBody='<section class="budget-payments"><h3>Upcoming and recurring payments</h3>'+items.map(({c,i})=>{const status=i.status==='paid'?'paid':i.dueDate&&i.dueDate<today?'overdue':i.status||'planned';return '<article><div><strong>'+e(i.name)+'</strong><small>'+e(c.name)+' · '+e(i.frequency||'One-off')+' · '+e(i.dueDate||'Due date not set')+'</small></div><strong>'+fmt(i.planned)+'</strong><span class="payment-status">'+e(status)+'</span>'+(i.status==='paid'?'':'<button type="button" data-budget-action="mark-paid" data-budget-item="'+i.id+'">Mark paid</button>')+(i.dueDate?'<button type="button" data-budget-action="calendar-item" data-budget-item="'+i.id+'">Add reminder</button>':'')+'<button type="button" class="budget-delete-entry" data-budget-action="remove" data-budget-item="'+i.id+'" aria-label="Delete '+e(i.name)+'" title="Delete entry">🗑</button></article>';}).join('')+(items.length?'':'<p>No payments are scheduled for this month.</p>')+'</section>'}
  if(view==='cashflow'){
   const lastWeekday=calendarPaydayMode(d),lookupKey=key()+':'+d.active;
   const timeline=lastWeekday?period:paydayCycleTimeline(d.months,d.active,m.paydayDay||26);
   const dateLabel=date=>date.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
   const localDay=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
   const balanceLabel=value=>value==null?'Not available':fmt(value);
   const today=localDay(),lastDate=localDay(new Date(timeline.end.getFullYear(),timeline.end.getMonth(),timeline.end.getDate()-1,12));
   const lookup=lastWeekday?paydayBalanceAt(timeline,forecastDates.get(lookupKey))||paydayBalanceAt(timeline,today)||paydayBalanceAt(timeline,timeline.startDate):null;
   const payoffDate=lookup?.dateKey?dateLabel(new Date(lookup.dateKey+'T12:00:00')):'';
   const remainingLabel=lastWeekday?'Scheduled expenses still due':'Fixed costs still due',endLabel=lastWeekday?'Before next payday':'After all scheduled fixed costs';
   const stepLabel=lastWeekday?'Projected balance after this day':'Balance after this day';
   const stepEndLabel=lastWeekday?endLabel:'Projected after scheduled bills';
   const unscheduled=timeline.unscheduled.map(x=>'<li><span>'+e(x.item.name||x.category.name)+(x.monthKey?' <small>'+e(monthName(x.monthKey))+' budget</small>':'')+'</span><strong>'+fmt(x.amount)+'</strong>'+(lastWeekday&&x.monthKey?'<label>Payment day<input type="number" min="1" max="31" step="1" inputmode="numeric" aria-label="'+e('Payment day for '+(x.item.name||x.category.name)+' in '+monthName(x.monthKey))+'" data-forecast-bill-day="'+e(x.item.id)+'" data-forecast-month="'+e(x.monthKey)+'" placeholder="Day"></label>':'<small>Set its usual day to include it</small>')+'</li>').join('');
   const warning=timeline.unscheduled.length?'<aside class="budget-cashflow-warning"><div><strong>'+timeline.unscheduled.length+' '+(timeline.unscheduled.length===1?'entry has':'entries have')+' no usual payment day</strong><p>'+(lastWeekday?'Enter the day here for the month shown. These bills are not deducted until a day is set.':'These amounts are not included in the forecast.')+'</p></div>'+(lastWeekday?'':'<button type="button" data-budget-action="set-payment-days">Enter payment days</button>')+'<ul>'+unscheduled+'</ul></aside>':'';
   const gaps=lastWeekday&&timeline.missingMonths.length?'<p class="budget-payday-notice">The next budget month has not been entered. Only known recurring entries with a payment day are projected into it.</p>':'';
   const openingHint=lastWeekday&&timeline.openingBalance===null?'<p class="budget-payday-notice">Enter the opening balance to calculate the forecast. Choose whether payday income is already included.</p>':'';
   const steps=timeline.rows.map(row=>'<li class="budget-cashflow-step"><div class="budget-cashflow-date"><span>'+dateLabel(row.date)+'</span><small>'+row.events.length+' '+(row.events.length===1?'transaction':'transactions')+'</small></div><div class="budget-cashflow-events">'+row.events.map(x=>'<div class="budget-cashflow-event budget-cashflow-event--'+x.type+'"><span>'+e(x.item.name||x.category.name)+(x.projected?' <small>Projected</small>':'')+(x.includedInOpening?' <small>Included in starting balance</small>':'')+'</span><strong>'+(x.includedInOpening?'':x.type==='income'?'+':'−')+fmt(x.amount)+'</strong></div>').join('')+'</div><div class="budget-cashflow-metric"><small>'+stepLabel+'</small><strong class="'+(row.balance<0?'over':'')+'">'+balanceLabel(row.balance)+'</strong></div><div class="budget-cashflow-metric"><small>'+remainingLabel+'</small><strong>'+balanceLabel(row.futureCosts)+'</strong></div><div class="budget-cashflow-metric budget-cashflow-projection"><small>'+stepEndLabel+'</small><strong class="'+(row.projectedEnd<0?'over':'')+'">'+balanceLabel(row.projectedEnd)+'</strong></div></li>').join('');
   const mode='<label>Payday schedule<select data-budget-payday-mode><option value="fixed-day" '+(!lastWeekday?'selected':'')+'>Set day of the month</option><option value="last-working-day" '+(d.paydayMode==='last-working-day'?'selected':'')+'>Last working day (England)</option><option value="last-weekday" '+(d.paydayMode==='last-weekday'?'selected':'')+'>Last weekday (Monday to Friday)</option></select></label>';
   const dayControl=lastWeekday?'<small>'+(d.paydayMode==='last-working-day'?'Uses regular England bank holidays. Confirm any one-off dates with payroll.':'Uses Monday to Friday without moving bank holidays.')+' A blank income day uses payday.</small>':'<label>Payday is usually day <input type="number" min="1" max="31" step="1" data-budget-payday-day value="'+e(String(m.paydayDay||26))+'"></label><small>If it falls on a weekend or England bank holiday, payday moves to the previous working day.</small>';
   const afterPay=m.openingBalanceTiming==='after-income';
   const balanceTiming=lastWeekday?'<label>Starting balance includes payday income?<select data-budget-opening-timing><option value="before-income" '+(!afterPay?'selected':'')+'>No, before payday income</option><option value="after-income" '+(afterPay?'selected':'')+'>Yes, after payday income</option></select></label><small>Enter the balance before payday bills go out. If pay is already included, it is not added again.</small>':'';
   const deducted=lastWeekday&&lookup?'<small data-budget-cycle-deducted>'+fmt(timeline.costs-lookup.futureCosts)+' in scheduled expenses through this date</small>':'';
   const lookupControl=lastWeekday?'<label>Check the balance on a date<input type="date" data-budget-balance-date min="'+e(timeline.startDate)+'" max="'+e(lastDate)+'" value="'+e(lookup?.dateKey||timeline.startDate)+'"></label>':'';
   viewBody='<section class="budget-cashflow">'+cycleSummary+'<header class="budget-cashflow-heading"><div><h3>'+(lastWeekday?'':'Cash flow through '+e(monthLabel)+' · ')+'Payday cycle: '+dateLabel(timeline.start)+' to '+dateLabel(new Date(lastDate+'T12:00:00'))+'</h3><p>'+(lastWeekday?'Forecast from this payday up to, but not including, '+dateLabel(timeline.end)+'. Uses planned income and dated spending. It excludes undated flexible spending, transfers and savings.':'Follow one payday to the next. This uses planned bills and excludes flexible spending and savings.')+'</p></div><div class="budget-cashflow-settings">'+mode+dayControl+balanceTiming+'<label class="budget-opening-balance">'+(lastWeekday?'Starting balance':'Starting balance · just before payday')+'<div class="budget-money"><span>£</span><input inputmode="decimal" type="number" step="0.01" data-budget-opening-balance value="'+(m.openingBalance==null?'':e(moneyFromMinor(m.openingBalance)))+'" placeholder="Not entered" aria-label="'+(lastWeekday?'Starting balance':'Starting balance before payday')+'"></div></label>'+lookupControl+'</div></header>'+openingHint+gaps+'<div class="budget-cashflow-summary"><div class="budget-cashflow-income"><span>Planned income this cycle</span><strong>'+fmt(timeline.income)+'</strong></div><div class="budget-cashflow-costs"><span>'+(lastWeekday?'Forecast on '+e(payoffDate):'Available today, forecast')+'</span><strong data-budget-cycle-balance>'+balanceLabel(lastWeekday?lookup?.balance:timeline.currentBalance)+'</strong>'+deducted+'</div><div class="budget-cashflow-end"><span>'+endLabel+'</span><strong data-budget-cycle-end>'+balanceLabel(timeline.projectedEnd)+'</strong></div><div class="budget-cashflow-costs"><span>'+remainingLabel+'</span><strong data-budget-cycle-remaining>'+balanceLabel(lastWeekday?lookup?.futureCosts:timeline.futureCosts)+'</strong></div></div>'+warning+(steps?'<ol class="budget-cashflow-steps">'+steps+'</ol>':'<p class="budget-cashflow-empty">Add payment days to your expenses to build the forecast.</p>')+'</section>';
  }
  if(view==='debts')viewBody=debtView(d,m);
  const undo=undoRecord&&undoRecord.expires>Date.now()?'<div class="budget-undo" role="status">Entry deleted <button type="button" data-budget-action="undo-delete">Undo</button></div>':debtUndoRecord&&debtUndoRecord.expires>Date.now()?'<div class="budget-undo" role="status">Debt deleted <button type="button" data-budget-action="undo-debt-delete">Undo</button></div>':'';
  const quickActions='<div class="budget-quick-actions"><button type="button"'+(view==='cashflow'?' class="notebook-back"':'')+' data-budget-action="payday-forecast" aria-pressed="'+(view==='cashflow')+'">'+(view==='cashflow'?'Back to budget':'Payday forecast')+'</button><button type="button"'+(view==='debts'?' class="notebook-back"':'')+' data-budget-action="debt-shortcut">'+(view==='debts'?'Back to budget':'Debt &amp; repayments')+'</button></div>';
  return '<div class="budget-planner budget-summary-first" data-budget-entry-scope="'+e(entryScope)+'"><header class="budget-compact-heading"><h1>Budget Planner</h1><div class="budget-heading-controls">'+monthNavigation+pinControl+'</div></header>'+summary+quickActions+(saveFailed?'<p role="alert">The budget could not be saved. Open Manage budget for the save status.</p>':'')+'<div class="budget-secondary-controls">'+menuViews+menuTools+'</div>'+undo+'<div class="budget-grid">'+viewBody+'</div>'+(view==='debts'?'':goalPanel)+allocation+'</div>';

 }
 function debtView(d,m){
  const debts=Array.isArray(d.debts)?d.debts:[],overview=debtOverview(debts),timeline=repaymentTimeline(debts),budgetItems=m.categories.filter(c=>!c.archived&&c.kind!=='income').flatMap(c=>c.items.map(i=>({category:c,item:i}))),
   dateLabel=value=>value?new Date(value).toLocaleDateString('en-GB',{month:'short',year:'numeric'}):'Not estimated',
   linkedOptions=debt=>'<option value="">Not linked</option>'+budgetItems.map(({category:c,item:i})=>{const stable=i.recurringId||i.id;return '<option value="'+e(stable)+'" '+(debt.linkedBudgetItemId===stable||debt.linkedBudgetItemId===i.id?'selected':'')+'>'+e(i.name||'Untitled entry')+' · '+e(c.name)+' · '+fmt(i.planned)+'</option>';}).join('');
  const cards=overview.projects.map(({debt,projection:p})=>{
   const linked=budgetItems.find(row=>row.item.id===debt.linkedBudgetItemId||row.item.recurringId===debt.linkedBudgetItemId),pct=p.progress,afterNext=p.rows.find(row=>!row.oneOff)?.balance;
   const warning=p.warning?'<p class="debt-warning" role="status">'+e(p.warning)+'</p>':'';
   const monthsLeft=p.completionDate?Math.max(1,(p.completionDate.getFullYear()-new Date().getFullYear())*12+p.completionDate.getMonth()-new Date().getMonth()):null;
   const repaymentLabel=p.repaymentCount===null?'No payoff estimate':monthsLeft+' '+(monthsLeft===1?'month':'months')+' left · '+p.repaymentCount+' '+(p.repaymentCount===1?'payment':'payments')+' · estimated clear '+dateLabel(p.completionDate);
   return '<article class="debt-card" data-debt-id="'+e(debt.id)+'"><header><div><input class="debt-name" data-debt-field="name" data-debt-id="'+e(debt.id)+'" value="'+e(debt.name||'Debt')+'" aria-label="Debt or creditor name"><small><select data-debt-field="category" data-debt-id="'+e(debt.id)+'" aria-label="Debt category">'+['Personal loan','Credit card','Tax repayment','Family loan','Interest-free arrangement','Other'].map(x=>'<option '+(debt.category===x?'selected':'')+'>'+x+'</option>').join('')+'</select></small></div><button type="button" class="budget-delete-entry" data-budget-action="delete-debt" data-budget-debt="'+e(debt.id)+'" aria-label="Delete '+e(debt.name)+'" title="Delete debt">🗑</button></header><div class="debt-balance-grid"><label>Latest confirmed balance<div class="budget-money"><span>£</span><input type="number" min="0" step="0.01" inputmode="decimal" data-debt-field="currentBalance" data-debt-id="'+e(debt.id)+'" value="'+e(moneyFromMinor(debt.currentBalance))+'" aria-label="Confirmed outstanding balance"></div></label><label>Balance recorded<input type="date" data-debt-field="balanceDate" data-debt-id="'+e(debt.id)+'" value="'+e(debt.balanceDate||'')+'"></label><label>Regular repayment<div class="budget-money"><span>£</span><input type="number" min="0" step="0.01" inputmode="decimal" data-debt-field="repaymentAmount" data-debt-id="'+e(debt.id)+'" value="'+e(moneyFromMinor(debt.repaymentAmount))+'"></div></label><label>Frequency<select data-debt-field="frequency" data-debt-id="'+e(debt.id)+'" aria-label="Repayment frequency">'+FREQUENCIES.filter(x=>x!=='One-off'&&x!=='Custom').map(x=>'<option '+(debt.frequency===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>Annual interest rate <span class="budget-modal-optional">optional</span><div class="debt-rate"><input type="number" min="0" max="100" step="0.01" data-debt-field="annualRate" data-debt-id="'+e(debt.id)+'" value="'+e(String(debt.annualRate||''))+'" placeholder="0"><span>%</span></div></label><label>Next payment date<input type="date" data-debt-field="nextPaymentDate" data-debt-id="'+e(debt.id)+'" value="'+e(debt.nextPaymentDate||'')+'"></label><label>Original amount <span class="budget-modal-optional">optional</span><div class="budget-money"><span>£</span><input type="number" min="0" step="0.01" inputmode="decimal" data-debt-field="originalBalance" data-debt-id="'+e(debt.id)+'" value="'+(debt.originalBalance==null?'':e(moneyFromMinor(debt.originalBalance)))+'"></div></label><label>Target date <span class="budget-modal-optional">optional</span><input type="date" data-debt-field="targetDate" data-debt-id="'+e(debt.id)+'" value="'+e(debt.targetDate||'')+'"></label></div><label class="debt-link-label">Budget entry<select data-debt-field="linkedBudgetItemId" data-debt-id="'+e(debt.id)+'">'+linkedOptions(debt)+'</select><small>'+ (linked?'Linked to '+e(linked.item.name||'untitled entry')+'; it is counted once in this month’s budget.':'Link an existing repayment or add one to this month’s budget.')+'</small></label><label class="debt-notes-field">Notes <span class="budget-modal-optional">optional</span><textarea data-debt-field="notes" data-debt-id="'+e(debt.id)+'" rows="2" maxlength="500">'+e(debt.notes||'')+'</textarea></label><div class="debt-progress"><div class="debt-progress-heading"><strong>Estimated payoff</strong><span>'+repaymentLabel+'</span></div>'+(pct===null?'':'<div class="debt-progress-track"><i style="width:'+pct+'%"></i></div><small>'+pct+'% repaid from the recorded original amount of '+fmt(debt.originalBalance)+'</small>')+'</div><div class="debt-metrics"><span>Projected after next payment<strong>'+fmt(afterNext??debt.currentBalance)+'</strong></span><span>Projected remaining interest<strong>'+fmt(p.totalInterest)+'</strong></span><span>Estimated final payment<strong>'+fmt(p.finalPayment||0)+'</strong></span><span>Monthly income released<strong>'+fmt(p.monthlyRepayment)+'</strong></span></div>'+warning+'<div class="debt-actions"><button type="button" data-budget-action="record-debt-payment" data-budget-debt="'+e(debt.id)+'">Record payment</button><button type="button" data-budget-action="update-debt-balance" data-budget-debt="'+e(debt.id)+'">Record balance</button><button type="button" data-budget-action="debt-what-if" data-budget-debt="'+e(debt.id)+'">What-if</button><button type="button" data-budget-action="settle-debt" data-budget-debt="'+e(debt.id)+'">Confirm settled</button></div></article>';
  }).join('');
  const totalMonthly=overview.monthlyRepayments,totalDebt=overview.totalOutstanding,free=overview.debtFreeDate?dateLabel(overview.debtFreeDate):'Not estimated',timelineHtml=timeline.map(x=>'<li><time>'+e(dateLabel(x.date))+'</time><span>'+e(x.name)+' cleared · final payment '+fmt(x.finalPayment)+'</span><strong>+'+fmt(x.monthlyReleased)+'/mo · '+fmt(x.totalMonthlyReleased)+'/mo released</strong></li>').join(''),settled=(d.debts||[]).filter(x=>x.status==='settled'),settledHtml=settled.length?'<details class="debt-settled"><summary>Settled debts · '+settled.length+'</summary>'+settled.map(x=>'<article><strong>'+e(x.name)+'</strong><span>Settled '+e(dateLabel(x.settledDate))+'</span><button type="button" data-budget-action="reopen-debt" data-budget-debt="'+e(x.id)+'">Reopen</button><button type="button" data-budget-action="delete-debt" data-budget-debt="'+e(x.id)+'" aria-label="Delete '+e(x.name)+'">🗑</button></article>').join('')+'</details>':'';
  return '<section class="debt-overview"><header class="debt-overview-heading"><div><h3>Debt &amp; Repayments</h3><p>Balances are the latest figures you recorded. Payoff dates and interest are projections.</p></div><button type="button" class="budget-add-entry debt-add" data-budget-action="add-debt">+ Add debt</button></header><div class="debt-summary"><div><span>Total outstanding</span><strong>'+fmt(totalDebt)+'</strong></div><div><span>Regular monthly repayments</span><strong>'+fmt(totalMonthly)+'</strong></div><div><span>Estimated debt-free date</span><strong>'+e(free)+'</strong></div><div><span>Monthly income released</span><strong>'+fmt(overview.monthlyReleased)+'</strong></div></div><p class="debt-assumptions">Projection assumes the recorded annual rate is a nominal APR divided across the chosen payment frequency, with interest rounded to the nearest penny each period. Actual lender calculations may differ.</p><div class="debt-list">'+(cards||'<div class="debt-empty">No debts recorded. Add an outstanding balance and repayment to see a projection.</div>')+'</div>'+settledHtml+'<section class="debt-timeline"><h4>Repayment timeline</h4>'+(timelineHtml?'<ol>'+timelineHtml+'</ol>':'<p>Add a repayment amount to estimate when monthly income could be released.</p>')+'</section></section>';
 }
 function setBudgetAmount(item,field,value){
  const next=field==='actual'&&value===''?null:moneyToMinor(value);
  if(field==='planned'&&item.planned!==next&&item.frequency!=='One-off')item.recurringId=item.recurringId||item.id;
  item[field]=next;if(field==='actual')item.actualEntered=value!=='';
 }
 function inputChanged(el){
  const field=el.dataset.budgetField,iid=el.dataset.budgetItem;if(!iid||!['planned','actual'].includes(field))return;
  const d=read(),m=d.months[d.active];let found;
  for(const c of m.categories){found=c.items.find(i=>i.id===iid);if(found)break;}
  if(!found)return;setBudgetAmount(found,field,el.value);if(!persist(d)){renderApp();return;}refreshBudgetAmounts(m,d.debts||[]);
 }
 function refreshBudgetAmounts(m,debts){
  const doc=globalThis.document;if(!doc)return;
  const t=monthTotals(m);
  const values={income:fmt(t.income),fixed:fmt(t.fixed),available:fmt(t.availableToAllocate)};
  for(const [name,value] of Object.entries(values)){const node=doc.querySelector('[data-budget-summary="'+name+'"]');if(node){node.textContent=value;if(name==='available'){node.classList.toggle('over',t.availableToAllocate<0);node.classList.toggle('positive',t.availableToAllocate>=0);}}}
  const ratio=t.income>0?t.fixed/t.income*100:0,share=Math.round(ratio),allocation=doc.querySelector('.budget-allocation');
  allocation?.setAttribute('aria-label',share+'% of income is committed to fixed costs');
  allocation?.querySelector('i')?.style.setProperty('--allocation-fixed',ratio+'%');
  const caption=allocation?.querySelector('small');if(caption)caption.textContent='Fixed costs use '+share+'% of income';
  const savings=doc.querySelector('.budget-goals>summary span');if(savings)savings.textContent=' · '+fmt(t.savings)+' planned this month';
  for(const c of m.categories){
   for(const i of c.items){
    const summary=doc.querySelector('[data-budget-row-debt-summary="'+i.id+'"]'),debt=summary&&linkedDebt(debts,i);
    if(debt)summary.textContent=rowDebtSummary(debt,i);
   }
   const node=doc.querySelector('[data-budget-category-total="'+c.id+'"]');if(!node)continue;
   node.textContent=fmt(c.items.reduce((n,i)=>n+Number(i.planned||0),0));
   const actual=node.parentElement?.querySelector('small');
   if(actual)actual.textContent=c.items.some(i=>actualValue(i)==null)?'Actual not fully entered':fmt(c.items.reduce((n,i)=>n+Number(actualValue(i)||0),0))+' actual';
  }
 }
 function textInputChanged(el){
  const d=read(),m=d.months[d.active];
  if(el.dataset.budgetItemName){
   for(const c of m.categories){const i=c.items.find(x=>x.id===el.dataset.budgetItemName);if(i){i.name=el.value;persist(d);return;}}
  }
  if(el.dataset.budgetCategoryName){
   const c=m.categories.find(x=>x.id===el.dataset.budgetCategoryName);if(c){c.name=el.value;persist(d);}
  }
 }
 function fieldChanged(el){
  const d=read(),m=d.months[d.active],iid=el.dataset.budgetItem;
  if(el.dataset.debtField){const debt=(d.debts||[]).find(x=>x.id===el.dataset.debtId);if(!debt)return;const field=el.dataset.debtField;
   if(['currentBalance','repaymentAmount','originalBalance'].includes(field)){const previous=Number(debt[field]||0),next=field==='originalBalance'&&el.value===''?null:moneyToMinor(el.value);debt[field]=next;if(field==='currentBalance'&&Number(next)!==previous){debt.payments=Array.isArray(debt.payments)?debt.payments:[];debt.payments.push({id:uuid(),type:'balance-adjustment',date:debt.balanceDate||new Date().toISOString().slice(0,10),amount:Number(next)-previous,previousBalance:previous,balanceAfter:Number(next)});}}
   else if(field==='annualRate')debt.annualRate=Math.max(0,Math.min(100,Number(el.value||0)));
   else if(field==='name')debt.name=el.value.trim()||debt.name;
   else if(field==='linkedBudgetItemId'){const previous=debt.linkedBudgetItemId;for(const month of Object.values(d.months))for(const c of month.categories)for(const itemRow of c.items)if(itemRow.linkedDebtId===debt.id&&itemRow.id!==el.value&&itemRow.recurringId!==el.value)delete itemRow.linkedDebtId;debt.linkedBudgetItemId=el.value;for(const c of m.categories){const linked=c.items.find(i=>i.id===el.value||i.recurringId===el.value);if(linked){linked.linkedDebtId=debt.id;debt.repaymentAmount=Number(linked.planned||0);debt.frequency=linked.frequency||debt.frequency;debt.paymentDay=linked.dueDay||null;break;}}}
   else debt[field]=el.value;
   if(['repaymentAmount','frequency','name'].includes(field)||field==='linkedBudgetItemId')syncLinkedDebtEntry(d,debt);
   persist(d);renderApp();return;
  }
  if(el.dataset.budgetOpeningTiming!==undefined){
   if(!['before-income','after-income'].includes(el.value))return;
   m.openingBalanceTiming=el.value;persist(d);renderApp();
   globalThis.document?.querySelector('[data-budget-opening-timing]')?.focus({preventScroll:true});
   return;
  }
  if(el.dataset.forecastBillDay!==undefined&&calendarPaydayMode(d)){
   const day=Number(el.value),monthKey=el.dataset.forecastMonth,itemId=el.dataset.forecastBillDay;
   if(el.value===''||!Number.isInteger(day)||day<1||day>31){toast?.('Enter a payment day from 1 to 31.');return;}
   const candidates=calendarPaydayTimeline(d).unscheduled.filter(row=>row.type==='cost'&&row.monthKey===monthKey&&row.item.id===itemId);
   if(candidates.length!==1)return;
   const row=candidates[0].item;row.dueDay=day;row.dueDayOverridden=true;
   const debt=(d.debts||[]).find(x=>row.linkedDebtId&&x.id===row.linkedDebtId);
   if(debt&&monthKey>=monthKeyFor(now()))debt.paymentDay=day;
   if(persist(d))toast?.('Payment day saved in '+monthName(monthKey)+'.');
   renderApp();return;
  }
  if(el.dataset.budgetOpeningBalance!==undefined){m.openingBalance=el.value===''?null:moneyToMinor(el.value);if(!persist(d)){renderApp();return;}renderApp();return;}
  if(el.dataset.budgetPaydayMode!==undefined){
   if(!['last-weekday','last-working-day','fixed-day'].includes(el.value))return;
   d.paydayMode=el.value;persist(d);renderApp();return;
  }
  if(el.dataset.budgetBalanceDate!==undefined){
   const timeline=calendarPaydayTimeline(d);
   if(!paydayBalanceAt(timeline,el.value)){toast?.('Choose a date within this payday cycle.');renderApp();return;}
   const lookupKey=key()+':'+d.active;
   if(forecastDates.size>=24&&!forecastDates.has(lookupKey))forecastDates.delete(forecastDates.keys().next().value);
   forecastDates.set(lookupKey,el.value);renderApp();
   globalThis.document?.querySelector('[data-budget-balance-date]')?.focus({preventScroll:true});return;
  }
  if(el.dataset.budgetPaydayDay!==undefined){const day=el.value===''?26:Number(el.value);if(!Number.isInteger(day)||day<1||day>31){toast?.('Enter a payday from 1 to 31.');renderApp();return;}m.paydayDay=day;if(!persist(d)){renderApp();return;}renderApp();return;}
  if(el.dataset.budgetActiveMonth!==undefined){switchMonth(d,el.value,'[data-budget-active-month]');return;}
  if(el.dataset.budgetCategoryName){const c=m.categories.find(x=>x.id===el.dataset.budgetCategoryName);if(c){c.name=el.value.trim()||c.name;if(!persist(d))renderApp();}return;}
  if(el.dataset.budgetItemName){for(const c of m.categories){const i=c.items.find(x=>x.id===el.dataset.budgetItemName);if(i){i.name=el.value.trim()||i.name;if(!persist(d))renderApp();return;}}}
  if(!iid)return;
  for(const c of m.categories){const i=c.items.find(x=>x.id===iid);if(!i)continue;const f=el.dataset.budgetField;
   if(f==='planned'||f==='actual')setBudgetAmount(i,f,el.value);
   else if(f==='fixed')i.fixed=el.checked;
   else if(f==='paymentTiming'){
    if(!['day','payday'].includes(el.value)||c.kind==='income'||i.flow==='transfer'||i.flow==='savings')return;
    i.paymentTiming=el.value;
    // A recurring entry may already exist in a later saved month. Align
    // only its unpaid matching copies so the forecast doesn't apply both
    // a numbered date and payday to the same recurring expense.
    if(i.frequency!=='One-off'){
     const recurring=i.recurringId||i.id,currentMonth=monthKeyFor(now());
     for(const [monthKey,month] of Object.entries(d.months)){
      if(!budgetMonthKey.test(monthKey)||monthKey<=d.active||monthKey<currentMonth||!Array.isArray(month?.categories))continue;
      const matches=month.categories.filter(category=>category&&category.kind!=='income'&&!category.archived&&Array.isArray(category.items))
       .flatMap(category=>category.items.filter(row=>row&&(row.recurringId||row.id)===recurring));
      if(matches.length!==1)continue;
      const [match]=matches;
      if(match.frequency!=='One-off'&&!match.archived&&!match.deleted&&!['paid','skipped'].includes(match.status)&&actualValue(match)===null&&match.flow!=='transfer'&&match.flow!=='savings')match.paymentTiming=el.value;
     }
    }
   }
   else if(f==='dueDay'){const day=el.value===''?null:Number(el.value);if(day!==null&&(!Number.isInteger(day)||day<1||day>31)){toast?.('Enter a day from 1 to 31.');renderApp();return;}i.dueDay=day;i.dueDayOverridden=true;}
   else i[f]=el.value;
   if(i.linkedDebtId){const debt=(d.debts||[]).find(x=>x.id===i.linkedDebtId);if(debt){if(f==='planned')debt.repaymentAmount=Number(i.planned||0);if(f==='frequency')debt.frequency=i.frequency;if(f==='dueDay')debt.paymentDay=i.dueDay;}}
   if(f==='actual'&&i.goalId){const goal=d.goals.find(g=>g.id===i.goalId);if(goal){goal.transactions=goal.transactions||[];goal.transactions=goal.transactions.filter(tx=>!(tx.itemId===i.id&&tx.month===d.active));if(i.actual!=null&&Number(i.actual)!==0)goal.transactions.push({id:uuid(),type:'contribution',month:d.active,itemId:i.id,amount:Number(i.actual)});}}
   // Losing focus happens between pointer-down and click on an adjacent
   // action. Keep those buttons mounted when a money field commits.
   const ok=persist(d);
   if(ok&&(f==='planned'||f==='actual'))refreshBudgetAmounts(m,d.debts||[]);
   else renderApp();
   return;
  }
 }
 function syncLinkedDebtEntry(d,debt){if(!debt.linkedBudgetItemId)return;let linked,monthKey;for(const [key,month] of Object.entries(d.months)){for(const c of month.categories){linked=c.items.find(i=>i.id===debt.linkedBudgetItemId||i.recurringId===debt.linkedBudgetItemId);if(linked){monthKey=key;break;}}if(linked)break;}if(!linked)return;const recurringId=linked.recurringId||linked.id,plan=debt.repaymentPlan,planned=Number(plan?.repaymentAmount??(debt.repaymentAmount||0))+Number(plan?.extraPerPayment||0);for(const [key,month] of Object.entries(d.months)){for(const c of month.categories)for(const i of c.items)if(i.id===linked.id||i.recurringId===recurringId){i.linkedDebtId=debt.id;i.planned=planned;i.frequency=plan?.frequency||debt.frequency||'Monthly';i.fixed=true;i.flow='debt';if(key===monthKey)i.name='Repayment — '+debt.name;}}}
 function showWhatIf(d,m){
  if(!openModal){toast?.('What-if calculator is unavailable.');return;}
  const choices=m.categories.filter(c=>!c.archived).flatMap(c=>c.items.filter(i=>i.flow!=='transfer').map(i=>({c,i}))),options=choices.map(({c,i})=>'<option value="'+e(i.id)+'">'+e(i.name||'Untitled entry')+' · '+e(c.name)+' — '+fmt(i.planned)+'</option>').join('');
  openModal('What-if calculator','<div class="budget-themed-modal"><p>Try an amount before changing your budget. This preview stays separate until you choose to apply it.</p><form id="budget-what-if"><label>Change an entry<select name="itemId">'+options+'<option value="new-expense">Add a new expense</option></select></label><label class="budget-what-if-name" hidden>Expense name<input name="name" maxlength="80" placeholder="e.g. New monthly cost"></label><label>Proposed amount<div class="budget-money"><span>£</span><input name="amount" inputmode="decimal" type="number" min="0" step="0.01" value="0.00" required></div></label><label class="budget-what-if-future"><input type="checkbox" name="future"> Also update this recurring amount in future months</label><div class="budget-what-if-result" aria-live="polite"></div><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Apply to this budget</button></div></form></div>');
  const formEl=document.querySelector('#budget-what-if'),itemSelect=formEl?.elements.itemId,nameField=formEl?.querySelector('.budget-what-if-name'),futureField=formEl?.querySelector('.budget-what-if-future'),amountField=formEl?.elements.amount,result=formEl?.querySelector('.budget-what-if-result');if(!formEl)return;
  const update=()=>{const isNew=itemSelect.value==='new-expense',row=choices.find(x=>x.i.id===itemSelect.value),next=moneyToMinor(amountField.value),current=monthTotals(m);nameField.hidden=!isNew;futureField.hidden=isNew||row?.i.frequency==='One-off';const income=row?.c.kind==='income',savings=row?.i.flow==='savings',fixed=row?.i.fixed&&row?.i.flow!=='transfer'&&!savings,old=Number(row?.i.planned||0),delta=income?next-old:isNew?-next:old-next,available=current.availableToAllocate+(fixed||income?delta:0),remaining=current.remaining+delta;result.innerHTML='<strong>After fixed costs: '+fmt(available)+'</strong><span>After planned spending and savings: '+fmt(remaining)+'</span>';};
  itemSelect.addEventListener('change',update);amountField.addEventListener('input',update);update();
  formEl.addEventListener('submit',event=>{event.preventDefault();event.stopPropagation();const chosen=choices.find(x=>x.i.id===itemSelect.value),next=moneyToMinor(amountField.value);if(itemSelect.value==='new-expense'){const name=formEl.elements.name.value.trim();if(!name){formEl.elements.name.focus();return;}let target=m.categories.find(c=>c.name==='Other'&&c.kind!=='income');if(!target){target=category('Other','expense');m.categories.push(target);}target.items.push(item(name,next,{frequency:'One-off'}));}else if(chosen){chosen.i.planned=next;if(formEl.elements.future.checked&&chosen.i.frequency!=='One-off'){chosen.i.recurringId=chosen.i.recurringId||chosen.i.id;for(const monthKey of Object.keys(d.months).filter(key=>key>d.active))for(const future of d.months[monthKey].categories.flatMap(c=>c.items))if(future.recurringId===chosen.i.recurringId)future.planned=next;}}else return;persist(d);closeModal?.();renderApp();});
 }
 function showGoalForm(d,m){
  if(!openModal){toast?.('Savings goals are unavailable.');return;}
  openModal('Add a savings goal','<div class="budget-themed-modal"><p>Choose what you are saving for. Your goal and monthly contribution will be added to this budget.</p><form id="budget-goal-form"><label>Goal name<input name="name" maxlength="80" required placeholder="e.g. Holiday fund"></label><div class="budget-goal-form-grid"><label>Target amount<div class="budget-money"><span>£</span><input name="target" inputmode="decimal" type="number" min="0" step="0.01" value="0.00"></div></label><label>Already saved<div class="budget-money"><span>£</span><input name="saved" inputmode="decimal" type="number" min="0" step="0.01" value="0.00"></div></label></div><label>Target date <span class="budget-modal-optional">optional</span><input name="date" type="date"></label><label>Monthly contribution<div class="budget-money"><span>£</span><input name="monthly" inputmode="decimal" type="number" min="0" step="0.01" value="0.00"></div></label><p class="budget-goal-suggestion" aria-live="polite"></p><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Add savings goal</button></div></form></div>');
  const formEl=document.querySelector('#budget-goal-form');if(!formEl)return;const update=()=>{const target=moneyToMinor(formEl.elements.target.value),saved=moneyToMinor(formEl.elements.saved.value),date=formEl.elements.date.value,monthsLeft=date?Math.max(1,Math.ceil((new Date(date)-new Date())/(86400000*30))):0,suggestion=target>saved&&monthsLeft?Math.ceil((target-saved)/monthsLeft):0;formEl.querySelector('.budget-goal-suggestion').textContent=suggestion?'To reach this goal, aim for about '+fmt(suggestion)+' each month.':'Add a target date to see a suggested monthly contribution.';};
  for(const name of ['target','saved','date'])formEl.elements[name].addEventListener('input',update);update();formEl.addEventListener('submit',event=>{event.preventDefault();event.stopPropagation();const name=formEl.elements.name.value.trim();if(!name){formEl.elements.name.focus();return;}const target=moneyToMinor(formEl.elements.target.value),saved=moneyToMinor(formEl.elements.saved.value),date=formEl.elements.date.value,monthsLeft=date?Math.max(1,Math.ceil((new Date(date)-new Date())/(86400000*30))):0,suggested=target>saved&&monthsLeft?Math.ceil((target-saved)/monthsLeft):0,monthly=moneyToMinor(formEl.elements.monthly.value)||suggested,goal={id:uuid(),name,target,saved:0,startingBalance:saved,date,monthly,transactions:[]};d.goals.push(goal);let c=m.categories.find(x=>x.name==='Savings & Goals')||m.categories.find(x=>x.name==='Savings & Investments');if(!c){c=category('Savings & Goals','expense');m.categories.push(c);}if(monthly>0)c.items.push(item(name,monthly,{flow:'savings',goalId:goal.id,frequency:'Monthly'}));persist(d);closeModal?.();renderApp();});
 }
 function showDebtForm(d,m,itemId){
  if(!openModal){toast?.('Debt tracking is unavailable.');return;}
  const formKey=form(),monthKey=d.active,eligible=(month,debts)=>month.categories.flatMap(c=>c.items.filter(i=>canLinkDebt(c,i)&&!linkedDebt(debts,i)).map(i=>({c,i}))),
   rows=eligible(m,d.debts||[]),target=itemId?rows.find(({i})=>i.id===itemId):null;
  if(itemId&&!target){toast?.('This budget entry is no longer available for a new debt.');return;}
  const linkOptions='<option value="">Do not link</option>'+rows.map(({c,i})=>'<option value="'+e(i.recurringId||i.id)+'">'+e(i.name||'Untitled entry')+' · '+e(c.name)+' · '+fmt(i.planned)+'</option>').join('')+'<option value="__create__">Create a recurring repayment entry</option>',today=new Date().toISOString().slice(0,10);
  const initialName=target?e(target.i.name):'',initialFrequency=target?.i.frequency||'Monthly',linkedEntry=target?'<p>Linked to <strong>'+e(target.i.name||'this budget entry')+'</strong>. No extra budget payment will be added.</p>':'<label>Link repayment to a budget entry<select name="linkedBudgetItemId">'+linkOptions+'</select></label>';
  openModal('Add a debt','<div class="budget-themed-modal"><p>Enter the latest balance and regular repayment for a payoff estimate. The annual interest rate is optional; a blank rate assumes 0%.</p><form id="budget-debt-form"><label>Debt or creditor name<input name="name" required maxlength="80" value="'+initialName+'" placeholder="e.g. Personal loan"></label><label>Category<select name="category">'+['Personal loan','Credit card','Tax repayment','Family loan','Interest-free arrangement','Other'].map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>Current outstanding balance<div class="budget-money"><span>£</span><input name="balance" type="number" min="0" step="0.01" inputmode="decimal" required value="0.00"></div></label><label>Balance recorded<input name="balanceDate" type="date" value="'+today+'" required></label><label>Original amount owed <span class="budget-modal-optional">optional</span><div class="budget-money"><span>£</span><input name="original" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Optional"></div></label><label>Regular repayment<div class="budget-money"><span>£</span><input name="repayment" type="number" min="0" step="0.01" inputmode="decimal" value="'+(target?e(moneyFromMinor(target.i.planned)):'0.00')+'" '+(target?'readonly':'')+'></div></label><label>Repayment frequency<select name="frequency" '+(target&&FREQUENCIES.includes(initialFrequency)&&!['One-off','Custom'].includes(initialFrequency)?'disabled':'')+'>'+FREQUENCIES.filter(x=>x!=='One-off'&&x!=='Custom').map(x=>'<option '+(x===(initialFrequency==='One-off'||initialFrequency==='Custom'?'Monthly':initialFrequency)?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>Annual interest rate <span class="budget-modal-optional">optional</span><input name="annualRate" type="number" min="0" max="100" step="0.01" placeholder="0"></label><label>Next payment date <span class="budget-modal-optional">optional</span><input name="nextPaymentDate" type="date"></label><label>Target repayment date <span class="budget-modal-optional">optional</span><input name="targetDate" type="date"></label>'+linkedEntry+'<p class="debt-payoff-preview" role="status" data-debt-payoff-preview></p><label>Notes <span class="budget-modal-optional">optional</span><textarea name="notes" rows="2" maxlength="500"></textarea></label><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save debt</button></div></form></div>');
  const formEl=document.querySelector('#budget-debt-form');if(!formEl)return;
  const repaymentInputs=(values,linked)=>{
   const frequency=String(values.get('frequency')||'Monthly');
   return {currentBalance:moneyToMinor(values.get('balance')),balanceDate:String(values.get('balanceDate')||today),
    repaymentAmount:linked?Number(linked.planned||0):moneyToMinor(values.get('repayment')),frequency:linked?.frequency&&!['One-off','Custom'].includes(linked.frequency)?linked.frequency:frequency,
    nextPaymentDate:String(values.get('nextPaymentDate')||''),annualRate:Number(values.get('annualRate')||0)};
  };
  const findLink=(rows,id)=>id&&id!=='__create__'?rows.find(x=>x.i.id===id||x.i.recurringId===id)?.i:null;
  const preview=formEl.querySelector('[data-debt-payoff-preview]');
  const update=()=>{
   const values=new FormData(formEl),linkedSelection=String(values.get('linkedBudgetItemId')||'');
   const input=repaymentInputs(values,target?.i||findLink(rows,linkedSelection));
   let message='Enter a balance and repayment to see the payoff estimate.';
   if(input.currentBalance>0){
    const estimate=projectDebt(input);
    if(estimate.completionDate)message='Estimated payoff: '+estimate.repaymentCount+' '+(estimate.repaymentCount===1?'payment':'payments')+' · '+estimate.completionDate.toLocaleDateString('en-GB',{month:'long',year:'numeric'})+' · '+fmt(estimate.totalInterest)+' estimated interest.';
    else if(estimate.warning)message=estimate.warning;
   }
   if(preview.textContent!==message)preview.textContent=message;
  };
  formEl.addEventListener('input',update);formEl.addEventListener('change',update);update();
  formEl.addEventListener('submit',event=>{event.preventDefault();event.stopPropagation();const values=new FormData(formEl),name=String(values.get('name')||'').trim();if(!name){formEl.elements.name.focus();return;}
   if(form()!==formKey){toast?.('The budget changed. Reopen the debt form to save here.');return;}
   const current=read(),month=current.months[monthKey];
   if(current.corrupt||current.active!==monthKey||!month){toast?.('The budget month changed. Reopen the debt form to save here.');return;}
   const available=eligible(month,current.debts||[]),requested=String(values.get('linkedBudgetItemId')||''),
    linked=target?available.find(({i})=>i.id===itemId)?.i:findLink(available,requested),
    linkId=target?(linked?.recurringId||linked?.id||itemId):requested;
   if(linkId&&linkId!=='__create__'&&!linked){toast?.('The selected budget entry is no longer available. Close and reopen the debt form to review its link.');return;}
   const inputs=repaymentInputs(values,linked);
   const debt={id:uuid(),name,category:String(values.get('category')||'Other'),originalBalance:moneyToMinor(values.get('original'))||null,...inputs,
    paymentDay:linked?.dueDay||null,notes:String(values.get('notes')||'').trim(),targetDate:String(values.get('targetDate')||''),
    linkedBudgetItemId:linkId,status:'active',payments:[]};
   if(debt.linkedBudgetItemId==='__create__'){let target=month.categories.find(c=>/debt|commitment/i.test(c.name)&&c.kind!=='income');if(!target){target=category('Debt','expense');month.categories.push(target);}const created=item('Repayment — '+name,debt.repaymentAmount,{fixed:true,flow:'debt',frequency:debt.frequency,dueDay:debt.nextPaymentDate?Number(debt.nextPaymentDate.slice(-2)):null,linkedDebtId:debt.id});created.recurringId=created.id;created.recurringStartMonth=current.active;target.items.push(created);debt.linkedBudgetItemId=created.id;debt.paymentDay=created.dueDay;}
   else if(linked){
    linked.linkedDebtId=debt.id;
    // Existing copies of the recurring row inherit the same debt link.
    for(const existing of Object.values(current.months))for(const c of existing.categories)for(const row of c.items)
     if(row.recurringId&&row.recurringId===debt.linkedBudgetItemId)row.linkedDebtId=debt.id;
   }
   current.debts=Array.isArray(current.debts)?current.debts:[];current.debts.push(debt);
   if(persist(current)){closeModal?.();renderApp();}
  });
 }
 function showRowDebtBalance(d,debtId){
  const debt=(d.debts||[]).find(x=>x.id===debtId&&x.status!=='settled'),formKey=form(),today=new Date().toISOString().slice(0,10);
  if(!debt||!openModal)return;
  openModal('Record debt balance','<div class="budget-themed-modal"><p>'+e(debt.name)+'</p><form id="budget-row-debt-balance"><label>Remaining balance (£)<input name="balance" type="number" min="0" step="0.01" inputmode="decimal" required value="'+e(moneyFromMinor(debt.currentBalance))+'"></label><label>Balance as of<input name="date" type="date" required value="'+today+'"></label><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save balance</button></div></form></div>');
  const formEl=document.querySelector('#budget-row-debt-balance');if(!formEl)return;
  formEl.addEventListener('submit',event=>{
   event.preventDefault();event.stopPropagation();
   const next=form()===formKey?read():null,balance=(next?.debts||[]).find(x=>x.id===debtId&&x.status!=='settled');
   if(!balance||next.corrupt){toast?.('This debt is no longer available.');return;}
   const amount=formEl.elements.balance.value,date=formEl.elements.date.value;
   if(amount===''||Number(amount)<0||!date)return;
   const previousBalance=Number(balance.currentBalance||0),balanceAfter=moneyToMinor(amount);
   balance.payments=Array.isArray(balance.payments)?balance.payments:[];
   balance.payments.push({id:uuid(),type:'balance-adjustment',date,amount:0,previousBalance,balanceAfter});
   balance.currentBalance=balanceAfter;balance.balanceDate=date;
   if(persist(next)){closeModal?.();renderApp();}
  });
 }
 function showDebtWhatIf(d,debtId){
  const debt=(d.debts||[]).find(x=>x.id===debtId);if(!debt||!openModal)return;
  const current=projectDebt(debt),defaultRepayment=Number(debt.repaymentAmount||0);
  openModal('Debt repayment what-if','<div class="budget-themed-modal"><p>Explore a repayment plan without changing your balance or budget. Choose Apply to save the plan.</p><form id="debt-what-if"><label>Regular payment<div class="budget-money"><span>£</span><input name="repayment" type="number" min="0" step="0.01" inputmode="decimal" value="'+e(moneyFromMinor(defaultRepayment))+'"></div></label><label>Frequency<select name="frequency">'+FREQUENCIES.filter(x=>x!=='One-off'&&x!=='Custom').map(x=>'<option '+((debt.frequency||'Monthly')===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>Extra each payment<div class="budget-money"><span>£</span><input name="extra" type="number" min="0" step="0.01" inputmode="decimal" value="0.00"></div></label><label>One-off extra payment<div class="budget-money"><span>£</span><input name="oneOff" type="number" min="0" step="0.01" inputmode="decimal" value="0.00"></div></label><label>Pay off by date <span class="budget-modal-optional">optional</span><input name="targetDate" type="date" value="'+e(debt.repaymentPlan?.targetDate||'')+'"></label><div class="budget-what-if-result" aria-live="polite"></div><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Apply repayment plan</button></div></form></div>');
  const formEl=document.querySelector('#debt-what-if');if(!formEl)return;const result=formEl.querySelector('.budget-what-if-result');
  const calculate=()=>{let repayment=moneyToMinor(formEl.elements.repayment.value),extra=moneyToMinor(formEl.elements.extra.value),oneOff=moneyToMinor(formEl.elements.oneOff.value),frequency=formEl.elements.frequency.value,targetDate=formEl.elements.targetDate.value;
   if(targetDate){const target=new Date(targetDate+'T12:00:00'),baseDate=new Date((debt.nextPaymentDate||debt.balanceDate||new Date().toISOString().slice(0,10))+'T12:00:00'),months=Math.max(1,(target.getFullYear()-baseDate.getFullYear())*12+target.getMonth()-baseDate.getMonth()),periods=Math.max(1,Math.ceil(months*({Weekly:52,Fortnightly:26,'Every four weeks':13,Monthly:12,Quarterly:4,'Every six months':2,Annually:1}[frequency]||12)/12));let low=0,high=Math.max(1,Number(debt.currentBalance||0));for(let n=0;n<28;n++){const mid=Math.floor((low+high)/2),test=projectDebt(debt,{repayment:mid,extraPerPayment:extra,oneOff,frequency});if(test.completionDate&&test.repaymentCount<=periods)high=mid;else low=mid+1;}repayment=high;formEl.elements.repayment.value=moneyFromMinor(repayment);}
   const projected=projectDebt(debt,{repayment,extraPerPayment:extra,oneOff,frequency}),monthly=projected.monthlyRepayment,delta=monthly-monthlyRepayment(debt.repaymentAmount,debt.frequency),savedInterest=Math.max(0,current.totalInterest-projected.totalInterest),savedTime=current.repaymentCount&&projected.repaymentCount?current.repaymentCount-projected.repaymentCount:null,remaining=monthTotals(m).remaining-delta;
   result.innerHTML='<strong>Estimated clear date: '+(projected.completionDate?projected.completionDate.toLocaleDateString('en-GB',{month:'long',year:'numeric'}):'Not reached with these repayments')+'</strong><span>'+(savedTime&&savedTime>0?savedTime+' payments sooner':'Time saved: '+(savedTime||0)+' payments')+' · Estimated interest saved '+fmt(savedInterest)+'</span><span>Monthly repayment: '+fmt(monthly)+' · Monthly disposable after planned change: '+fmt(remaining)+'</span>'+(projected.warning?'<span class="debt-warning">'+e(projected.warning)+'</span>':'');return {repayment,extra,oneOff,frequency,targetDate,projected};
  };
  formEl.addEventListener('input',calculate);formEl.addEventListener('change',calculate);calculate();
  formEl.addEventListener('submit',event=>{event.preventDefault();event.stopPropagation();const plan=calculate();debt.repaymentPlan={repaymentAmount:plan.repayment,extraPerPayment:plan.extra,oneOffPayment:plan.oneOff,frequency:plan.frequency,targetDate:plan.targetDate,updatedAt:new Date().toISOString()};debt.repaymentAmount=plan.repayment;debt.frequency=plan.frequency;syncLinkedDebtEntry(d,debt);persist(d);closeModal?.();renderApp();});
 }
 function switchMonth(d,next,focus){
  if(d.corrupt||!budgetMonthKey.test(next)||next.startsWith('0000-')||next===d.active)return;
  if(!Object.hasOwn(d.months,next)){
   const fresh=blankMonth(monthName(next)+' Budget');
   const previous=Object.keys(d.months).filter(key=>budgetMonthKey.test(key)&&key<next).sort().pop();
   const source=previous&&d.months[previous];
   if(source&&Array.isArray(source.categories)&&source.categories.every(c=>Array.isArray(c?.items))){
    for(const category of source.categories){
     let target=fresh.categories.find(c=>c.name===category.name&&c.kind===category.kind);
     if(!target){target={...clone(category),id:uuid(),items:[]};fresh.categories.push(target);}
     target.items=category.items.filter(item=>recurrenceApplies(item,next,previous)).map(item=>({
      ...clone(item),id:uuid(),recurringId:item.recurringId||item.id,recurringStartMonth:item.recurringStartMonth||item.startDate?.slice(0,7)||previous,
      dueDate:dateInMonth(item.dueDate,next),actual:null,actualEntered:false,status:'planned'
     }));
    }
   }
   // Keep the forecast visible when starting the next month from that view.
   if(d.months[d.active]?.view==='cashflow'){fresh.view='cashflow';fresh.mode='cashflow';}
   d.months[next]=fresh;
  }
  d.active=next;
  persist(d);renderApp();
  globalThis.document?.querySelector?.(focus)?.focus?.({preventScroll:true});
 }
 function handle(data){
  const action=data.budgetAction;if(!action)return false;
  if(action==='entry-options'){
   const toggle=[...globalThis.document?.querySelectorAll('.budget-entry-toggle')||[]].find(btn=>btn.dataset.budgetItem===data.budgetItem);
   const panel=toggle?.closest('.budget-entry-shell')?.querySelector('.budget-entry-panel');
   if(panel){panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));}
   return true;
  }
  if(action==='retry-load'){
   const target=key();if(retryingKey===target)return true;
   retryingKey=target;renderApp();
   Promise.resolve().then(()=>refreshCloud?.()).catch(()=>{}).finally(()=>{
    if(retryingKey!==target)return;
    retryingKey='';if(key()===target)renderApp();
   });
   return true;
  }
  const d=read();if(d.corrupt)return true;
  if(['previous-month','next-month','this-month'].includes(action)){
   const next=action==='this-month'?monthKeyFor(now()):adjacentMonth(d.active,action==='next-month'?1:-1);
   switchMonth(d,next,'[data-budget-action="'+action+'"]');return true;
  }
  const m=d.months[d.active],ci=m.categories.findIndex(c=>c.id===data.budgetCategory),cat=m.categories[ci];
  if(action==='add-debt'){showDebtForm(d,m);return true;}
  if(action==='add-row-debt'){showDebtForm(d,m,data.budgetItem);return true;}
  if(action==='record-row-debt-balance'){showRowDebtBalance(d,data.budgetDebt);return true;}
  if(action==='debt-what-if'){showDebtWhatIf(d,data.budgetDebt);return true;}
  if(action==='save'){const ok=persist(d,{force:true});if(ok)toast?.('Budget saved on this device.');return true;}
  if(action==='set-payment-days'){editing=false;m.view='simple';m.mode='simple';persist(d);renderApp();return true;}
  if(action==='toggle-edit'){editing=!editing;renderApp();return true;}
  if(action==='mode-simple'||action==='mode-detailed'){m.view=action.slice(5);m.mode=m.view;persist(d);renderApp();return true;}
  if(action==='debt-shortcut'){
   const next=(m.view||m.mode)==='debts'?'simple':'debts';
   m.view=next;m.mode=next;persist(d);renderApp();
   globalThis.document?.querySelector('[data-budget-action="debt-shortcut"]')?.focus({preventScroll:true});
   return true;
  }
  if(action==='select-view'||action==='payday-forecast'){const selected=action==='payday-forecast'?((m.view||m.mode)==='cashflow'?'simple':'cashflow'):data.budgetView;if(['simple','cashflow','breakdown','trends','payments','debts'].includes(selected)){m.view=selected;m.mode=selected;persist(d);renderApp();if(action==='payday-forecast')globalThis.document?.querySelector('[data-budget-action="payday-forecast"]')?.focus({preventScroll:true});}return true;}
  if(action==='breakdown-basis'){m.breakdownBasis=data.budgetBasis==='actual'?'actual':'planned';persist(d);renderApp();return true;}
  if(action==='breakdown-category'&&cat){cat.collapsed=false;m.view='simple';m.mode='simple';persist(d);renderApp();return true;}
  if(action==='trend-period'){const n=Number(data.budgetPeriod);if([3,6,12].includes(n)){m.trendPeriod=n;persist(d);renderApp();}return true;}
  if(action==='undo-delete'&&undoRecord){const u=undoRecord;clearTimeout(undoTimer);undoTimer=null;undoRecord=null;const target=d.months[u.monthKey],category=target?.categories.find(c=>c.id===u.categoryId);if(category&&!category.items.some(i=>i.id===u.item.id)){category.items.splice(Math.min(u.index,category.items.length),0,u.item);if(u.item.linkedDebtId){const debt=(d.debts||[]).find(x=>x.id===u.item.linkedDebtId);if(debt)debt.linkedBudgetItemId=u.item.recurringId||u.item.id;}persist(d);renderApp();}return true;}
  if(action==='undo-debt-delete'&&debtUndoRecord){const u=debtUndoRecord;clearTimeout(debtUndoTimer);debtUndoTimer=null;debtUndoRecord=null;d.debts=d.debts||[];if(!d.debts.some(x=>x.id===u.debt.id)){d.debts.splice(Math.min(u.index,d.debts.length),0,u.debt);for(const month of Object.values(d.months))for(const categoryRow of month.categories)for(const itemRow of categoryRow.items)if(itemRow.id===u.debt.linkedBudgetItemId||itemRow.recurringId===u.debt.linkedBudgetItemId)itemRow.linkedDebtId=u.debt.id;}persist(d);renderApp();return true;}
  if(action==='delete-debt'){const idx=(d.debts||[]).findIndex(x=>x.id===data.budgetDebt);if(idx>=0){const deleted=d.debts[idx];debtUndoRecord={debt:clone(deleted),index:idx,expires:Date.now()+8000};for(const month of Object.values(d.months))for(const categoryRow of month.categories)for(const itemRow of categoryRow.items)if(itemRow.linkedDebtId===deleted.id)delete itemRow.linkedDebtId;d.debts.splice(idx,1);clearTimeout(debtUndoTimer);debtUndoTimer=setTimeout(()=>{debtUndoRecord=null;renderApp();},8000);persist(d);renderApp();}return true;}
  if(action==='update-debt-balance'||action==='record-debt-payment'){const debt=(d.debts||[]).find(x=>x.id===data.budgetDebt);if(!debt)return true;const today=new Date().toISOString().slice(0,10),amount=action==='record-debt-payment'?moneyToMinor(prompt('Payment amount in £','0.00')):0;if(action==='record-debt-payment'&&amount<=0)return true;const updated=prompt('Enter the confirmed balance after '+(action==='record-debt-payment'?'this payment':'the adjustment')+' in £',moneyFromMinor(Math.max(0,Number(debt.currentBalance||0)-amount)));if(updated===null)return true;const nextBalance=moneyToMinor(updated);if(nextBalance<0){toast?.('The confirmed balance cannot be negative.');return true;}debt.payments=Array.isArray(debt.payments)?debt.payments:[];debt.payments.push({id:uuid(),type:action==='record-debt-payment'?'payment':'balance-adjustment',date:today,amount,previousBalance:Number(debt.currentBalance||0),balanceAfter:nextBalance});debt.currentBalance=nextBalance;debt.balanceDate=today;persist(d);renderApp();return true;}
  if(action==='settle-debt'){const debt=(d.debts||[]).find(x=>x.id===data.budgetDebt);if(!debt)return true;const today=new Date().toISOString().slice(0,10);if(!confirm('Confirm that '+debt.name+' has been fully settled? This will stop its linked recurring budget entry from future months.'))return true;debt.status='settled';debt.settledDate=today;debt.payments=Array.isArray(debt.payments)?debt.payments:[];debt.payments.push({id:uuid(),type:'settlement-confirmed',date:today,amount:Number(debt.currentBalance||0),previousBalance:Number(debt.currentBalance||0),balanceAfter:0});debt.currentBalance=0;debt.balanceDate=today;if(debt.linkedBudgetItemId){let recurringId;for(const c of m.categories){const i=c.items.find(x=>x.id===debt.linkedBudgetItemId||x.recurringId===debt.linkedBudgetItemId);if(i){recurringId=i.recurringId||i.id;i.endDate=today;i.frequency='One-off';break;}}if(recurringId)for(const key of Object.keys(d.months).filter(k=>k>d.active))for(const c of d.months[key].categories)c.items=c.items.filter(i=>i.recurringId!==recurringId);}persist(d);renderApp();return true;}
  if(action==='reopen-debt'){const debt=(d.debts||[]).find(x=>x.id===data.budgetDebt);if(!debt)return true;const updated=prompt('Enter the latest confirmed balance for '+debt.name+' in £',moneyFromMinor(debt.currentBalance));if(updated===null)return true;debt.currentBalance=moneyToMinor(updated);if(debt.currentBalance<0){toast?.('The confirmed balance cannot be negative.');return true;}debt.balanceDate=new Date().toISOString().slice(0,10);debt.status='active';debt.settledDate='';debt.payments=Array.isArray(debt.payments)?debt.payments:[];debt.payments.push({id:uuid(),type:'reopened',date:debt.balanceDate,amount:0,balanceAfter:debt.currentBalance});if(debt.linkedBudgetItemId){const linked=m.categories.flatMap(c=>c.items).find(i=>i.id===debt.linkedBudgetItemId||i.recurringId===debt.linkedBudgetItemId);if(linked){linked.endDate='';linked.frequency=debt.frequency||'Monthly';linked.fixed=true;linked.flow='debt';linked.linkedDebtId=debt.id;}}persist(d);renderApp();return true;}
  if(action==='mark-paid'){for(const c of m.categories){const i=c.items.find(x=>x.id===data.budgetItem);if(i){i.status='paid';i.actual=i.actual==null?i.planned:i.actual;i.actualEntered=true;if(i.goalId){const goal=d.goals.find(g=>g.id===i.goalId);if(goal){goal.transactions=goal.transactions||[];goal.transactions=goal.transactions.filter(tx=>!(tx.itemId===i.id&&tx.month===d.active));if(i.actual)goal.transactions.push({id:uuid(),type:'contribution',month:d.active,itemId:i.id,amount:Number(i.actual)});}}persist(d);renderApp();break;}}return true;}
  if(action==='stop-recurrence'){let source;for(const c of m.categories){source=c.items.find(i=>i.id===data.budgetItem);if(source)break;}if(source){const recurringId=source.recurringId||source.id,[year,month]=d.active.split('-').map(Number),lastDay=new Date(year,month,0).getDate();source.recurringId=recurringId;source.endDate=d.active+'-'+String(lastDay).padStart(2,'0');source.frequency='One-off';for(const monthKey of Object.keys(d.months).filter(k=>k>d.active))for(const future of d.months[monthKey].categories)future.items=future.items.filter(i=>i.recurringId!==recurringId);persist(d);renderApp();}return true;}
  if(action==='confirm'){m.confirmed=true;persist(d);renderApp();return true;}
  if(action==='collapse'&&cat){cat.collapsed=!cat.collapsed;persist(d);renderApp();return true;}
  if(action==='rename-category'&&cat){const v=prompt('Category name',cat.name);if(v?.trim()){cat.name=v.trim();persist(d);renderApp();}return true;}
  if(action==='add-category'){const name=prompt('New category name');if(name?.trim()){const icon=prompt('Category icon (emoji or symbol)','◦')||'◦',colour=prompt('Category colour (hex)','')||'',kind=confirm('Is this an income category? Choose Cancel for an expense category.')?'income':'expense';m.categories.push(category(name.trim(),kind,[],{icon,colour:/^#[0-9a-f]{6}$/i.test(colour)?colour:''}));persist(d);renderApp();}return true;}
  if(action==='category-order'){showCategoryOrder(m);return true;}
  if((action==='category-up'||action==='category-down')&&cat&&!cat.archived){
   const group=visibleGroup(m,budgetGroup(cat)),at=group.indexOf(cat),neighbour=group[at+(action==='category-up'?-1:1)],dest=m.categories.indexOf(neighbour);
   if(dest>=0){[m.categories[ci],m.categories[dest]]=[m.categories[dest],m.categories[ci]];if(persist(d))showCategoryOrder(m,cat.id);else showCategoryOrder(read().months[d.active],cat.id);renderApp();}
   return true;
  }
  if(action==='add-suggested')return true;
  if(action==='add-item'&&cat){const created=item('',0,{frequency:'One-off',fixed:/fixed|commitment/i.test(cat.name),flow:/saving/i.test(cat.name)?'savings':'cash'});cat.items.push(created);persist(d);renderApp();globalThis.requestAnimationFrame?.(()=>document.querySelector('[data-budget-item-name="'+created.id+'"]')?.focus());return true;}
  if(['remove','up','down','move'].includes(action)){
   let source,sourceCategory;for(const c of m.categories){const i=c.items.find(x=>x.id===data.budgetItem);if(i){source=i;sourceCategory=c;break;}}
   if(!source)return true;
   if(action==='remove'){undoRecord={item:clone(source),categoryId:sourceCategory.id,index:sourceCategory.items.indexOf(source),monthKey:d.active,expires:Date.now()+8000};sourceCategory.items=sourceCategory.items.filter(x=>x.id!==source.id);if(source.linkedDebtId){const linkedDebt=(d.debts||[]).find(x=>x.id===source.linkedDebtId);if(linkedDebt&&(linkedDebt.linkedBudgetItemId===source.id||linkedDebt.linkedBudgetItemId===source.recurringId))linkedDebt.linkedBudgetItemId='';}if(!persist(d)){undoRecord=null;renderApp();return true;}clearTimeout(undoTimer);undoTimer=setTimeout(()=>{undoRecord=null;renderApp();},8000);renderApp();return true;}
   if(action==='up'||action==='down'){const idx=sourceCategory.items.indexOf(source),dest=idx+(action==='up'?-1:1);if(dest>=0&&dest<sourceCategory.items.length)[sourceCategory.items[idx],sourceCategory.items[dest]]=[sourceCategory.items[dest],sourceCategory.items[idx]];}
   if(action==='move'){const names=m.categories.filter(c=>c.id!==sourceCategory.id).map(c=>c.name),name=prompt('Move to category:\n'+names.join('\n'));const dest=m.categories.find(c=>c.name.toLowerCase()===String(name||'').toLowerCase());if(dest){sourceCategory.items=sourceCategory.items.filter(x=>x.id!==source.id);dest.items.push(source);}}
   persist(d);renderApp();return true;
  }
  if(action==='copy'){const target=prompt('Destination month (YYYY-MM)',nextMonth(d.active));if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(target||''))return true;const includeOneOff=prompt('Copy one-off expenses? Type include to include them, or leave as recurring only.','recurring only')?.toLowerCase()==='include';const sourceCopy=clone(m);sourceCopy.categories.forEach(c=>c.items=c.items.filter(i=>includeOneOff||i.frequency!=='One-off'));const count=sourceCopy.categories.reduce((n,c)=>n+c.items.length,0);if(!confirm('Preview: '+count+' entries from '+d.active+' to '+target+'. Planned amounts and recurring entries are included; actuals and paid status will reset. Continue?'))return true;let copy;if(d.months[target]){const choice=prompt('Destination already has data. Type "skip duplicates" to add only entries not already present, or "replace" to replace its budget. Cancel keeps the destination unchanged.','skip duplicates');if(choice==='replace')copy=sourceCopy;else if(choice==='skip duplicates'){copy=clone(d.months[target]);for(const sourceCat of sourceCopy.categories){let dest=copy.categories.find(c=>c.id===sourceCat.id)||copy.categories.find(c=>c.name.toLowerCase()===sourceCat.name.toLowerCase());if(!dest){dest=clone(sourceCat);dest.items=[];copy.categories.push(dest);}const existing=new Set(dest.items.map(i=>(i.name||'').trim().toLowerCase()));for(const i of sourceCat.items)if(!existing.has((i.name||'').trim().toLowerCase()))dest.items.push(clone(i));}}else return true;}else copy=sourceCopy;copy.name=new Date(target+'-01T12:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'})+' — My Budget';copy.confirmed=true;copy.sourceFigures=null;const existingIds=new Set(d.months[target]&&copy!==sourceCopy?d.months[target].categories.flatMap(c=>c.items.map(i=>i.id)):[]);copy.categories.forEach(c=>c.items.forEach(i=>{if(existingIds.has(i.id))return;i.id=uuid();i.actual=null;i.actualEntered=false;i.status='planned';if(i.dueDate){const [y,mo,day]=i.dueDate.split('-').map(Number);const [ty,tm]=target.split('-').map(Number);if(y&&mo&&day)i.dueDate=ty+'-'+String(tm).padStart(2,'0')+'-'+String(Math.min(day,new Date(ty,tm,0).getDate())).padStart(2,'0');}}));d.months[target]=copy;d.active=target;persist(d);renderApp();return true;}
  if(action==='what-if'){showWhatIf(d,m);return true;}
  if(action==='calendar-item'){const itemRow=m.categories.flatMap(c=>c.items).find(i=>i.id===data.budgetItem);if(itemRow&&itemRow.dueDate)schedule({title:'Payment due',date:itemRow.dueDate,source:'budget:'+form()+':'+itemRow.id});return true;}
  if(action==='subscriptions'){const rows=m.categories.flatMap(c=>c.items.filter(i=>i.frequency!=='One-off'&&/subscription|digital|programmes/i.test(c.name)||/prime|netflix|spotify|gemini|chatgpt|apple|google|microsoft|subscription/i.test(i.name)).map(i=>'<tr><td>'+e(i.name)+'</td><td>'+fmt(monthlyEquivalent(i))+'/mo</td><td>'+fmt(monthlyEquivalent(i)*12)+'/yr</td><td>'+e(i.dueDate||'Not set')+'</td></tr>')).join('');alert('Subscriptions in this budget:\n'+rows.replace(/<[^>]*>/g,''));return true;}
  if(action==='review'){const t=monthTotals(m);alert('Monthly review\nIncome: '+fmt(t.income)+'\nPlanned expenses: '+fmt(t.planned)+'\nActual expenses: '+fmt(t.actual)+'\nRemaining planned: '+fmt(t.remaining)+'\nSavings allocation: '+fmt(t.savings)+'\nDebt repayments: '+fmt(t.debt));return true;}
  if(action==='add-goal'){showGoalForm(d,m);return true;}
  if(['goal-deposit','goal-withdraw','goal-edit','goal-archive'].includes(action)){const goal=d.goals.find(g=>g.id===data.budgetGoal);if(!goal)return true;if(action==='goal-archive'){goal.archived=true;}else if(action==='goal-edit'){const target=prompt('Target amount in £',''+Number(goal.target||0)/100),monthly=prompt('Planned monthly contribution in £',''+Number(goal.monthly||0)/100),date=prompt('Target date (YYYY-MM-DD, optional)',goal.date||'');goal.target=moneyToMinor(target);goal.monthly=moneyToMinor(monthly);goal.date=date||'';const monthsLeft=goal.date?Math.max(1,Math.ceil((new Date(goal.date)-new Date(d.active+'-01'))/(86400000*30))):0;if(goal.target>goalBalance(goal)&&monthsLeft)goal.suggestedMonthly=Math.ceil((goal.target-goalBalance(goal))/monthsLeft);}else{const amount=moneyToMinor(prompt(action==='goal-deposit'?'Additional deposit in £':'Withdrawal in £','0'));if(amount>0){if(action==='goal-withdraw'&&amount>goalBalance(goal)){toast('Withdrawal exceeds the current goal balance.');return true;}goal.transactions=goal.transactions||[];goal.transactions.push({id:uuid(),type:action==='goal-deposit'?'deposit':'withdrawal',month:d.active,amount:action==='goal-deposit'?amount:-amount});}}persist(d);renderApp();return true;}
  if(action==='csv'){const blob=new Blob([csvForMonth(m,d.active)],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='unbound-budget-'+d.active+'.csv';a.click();URL.revokeObjectURL(a.href);return true;}
  if(action==='print'){window.print();return true;}
  return true;
 }
 function nextMonth(value){const [y,mo]=value.split('-').map(Number);const dt=new Date(y,mo,1);return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0');}
 function scheduleDue(){
  const m=active();if(typeof schedule!=='function')return;
  let count=0;for(const c of m.categories)for(const i of c.items)if(i.dueDate&&i.status!=='paid'){schedule({title:'Payment due',date:i.dueDate,source:'budget:'+form()+':'+i.id});count++;}
  toast(count?'Payment reminders added to your Ringbound calendar.':'No payment dates are set in this month.');
 }
 return {render,handle,changed:fieldChanged,input:inputChanged,textInputChanged,scheduleDue,initialise(){const d=read();if(entries()[key()]==null&&!cloudInitialising&&canInitialise())persist(d);return cloudInitialising?null:d;}};
}

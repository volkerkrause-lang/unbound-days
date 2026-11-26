const FREQUENCIES=['One-off','Weekly','Fortnightly','Every four weeks','Monthly','Quarterly','Every six months','Annually','Custom'];
const clone=x=>JSON.parse(JSON.stringify(x));
const uuid=()=>crypto.randomUUID();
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
  for(const row of all){const isIncome=row.category.kind==='income',isFixed=!isIncome&&row.item.fixed&&row.item.flow!=='transfer'&&row.item.flow!=='savings';if(!isIncome&&!isFixed)continue;
   const amount=Number(row.item.planned||0);if(amount<=0)continue;
   if(isIncome&&!includeIncome)continue;
   const day=paymentDay(row.item,new Date(Number(key.slice(0,4)),Number(key.slice(5,7)),0).getDate());
   if(day==null){unscheduled.push({...row,amount,type:isIncome?'income':'cost'});continue;}
   const date=calendarDate(Number(key.slice(0,4)),Number(key.slice(5,7)),day);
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
function starterMonth(){
 return blankMonth('Monthly budget');
}

function blankMonth(label){
 return {name:label,currency:'GBP',openingBalance:null,confirmed:true,mode:'simple',categories:[
 category('Income','income',[]),category('Fixed commitments','expense',[]),
 category('Variable spending','expense',[]),category('Savings','expense',[])
 ],sourceFigures:null};
}
const parse=(raw,active)=>{
 if(raw==null||raw==='')return {version:1,active,months:{[active]:starterMonth()},goals:[],updatedAt:new Date().toISOString()};
 try{const d=JSON.parse(raw),month=d?.months?.[active];if(d?.version===1&&month&&Array.isArray(month.categories)&&month.categories.every(c=>c&&Array.isArray(c.items))&&(!d.goals||Array.isArray(d.goals)))return d;}catch{}
 return {version:1,active,months:{},goals:[],updatedAt:new Date().toISOString(),corrupt:true};
};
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
export function createBudgetPlanner({entries,form,save,render:renderApp,esc,toast,schedule,openModal,closeModal,cloudStatus}){
 const key=()=> 'budget:'+form()+':data';
 let undoRecord=null,undoTimer=null,editing=false,saveBlockedNotified=false,saveFailed=false;
 const read=()=>parse(entries()[key()],dateOf(entries()[key()]));
 const active=()=>{const d=read();return d.months[d.active];};
 const savedLabel=()=>cloudStatus?.()||'Saved on this device · log in to sync';
 const persist=d=>{if(d?.corrupt)return false;const storageKey=key(),previous=entries()[storageKey];d.updatedAt=new Date().toISOString();entries()[storageKey]=JSON.stringify(d);const result=save();if(result===false){if(previous===undefined)delete entries()[storageKey];else entries()[storageKey]=previous;saveFailed=true;const status=globalThis.document?.querySelector?.('[data-budget-save-state]');if(status)status.textContent='Not saved';if(!saveBlockedNotified){toast?.('This budget could not be saved. Resolve the notebook’s save or recovery warning, then try again.');saveBlockedNotified=true;}return false;}saveFailed=false;const status=globalThis.document?.querySelector?.('[data-budget-save-state]');if(status)status.textContent=savedLabel();saveBlockedNotified=false;return true;};
 function dateOf(raw){try{return JSON.parse(raw).active||'2026-09';}catch{return '2026-09';}}
 const fmt=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(Number(n||0)/100);
 const e=esc||((s)=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])));
 const dayField=(c,i)=>c.kind!=='income'&&i.fixed&&i.flow!=='transfer'&&i.flow!=='savings'?'<label class="budget-pay-day"><span>Day of month</span><input type="number" min="1" max="31" step="1" data-budget-field="dueDay" data-budget-item="'+i.id+'" value="'+e(String(i.dueDayOverridden?i.dueDay||'':i.dueDay||String(i.dueDate||'').slice(-2)||''))+'" placeholder="—" aria-label="Usual payment day of month, 1 to 31"></label>':'';
 const itemRow=(c,i,mode)=>'<div class="budget-line" data-budget-row="'+i.id+'"><input class="budget-name" data-budget-item-name="'+i.id+'" value="'+e(i.name)+'" aria-label="Item name"><label class="budget-money"><span>£</span><input inputmode="decimal" type="number" min="0" step="0.01" data-budget-field="planned" data-budget-item="'+i.id+'" value="'+(i.name||Number(i.planned||0)!==0?e(moneyFromMinor(i.planned)):'')+'" placeholder="0.00" aria-label="Planned amount"></label>'+dayField(c,i)+
 (mode==='detailed'?'<label class="budget-money actual"><span>£</span><input inputmode="decimal" type="number" min="0" step="0.01" data-budget-field="actual" data-budget-item="'+i.id+'" value="'+(actualValue(i)==null?'':e(moneyFromMinor(actualValue(i))))+'" placeholder="Not entered" aria-label="Actual amount"></label><span class="budget-difference '+(actualValue(i)==null?'unknown':((c.kind==='income'?actualValue(i)-Number(i.planned):Number(i.planned)-actualValue(i))>=0?'favourable':'unfavourable'))+'">'+(actualValue(i)==null?'—':fmt(c.kind==='income'?actualValue(i)-Number(i.planned):Number(i.planned)-actualValue(i)))+'</span><div class="budget-due-status"><input type="date" data-budget-field="dueDate" data-budget-item="'+i.id+'" value="'+e(i.dueDate||'')+'" aria-label="Due date"><select data-budget-field="status" data-budget-item="'+i.id+'" aria-label="Payment status">'+['planned','due','paid','skipped'].map(x=>'<option '+(i.status===x?'selected':'')+'>'+x+'</option>').join('')+'</select><select data-budget-field="frequency" data-budget-item="'+i.id+'" aria-label="Recurrence">'+FREQUENCIES.map(x=>'<option '+(i.frequency===x?'selected':'')+'>'+e(x)+'</option>').join('')+'</select><select data-budget-field="flow" data-budget-item="'+i.id+'" aria-label="Financial treatment">'+['cash','savings','debt','transfer'].map(x=>'<option '+(i.flow===x?'selected':'')+'>'+x+'</option>').join('')+'</select><input type="date" data-budget-field="startDate" data-budget-item="'+i.id+'" value="'+e(i.startDate||'')+'" aria-label="Recurrence start date"><input type="date" data-budget-field="endDate" data-budget-item="'+i.id+'" value="'+e(i.endDate||'')+'" aria-label="Recurrence end date"><label class="budget-check"><input type="checkbox" data-budget-field="fixed" data-budget-item="'+i.id+'" '+(i.fixed?'checked':'')+'>Fixed</label><input data-budget-field="notes" data-budget-item="'+i.id+'" value="'+e(i.notes||'')+'" placeholder="Note" aria-label="Notes"></div>':'')+
 '<span class="budget-row-actions">'+(i.dueDate?'<button type="button" data-budget-action="calendar-item" data-budget-item="'+i.id+'" aria-label="Add payment reminder" title="Add payment reminder">▣</button>':'')+(i.frequency!=='One-off'?'<button type="button" data-budget-action="stop-recurrence" data-budget-item="'+i.id+'" aria-label="Stop future recurrence" title="Stop recurrence">⏹</button>':'')+'<button type="button" data-budget-action="up" data-budget-item="'+i.id+'" aria-label="Move item up" title="Move up">↑</button><button type="button" data-budget-action="down" data-budget-item="'+i.id+'" aria-label="Move item down" title="Move down">↓</button><button type="button" data-budget-action="move" data-budget-item="'+i.id+'" aria-label="Move to another category" title="Move category">↗</button><button type="button" class="budget-delete-entry" data-budget-action="remove" data-budget-item="'+i.id+'" aria-label="Delete entry" title="Delete entry">🗑</button></span></div>';
 function render(){
  let d=read();if(d.corrupt)return '<div class="budget-planner"><h2>Budget Planner</h2><p role="alert">This budget could not be read. Its saved data has been left untouched. Reload the notebook or restore a saved copy before editing this budget.</p></div>';
  let m=d.months[d.active],tot=monthTotals(m),view=m.view||m.mode||'simple';
  if(view==='detailed'){view='simple';m.view='simple';m.mode='simple';persist(d);}
  if(!['simple','detailed','breakdown','trends','payments','cashflow'].includes(view))view='simple';
  const categories=m.categories.filter(c=>!c.archived),income=tot.income,fixedShare=income>0?Math.max(0,Math.min(100,tot.fixed/income*100)):0;
  const monthLabel=m.name?.split(' — ')[0]||new Date(d.active+'-01T12:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  const viewLabel=view==='cashflow'?'Cash flow':view[0].toUpperCase()+view.slice(1);
  const summary='<section class="budget-summary" aria-label="Monthly financial summary"><div class="budget-summary-income"><span>💷 Total income</span><strong data-budget-summary="income">'+fmt(tot.income)+'</strong></div><div class="budget-summary-fixed"><span>🧾 Fixed costs</span><strong data-budget-summary="fixed">'+fmt(tot.fixed)+'</strong></div><div class="budget-summary-available"><span>🌿 Left after fixed costs</span><strong data-budget-summary="available" class="'+(tot.availableToAllocate<0?'over':'positive')+'">'+fmt(tot.availableToAllocate)+'</strong></div></section>';
  const allocation='<div class="budget-allocation" role="img" aria-label="'+(income?Math.round(fixedShare):0)+'% of income is committed to fixed costs"><div><i style="--allocation-fixed:'+fixedShare+'%"></i></div><small>Fixed costs use '+(income?Math.round(fixedShare):0)+'% of income</small></div>';
  const menuTools='<details class="budget-tools"><summary>Manage Budget</summary><div class="budget-toolbar"><label>Budget month <input type="month" data-budget-active-month value="'+e(d.active)+'"></label><button type="button" data-budget-action="copy">Copy month</button><button type="button" data-budget-action="add-category">Add category</button><button type="button" data-budget-action="what-if">What-if calculator</button><button type="button" data-budget-action="csv">Export CSV</button><button type="button" data-budget-action="print">Print</button></div></details>';
  const menuViews='<details class="budget-tools budget-view-menu"><summary>More views <span>Current: '+viewLabel+'</span></summary><div class="budget-toolbar">'+[['simple','Budget'],['cashflow','Cash flow'],['breakdown','Breakdown'],['trends','Trends'],['payments','Payments']].map(([v,label])=>'<button type="button" data-budget-action="select-view" data-budget-view="'+v+'" aria-pressed="'+(view===v)+'">'+label+'</button>').join('')+'</div></details>';
  const header=view==='detailed'?'<div class="budget-columns"><span>Item</span><span>Planned</span><span>Actual</span><span>Difference</span><span>Due / status</span></div>':'';
  const body=categories.map(c=>{
   const amount=c.items.reduce((n,i)=>n+Number(i.planned||0),0),actual=c.items.reduce((n,i)=>n+Number(actualValue(i)||0),0),actualLabel=c.items.some(i=>actualValue(i)==null)?'Actual not fully entered':fmt(actual)+' actual';
   const html='<section class="budget-category budget-category--'+c.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'" style="'+(c.colour?'--budget-accent:'+e(c.colour):'')+'"><header><button type="button" data-budget-action="collapse" data-budget-category="'+c.id+'" aria-expanded="'+(!c.collapsed)+'" aria-label="'+(c.collapsed?'Expand ':'Collapse ')+e(c.name)+'">'+(c.collapsed?'＋':'−')+'</button><span class="budget-category-icon">'+e(c.icon||'◦')+'</span><input data-budget-category-name="'+c.id+'" value="'+e(c.name)+'" aria-label="Category name"><strong data-budget-category-total="'+c.id+'">'+fmt(amount)+'</strong><small>'+actualLabel+'</small></header>'+(c.collapsed?'':header+c.items.map(i=>itemRow(c,i,view)).join('')+'<button type="button" class="budget-add-entry" data-budget-action="add-item" data-budget-category="'+c.id+'">+ Add entry</button><div class="budget-category-footer"><button type="button" data-budget-action="archive-category" data-budget-category="'+c.id+'" aria-label="Archive '+e(c.name)+'">Archive</button><button type="button" data-budget-action="category-up" data-budget-category="'+c.id+'" aria-label="Move category up">↑</button><button type="button" data-budget-action="category-down" data-budget-category="'+c.id+'" aria-label="Move category down">↓</button></div>' )+'</section>';
   const group=c.kind==='income'?'income':(/saving/i.test(c.name)||c.items.length>0&&c.items.every(i=>i.flow==='savings'))?'savings':(/fixed|commitment/i.test(c.name)||c.items.length>0&&c.items.every(i=>i.fixed))?'fixed':'variable';
   return {group,html};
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
   const timeline=paydayCycleTimeline(d.months,d.active,m.paydayDay||26),dateLabel=date=>date.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}),unscheduled=timeline.unscheduled.map(x=>'<li><span>'+e(x.item.name||x.category.name)+'</span><strong>'+fmt(x.amount)+'</strong><small>Fixed cost · set its usual day</small></li>').join('');
   const steps=timeline.rows.map(row=>'<li class="budget-cashflow-step"><div class="budget-cashflow-date"><span>'+dateLabel(row.date)+'</span><small>'+row.events.length+' '+(row.events.length===1?'transaction':'transactions')+'</small></div><div class="budget-cashflow-events">'+row.events.map(x=>'<div class="budget-cashflow-event budget-cashflow-event--'+x.type+'"><span>'+e(x.item.name||x.category.name)+'</span><strong>'+(x.type==='income'?'+':'−')+fmt(x.amount)+'</strong></div>').join('')+'</div><div class="budget-cashflow-metric"><small>Balance after this day</small><strong class="'+(row.balance<0?'over':'')+'">'+fmt(row.balance)+'</strong></div><div class="budget-cashflow-metric"><small>Fixed costs still due</small><strong>'+fmt(row.futureCosts)+'</strong></div><div class="budget-cashflow-metric budget-cashflow-projection"><small>Projected after scheduled bills</small><strong class="'+(row.projectedEnd<0?'over':'')+'">'+fmt(row.projectedEnd)+'</strong></div></li>').join('');
   const warning=timeline.unscheduled.length?'<aside class="budget-cashflow-warning"><div><strong>'+timeline.unscheduled.length+' fixed '+(timeline.unscheduled.length===1?'cost has':'costs have')+' no usual payment day</strong><p>Set the day beside each fixed entry to include it in this forecast.</p></div><button type="button" data-budget-action="set-payment-days">Enter payment days</button><ul>'+unscheduled+'</ul></aside>':'';
   viewBody='<section class="budget-cashflow"><header class="budget-cashflow-heading"><div><h3>Cash flow through '+e(monthLabel)+' · Payday cycle: '+dateLabel(timeline.start)+' – '+dateLabel(new Date(timeline.end.getTime()-86400000))+'</h3><p>Follow the money from one payday to the next. “Available today” and “after remaining fixed costs” use planned bills and do not include flexible spending or savings.</p></div><div class="budget-cashflow-settings"><label>Payday is usually day <input type="number" min="1" max="31" step="1" data-budget-payday-day value="'+e(String(m.paydayDay||26))+'"></label><small>If it falls on a weekend or England bank holiday, payday moves to the previous working day.</small><label class="budget-opening-balance">Starting balance · just before payday<div class="budget-money"><span>£</span><input inputmode="decimal" type="number" min="0" step="0.01" data-budget-opening-balance value="'+(m.openingBalance==null?'':e(moneyFromMinor(m.openingBalance)))+'" placeholder="0.00" aria-label="Starting balance before payday"></div></label></div></header><div class="budget-cashflow-summary"><div class="budget-cashflow-income"><span>Total income this payday</span><strong>'+fmt(timeline.income)+'</strong></div><div class="budget-cashflow-costs"><span>Available today, forecast</span><strong>'+fmt(timeline.currentBalance)+'</strong></div><div class="budget-cashflow-end"><span>After all scheduled fixed costs</span><strong>'+fmt(timeline.projectedEnd)+'</strong></div><div class="budget-cashflow-costs"><span>Fixed costs still due</span><strong>'+fmt(timeline.futureCosts)+'</strong></div></div>'+warning+(steps?'<ol class="budget-cashflow-steps">'+steps+'</ol>':'<p class="budget-cashflow-empty">Add payment days to your fixed costs to build the forecast.</p>')+'</section>';
  }
  const undo=undoRecord&&undoRecord.expires>Date.now()?'<div class="budget-undo" role="status">Entry deleted <button type="button" data-budget-action="undo-delete">Undo</button></div>':'';
  return '<div class="budget-planner"><div class="budget-title"><div><span class="eyebrow">Planning Tools · Money &amp; Finances</span><h2><span class="budget-title-icon" aria-hidden="true">£</span> Budget Planner</h2><p class="budget-month-label">'+e(monthLabel)+'</p></div><div class="budget-title-actions"><span class="budget-save-state" role="status" data-budget-save-state>'+((saveFailed)?'Not saved':e(savedLabel()))+'</span></div></div>'+summary+allocation+menuTools+menuViews+undo+'<div class="budget-grid">'+viewBody+'</div>'+goalPanel+'</div>';
 }
 function inputChanged(el){
  const field=el.dataset.budgetField,iid=el.dataset.budgetItem;if(!iid||!['planned','actual'].includes(field))return;
  const d=read(),m=d.months[d.active];let found;
  for(const c of m.categories){found=c.items.find(i=>i.id===iid);if(found)break;}
  if(!found)return;found[field]=field==='actual'&&el.value===''?null:moneyToMinor(el.value);if(field==='actual')found.actualEntered=el.value!=='';if(!persist(d)){renderApp();return;}const t=monthTotals(m);
  const values={income:fmt(t.income),fixed:fmt(t.fixed),available:fmt(t.availableToAllocate)};
  for(const [name,value] of Object.entries(values)){const node=document.querySelector('[data-budget-summary="'+name+'"]');if(node){node.textContent=value;if(name==='available'){node.classList.toggle('over',t.availableToAllocate<0);node.classList.toggle('positive',t.availableToAllocate>=0);}}}
  for(const c of m.categories){const node=document.querySelector('[data-budget-category-total="'+c.id+'"]');if(node)node.textContent=fmt(c.items.reduce((n,i)=>n+Number(i.planned||0),0));}
 }
 function fieldChanged(el){
  const d=read(),m=d.months[d.active],iid=el.dataset.budgetItem;
  if(el.dataset.budgetOpeningBalance!==undefined){m.openingBalance=el.value===''?null:moneyToMinor(el.value);if(!persist(d)){renderApp();return;}renderApp();return;}
  if(el.dataset.budgetPaydayDay!==undefined){const day=el.value===''?26:Number(el.value);if(!Number.isInteger(day)||day<1||day>31){toast?.('Enter a payday from 1 to 31.');renderApp();return;}m.paydayDay=day;if(!persist(d)){renderApp();return;}renderApp();return;}
  if(el.dataset.budgetActiveMonth){const next=el.value;if(!next)return;d.active=next;if(!d.months[next]){const fresh=blankMonth(new Date(next+'-01T12:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'})+' Budget');const previous=Object.keys(d.months).filter(x=>x<next).sort().pop();if(previous){const from=d.months[previous];for(const c of from.categories){let target=fresh.categories.find(x=>x.name===c.name);if(!target){target=clone(c);target.id=uuid();target.items=[];fresh.categories.push(target);}target.items=c.items.filter(i=>recurrenceApplies(i,next,previous)).map(i=>({...clone(i),id:uuid(),recurringId:i.recurringId||i.id,recurringStartMonth:i.recurringStartMonth||i.startDate?.slice(0,7)||previous,dueDate:dateInMonth(i.dueDate,next),actual:null,actualEntered:false,status:'planned'}));}}d.months[next]=fresh;}persist(d);renderApp();return;}
  if(el.dataset.budgetCategoryName){const c=m.categories.find(x=>x.id===el.dataset.budgetCategoryName);if(c){c.name=el.value.trim()||c.name;if(!persist(d))renderApp();}return;}
  if(el.dataset.budgetItemName){for(const c of m.categories){const i=c.items.find(x=>x.id===el.dataset.budgetItemName);if(i){i.name=el.value.trim()||i.name;if(!persist(d))renderApp();return;}}}
  if(!iid)return;
  for(const c of m.categories){const i=c.items.find(x=>x.id===iid);if(!i)continue;const f=el.dataset.budgetField;
   if(f==='planned'||f==='actual'){i[f]=el.value===''&&f==='actual'?null:moneyToMinor(el.value);if(f==='actual')i.actualEntered=el.value!=='';if(f==='planned'&&i.frequency!=='One-off')i.recurringId=i.recurringId||i.id}
   else if(f==='fixed')i.fixed=el.checked;
   else if(f==='dueDay'){const day=el.value===''?null:Number(el.value);if(day!==null&&(!Number.isInteger(day)||day<1||day>31)){toast?.('Enter a day from 1 to 31.');renderApp();return;}i.dueDay=day;i.dueDayOverridden=true;}
   else i[f]=el.value;
   if(f==='actual'&&i.goalId){const goal=d.goals.find(g=>g.id===i.goalId);if(goal){goal.transactions=goal.transactions||[];goal.transactions=goal.transactions.filter(tx=>!(tx.itemId===i.id&&tx.month===d.active));if(i.actual!=null&&Number(i.actual)!==0)goal.transactions.push({id:uuid(),type:'contribution',month:d.active,itemId:i.id,amount:Number(i.actual)});}}
   persist(d);renderApp();return;
  }
 }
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
 function handle(data){
  const action=data.budgetAction;if(!action)return false;
  const d=read(),m=d.months[d.active],ci=m.categories.findIndex(c=>c.id===data.budgetCategory),cat=m.categories[ci];
  if(d.corrupt)return true;
  if(action==='save'){const ok=persist(d);if(ok)toast?.('Budget saved on this device.');return true;}
  if(action==='set-payment-days'){editing=false;m.view='simple';m.mode='simple';persist(d);renderApp();return true;}
  if(action==='toggle-edit'){editing=!editing;renderApp();return true;}
  if(action==='mode-simple'||action==='mode-detailed'){m.view=action.slice(5);m.mode=m.view;persist(d);renderApp();return true;}
  if(action==='select-view'){const selected=data.budgetView;if(['simple','cashflow','breakdown','trends','payments'].includes(selected)){m.view=selected;m.mode=selected;persist(d);renderApp();}return true;}
  if(action==='breakdown-basis'){m.breakdownBasis=data.budgetBasis==='actual'?'actual':'planned';persist(d);renderApp();return true;}
  if(action==='breakdown-category'&&cat){cat.collapsed=false;m.view='simple';m.mode='simple';persist(d);renderApp();return true;}
  if(action==='trend-period'){const n=Number(data.budgetPeriod);if([3,6,12].includes(n)){m.trendPeriod=n;persist(d);renderApp();}return true;}
  if(action==='undo-delete'&&undoRecord){const u=undoRecord;clearTimeout(undoTimer);undoTimer=null;undoRecord=null;const target=d.months[u.monthKey],category=target?.categories.find(c=>c.id===u.categoryId);if(category&&!category.items.some(i=>i.id===u.item.id)){category.items.splice(Math.min(u.index,category.items.length),0,u.item);persist(d);renderApp();}return true;}
  if(action==='mark-paid'){for(const c of m.categories){const i=c.items.find(x=>x.id===data.budgetItem);if(i){i.status='paid';i.actual=i.actual==null?i.planned:i.actual;i.actualEntered=true;if(i.goalId){const goal=d.goals.find(g=>g.id===i.goalId);if(goal){goal.transactions=goal.transactions||[];goal.transactions=goal.transactions.filter(tx=>!(tx.itemId===i.id&&tx.month===d.active));if(i.actual)goal.transactions.push({id:uuid(),type:'contribution',month:d.active,itemId:i.id,amount:Number(i.actual)});}}persist(d);renderApp();break;}}return true;}
  if(action==='stop-recurrence'){let source;for(const c of m.categories){source=c.items.find(i=>i.id===data.budgetItem);if(source)break;}if(source){const recurringId=source.recurringId||source.id,[year,month]=d.active.split('-').map(Number),lastDay=new Date(year,month,0).getDate();source.recurringId=recurringId;source.endDate=d.active+'-'+String(lastDay).padStart(2,'0');source.frequency='One-off';for(const monthKey of Object.keys(d.months).filter(k=>k>d.active))for(const future of d.months[monthKey].categories)future.items=future.items.filter(i=>i.recurringId!==recurringId);persist(d);renderApp();}return true;}
  if(action==='confirm'){m.confirmed=true;persist(d);renderApp();return true;}
  if(action==='collapse'&&cat){cat.collapsed=!cat.collapsed;persist(d);renderApp();return true;}
  if(action==='rename-category'&&cat){const v=prompt('Category name',cat.name);if(v?.trim()){cat.name=v.trim();persist(d);renderApp();}return true;}
  if(action==='archive-category'&&cat){if(confirm('Archive this category and its items? It will remain in this month’s history.')){cat.archived=true;persist(d);renderApp();}return true;}
  if(action==='add-category'){const name=prompt('New category name');if(name?.trim()){const icon=prompt('Category icon (emoji or symbol)','◦')||'◦',colour=prompt('Category colour (hex)','')||'',kind=confirm('Is this an income category? Choose Cancel for an expense category.')?'income':'expense';m.categories.push(category(name.trim(),kind,[],{icon,colour:/^#[0-9a-f]{6}$/i.test(colour)?colour:''}));persist(d);renderApp();}return true;}
  if((action==='category-up'||action==='category-down')&&cat){const dest=ci+(action==='category-up'?-1:1);if(dest>=0&&dest<m.categories.length)[m.categories[ci],m.categories[dest]]=[m.categories[dest],m.categories[ci]];persist(d);renderApp();return true;}
  if(action==='add-suggested')return true;
  if(action==='add-item'&&cat){const created=item('',0,{frequency:'One-off',fixed:/fixed|commitment/i.test(cat.name),flow:/saving/i.test(cat.name)?'savings':'cash'});cat.items.push(created);persist(d);renderApp();globalThis.requestAnimationFrame?.(()=>document.querySelector('[data-budget-item-name="'+created.id+'"]')?.focus());return true;}
  if(['remove','up','down','move'].includes(action)){
   let source,sourceCategory;for(const c of m.categories){const i=c.items.find(x=>x.id===data.budgetItem);if(i){source=i;sourceCategory=c;break;}}
   if(!source)return true;
   if(action==='remove'){undoRecord={item:clone(source),categoryId:sourceCategory.id,index:sourceCategory.items.indexOf(source),monthKey:d.active,expires:Date.now()+8000};sourceCategory.items=sourceCategory.items.filter(x=>x.id!==source.id);clearTimeout(undoTimer);undoTimer=setTimeout(()=>{undoRecord=null;renderApp();},8000);}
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
  toast(count?'Payment reminders added to your Unbound calendar.':'No payment dates are set in this month.');
 }
 return {render,handle,changed:fieldChanged,input:inputChanged,scheduleDue,initialise(){const d=read();if(!entries()[key()])persist(d);return d;}};
}

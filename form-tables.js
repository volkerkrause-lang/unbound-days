import {readFormNumber,readFormDate,displayFormCalculation} from './form-calculations.js?v=0.4.294';

export const TABLE_COLUMN_TYPES={text:'Text',number:'Number',calculated:'Calculated number',date:'Date',status:'Status'};
export const TABLE_TOTALS={sum:'Total',average:'Average',min:'Minimum',max:'Maximum',count:'Count'};
export const tableDefaultColumns=id=>[{id:id+'-text',label:'Item',type:'text'},{id:id+'-amount',label:'Amount',type:'number',aggregate:'sum'}];
export const tableBase=(form,id)=>`form:${form}:custom:${id}:table`;
export const tableCell=(base,row,col)=>`${base}:cell:${row}:${col}`;
export function readTableOrder(raw){
 if(raw===undefined||raw==='')return [];
 if(typeof raw!=='string')return null;
 try{
  const ids=JSON.parse(raw);
  if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9-]+$/.test(id))||new Set(ids).size!==ids.length)return null;
  return ids;
 }catch{return null;}
}
export const tableVisibleRows=(order,base,entry)=>order.filter(id=>entry(`${base}:removed:${id}`)!=='yes');
export const TABLE_RECURRENCE={daily:'Daily',weekly:'Weekly (Monday)',monthly:'Monthly (first day)'};
export function readTableRecurrence(raw){
 if(typeof raw!=='string'||!raw||raw.length>250)return null;
 try{
  const {cadence,column,zone}=JSON.parse(raw);
  if(!Object.hasOwn(TABLE_RECURRENCE,cadence)||typeof column!=='string'||!/^[a-z0-9-]+$/i.test(column)||typeof zone!=='string'||!zone)return null;
  return {cadence,column,zone};
 }catch{return null;}
}
export function nextRecurringTableRow(form,field,entry,periodFor,now=new Date()){
 const base=tableBase(form,field.id),setting=readTableRecurrence(entry(base+':recurrence'));
 if(!setting||!tableDateColumns(field).some(c=>c.id===setting.column))return null;
 const orderKey=base+':order',order=readTableOrder(entry(orderKey));
 if(!order||tableVisibleRows(order,base,entry).length>=100)return null;
 const date=periodFor(setting.cadence,now,setting.zone).split(':')[1];
 if(!readFormDate(date).ok)return null;
 const row=`repeat-${setting.cadence}-${date}`;
 if(order.includes(row)||entry(base+':removed:'+row)==='yes')return null;
 const dateKey=tableCell(base,row,setting.column);
 return {[orderKey]:JSON.stringify([...order,row]),...(entry(dateKey)==null?{[dateKey]:date}:{})};
}
export function mergeRepeatingTableAppends(baseRaw,localRaw,remoteRaw){
 const orders=[baseRaw,localRaw,remoteRaw].map(readTableOrder);
 if(orders.some(order=>!order))return null;
 const [base,local,remote]=orders;
 if([local,remote].some(order=>order.length<base.length||base.some((row,i)=>order[i]!==row)))return null;
 const appended=[...local.slice(base.length),...remote.slice(base.length)];
 if(!appended.some(row=>/^repeat-(daily|weekly|monthly)-[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(row)))return null;
 return JSON.stringify([...new Set([...base,...appended])]);
}
export const TABLE_ROW_OPERATIONS={add:'Add (+)',subtract:'Subtract (−)',multiply:'Multiply (×)',divide:'Divide (÷)'};
export const tableIsNumeric=column=>['number','calculated'].includes(column?.type);
export const tableCalculationSources=columns=>columns.filter(column=>column.type==='number'&&!column.hidden);
export function tableRowCalculation(column,row,base,entry,columns){
 const {operation,left,right}=column.calc||{};
 if(!Object.hasOwn(TABLE_ROW_OPERATIONS,operation)||!left||!right)return {ok:false,code:'empty',message:'Choose two number columns.'};
 const sources=tableCalculationSources(columns);
 if(!sources.some(source=>source.id===left)||!sources.some(source=>source.id===right))return {ok:false,code:'source',message:'A source column is unavailable.'};
 const a=readFormNumber(entry(tableCell(base,row,left))),b=readFormNumber(entry(tableCell(base,row,right)));
 if(!a.ok||!b.ok)return [a,b].every(item=>item.ok||item.code==='empty')?{ok:false,code:'empty',message:'—'}:{ok:false,code:'invalid',message:'Check numeric entries.'};
 if(operation==='divide'&&b.value===0)return {ok:false,code:'zero',message:'Cannot divide by zero.'};
 const value=operation==='add'?a.value+b.value:operation==='subtract'?a.value-b.value:operation==='multiply'?a.value*b.value:a.value/b.value;
 return Number.isFinite(value)?{ok:true,value:Object.is(value,-0)?0:value}:{ok:false,code:'range',message:'Result is outside the supported range.'};
}
function tableNumericValue(column,row,base,entry,columns){
 if(column.type!=='calculated')return entry(tableCell(base,row,column.id));
 const result=tableRowCalculation(column,row,base,entry,columns);
 return result.ok?result.value:result.code==='empty'?undefined:NaN;
}
export function tableAggregate(raw,aggregate){
 if(!Object.hasOwn(TABLE_TOTALS,aggregate))return null;
 const values=raw.map(readFormNumber).filter(result=>result.code!=='empty');
 if(values.some(result=>!result.ok))return {ok:false,message:'Check numeric entries.'};
 const numbers=values.map(result=>result.value);
 if(aggregate==='count')return {ok:true,value:numbers.length};
 if(!numbers.length)return {ok:false,code:'empty',message:'—'};
 let result;
 if(aggregate==='min'||aggregate==='max')result=numbers.reduce((a,b)=>aggregate==='min'?Math.min(a,b):Math.max(a,b));
 else{
  const sum=numbers.reduce((a,b)=>a+b,0);
  result=aggregate==='average'?sum/numbers.length:sum;
 }
 return Number.isFinite(result)?{ok:true,value:result}:{ok:false,message:'Result is outside the supported range.'};
}
export function tableRunningTotals(column,rows,base,entry){
 const totals=new Map();let sum=0,started=false,error='';
 for(const row of rows){
  const value=readFormNumber(entry(tableCell(base,row,column.id)));
  if(!error&&value.code!=='empty'){
   if(!value.ok)error='Check numeric entries.';
   else{sum+=value.value;started=true;if(!Number.isFinite(sum))error='Result is outside the supported range.';}
  }
  totals.set(row,error||(started?displayFormCalculation({ok:true,value:Object.is(sum,-0)?0:sum}):'—'));
 }
 return totals;
}
export function tableSummaryText(column,rows,base,entry,columns=[]){
 return displayFormCalculation(tableAggregate(rows.map(row=>tableNumericValue(column,row,base,entry,columns)),column.aggregate));
}
export function tableFormulaFields(form,fields,entry){
 return fields.filter(field=>field.type==='table').flatMap(table=>{
  const base=tableBase(form,table.id);
  const columns=table.columns||tableDefaultColumns(table.id);
  return columns.filter(col=>!col.hidden&&tableIsNumeric(col)&&Object.hasOwn(TABLE_TOTALS,col.aggregate)).map(col=>({
   id:`table:${table.id}:${col.id}`,type:'table-summary',title:`${table.title||'Table'} · ${TABLE_TOTALS[col.aggregate]} of ${col.label||'Column'}`,
   read:()=>{
    const order=readTableOrder(entry(base+':order'));
    return order?tableAggregate(tableVisibleRows(order,base,entry).map(row=>tableNumericValue(col,row,base,entry,columns)),col.aggregate):{ok:false,message:'The saved rows cannot be read.'};
   }
  }));
 });
}
export const TABLE_VIEWS={table:'Table',cards:'Cards',dates:'Date agenda',chart:'Chart',board:'Status board',checklist:'Checklist',calendar:'Calendar',dashboard:'Dashboard'};
export const TABLE_STATUSES={todo:'To do',doing:'In progress',done:'Done'};
export function tableStatusFilterMatches(filterValue,readColumn){
 if(typeof filterValue!=='string')return true;
 const [column,value,extra]=filterValue.split(':');
 if(extra!==undefined||!column||!(/^[a-z0-9-]+$/i.test(column))||!(value==='none'||Object.hasOwn(TABLE_STATUSES,value)))return true;
 const saved=readColumn(column);
 return value==='none'?saved===''||saved==null:saved===value;
}
export function tableDateColumns(field){
 return (field.columns||tableDefaultColumns(field.id)).filter(column=>!column.hidden&&column.type==='date');
}
export function tableNumericColumns(field){
 return (field.columns||tableDefaultColumns(field.id)).filter(column=>!column.hidden&&tableIsNumeric(column));
}
export function tableStatusColumns(field){
 return (field.columns||tableDefaultColumns(field.id)).filter(column=>!column.hidden&&column.type==='status');
}
export function groupRowsByStatus(rows,read){
 const groups=new Map([['',[]],...Object.keys(TABLE_STATUSES).map(status=>[status,[]])]);
 for(const row of rows){
  const value=read(row),status=typeof value==='string'&&Object.hasOwn(TABLE_STATUSES,value)?value:'';
  groups.get(status).push(row);
 }
 return groups;
}
export function tableChecklistRows(rows,read,openOnly=false){
 const result=rows.map(row=>({row,done:read(row)==='done'})),done=result.filter(item=>item.done).length;
 return {done,visible:openOnly?result.filter(item=>!item.done):result};
}
export function tableViewPreference(form,field,entry){
 const base=tableBase(form,field.id),stored=entry(base+':view'),dates=tableDateColumns(field),numbers=tableNumericColumns(field),statuses=tableStatusColumns(field);
 const view=['cards','dashboard'].includes(stored)||(['dates','calendar'].includes(stored)&&dates.length)||(stored==='chart'&&numbers.length)||(['board','checklist'].includes(stored)&&statuses.length)?stored:'table';
 return {view,dates,numbers,statuses,checklistOpen:entry(base+':checklist-open')==='yes',statusColumn:statuses.find(column=>column.id===entry(base+':group-status'))||statuses[0],dateColumn:dates.find(column=>column.id===entry(base+':group-date'))||dates[0],numericColumn:numbers.find(column=>column.id===entry(base+':chart-column'))||numbers[0]};
}
export function groupRowsByDate(rows,read){
 const groups=new Map();
 for(const row of rows){
  const value=String(read(row)??'').trim(),date=readFormDate(value).ok?value:'';
  if(!groups.has(date))groups.set(date,[]);
  groups.get(date).push(row);
 }
 return [...groups.entries()].sort(([a],[b])=>a&&b?a.localeCompare(b):a?-1:b?1:0);
}
const calendarMonth=value=>typeof value==='string'&&/^\d{4}-\d{2}$/.test(value)&&readFormDate(value+'-01').ok?value:'';
export function readTableCalendarFocus(value){
 if(typeof value!=='string')return null;
 if(value.startsWith('undated:')&&calendarMonth(value.slice(8)))return {month:value.slice(8),day:''};
 if(calendarMonth(value))return {month:value,day:null};
 if(readFormDate(value).ok)return {month:value.slice(0,7),day:value};
 return null;
}
const calendarDate=(value,options)=>new Date(value+'T12:00:00Z').toLocaleDateString('en-GB',{...options,timeZone:'UTC'});
export function tableCalendarMonth(rows,read,stored,today=new Date().toISOString().slice(0,10)){
 const groups=new Map(groupRowsByDate(rows,read)),dated=[...groups.keys()].filter(Boolean);
 const focus=readTableCalendarFocus(stored);
 const month=focus?.month||dated[0]?.slice(0,7)||calendarMonth(today.slice(0,7))||'2026-01';
 const first=new Date(month+'-01T12:00:00Z');
 const offset=(first.getUTCDay()+6)%7;
 const shift=steps=>{
  const date=new Date(first);date.setUTCMonth(date.getUTCMonth()+steps);
  return calendarMonth(date.toISOString().slice(0,7));
 };
 const monthDays=new Date(first);monthDays.setUTCMonth(first.getUTCMonth()+1,0);
 const days=Array.from({length:monthDays.getUTCDate()},(_,index)=>{
  const date=month+'-'+String(index+1).padStart(2,'0');
  return {date,rows:groups.get(date)||[]};
 });
 const day=focus?.day??(dated.find(date=>date.startsWith(month+'-'))||(today.startsWith(month+'-')?today:days[0].date));
 return {month,day,offset,days,previous:shift(-1),next:shift(1),undated:groups.get('')||[],selected:groups.get(day)||[]};
}
export function tableChartData(rows,read){
 let skipped=0,invalid=0;
 const points=[];
 for(const [index,row] of rows.entries()){
  const result=readFormNumber(read(row));
  if(!result.ok){skipped++;if(result.code!=='empty')invalid++;continue;}
  points.push({row,index,value:result.value});
 }
 const magnitude=points.reduce((max,p)=>Math.max(max,Math.abs(p.value)),0),scale=magnitude||1;
 const scaledSum=points.reduce((total,p)=>total+p.value/scale,0),sum=scaledSum*scale;
 const average=points.length?Math.max(-1,Math.min(1,scaledSum/points.length))*scale:null;
 return {points,skipped,invalid,magnitude,sum:Number.isFinite(sum)?sum:null,average};
}
export function renderNumericChart(form,field,rows,entry,esc){
 const {numericColumn}=tableViewPreference(form,field,entry);
 if(!numericColumn)return '<p>No visible number column is available.</p>';
 const base=tableBase(form,field.id),all=field.columns||tableDefaultColumns(field.id);
 const labelColumn=all.find(col=>!col.hidden&&col.type==='text');
 const data=tableChartData(rows,row=>tableNumericValue(numericColumn,row,base,entry,all));
 if(!data.points.length)return '<p class="custom-table-empty">There are no valid numbers to chart. Enter values in Table or Cards.</p>';
 const signed=data.points.some(p=>p.value<0),span=signed?50:100;
 const num=n=>n===null?'Out of range':displayFormCalculation({ok:true,value:n});
 const cards=`<dl class="custom-chart-summary"><div><dt>Total</dt><dd data-chart-stat="total">${num(data.sum)}</dd></div><div><dt>Average</dt><dd data-chart-stat="average">${num(data.average)}</dd></div><div><dt>Numbers</dt><dd data-chart-stat="count">${data.points.length}</dd></div></dl>`;
 const limit=25,list=data.points.slice(0,limit).map(point=>{
  const name=labelColumn?String(entry(tableCell(base,point.row,labelColumn.id))??'').trim():'';
  const width=Math.round((data.magnitude?Math.abs(point.value)/data.magnitude:0)*span*100)/100;
  const start=signed?point.value<0?50-width:50:0;
  return `<li data-chart-row="${esc(point.row)}"><span>${esc(name||`Record ${point.index+1}`)}</span><span class="custom-chart-track" data-chart-signed="${signed}" aria-hidden="true"><i class="${point.value<0?'negative':''}" style="--bar-start:${start}%;--bar-width:${width}%"></i></span><strong>${num(point.value)}</strong></li>`;
 }).join('');
 const exclusions=data.skipped?`<p class="planner-guide">${data.skipped} ${data.skipped===1?'row was':'rows were'} left out because the value is blank or invalid.</p>`:'';
 const cap=data.points.length>limit?`<p class="planner-guide">Showing the first ${limit} of ${data.points.length} numbers. The summary includes all of them.</p>`:'';
 return `${cards}<ol class="custom-chart-bars" role="list" aria-label="${esc(numericColumn.label||'Number column')} by record">${list}</ol>${exclusions}${cap}`;
}
export function tableDashboardMetrics(form,field,rows,entry){
 const base=tableBase(form,field.id),{dateColumn,statusColumn}=tableViewPreference(form,field,entry);
 const read=(row,column)=>entry(tableCell(base,row,column.id));
 const metrics=[{id:'count',label:'Records',value:String(rows.length)}];
 if(statusColumn){
  const {done}=tableChecklistRows(rows,row=>read(row,statusColumn));
  const statusName=statusColumn.label||'Status';
  metrics.push({id:'completed',label:`Completed · ${statusName}`,value:`${done} of ${rows.length}`});
  if(rows.length)metrics.push({id:'completion',label:`Completion · ${statusName}`,value:`${done===rows.length?100:Math.min(99,Math.round(done/rows.length*100))}%`});
 }
 if(dateColumn){
  const names=dateColumn.label||'Date',groups=groupRowsByDate(rows,row=>read(row,dateColumn)),undated=groups.find(([date])=>!date)?.[1].length??0;
  metrics.push({id:'dated',label:`Dated · ${names}`,value:String(rows.length-undated)});
  metrics.push({id:'undated',label:`No date · ${names}`,value:String(undated)});
 }
 const columns=field.columns||tableDefaultColumns(field.id);
 for(const column of columns.filter(col=>!col.hidden&&tableIsNumeric(col)&&Object.hasOwn(TABLE_TOTALS,col.aggregate)))metrics.push({id:'numeric-'+column.id,label:`${TABLE_TOTALS[column.aggregate]} · ${column.label||'Number'}`,value:tableSummaryText(column,rows,base,entry,columns)});
 return metrics;
}
export function renderTableDashboard(form,field,rows,entry,esc){
 return `<dl class="custom-record-dashboard-grid">${tableDashboardMetrics(form,field,rows,entry).map(metric=>`<div><dt>${esc(metric.label)}</dt><dd data-dashboard-stat="${esc(metric.id)}">${esc(metric.value)}</dd></div>`).join('')}</dl>`;
}

const searchText=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('en-GB');
export const tableSearchTerms=value=>searchText(value).trim().split(/\s+/).filter(Boolean);
export function tableRowMatches(terms,values){
 if(!terms.length)return true;
 const cellText=values.map(searchText);
 return terms.every(term=>cellText.some(value=>value.includes(term)));
}
export function renderTable({form,c,entry,esc,polished,rowUndo=false}){
 const base=tableBase(form,c.id),order=readTableOrder(entry(base+':order')),all=c.columns||tableDefaultColumns(c.id),columns=all.filter(col=>!col.hidden);
 if(!order)return '<p role="alert">This table’s saved row order could not be read. The table and all its answers have been kept unchanged.</p>';
 const rows=tableVisibleRows(order,base,entry);
 const title=col=>esc(col.label||'Column');
 const running=new Map(columns.filter(col=>col.type==='number'&&col.runningTotal===true).map(col=>[col.id,tableRunningTotals(col,rows,base,entry)]));
 const buildSelect=(values,selected,blank='')=>(blank?`<option value="">${blank}</option>`:'')+Object.entries(values).map(([id,label])=>`<option value="${id}" ${selected===id?'selected':''}>${label}</option>`).join('');
 const calculationControls=col=>{
  if(col.type!=='calculated')return '';
  const calc=col.calc||{},sources=Object.fromEntries(tableCalculationSources(columns).map(source=>[source.id,title(source)]));
  const control=(part,label,values,blank)=>`<label>${label}<select aria-label="${label}" data-custom-table-calculation="${c.id}" data-table-column="${col.id}" data-table-part="${part}">${buildSelect(values,calc[part],blank)}${calc[part]&&!Object.hasOwn(values,calc[part])?`<option value="${esc(calc[part])}" disabled selected>Unavailable column</option>`:''}</select></label>`;
  return `<div class="custom-table-calculation-controls">${control('operation','Row calculation',TABLE_ROW_OPERATIONS,'Choose an operation')}${control('left','First number column',sources,'Choose a column')}${control('right','Second number column',sources,'Choose a column')}</div>`;
 };
 const editor=polished?'':`<details class="custom-table-design"><summary>Edit columns</summary>${all.map(col=>`<div class="custom-table-column" data-table-column-design="${col.id}">
  ${col.hidden?`<span>${title(col)} (hidden)</span><button type="button" data-custom-table-action="restore-column" data-table-id="${c.id}" data-table-column="${col.id}">Restore column</button>`:`
   <label>Name<input aria-label="Column name" maxlength="80" value="${title(col)}" data-custom-table-label="${c.id}" data-table-column="${col.id}"></label>
   <label>Type<select aria-label="Column type" data-custom-table-type="${c.id}" data-table-column="${col.id}">${buildSelect(TABLE_COLUMN_TYPES,col.type)}</select></label>
   ${tableIsNumeric(col)?`<label>Summary<select aria-label="Column summary" data-custom-table-aggregate="${c.id}" data-table-column="${col.id}">${buildSelect(TABLE_TOTALS,col.aggregate,'No summary')}</select></label>${col.type==='number'?`<label class="custom-running-option"><input type="checkbox" data-custom-table-running="${c.id}" data-table-column="${col.id}" ${col.runningTotal===true?'checked':''}> Running total</label>`:''}`:''}${calculationControls(col)}
   <button type="button" data-custom-table-action="hide-column" data-table-id="${c.id}" data-table-column="${col.id}" ${columns.length<2?'disabled':''}>Hide column</button>`}</div>`).join('')}
   <button type="button" data-custom-table-action="add-column" data-table-id="${c.id}" ${all.length>=8?'disabled':''}>+ Add column</button></details>`;
 const {view,dates,numbers,statuses,dateColumn,numericColumn,statusColumn,checklistOpen}=tableViewPreference(form,c,entry);
 const recurrence=readTableRecurrence(entry(base+':recurrence')),validRepeatDate=dates.some(col=>col.id===recurrence?.column);
 const repeat=polished?(recurrence&&validRepeatDate?`<p class="planner-guide">Repeating row · ${TABLE_RECURRENCE[recurrence.cadence]} · adds the current period when you open this form in Use mode.</p>`:''):`
 <details class="custom-table-design custom-table-repeat"><summary>Repeating row${recurrence?' · '+TABLE_RECURRENCE[recurrence.cadence]:''}</summary>
 <p class="planner-guide">Add one blank row dated at the start of the current period when you open this form in Use mode. No missed periods are filled in. Turning this off keeps existing rows.</p>
 ${dates.length||recurrence?`<label>Repeat<select data-custom-table-repeat="${esc(c.id)}" data-repeat-part="cadence" aria-label="Repeat row">${buildSelect(TABLE_RECURRENCE,recurrence?.cadence,'Off')}</select></label>${recurrence&&dates.length>1?`<label>Date column<select data-custom-table-repeat="${esc(c.id)}" data-repeat-part="column" aria-label="Repeating row date column">${!validRepeatDate?'<option value="">Choose an active date column</option>':''}${dates.map(col=>`<option value="${esc(col.id)}" ${recurrence.column===col.id?'selected':''}>${title(col)}</option>`).join('')}</select></label>`:''}${!validRepeatDate&&recurrence?'<p class="planner-guide">Paused: the date column is unavailable. Restore it or choose a date column and turn repeat back on.</p>':''}`:'<p class="planner-guide">Add a date column under Edit columns to use repeating rows.</p>'}
 </details>`;
 const rowNumbers=new Map(rows.map((row,index)=>[row,index+1]));
 const viewSwitch=`<div class="custom-table-views" role="group" aria-label="Record view">${Object.entries(TABLE_VIEWS).filter(([key])=>['dates','calendar'].includes(key)?dates.length:key==='chart'?numbers.length:['board','checklist'].includes(key)?statuses.length:true).map(([key,label])=>`<button type="button" data-custom-table-action="change-view" data-table-id="${esc(c.id)}" data-table-view="${key}" aria-pressed="${key===view}">${label}</button>`).join('')}</div>`;
 const statusOptions=[['none','No status'],...Object.entries(TABLE_STATUSES)];
 const statusFilter=statuses.length?`<label>Filter by status<select data-custom-table-status-filter="${esc(c.id)}"><option value="">All statuses</option>${statuses.map(col=>{
  const options=statusOptions.map(([id,label])=>`<option value="${esc(col.id+':'+id)}">${label}</option>`).join('');
  return statuses.length>1?`<optgroup label="${title(col)}">${options}</optgroup>`:options;
 }).join('')}</select></label>`:'';
 const rowSearch=['table','cards'].includes(view)?`<div class="custom-table-search" data-table-search="${esc(c.id)}"><div class="custom-table-search-controls"><label>Find records<input type="search" data-custom-table-search="${esc(c.id)}" maxlength="100" placeholder="Search visible columns" data-no-writing-tools data-no-quick-delete autocapitalize="off"></label>${statusFilter}<button type="button" data-custom-table-search-clear="${esc(c.id)}" hidden>Clear</button></div><p class="planner-guide" data-table-search-count role="status" hidden></p></div>`:'';
 const chooseDate=['dates','calendar','dashboard'].includes(view)&&dates.length>1?`<label class="custom-formula-field">Group by date column<select data-custom-table-date-column="${esc(c.id)}" aria-label="Group by date column">${dates.map(col=>`<option value="${esc(col.id)}" ${col.id===dateColumn?.id?'selected':''}>${title(col)}</option>`).join('')}</select></label>`:'';
 const chooseNumber=view==='chart'&&numbers.length>1?`<label class="custom-formula-field">Number column<select data-custom-table-chart-column="${esc(c.id)}" aria-label="Chart number column">${numbers.map(col=>`<option value="${esc(col.id)}" ${col.id===numericColumn?.id?'selected':''}>${title(col)}</option>`).join('')}</select></label>`:'';
 const chooseStatus=['board','checklist','dashboard'].includes(view)&&statuses.length>1?`<label class="custom-formula-field">Group by status column<select data-custom-table-status-column="${esc(c.id)}" aria-label="Group by status column">${statuses.map(col=>`<option value="${esc(col.id)}" ${col.id===statusColumn?.id?'selected':''}>${title(col)}</option>`).join('')}</select></label>`:'';
 const input=(row,col)=>{
  const key=tableCell(base,row,col.id),type=Object.hasOwn(TABLE_COLUMN_TYPES,col.type)?col.type:'text';
  if(type==='calculated'){
   const result=tableRowCalculation(col,row,base,entry,all);
   return `<output class="custom-table-calculated" data-table-calculated="${esc(c.id)}" data-table-column="${esc(col.id)}" data-table-row="${esc(row)}" data-result-state="${result.ok?'ready':'notice'}" aria-label="${title(col)}, row ${rowNumbers.get(row)}">${esc(displayFormCalculation(result))}</output>`;
  }
  if(type==='status'){
   const value=String(entry(key)??''),legacy=value&&!Object.hasOwn(TABLE_STATUSES,value);
   return `<select data-preserve-case data-entry="${esc(key)}" data-custom-table-cell data-table-filter-column="${esc(col.id)}" ${view==='board'&&col.id===statusColumn?.id?'data-table-group-status':''} aria-label="${title(col)}, row ${rowNumbers.get(row)}">${buildSelect(TABLE_STATUSES,value,'No status')}${legacy?`<option value="${esc(value)}" selected disabled>Existing: ${esc(value)}</option>`:''}</select>`;
  }
  const field=`<input type="${type}" ${type==='number'?'step="any" inputmode="decimal"':type==='text'?'maxlength="200"':''} data-preserve-case data-entry="${esc(key)}" data-custom-table-cell ${['dates','calendar'].includes(view)&&col.id===dateColumn?.id?'data-table-group-date':''} value="${esc(entry(key))}" aria-label="${title(col)}, row ${rowNumbers.get(row)}">`;
  const total=running.get(col.id)?.get(row);
  return total===undefined?field:`${field}<span class="custom-running-total">Running total <output aria-label="Running total for ${title(col)}, row ${rowNumbers.get(row)}" data-table-running-total="${esc(c.id)}" data-table-column="${esc(col.id)}" data-table-row="${esc(row)}">${esc(total)}</output></span>`;
 };
 const actions=row=>{
  const number=rowNumbers.get(row),attrs=`data-table-id="${esc(c.id)}" data-table-row="${esc(row)}"`;
  return (['dates','calendar'].includes(view)?'':`<button type="button" data-custom-table-action="move-up" ${attrs} ${number===1?'disabled':''} aria-label="Move row ${number} up">↑</button><button type="button" data-custom-table-action="move-down" ${attrs} ${number===rows.length?'disabled':''} aria-label="Move row ${number} down">↓</button>`)+
   `<button type="button" data-custom-table-action="remove-row" ${attrs} aria-label="Remove row ${number}">×</button>`;
 };
 const tableGrid=()=>`<div class="custom-table-wrap"><table class="custom-record-table"><thead><tr>${columns.map(col=>`<th scope="col">${title(col)}</th>`).join('')}<th scope="col"><span class="sr-only">Row actions</span></th></tr></thead>
  <tbody>${rows.map(row=>`<tr data-smart-row="${esc(row)}">${columns.map(col=>`<td data-label="${title(col)}">${input(row,col)}</td>`).join('')}<td class="custom-table-row-actions">${actions(row)}</td></tr>`).join('')}</tbody></table></div>`;
 const recordCard=row=>`<article class="custom-table-card" data-smart-row="${esc(row)}"><header><h3>Record ${rowNumbers.get(row)}</h3><div class="custom-table-row-actions">${actions(row)}</div></header>${columns.map(col=>`<label class="custom-formula-field">${title(col)}${input(row,col)}</label>`).join('')}</article>`;
 const cards=rows=>`<div class="custom-table-cards">${rows.map(recordCard).join('')}</div>`;
 const agenda=()=>groupRowsByDate(rows,row=>entry(tableCell(base,row,dateColumn.id))).map(([date,group])=>{
  const label=date?new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):'No date set';
  return `<section class="custom-table-date-group" data-table-date-group="${date}"><h3>${label}</h3>${cards(group)}</section>`;
 }).join('');
 const board=()=>`<div class="custom-status-board">${[...groupRowsByStatus(rows,row=>entry(tableCell(base,row,statusColumn.id)))].filter(([status,members])=>status||members.length).map(([status,members])=>{
  const label=TABLE_STATUSES[status]||'No status';
  return `<section class="custom-status-lane" data-status-lane="${status||'unassigned'}" aria-label="${label}"><h3>${label} <span>${members.length}</span></h3>${members.length?cards(members):'<p>No records</p>'}</section>`;
 }).join('')}</div>`;
 const checklist=()=>{
  const state=tableChecklistRows(rows,row=>entry(tableCell(base,row,statusColumn.id)),checklistOpen);
  const nameColumn=columns.find(col=>col.type==='text');
  const list=state.visible.map(({row,done})=>{
   const label=nameColumn?String(entry(tableCell(base,row,nameColumn.id))??'').trim():'';
   return `<li data-smart-row="${esc(row)}"><label><input type="checkbox" data-custom-table-check-row="${esc(row)}" data-table-id="${esc(c.id)}" ${done?'checked':''}><span>${esc(label||`Record ${rowNumbers.get(row)}`)}</span></label></li>`;
  }).join('');
  return `<div class="custom-record-checklist"><div class="custom-record-checklist-header"><label><input type="checkbox" data-custom-table-checklist-filter="${esc(c.id)}" ${checklistOpen?'checked':''}> Open only</label><p role="status">${state.done} of ${rows.length} complete</p></div>${list?`<ul>${list}</ul>`:`<p class="custom-table-empty">${rows.length?'No open records.':'No rows yet.'}</p>`}<p class="planner-guide">Unticking a completed record moves it back to To do. Use Table or Cards to edit record details.</p></div>`;
 };
 const calendar=()=>{
  const model=tableCalendarMonth(rows,row=>entry(tableCell(base,row,dateColumn.id)),entry(base+':calendar-focus'));
  const control=(value,name,caption,variant,pressed)=>`<button type="button" data-custom-table-action="calendar-focus" data-table-id="${esc(c.id)}" data-table-calendar-focus="${esc(value)}" data-table-calendar-control="${variant}" aria-label="${esc(name)}" ${pressed==null?'':`aria-pressed="${pressed}"`} ${value?'':'disabled'}>${caption}</button>`;
  const count=n=>`${n} ${n===1?'record':'records'}`;
  const monthLabel=calendarDate(model.month+'-01',{year:'numeric',month:'long'});
  const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=>`<span class="custom-record-calendar-weekday" aria-hidden="true">${day}</span>`).join('');
  const cells='<span aria-hidden="true"></span>'.repeat(model.offset)+model.days.map(({date,rows:members})=>{
   const label=calendarDate(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
   const caption=`<span>${Number(date.slice(-2))}</span>${members.length?`<small aria-hidden="true">${members.length}</small>`:''}`;
   return control(date,`${label}, ${count(members.length)}`,caption,'day',date===model.day);
  }).join('');
  const selectedLabel=model.day?calendarDate(model.day,{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'No date set';
  return `<div class="custom-record-calendar" data-table-calendar="${esc(c.id)}"><div class="custom-record-calendar-nav">${control(model.previous,'Previous month','←','previous')}<h3 aria-live="polite">${esc(monthLabel)}</h3>${control(model.next,'Next month','→','next')}</div><label>Jump to month<input type="month" data-custom-table-calendar-month="${esc(c.id)}" aria-label="Jump to month" value="${esc(model.month)}"></label><div class="custom-record-calendar-grid" role="group" aria-label="${esc(monthLabel)} dates">${weekdays}${cells}</div>${control('undated:'+model.month,'No date set, '+count(model.undated.length),'No date set · '+model.undated.length,'undated',model.day==='')}<section class="custom-record-calendar-list" aria-label="${esc(selectedLabel)}"><h3>${esc(selectedLabel)}</h3>${model.selected.length?cards(model.selected):'<p>No records here.</p>'}</section><p class="planner-guide">This view only shows Smart Form records. Use Table or Cards to add records.</p></div>`;
 };
 const grid=view==='dashboard'?`<section class="custom-record-dashboard" data-smart-dashboard="${esc(c.id)}" aria-label="Record summary">${renderTableDashboard(form,c,rows,entry,esc)}</section>`:view==='calendar'?calendar():view==='checklist'?checklist():view==='chart'?`<section class="custom-record-chart" data-smart-chart="${esc(c.id)}">${renderNumericChart(form,c,rows,entry,esc)}</section>`:!rows.length?'<p class="custom-table-empty">No rows yet. Add one when you’re ready.</p>':view==='cards'?cards(rows):view==='dates'?agenda():view==='board'?board():tableGrid();
 const summary=columns.filter(col=>tableIsNumeric(col)&&Object.hasOwn(TABLE_TOTALS,col.aggregate)).map(col=>`<div><span>${esc(TABLE_TOTALS[col.aggregate])}: ${title(col)}</span><output data-custom-table-total="${c.id}" data-table-column="${col.id}">${esc(tableSummaryText(col,rows,base,entry,all))}</output></div>`).join('');
 if(view==='dashboard')return `${editor}${repeat}${viewSwitch}${chooseDate}${chooseStatus}${grid}<p class="planner-guide">Summaries use all current records. Use Table or Cards to edit the source records.</p>`;
 if(view==='calendar'||view==='checklist')return `${editor}${repeat}${viewSwitch}${chooseDate}${chooseStatus}${grid}${rowUndo&&view==='calendar'?`<button type="button" data-custom-table-action="undo-row" data-table-id="${c.id}">Undo row removal</button>`:''}${summary?`<div class="custom-table-summary">${summary}</div>`:''}`;
 if(view==='chart')return `${editor}${repeat}${viewSwitch}${chooseNumber}${grid}<p class="planner-guide">Switch to Table or Cards to edit the records.</p>`;
 return `${editor}${repeat}${viewSwitch}${rowSearch}${chooseDate}${chooseStatus}${grid}<div class="custom-table-tools"><button type="button" data-custom-table-action="add-row" data-table-id="${c.id}" ${rows.length>=100?'disabled':''}>+ Add row</button>${rowUndo?`<button type="button" data-custom-table-action="undo-row" data-table-id="${c.id}">Undo row removal</button>`:''}<span>${rows.length} row${rows.length===1?'':'s'}</span></div>${summary?`<div class="custom-table-summary">${summary}</div>`:''}`;
}

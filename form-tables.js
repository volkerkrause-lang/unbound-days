import {readFormNumber,readFormDate,displayFormCalculation} from './form-calculations.js?v=0.1.1';

export const TABLE_COLUMN_TYPES={text:'Text',number:'Number',date:'Date'};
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
export function tableAggregate(raw,aggregate){
 if(!Object.hasOwn(TABLE_TOTALS,aggregate))return null;
 const values=raw.map(readFormNumber).filter(result=>result.code!=='empty');
 if(values.some(result=>!result.ok))return {ok:false,message:'Check numeric entries.'};
 const numbers=values.map(result=>result.value);
 if(aggregate==='count')return {ok:true,value:numbers.length};
 if(!numbers.length)return {ok:false,message:'—'};
 let result;
 if(aggregate==='min'||aggregate==='max')result=numbers.reduce((a,b)=>aggregate==='min'?Math.min(a,b):Math.max(a,b));
 else{
  const sum=numbers.reduce((a,b)=>a+b,0);
  result=aggregate==='average'?sum/numbers.length:sum;
 }
 return Number.isFinite(result)?{ok:true,value:result}:{ok:false,message:'Result is outside the supported range.'};
}
export function tableSummaryText(column,rows,base,entry){
 return displayFormCalculation(tableAggregate(rows.map(row=>entry(tableCell(base,row,column.id))),column.aggregate));
}
export function tableFormulaFields(form,fields,entry){
 return fields.filter(field=>field.type==='table').flatMap(table=>{
  const base=tableBase(form,table.id);
  return (table.columns||tableDefaultColumns(table.id)).filter(col=>!col.hidden&&col.type==='number'&&Object.hasOwn(TABLE_TOTALS,col.aggregate)).map(col=>({
   id:`table:${table.id}:${col.id}`,type:'table-summary',title:`${table.title||'Table'} · ${TABLE_TOTALS[col.aggregate]} of ${col.label||'Column'}`,
   read:()=>{
    const order=readTableOrder(entry(base+':order'));
    return order?tableAggregate(tableVisibleRows(order,base,entry).map(row=>entry(tableCell(base,row,col.id))),col.aggregate):{ok:false,message:'The saved rows cannot be read.'};
   }
  }));
 });
}
export const TABLE_VIEWS={table:'Table',cards:'Cards',dates:'Date agenda'};
export function tableDateColumns(field){
 return (field.columns||tableDefaultColumns(field.id)).filter(column=>!column.hidden&&column.type==='date');
}
export function tableViewPreference(form,field,entry){
 const base=tableBase(form,field.id),stored=entry(base+':view'),dates=tableDateColumns(field);
 const view=stored==='cards'||(stored==='dates'&&dates.length)?stored:'table';
 return {view,dates,dateColumn:dates.find(column=>column.id===entry(base+':group-date'))||dates[0]};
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
export function renderTable({form,c,entry,esc,polished,rowUndo=false}){
 const base=tableBase(form,c.id),order=readTableOrder(entry(base+':order')),all=c.columns||tableDefaultColumns(c.id),columns=all.filter(col=>!col.hidden);
 if(!order)return '<p role="alert">This table’s saved row order could not be read. The table and all its answers have been kept unchanged.</p>';
 const rows=tableVisibleRows(order,base,entry);
 const title=col=>esc(col.label||'Column');
 const buildSelect=(values,selected,blank='')=>(blank?`<option value="">${blank}</option>`:'')+Object.entries(values).map(([id,label])=>`<option value="${id}" ${selected===id?'selected':''}>${label}</option>`).join('');
 const editor=polished?'':`<details class="custom-table-design"><summary>Edit columns</summary>${all.map(col=>`<div class="custom-table-column" data-table-column-design="${col.id}">
  ${col.hidden?`<span>${title(col)} (hidden)</span><button type="button" data-custom-table-action="restore-column" data-table-id="${c.id}" data-table-column="${col.id}">Restore column</button>`:`
   <label>Name<input aria-label="Column name" maxlength="80" value="${title(col)}" data-custom-table-label="${c.id}" data-table-column="${col.id}"></label>
   <label>Type<select aria-label="Column type" data-custom-table-type="${c.id}" data-table-column="${col.id}">${buildSelect(TABLE_COLUMN_TYPES,col.type)}</select></label>
   ${col.type==='number'?`<label>Summary<select aria-label="Column summary" data-custom-table-aggregate="${c.id}" data-table-column="${col.id}">${buildSelect(TABLE_TOTALS,col.aggregate,'No summary')}</select></label>`:''}
   <button type="button" data-custom-table-action="hide-column" data-table-id="${c.id}" data-table-column="${col.id}" ${columns.length<2?'disabled':''}>Hide column</button>`}</div>`).join('')}
   <button type="button" data-custom-table-action="add-column" data-table-id="${c.id}" ${all.length>=8?'disabled':''}>+ Add column</button></details>`;
 const {view,dates,dateColumn}=tableViewPreference(form,c,entry);
 const rowNumbers=new Map(rows.map((row,index)=>[row,index+1]));
 const viewSwitch=`<div class="custom-table-views" role="group" aria-label="Record view">${Object.entries(TABLE_VIEWS).filter(([key])=>key!=='dates'||dates.length).map(([key,label])=>`<button type="button" data-custom-table-action="change-view" data-table-id="${esc(c.id)}" data-table-view="${key}" aria-pressed="${key===view}">${label}</button>`).join('')}</div>`;
 const chooseDate=view==='dates'&&dates.length>1?`<label class="custom-formula-field">Group by date column<select data-custom-table-date-column="${esc(c.id)}" aria-label="Group by date column">${dates.map(col=>`<option value="${esc(col.id)}" ${col.id===dateColumn?.id?'selected':''}>${title(col)}</option>`).join('')}</select></label>`:'';
 const input=(row,col)=>{
  const key=tableCell(base,row,col.id),type=Object.hasOwn(TABLE_COLUMN_TYPES,col.type)?col.type:'text';
  return `<input type="${type}" ${type==='number'?'step="any" inputmode="decimal"':type==='text'?'maxlength="200"':''} data-preserve-case data-entry="${esc(key)}" data-custom-table-cell ${view==='dates'&&col.id===dateColumn?.id?'data-table-group-date':''} value="${esc(entry(key))}" aria-label="${title(col)}, row ${rowNumbers.get(row)}">`;
 };
 const actions=row=>{
  const number=rowNumbers.get(row),attrs=`data-table-id="${esc(c.id)}" data-table-row="${esc(row)}"`;
  return (view==='dates'?'':`<button type="button" data-custom-table-action="move-up" ${attrs} ${number===1?'disabled':''} aria-label="Move row ${number} up">↑</button><button type="button" data-custom-table-action="move-down" ${attrs} ${number===rows.length?'disabled':''} aria-label="Move row ${number} down">↓</button>`)+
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
 const grid=!rows.length?'<p class="custom-table-empty">No rows yet. Add one when you’re ready.</p>':view==='cards'?cards(rows):view==='dates'?agenda():tableGrid();
 const summary=columns.filter(col=>col.type==='number'&&Object.hasOwn(TABLE_TOTALS,col.aggregate)).map(col=>`<div><span>${esc(TABLE_TOTALS[col.aggregate])}: ${title(col)}</span><output data-custom-table-total="${c.id}" data-table-column="${col.id}">${esc(tableSummaryText(col,rows,base,entry))}</output></div>`).join('');
 return `${editor}${viewSwitch}${chooseDate}${grid}<div class="custom-table-tools"><button type="button" data-custom-table-action="add-row" data-table-id="${c.id}" ${rows.length>=100?'disabled':''}>+ Add row</button>${rowUndo?`<button type="button" data-custom-table-action="undo-row" data-table-id="${c.id}">Undo row removal</button>`:''}<span>${rows.length} row${rows.length===1?'':'s'}</span></div>${summary?`<div class="custom-table-summary">${summary}</div>`:''}`;
}

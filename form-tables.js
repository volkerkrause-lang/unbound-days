import {readFormNumber,displayFormCalculation} from './form-calculations.js?v=0.1.1';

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
 const grid=rows.length?`<div class="custom-table-wrap"><table class="custom-record-table"><thead><tr>${columns.map(col=>`<th scope="col">${title(col)}</th>`).join('')}<th scope="col"><span class="sr-only">Row actions</span></th></tr></thead>
  <tbody>${rows.map((row,i)=>`<tr data-smart-row="${row}">${columns.map(col=>{
   const key=tableCell(base,row,col.id),type=Object.hasOwn(TABLE_COLUMN_TYPES,col.type)?col.type:'text';
   return `<td data-label="${title(col)}"><input type="${type}" ${type==='number'?'step="any" inputmode="decimal"':type==='text'?'maxlength="200"':''} data-preserve-case data-entry="${key}" data-custom-table-cell value="${esc(entry(key))}" aria-label="${title(col)}, row ${i+1}"></td>`;
  }).join('')}<td class="custom-table-row-actions">
   <button type="button" data-custom-table-action="move-up" data-table-id="${c.id}" data-table-row="${row}" ${i===0?'disabled':''} aria-label="Move row ${i+1} up">↑</button>
   <button type="button" data-custom-table-action="move-down" data-table-id="${c.id}" data-table-row="${row}" ${i===rows.length-1?'disabled':''} aria-label="Move row ${i+1} down">↓</button>
   <button type="button" data-custom-table-action="remove-row" data-table-id="${c.id}" data-table-row="${row}" aria-label="Remove row ${i+1}">×</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="custom-table-empty">No rows yet. Add one when you’re ready.</p>';
 const summary=columns.filter(col=>col.type==='number'&&Object.hasOwn(TABLE_TOTALS,col.aggregate)).map(col=>`<div><span>${esc(TABLE_TOTALS[col.aggregate])}: ${title(col)}</span><output data-custom-table-total="${c.id}" data-table-column="${col.id}">${esc(tableSummaryText(col,rows,base,entry))}</output></div>`).join('');
 return `${editor}${grid}<div class="custom-table-tools"><button type="button" data-custom-table-action="add-row" data-table-id="${c.id}" ${rows.length>=100?'disabled':''}>+ Add row</button>${rowUndo?`<button type="button" data-custom-table-action="undo-row" data-table-id="${c.id}">Undo row removal</button>`:''}<span>${rows.length} row${rows.length===1?'':'s'}</span></div>${summary?`<div class="custom-table-summary">${summary}</div>`:''}`;
}

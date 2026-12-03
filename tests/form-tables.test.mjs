import test from 'node:test';
import assert from 'node:assert/strict';
import {nextRecurringTableRow,mergeRepeatingTableAppends,tableRowCalculation,tableSummaryText,tableFormulaFields,tableSearchTerms,tableRowMatches,tableStatusFilterMatches,readTableOrder,tableVisibleRows,tableAggregate,tableBase,tableCell,groupRowsByDate,tableViewPreference,tableChartData} from '../form-tables.js';
import {recurringChecklistPeriod,isFormRelationshipKey,parseDefinition,serialiseDefinition,addComponent,blankDefinition} from '../planning-builder.js';

test('repeatable rows distinguish empty, intentionally removed and malformed structures',()=>{
 assert.deepEqual(readTableOrder(undefined),[]);
 assert.deepEqual(readTableOrder('[]'),[]);
 assert.equal(readTableOrder('{"rows":[]}'),null);
 assert.equal(readTableOrder('["row-1","row-1"]'),null);
 assert.equal(readTableOrder('["unsafe id"]'),null);
 const base=tableBase('form-1','table-1'),order=readTableOrder('["row-1","row-2"]');
 const entries={[base+':removed:row-1']:'yes',[tableCell(base,'row-1','col-1')]:'Keep old answer'};
 assert.deepEqual(tableVisibleRows(order,base,key=>entries[key]),['row-2']);
 assert.equal(entries[tableCell(base,'row-1','col-1')],'Keep old answer');
 assert.equal(addComponent(blankDefinition(),'table','t').components[0].columns.length,2);
});

test('table summaries calculate over numeric values without treating blanks as zero',()=>{
 const values=['2.5','',0,'3.5'];
 for(const [op,value] of Object.entries({sum:6,average:2,min:0,max:3.5,count:3})){
  assert.deepEqual(tableAggregate(values,op),{ok:true,value});
 }
 assert.equal(tableAggregate([''],'sum').message,'—');
 assert.match(tableAggregate(['invalid'],'sum').message,/Check numeric/);
});

test('stable column identities and hidden columns are kept in reusable structure',()=>{
 const definition=addComponent(blankDefinition(),'table','items');
 definition.components[0].columns[0].hidden=true;
 assert.deepEqual(parseDefinition(serialiseDefinition(definition)),definition);
 assert.ok(!JSON.stringify(definition).includes(':cell:'));
});

test('date agenda groups valid dates chronologically without changing the base order',()=>{
 const rows=['one','two','three','four','five'];
 const data={one:' 2040-05-04 ',two:'bad',three:'2040-05-01',four:'2040-05-04'};
 assert.deepEqual(groupRowsByDate(rows,id=>data[id]),[
  ['2040-05-01',['three']],['2040-05-04',['one','four']],['',['two','five']]
 ]);
 assert.deepEqual(rows,['one','two','three','four','five']);
});
test('record view preferences fall back safely if the chosen date column is no longer available',()=>{
 const field={id:'t',columns:[{id:'a',type:'date',hidden:true},{id:'b',type:'date'}]};
 const values={'form:f:custom:t:table:view':'dates','form:f:custom:t:table:group-date':'a'};
 let result=tableViewPreference('f',field,key=>values[key]);
 assert.equal(result.view,'dates');assert.equal(result.dateColumn.id,'b');
 result=tableViewPreference('f',{...field,columns:[field.columns[0]]},key=>values[key]);
 assert.equal(result.view,'table');assert.equal(result.dateColumn,undefined);
});

test('numeric charts keep zero and negatives, omit invalid values and handle oversized totals',()=>{
 const values={a:2,b:'-1',c:'not a number',d:'0',e:''};
 const result=tableChartData(['a','b','c','d','e'],id=>values[id]);
 assert.deepEqual(result.points.map(point=>point.value),[2,-1,0]);
 assert.equal(result.skipped,2);assert.equal(result.invalid,1);assert.equal(result.magnitude,2);
 assert.equal(result.sum,1);assert.equal(result.average,1/3);
 const large=tableChartData(['a','b'],()=>Number.MAX_VALUE);
 assert.equal(large.sum,null);assert.equal(large.average,Number.MAX_VALUE);
});


test('status board groups stable row IDs and falls back if its column is hidden',async()=>{
 const {groupRowsByStatus,tableViewPreference,tableBase}=await import('../form-tables.js');
 const values={r1:'doing',r2:'old custom value',r3:'done',r4:'doing',r5:'todo'};
 assert.deepEqual([...groupRowsByStatus(Object.keys(values),id=>values[id])],[['',['r2']],['todo',['r5']],['doing',['r1','r4']],['done',['r3']]]);
 const field={id:'t',type:'table',columns:[{id:'item',type:'text'},{id:'status',type:'status'}]},base=tableBase('f',field.id);
 const entry=key=>key===base+':view'?'board':undefined;
 assert.equal(tableViewPreference('f',field,entry).view,'board');
 field.columns[1].hidden=true;
 assert.equal(tableViewPreference('f',field,entry).view,'table');
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 const definition=templateDefinitionForTransfer({version:1,components:[field]},'Board');
 assert.equal(definition.components[0].columns[1].type,'status');
 assert.equal(definition.components[0].columns[1].hidden,true);
});

test('record checklist filters only the view and counts completion across all records',async()=>{
 const {tableChecklistRows,tableViewPreference,tableBase}=await import('../form-tables.js');
 const rows=['a','b','c'],read=id=>({a:'todo',b:'done',c:'any old value'})[id];
 assert.deepEqual(tableChecklistRows(rows,read,true),{done:1,visible:[{row:'a',done:false},{row:'c',done:false}]});
 assert.deepEqual(tableChecklistRows(rows,read),{done:1,visible:[{row:'a',done:false},{row:'b',done:true},{row:'c',done:false}]});
 assert.deepEqual(rows,['a','b','c']);
 const field={id:'table',columns:[{id:'x',type:'text'},{id:'state',type:'status'}]},base=tableBase('f',field.id);
 const entry=key=>({[base+':view']:'checklist',[base+':checklist-open']:'yes'})[key];
 assert.equal(tableViewPreference('f',field,entry).view,'checklist');
 assert.equal(tableViewPreference('f',field,entry).checklistOpen,true);
 field.columns[1].hidden=true;
 assert.equal(tableViewPreference('f',field,entry).view,'table');
});

test('table calendar groups shared rows into the correct months, including leap days and no date',async()=>{
 const {tableCalendarMonth,readTableCalendarFocus}=await import('../form-tables.js');
 const raw={first:'2028-02-29',other:'2028-02-29',march:'2028-03-01',legacy:'2028-02-30',none:''};
 const rows=Object.keys(raw),read=row=>raw[row];
 const result=tableCalendarMonth(rows,read,undefined,'2027-11-19');
 assert.equal(result.month,'2028-02');assert.equal(result.day,'2028-02-29');
 assert.equal(result.previous,'2028-01');assert.equal(result.next,'2028-03');
 assert.equal(result.offset,1);assert.equal(result.days.length,29);
 assert.deepEqual(result.selected,['first','other']);
 assert.deepEqual(result.undated,['legacy','none']);
 assert.deepEqual(tableCalendarMonth(rows,read,'2028-03','2028-03-29').selected,['march']);
 assert.deepEqual(tableCalendarMonth(rows,read,'undated:2028-03').selected,['legacy','none']);
 for(const value of [null,'2028-13','2028-02-30','undated:2028-21','month'])assert.equal(readTableCalendarFocus(value),null);
});

test('dashboard summarises only live records and visible configured columns',async()=>{
 const {tableDashboardMetrics,tableBase}=await import('../form-tables.js');
 const field={id:'t',type:'table',columns:[{id:'stage',label:'Stage',type:'status'},{id:'due',label:'Due',type:'date'},{id:'amt',label:'Amount',type:'number',aggregate:'sum'},{id:'h',label:'Hidden',type:'number',aggregate:'sum',hidden:true}]};
 const base=tableBase('f','t'),data={':cell:a:stage':'done',':cell:b:stage':'todo',':cell:a:due':'2028-02-29',':cell:b:due':'invalid',':cell:a:amt':'2',':cell:b:amt':'5',':cell:deleted:amt':'1000',':cell:a:h':'99'};
 const metrics=tableDashboardMetrics('f',field,['a','b'],key=>data[key.slice(base.length)]);
 assert.deepEqual(Object.fromEntries(metrics.map(item=>[item.id,item.value])),{count:'2',completed:'1 of 2',completion:'50%',dated:'1',undated:'1','numeric-amt':'7'});
 assert.equal(metrics.find(x=>x.id==='numeric-amt').label,'Total · Amount');
});

test('running totals follow row order, preserve blanks and flag invalid values without storing extra cells',async()=>{
 const {tableRunningTotals,tableBase}=await import('../form-tables.js');
 const col={id:'n',type:'number',label:'Amount',runningTotal:true},base=tableBase('f','t');
 const amounts={blank:'',a:'12.50',b:'-2.50',bad:'old text',after:'9'};
 const entry=key=>amounts[key.split(':').at(-2)];
 assert.deepEqual([...tableRunningTotals(col,['blank','a','b','bad','after'],base,entry)],[['blank','—'],['a','12.5'],['b','10'],['bad','Check numeric entries.'],['after','Check numeric entries.']]);
 assert.deepEqual([...tableRunningTotals(col,['b','blank','a'],base,entry)],[['b','-2.5'],['blank','-2.5'],['a','10']]);
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 const template=templateDefinitionForTransfer({version:1,components:[{id:'t',type:'table',columns:[col,{id:'text',type:'text',label:'Plain',runningTotal:true}]}]},'Example');
 assert.equal(template.components[0].columns[0].runningTotal,true);
 assert.equal(template.components[0].columns[1].runningTotal,undefined);
});

test('row search finds terms across visible cells without needing an exact phrase',()=>{
 assert.deepEqual(tableSearchTerms('  café   DONE '),['cafe','done']);
 assert.equal(tableRowMatches(tableSearchTerms('cafe done'),['Café booking','Done','42']),true);
 assert.equal(tableRowMatches(tableSearchTerms('done hidden'),['Café booking','Done','42']),false);
 assert.equal(tableRowMatches(tableSearchTerms('  '),[]),true);
 assert.equal(tableRowMatches(tableSearchTerms('0'),[0,'Waiting']),true);
});

test('calculated columns reuse visible number inputs and feed totals without storing results',async()=>{
 const field={id:'table',type:'table',title:'Purchase list',columns:[
  {id:'unit',type:'number',label:'Unit price'},{id:'qty',type:'number',label:'Quantity'},
  {id:'total',type:'calculated',label:'Line total',aggregate:'sum',calc:{operation:'multiply',left:'unit',right:'qty'}}
 ]};
 const [unit,qty,total]=field.columns,base=tableBase('sample',field.id),entries={[base+':order']:JSON.stringify(['a','b','c'])};
 for(const [row,one,two] of [['a','12.5','3'],['b','0','1'],['c','','7']]){
  entries[tableCell(base,row,unit.id)]=one;entries[tableCell(base,row,qty.id)]=two;
 }
 const read=key=>entries[key];
 assert.deepEqual(tableRowCalculation(total,'a',base,read,field.columns),{ok:true,value:37.5});
 assert.deepEqual(tableRowCalculation(total,'b',base,read,field.columns),{ok:true,value:0});
 assert.equal(tableRowCalculation(total,'c',base,read,field.columns).code,'empty');
 assert.equal(tableSummaryText(total,['a','b','c'],base,read,field.columns),'37.5');
 assert.deepEqual(tableFormulaFields('sample',[field],read)[0].read(),{ok:true,value:37.5});
 assert.equal(tableRowCalculation({...total,calc:{...total.calc,operation:'divide',left:'qty',right:'unit'}},'b',base,read,field.columns).code,'zero');
 assert.equal(tableRowCalculation(total,'a',base,read,[unit,{...qty,hidden:true},total]).code,'source');
 assert.equal(tableRowCalculation({...total,calc:{...total.calc,right:'total'}},'a',base,read,field.columns).code,'source');
 assert.equal(Object.keys(entries).some(k=>k.endsWith(':total')),false);
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 assert.deepEqual(templateDefinitionForTransfer({version:1,components:[field]},'Sample').components[0].columns[2],total);
});

test('repeated table rows use one stable dated row per period without reviving deleted rows',()=>{
 const field={id:'tab',type:'table',columns:[{id:'date',type:'date'}]};
 const base=tableBase('sample',field.id),entry={};
 const plan=(when='2026-12-02T20:00:00Z')=>nextRecurringTableRow('sample',field,key=>entry[key],recurringChecklistPeriod,new Date(when));
 assert.equal(plan(),null);
 entry[base+':recurrence']=JSON.stringify({cadence:'weekly',column:'date',zone:'Europe/London'});
 const row='repeat-weekly-2026-11-30',date=tableCell(base,row,'date'),order=base+':order';
 assert.deepEqual(plan(),{[order]:JSON.stringify([row]),[date]:'2026-11-30'});
 entry[base+':removed:'+row]='yes';
 assert.equal(plan(),null);
 delete entry[base+':removed:'+row];
 entry[date]='2026-12-01';
 assert.deepEqual(plan(),{[order]:JSON.stringify([row])});
 Object.assign(entry,plan());
 assert.equal(plan(),null);
 assert.deepEqual(plan('2026-12-20T20:00:00Z'),{[order]:JSON.stringify([row,'repeat-weekly-2026-12-14']),[tableCell(base,'repeat-weekly-2026-12-14','date')]:'2026-12-14'});
 field.columns[0].hidden=true;
 assert.equal(plan('2026-12-20T20:00:00Z'),null);
 assert.equal(isFormRelationshipKey(base+':recurrence'),true);
});

test('recurring rows merge with concurrent appends, not conflicting reorders',()=>{
 const recurring='repeat-monthly-2026-12-01';
 const encode=JSON.stringify;
 assert.deepEqual(JSON.parse(mergeRepeatingTableAppends(encode(['one']),encode(['one',recurring]),encode(['one','manual',recurring]))),['one',recurring,'manual']);
 assert.equal(mergeRepeatingTableAppends(encode(['one','two']),encode(['one','two',recurring]),encode(['two','one'])),null);
 assert.equal(mergeRepeatingTableAppends(undefined,encode(['one']),encode(['two'])),null);
 assert.equal(mergeRepeatingTableAppends(undefined,'invalid',encode([recurring])),null);
});

test('table status filters match one chosen column and distinguish blank from legacy statuses',()=>{
 const read=column=>({first:'done',second:'doing',empty:'',old:'deferred'})[column];
 assert.equal(tableStatusFilterMatches('',read),true);
 assert.equal(tableStatusFilterMatches('first:done',read),true);
 assert.equal(tableStatusFilterMatches('first:doing',read),false);
 assert.equal(tableStatusFilterMatches('second:doing',read),true);
 assert.equal(tableStatusFilterMatches('empty:none',read),true);
 assert.equal(tableStatusFilterMatches('old:none',read),false);
 assert.equal(tableStatusFilterMatches('second:unknown',read),true);
 assert.equal(tableStatusFilterMatches('second:done:extra',read),true);
});

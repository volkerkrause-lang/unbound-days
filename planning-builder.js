import {drawInkStroke,eventToInkPoint,appendPointerSamples,createHoldStraightener} from './idea-workspace.js?v=0.4.384';
import {createVoiceRecorder} from './voice-recorder.js?v=0.4.384';
import {FORMULA_OPERATIONS,SUMMARY_FIELD_LIMIT,isSummaryFormula,formulaSources,isNumericField,acceptsFormulaOperand,formulaParts,forecastAssumptions,readFormNumber,readFormDate,calculateFormResults,displayFormCalculation} from './form-calculations.js?v=0.4.384';
import {INPUT_COMPONENTS,isChoiceInput,defaultInputOptions,renderSimpleInput} from './form-inputs.js?v=0.4.384';
import {RULE_ACTIONS,ruleConditions,evaluateRule,canTrackProgress,progressFor,ruleEditor,describeRule,isDateRule,goalTrackerProgress} from './form-rules.js?v=0.4.384';
import {TABLE_RECURRENCE,readTableRecurrence,nextRecurringTableRow,TABLE_COLUMN_TYPES,TABLE_TOTALS,TABLE_VIEWS,tableDateColumns,tableNumericColumns,tableStatusColumns,tableCell,readTableCalendarFocus,tableViewPreference,renderNumericChart,renderTableDashboard,tableDefaultColumns,tableBase,readTableOrder,tableVisibleRows,tableSummaryText,tableRunningTotals,tableFormulaFields,tableSearchTerms,tableRowMatches,tableStatusFilterMatches,TABLE_ROW_OPERATIONS,tableCalculationSources,tableRowCalculation,renderTable} from './form-tables.js?v=0.4.384';
const checklistCadences={daily:'Daily',weekly:'Weekly',monthly:'Monthly'};
const localChecklistZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
export function recurringChecklistPeriod(cadence,now=new Date(),zone='UTC'){
 if(!Object.hasOwn(checklistCadences,cadence)||!Number.isFinite(now.getTime()))return '';
 const config={year:'numeric',month:'2-digit',day:'2-digit',timeZone:zone};
 let formatter;
 try{formatter=new Intl.DateTimeFormat('en-GB',config);}catch{formatter=new Intl.DateTimeFormat('en-GB',{...config,timeZone:'UTC'});}
 const parts=Object.fromEntries(formatter.formatToParts(now).map(({type,value})=>[type,value]));
 const day=`${parts.year.padStart(4,'0')}-${parts.month}-${parts.day}`;
 if(cadence==='daily')return 'daily:'+day;
 if(cadence==='monthly')return 'monthly:'+day.slice(0,7)+'-01';
 const monday=new Date(day+'T12:00:00Z');monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
 return 'weekly:'+monday.toISOString().slice(0,10);
}
const habitDayShort=new Intl.DateTimeFormat('en-GB',{weekday:'short',timeZone:'UTC'});
const habitDayFull=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const shiftHabitDay=(day,count)=>{
 const date=readFormDate(day);
 return date.ok?new Date((date.value+count)*86400000).toISOString().slice(0,10):'';
};
export function habitTrackerWeek(now,zone,requested=''){
 const today=recurringChecklistPeriod('daily',now,zone).slice(6);
 const currentWeek=recurringChecklistPeriod('weekly',now,zone).slice(7);
 if(!today||!currentWeek)return {today:'',week:'',currentWeek:'',days:[]};
 const validWeek=readFormDate(requested).ok&&new Date(requested+'T00:00:00Z').getUTCDay()===1&&requested<=currentWeek;
 const week=validWeek?requested:currentWeek;
 return {today,week,currentWeek,days:Array.from({length:7},(_,i)=>shiftHabitDay(week,i))};
}
const habitDayKey=(form,field,day)=>entryKey(form,field,'habit-day:'+day);
const habitZoneKey=(form,field)=>entryKey(form,field,'habit-zone');
function habitPanelState(form,field,entry,requested=''){
 const zone=entry(habitZoneKey(form,field))||localChecklistZone();
 return habitTrackerWeek(new Date(),zone,requested);
}
function habitTrackerDays(form,field,entry,{today,days},esc){
 return days.map(day=>{
  const date=new Date(day+'T00:00:00Z'),checked=entry(habitDayKey(form,field,day))==='yes';
  return `<button type="button" data-custom-habit="${field.id}" data-habit-day="${day}" aria-label="${esc(habitDayFull.format(date))}" aria-pressed="${checked}" ${day>today?'disabled':''} ${day===today?'aria-current="date"':''}><span>${habitDayShort.format(date)}</span><strong>${date.getUTCDate()}</strong><span data-habit-mark aria-hidden="true">${checked?'✓':'○'}</span></button>`;
 }).join('');
}
function renderHabitTracker(form,field,entry,esc){
 const state=habitPanelState(form,field,entry),done=state.days.filter(day=>entry(habitDayKey(form,field,day))==='yes').length;
 return `<div class="custom-habit-tracker" data-habit-tracker="${field.id}" data-habit-week="${state.week}">
  <div class="custom-habit-week"><button type="button" data-custom-habit="${field.id}" data-habit-nav="previous" aria-label="Previous habit week">‹</button>
  <span data-habit-week-label>${checklistPeriodLabel('weekly:'+state.week)}</span>
  <button type="button" data-custom-habit="${field.id}" data-habit-nav="next" aria-label="Next habit week" disabled>›</button></div>
  <div class="custom-habit-days" data-habit-days>${habitTrackerDays(form,field,entry,state,esc)}</div>
  <output data-habit-count>${done} of 7 days checked</output>
 </div>`;
}
function checklistPeriod(form,field,entry,now=new Date()){
 if(field?.type!=='checklist'||!Object.hasOwn(checklistCadences,field.cadence))return '';
 return recurringChecklistPeriod(field.cadence,now,entry(entryKey(form,field,'checklist-zone'))||localChecklistZone());
}
function checklistPeriodLabel(period){
 if(!period)return '';
 const [cadence,day]=period.split(':'),date=new Date(day+'T12:00:00Z');
 const label=date.toLocaleDateString('en-GB',{timeZone:'UTC',day:cadence==='monthly'?undefined:'numeric',month:'long',year:'numeric'});
 return cadence==='weekly'?'Week of '+label:label;
}
export function checklistMarkKey(form,field,item,period=''){
 return entryKey(form,field,period?'checklist-period:'+period+':'+item:'checked-'+item);
}
function formAnswer(form,fields,entry,now=new Date()){
 const byId=new Map(fields.map(field=>[field.id,field])),periods=new Map();
 return (id,part='value')=>{
  const field=byId.get(id);
  if(field?.type==='checklist'&&part.startsWith('checked-')){
   if(!periods.has(id))periods.set(id,checklistPeriod(form,field,entry,now));
   return entry(checklistMarkKey(form,field,part.slice(8),periods.get(id)));
  }
  return entry(`form:${form}:custom:${id}:${part}`);
 };
}
const actionIcons={
 'custom-library':'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 'planner-root':'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 'planner-home':'M3 6h6l2 3h10v12H3z',
 'planner-copy':'M8 8h13v13H8zM16 8V3H3v13h5',
 'custom-form-duplicate':'M8 8h13v13H8zM16 8V3H3v13h5',
 'template-save':'M3 3h15l3 3v15H3zM7 3v6h10V3M7 21v-7h10v7',
 'template-save-sheet':'M3 3h15l3 3v15H3zM7 3v6h10V3M7 21v-7h10v7',
 'template-update':'M20 7a9 9 0 1 0 1 8M20 2v6h-6',
 'planner-archive':'M3 3h18v5H3zM5 8v13h14V8M9 12h6'
};
const actionCaptions={'custom-library':'Build','planner-root':'Tools','planner-home':'Forms','planner-copy':'Copy','custom-form-duplicate':'Copy','template-save':'Template','template-save-sheet':'Save','template-update':'Update','planner-archive':'Archive'};
const drawingIcons={pen:'M12 3l8 8-6 9-4 1-7-7 1-4zM3 21l8-8M10 12h4',pencil:'m15 5 4 4M4 20l4-1L21 6l-3-3L5 16z',eraser:'m4 14 9-10 8 7-9 10H7zM9 10l8 7M12 21h9',undo:'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12',redo:'m15 5 5 5-5 5M20 10H10a6 6 0 0 0 0 12',clear:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',size:'M4 6h16M4 12h16M4 18h16M8 3v6M16 9v6M10 15v6'};
const drawingIcon=name=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${drawingIcons[name]}"/></svg>`;
const recordContent=label=>`<span class="record-control" aria-hidden="true"><span></span></span><span>${label}</span>`;
const tabPinGlyph='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="tab-pin-head" d="M8 3h8l-1 6 4 4v2H5v-2l4-4-1-6Z"/><path d="M12 15v7"/></svg>';
export function pinTabButton({attrs,pinned=false,label='',hidden=false}){
 const verb=pinned?'Unpin tab':hidden?'Show tab':'Pin to tabs';
 const accessible=label?`${verb}: ${label}`:verb;
 const hint=pinned?'Unpin this tab without deleting its contents':hidden?'Show this tab in the notebook':'Pin this page to notebook tabs';
 return `<button type="button" class="tab-pin-action" ${attrs} aria-label="${accessible}" aria-pressed="${pinned}" title="${hint}">${tabPinGlyph}<span class="form-action-label">${verb}</span></button>`;
}
export function compactFormToolbar(html){
 return html.replace(/<button([^>]+)>([^<]*)<\/button>/g,(whole,attrs,label)=>{
  const name=attrs.match(/\bdata-([a-z-]+)(?:=|\s|$)/)?.[1],path=actionIcons[name];
  if(!path||/\bnotebook-back\b/.test(attrs))return whole;
  const title=label.trim(),iconPath=name==='template-save'?'M4 3h11l5 5v13H4zM14 3v6h6M12 11l1.5 3 3.5.5-2.5 2.5.5 3.5-3-1.5-3 1.5.5-3.5L7 14.5l3.5-.5z':path;
  attrs=attrs.replace(/\s(?:aria-label|title)="[^"]*"/g,'').replace(/class="([^"]*)"/,(_,classes)=>`class="${classes} form-icon-action"`);
  const caption=actionCaptions[name]||title;
  return `<button${attrs} aria-label="${title}" title="${title}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${iconPath}"/></svg><span class="form-action-label" aria-hidden="true">${caption}</span></button>`;
 });
}
const COMPONENTS={
 'reference-budget':{label:'Linked budget amount',icon:'£',title:'Linked budget amount',size:'wide'},
 'reference-number':{label:'Linked number',icon:'↗',title:'Linked number',size:'wide'},
 ...INPUT_COMPONENTS,
 'notebook-media':{label:'Image or attachment',icon:'▧',title:'Image or attachment',size:'wide'},
 'note-link':{label:'Note or Idea link',icon:'↗',title:'Notebook page',size:'wide'},
 'website-link':{label:'Website link',icon:'↗',title:'Website link',size:'wide'},
 'info-box':{label:'Information box',icon:'ⓘ',title:'Information',size:'wide'},
 'goal-tracker':{label:'Goal tracker',icon:'◎',title:'Goal tracker',size:'wide'},
 progress:{label:'Progress bar',icon:'▰',title:'Progress',size:'wide'},
 table:{label:'Editable table',icon:'▦',title:'Table',size:'wide'},
 heading:{label:'Section heading',icon:'¶',title:'New section',size:'wide'},
 subheading:{label:'Subheading',icon:'¶',title:'Subheading',size:'wide'},
 spacer:{label:'Space',icon:'↕',title:'Space',size:'wide'},
 divider:{label:'Divider',icon:'─',title:'Divider',size:'wide'},
 number:{label:'Number',icon:'#',title:'Number',size:'wide'},
 currency:{label:'Currency',icon:'£',title:'Amount',size:'wide'},
 percentage:{label:'Percentage',icon:'%',title:'Percentage',size:'wide'},
 calculation:{label:'Calculation',icon:'∑',title:'Result',size:'wide'},
 'formatted-note':{label:'Formatted note',icon:'¶',title:'Formatted note',size:'wide'},
 note:{label:'Note',icon:'▤',title:'Notes',size:'wide'},
 checklist:{label:'Tick-list',icon:'☑',title:'Checklist',size:'wide'},
 drawing:{label:'Freehand drawing',icon:'✎',title:'Drawing',size:'wide'},
 voice:{label:'Voice memo',icon:'●',title:'Voice memo',size:'wide'},
 rating:{label:'Visual rating',icon:'★',title:'Confidence',size:'wide'},
 stopwatch:{label:'Stopwatch',icon:'◷',title:'Stopwatch',size:'wide'},
 'habit-tracker':{label:'Habit tracker',icon:'▦',title:'Habit tracker',size:'wide'},
 milestone:{label:'Milestone',icon:'⚑',title:'Milestone',size:'wide'},
 'days-since':{label:'Days since',icon:'◷',title:'Days since',size:'wide'},
 deadline:{label:'Date & deadline',icon:'◫',title:'Deadline',size:'wide'},
 location:{label:'Address & location',icon:'⌖',title:'Location',size:'wide'}
};

const COMPONENT_GROUPS=[
 {key:'structure',label:'Structure',description:'Give the page a shape',types:['heading','subheading','divider','spacer','info-box']},
 {key:'capture',label:'Write & capture',description:'Make room for thoughts and media',types:['short-text','note','formatted-note','note-link','notebook-media','drawing','voice']},
 {key:'choices',label:'Choices',description:'Choose an answer or set a status',types:['checkbox','dropdown','status','multiple-choice']},
 {key:'tracking',label:'Track & check',description:'Follow habits, goals and progress',types:['checklist','progress','goal-tracker','habit-tracker','rating','slider','stopwatch','days-since']},
 {key:'planning',label:'Plan & go',description:'Add dates, places and links',types:['date','time','deadline','milestone','location','website-link']},
 {key:'numbers',label:'Numbers & totals',description:'Work with money, tables and formulas',types:['number','currency','percentage','calculation','reference-number','reference-budget','table']}
];
const groupByComponent=new Map(COMPONENT_GROUPS.flatMap(group=>group.types.map(type=>[type,group.key])));
const groupIcons={
 structure:'M4 5h16M4 9h16M4 14h10M4 19h16',capture:'m5 16-1 4 4-1L20 7l-3-3zM14 7l3 3',
 choices:'M4 5h5v5H4zM13 7h7M4 14h5v5H4zM13 16h7',tracking:'M4 19h16M7 16v-4m5 4V8m5 8V4',
 planning:'M4 6h16v14H4zM8 4v4m8-4v4M4 10h16m-11 4h2m3 0h2',numbers:'M5 5h14v14H5zM8 9h8m-7 4h1m4 0h1m-6 3h1m4 0h1',
};
const pickerGroupIcon=key=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${groupIcons[key]}"/></svg>`;
const formSeal=`<div class="custom-form-finish" aria-hidden="true"><span class="custom-form-seal"><svg viewBox="0 0 32 32" width="33" height="33" fill="none"><circle cx="16" cy="16" r="13" stroke="currentColor" stroke-opacity=".62"/><circle cx="16" cy="16" r="10.5" stroke="currentColor" stroke-width=".65" stroke-dasharray="1 1.9"/><path d="M11.5 11.5v6a4.5 4.5 0 0 0 9 0v-6m-10.5 0H13m6 0h3" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/></svg></span></div>`;
const componentHelp={
 'website-link':'Keep a useful website handy','note-link':'Open an existing notebook page','notebook-media':'Attach a file or reuse one from Notes & Ideas','info-box':'Add instructions or a callout',
 'goal-tracker':'Show progress toward a target',
 heading:'Name a section',subheading:'Label a group without splitting the section',spacer:'Leave breathing room between groups',divider:'Separate parts of your page',table:'Add rows and running totals',progress:'Show checklist completion',
 'short-text':'Write a quick answer',checkbox:'Mark one thing complete',date:'Choose a calendar date',time:'Choose a time',
 dropdown:'Choose one option',status:'Track a status', 'multiple-choice':'Choose several options',slider:'Pick a score from 0 to 100',
 number:'Enter a number',currency:'Enter a money amount',percentage:'Enter a percentage',calculation:'Build a formula', 'reference-number':'Read a number from another form','reference-budget':'Read a planned or actual amount from Budget Planner',
 'formatted-note':'Write with bold, italic and lists',note:'Write or dictate',drawing:'Sketch with a pen',voice:'Record a quick thought',
 checklist:'Tick off a list',rating:'Track a score',stopwatch:'Time an activity',
 'habit-tracker':'Tick a habit each day and see your week',
 milestone:'Set a target date and mark it complete','days-since':'Count calendar days from a start date',
 deadline:'Count down to a date',location:'Save a place & directions'
};

const clone=value=>structuredClone(value);
const safeId=value=>String(value||'').replace(/[^a-zA-Z0-9-]/g,'');
const component=(type,id)=>({id:safeId(id),type,title:COMPONENTS[type]?.title||'Component',size:COMPONENTS[type]?.size||'wide',ratingStyle:'stars',items:type==='checklist'?[{id:safeId(id)+'-item',label:'First item'}]:defaultInputOptions(type,safeId(id)),...(type==='table'?{columns:tableDefaultColumns(safeId(id))}:{})});

export function blankDefinition(title='My planning page'){return {version:1,title,components:[]};}
// A missing legacy definition can be initialized. An existing unreadable one
// is not an empty form: retain the source and refuse all layout mutations.
const validIds=items=>Array.isArray(items)&&items.every(item=>typeof item?.id==='string'&&item.id!==''&&safeId(item.id)===item.id)&&new Set(items.map(item=>item.id)).size===items.length;
export const unreadableFormMessage='This form layout can’t be opened in this version of Ringbound. Your saved layout and answers have been kept.';
export function parseDefinition(raw,title='My planning page'){
 if(raw===undefined)return blankDefinition(title);
 if(typeof raw!=='string')return null;
 try{
  const value=JSON.parse(raw);
  if(value?.version!==1||!validIds(value.components))return null;
  if(value.components.some(c=>!Object.hasOwn(COMPONENTS,c.type)||((c.type==='checklist'||isChoiceInput(c.type))&&c.items!=null&&!validIds(c.items))||(c.type==='table'&&c.columns!=null&&(!validIds(c.columns)||!c.columns.some(col=>!col.hidden)))))return null;
  return {...value,title:value.title||title};
 }catch{return null;}
}
export const serialiseDefinition=value=>JSON.stringify(value);
export function addComponent(definition,type,id,{anchor='',side='before'}={}){
 const next=clone(definition);
 if(!Object.hasOwn(COMPONENTS,type))return next;
 const at=next.components.findIndex(c=>c.id===anchor);
 const index=at<0?next.components.length:at+Number(side==='after');
 next.components.splice(index,0,component(type,id));
 return next;
}
export function moveComponent(definition,id,direction){const next=clone(definition),index=next.components.findIndex(c=>c.id===id),target=index+direction;if(index<0||target<0||target>=next.components.length)return next;[next.components[index],next.components[target]]=[next.components[target],next.components[index]];return next;}
// Calculate against the latest layout; use identities rather than stale indices.
export function moveComponentBeside(definition,id,anchor,side){
 if(id===anchor||!['before','after'].includes(side))return definition;
 const from=definition.components.findIndex(c=>c.id===id),to=definition.components.findIndex(c=>c.id===anchor);
 if(from<0||to<0)return definition;
 const index=to-Number(from<to)+Number(side==='after');
 if(from===index)return definition;
 const next=clone(definition),[item]=next.components.splice(from,1);
 next.components.splice(index,0,item);
 return next;
}
const sectionLayouts={one:'One column',two:'Two columns'};
export const formSectionLayout=value=>typeof value==='string'&&Object.hasOwn(sectionLayouts,value)?value:'';
export function groupFormSections(components){
 const groups=[];
 for(const field of components){
  if(field.type==='heading'||!groups.length)groups.push({heading:field.type==='heading'?field:null,fields:[]});
  groups.at(-1).fields.push(field);
 }
 return groups;
}
export function moveFormSection(definition,id,direction){
 if(![-1,1].includes(direction))return definition;
 const groups=groupFormSections(definition.components);
 const from=groups.findIndex(group=>group.heading?.id===id),to=from+direction;
 if(from<0||!formSectionLayout(groups[from].heading.sectionLayout)||!groups[to]?.heading)return definition;
 [groups[from],groups[to]]=[groups[to],groups[from]];
 return {...definition,components:groups.flatMap(group=>group.fields)};
}
export function removeComponent(definition,id){const next=clone(definition),index=next.components.findIndex(c=>c.id===id);if(index<0)return {definition:next,removed:null,index:-1};const [removed]=next.components.splice(index,1);return {definition:next,removed,index};}
export function duplicateComponent(definition,id,newId){const next=clone(definition),index=next.components.findIndex(c=>c.id===id);if(index<0)return next;const copy=clone(next.components[index]);copy.id=safeId(newId);copy.title+=' copy';next.components.splice(index+1,0,copy);return next;}
export function definitionFromTemplate(template,flow,title=template.title){
 const prefix=String(template.id||'form').replace(/[^a-z0-9-]/gi,'');
 return {version:1,title,sourceTemplate:template.id,components:[
  {id:`${prefix}-context`,type:'note',title:flow?.contextTitle||'Planning notes',size:'wide'},
  {id:`${prefix}-actions`,type:'checklist',title:flow?.tableTitle||'Actions',size:'wide',items:(flow?.columns||template.columns||['Action']).map((label,i)=>({id:`${prefix}-item-${i}`,label}))},
  {id:`${prefix}-deadline`,type:'deadline',title:'Target date',size:'wide'},
  {id:`${prefix}-review`,type:'rating',title:'Progress',size:'wide',ratingStyle:'percentage'}
 ]};
}

function relativeFormDays(value,today){
 const date=readFormDate(value);
 if(!date.ok||!Number.isFinite(today.getTime()))return null;
 const localToday=new Date(0);
 localToday.setUTCFullYear(today.getFullYear(),today.getMonth(),today.getDate());
 return date.value-localToday.getTime()/86400000;
}

const notebookReminderLead={'due':0,'1-day':1,'7-days':7,'30-days':30};
export function formNotebookReminders(records,entry,today=new Date()){
 const reminders=[];
 for(const record of records){
  if(record.archived||record.template?.id!=='custom')continue;
  const fields=parseDefinition(entry(`form:${record.key}:custom-definition`)||undefined)?.components||[];
  for(const field of fields){
   if(!linkableDates.includes(field.type)||(field.type==='milestone'&&entry(entryKey(record.key,field,'done'))==='yes'))continue;
   const lead=entry(entryKey(record.key,field,'notebook-reminder'));
   if(!Object.hasOwn(notebookReminderLead,lead))continue;
   const date=entry(entryKey(record.key,field)),days=relativeFormDays(date,today);
   if(days===null||days>notebookReminderLead[lead])continue;
   reminders.push({form:record.key,formTitle:String(record.title||'Custom form'),fieldTitle:String(field.title||'Date field'),date,days});
  }
 }
 return reminders.sort((a,b)=>a.days-b.days||a.formTitle.localeCompare(b.formTitle,'en-GB')||a.fieldTitle.localeCompare(b.fieldTitle,'en-GB'));
}

export function renderFormNotebookReminders({records,entry,esc,today=new Date()}){
 const reminders=formNotebookReminders(records,entry,today);
 if(!reminders.length)return '';
 const formatDate=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'});
 const rows=list=>list.map(reminder=>`<li><button type="button" data-planner-open="${esc(reminder.form)}"><span><strong>${esc(reminder.fieldTitle)}</strong><small>${esc(reminder.formTitle)}</small></span><span><time datetime="${esc(reminder.date)}">${formatDate.format(new Date(reminder.date))}</time><small>${esc(deadlineStatus(reminder.date,today))}</small></span></button></li>`).join('');
 return `<section class="planner-notebook-reminders" aria-label="Notebook reminders"><h2>Notebook reminders</h2><p class="planner-guide">Shown here while Ringbound is open. No push notifications.</p><ul>${rows(reminders.slice(0,6))}</ul>${reminders.length>6?`<details><summary>${reminders.length-6} more reminders</summary><ul>${rows(reminders.slice(6))}</ul></details>`:''}</section>`;
}

export function deadlineStatus(value,today=new Date()){
 const days=relativeFormDays(value,today);
 return days===null?'':days===0?'Due today':days>0?`${days} day${days===1?'':'s'} remaining`:`${Math.abs(days)} day${days===-1?'':'s'} overdue`;
}

export function formDateTrackerStatus(type,value,complete=false,today=new Date()){
 if(type==='milestone'){
  if(complete)return 'Completed';
  return deadlineStatus(value,today)||(value?'Enter a valid target date':'Choose a target date');
 }
 const days=relativeFormDays(value,today);
 if(days===null)return value?'Enter a valid start date':'Choose a start date';
 if(days===0)return 'Starts today';
 return days>0?`Starts in ${days} day${days===1?'':'s'}`:`${-days} day${days===-1?'':'s'} elapsed`;
}

function renderDateTracker(form,c,entry,esc){
 const key=entryKey(form,c),doneKey=entryKey(form,c,'done'),date=entry(key),milestone=c.type==='milestone';
 const complete=milestone&&entry(doneKey)==='yes',status=formDateTrackerStatus(c.type,date,complete);
 return `<div class="custom-deadline custom-date-tracker" data-form-date-tracker="${c.type}">
  <label><span>${milestone?'Target date':'Start date'}</span><input type="date" data-entry="${key}" aria-label="${esc(c.title)} ${milestone?'target':'start'} date" value="${esc(date)}"></label>
  ${milestone?`<label class="custom-input-check"><input type="checkbox" data-custom-answer="${doneKey}" ${complete?'checked':''}><span>Mark complete</span></label>`:''}
  <output class="deadline-badge ${status.endsWith(' overdue')?'overdue':''}">${esc(status)}</output>
 </div>`;
}

function control(key,c,esc){return `<div class="custom-component-actions"><button type="button" data-custom-move="${c.id}" data-direction="-1" aria-label="Move ${esc(c.title)} up">↑</button><button type="button" data-custom-move="${c.id}" data-direction="1" aria-label="Move ${esc(c.title)} down">↓</button><button type="button" data-custom-duplicate="${c.id}" aria-label="Copy ${esc(c.title)}" title="Copy component"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></svg><span>Copy</span></button>${structureTypes.includes(c.type)?'':`<select class="custom-component-width" data-custom-width="${c.id}" aria-label="Size of ${esc(c.title)}">${[['wide','Full'],['compact','Half'],['tall','Tall']].map(([value,label])=>`<option value="${value}" ${(c.size||'wide')===value?'selected':''}>${label}</option>`).join('')}</select>`}<button type="button" class="danger" data-custom-remove="${c.id}" aria-label="Remove ${esc(c.title)}">×</button><span class="custom-drag-handle" aria-hidden="true" data-custom-drag="${c.id}" title="Drag to move this component">⋮⋮</span></div>`;}
export function formExistingRecords(kind,{events=[],tasks=[],lists=[]}={}){
 if(!['calendar-event','task'].includes(kind))return [];
 const source=kind==='calendar-event'?events:tasks;
 const seen=new Set();
 return source.filter(record=>{
  if(!record||typeof record.id!=='string'||!record.id||seen.has(record.id)||typeof record.title!=='string'||!record.title.trim()||record.deleted||record.archived)return false;
  if(kind==='task'&&(!isLocalFormTask(record,lists)||record.taskConflict||record.taskSyncUncertain||record.taskSyncError))return false;
  seen.add(record.id);return true;
 }).map(record=>({id:record.id,title:record.title.trim(),date:readFormDate(record.date).ok?record.date:'',done:record.done===true})).sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title,'en-GB'));
}
export const isFormRelationshipKey=key=>/^form:[^:]+:custom:[^:]+:(?:calendar-event|task|task-action|status-action|budget-row|form-reference|notebook-note|notebook-media|notebook-reminder|table:recurrence)$/.test(key);
export function resolveFormNoteLink(notes,id){
 if(typeof id!=='string'||!id||id.length>200)return null;
 const note=(notes||[]).find(item=>item?.id===id&&!item.deleted&&!item.archived);
 if(!note)return null;
 return {id:note.id,title:String(note.title||note.sharedTitle||'').trim()||'Untitled page',kind:note.parentIdeaId?'Idea page':note.idea?'Idea':'Note'};
}
const notebookImageTypes=new Set(['image/jpeg','image/png','image/webp','image/gif','image/avif']);
const notebookAttachmentTypes=new Set(['application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','audio']);
const mediaAssetId=value=>typeof value==='string'&&value.length>0&&value.length<=200;
export function readFormMediaAssets(raw){
 if(typeof raw!=='string'||!raw)return [];
 let records;try{records=JSON.parse(raw);}catch{return [];}
 if(!Array.isArray(records))return [];
 return records.flatMap(asset=>{
  if(!asset||!mediaAssetId(asset.id)||typeof asset.data!=='string'||asset.data.length>6*1024*1024)return [];
  const image=notebookImageTypes.has(asset.type);
  if(!image&&!notebookAttachmentTypes.has(asset.type))return [];
  const prefix=image?`data:${asset.type};base64,`:'data:';
  if(!asset.data.startsWith(prefix))return [];
  if(image&&!/^[A-Za-z0-9+/]+={0,2}$/.test(asset.data.slice(prefix.length)))return [];
  return [{id:asset.id,name:String(asset.name||'').trim()||(image?'Notebook image':'Attachment'),image,data:image?asset.data:''}];
 });
}
export function resolveFormMediaLink(notes,read,raw){
 if(typeof raw!=='string'||raw.length>1000)return null;
 let ref;try{ref=JSON.parse(raw);}catch{return null;}
 if(!mediaAssetId(ref?.page)||!mediaAssetId(ref?.asset))return null;
 const page=resolveFormNoteLink(notes,ref.page);
 const asset=page&&readFormMediaAssets(read(page.id)).find(item=>item.id===ref.asset);
 return asset?{page,asset}:null;
}
function isLocalFormTask(task,lists){
 if(!task||task.deleted||task.archived||task.google||task.googleTask||task.taskSyncUncertain||task.taskConflict)return false;
 const list=task.listId||'local';
 if(list==='local')return true;
 if(typeof list!=='string'||list.startsWith('gt:'))return false;
 return (lists||[]).some(item=>item.id===list&&!item.googleList&&!item.unavailable);
}
export function localTaskForFormAction(tasks,lists,id){
 if(typeof id!=='string'||!id)return null;
 const task=tasks.find(item=>item.id===id);
 return isLocalFormTask(task,lists)?task:null;
}
function entryKey(form,c,field='value'){return `form:${form}:custom:${c.id}:${field}`;}
export const isFormReferenceSource=field=>['number','currency','percentage','calculation'].includes(field?.type);
export function resolveNumericFormReference(raw,{destination,recordFor,definitionFor,answerFor,entryFor,resolveBudgetLink}){
 const active=new Set(),results=new Map(),records=new Map(),definitions=new Map();
 let evaluations=0;
 const lookup=(cache,key,read)=>{
  if(!cache.has(key))cache.set(key,read(key));
  return cache.get(key);
 };
 const failure=(code,message)=>({ok:false,code,message});
 const resolve=(from,raw)=>{
  let ref;
  try{ref=JSON.parse(raw);}catch{return null;}
  if(!ref||typeof ref.form!=='string'||typeof ref.field!=='string'||ref.form===from||
    ref.form.length>100||ref.field.length>100||!ref.form||!ref.field||safeId(ref.form)!==ref.form||safeId(ref.field)!==ref.field)return null;
  const record=lookup(records,ref.form,recordFor);
  if(!record||record.template.id!=='custom'||record.archived||record.deleted)return null;
  const def=lookup(definitions,record.key,definitionFor),field=def?.components.find(candidate=>candidate.id===ref.field);
  if(!isFormReferenceSource(field))return null;
  return {
   form:record.key,field:field.id,formTitle:String(record.title||'Custom form'),fieldTitle:String(field.title||'Untitled field'),
   sourceType:field.type,unit:field.type==='currency'&&['GBP','EUR','USD'].includes(field.unit)?field.unit:field.type==='currency'?'GBP':'',
   get value(){
    const key=entryKey(record.key,field);
    if(results.has(key))return results.get(key);
    if(active.has(key))return failure('cycle','These calculations refer to each other across forms.');
    if(active.size>=16||++evaluations>200)return failure('depth','This chain of linked calculations is too long.');
    if(field.type!=='calculation'){
     const value=readFormNumber(answerFor(record.key,field.id));results.set(key,value);return value;
    }
    active.add(key);
    try{
     const read=entryFor||(()=>undefined),fields=formFormulaFields(record.key,def.components,read,resolve,resolveBudgetLink);
     const result=calculateFormResults(fields,id=>answerFor(record.key,id),{only:field.id}).get(field.id);
     if(result.code!=='depth')results.set(key,result);
     return result;
    }finally{active.delete(key);}
   }
  };
 };
 return resolve(destination,raw);
}
function linkedNumberLabel(raw,reference){
 if(!raw)return 'Choose a number to link.';
 if(!reference)return 'The linked number is unavailable.';
 const value=reference.value;
 if(!value.ok)return value.code==='empty'?'Enter a value in the original form.':value.message;
 if(reference.sourceType==='currency')return new Intl.NumberFormat('en-GB',{style:'currency',currency:reference.unit}).format(value.value);
 return displayFormCalculation(value)+(reference.sourceType==='percentage'?'%':'');
}
const budgetAmountFormat=new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'});
export function linkedBudgetAmount(row,mode='planned'){
 if(!row)return {ok:false,code:'reference',message:'Link an available budget entry.'};
 const minor=mode==='actual'?row.actual:row.planned;
 if(minor==null)return {ok:false,code:'empty',message:mode==='actual'?'No actual amount entered.':'No planned amount entered.'};
 return Number.isSafeInteger(minor)?{ok:true,value:minor/100}:{ok:false,code:'invalid',message:'This budget amount is unavailable.'};
}
function formFormulaFields(form,components,entry,resolve,resolveBudget){

 const fields=components.map(field=>{
  if(field.type==='reference-budget'){
   const link=entry(entryKey(form,field,'budget-row'));
   return {...field,sourceType:'currency',unit:'GBP',read:()=>linkedBudgetAmount(resolveBudget?.(link),field.budgetAmount)};
  }
  if(field.type!=='reference-number')return field;
  const reference=resolve?.(form,entry(entryKey(form,field,'form-reference')));
  return {...field,sourceType:reference?.sourceType,unit:reference?.unit,read:()=>reference?.value||
   {ok:false,code:'reference',message:'Link an available number from another form.'}};
 });
 return [...fields,...tableFormulaFields(form,components,entry)];
}
const linkableDates=['date','deadline','milestone'];
export function formCalendarDraftTimes(date,time){
 const day=readFormDate(date);
 if(!day.ok||typeof time!=='string'||!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time))return null;
 const [hour,minute]=time.split(':').map(Number);
 const end=new Date((day.value*1440+hour*60+minute+15)*60000).toISOString();
 const endDate=end.slice(0,10);
 if(!readFormDate(endDate).ok)return null;
 return {time,endDate,endTime:end.slice(11,16)};
}
export function linkedLocalDateChange(event,target){
 if(!event||event.google||event.deleted||event.archived||event.mealPlannerId||event.source||event.repeat&&event.repeat!=='none')return null;
 const start=readFormDate(event.date),end=readFormDate(event.endDate||event.lastDate||event.date),next=readFormDate(target);
 if(!start.ok||!end.ok||!next.ok||start.value===next.value||end.value<start.value)return null;
 const overnightEnd=!!event.time&&event.endTime==='00:00';
 if(overnightEnd&&end.value===start.value)return null;
 const shiftedEnd=next.value+end.value-start.value;
 const iso=day=>new Date(day*86400000).toISOString().slice(0,10);
 const endDate=iso(shiftedEnd),lastDate=iso(shiftedEnd-Number(overnightEnd));
 return readFormDate(endDate).ok&&readFormDate(lastDate).ok?{date:target,endDate,lastDate}:null;
}
export function linkedLocalTaskDateChange(task,lists,target){
 if(!isLocalFormTask(task,lists)||task.done||task.taskSyncError||task.repeat&&task.repeat!=='none'||task.recurrence&&task.recurrence!=='none')return null;
 if(!readFormDate(target).ok||task.date===target||(task.date&&!readFormDate(task.date).ok))return null;
 return {date:target};
}
function resolveFormCalendarTime(component,fields,read){
 const source=fields.find(field=>field.type==='time'&&field.id===component.calendarTimeSource);
 return source?read(source):'';
}

const structureTypes=['heading','subheading','divider','spacer'];
const spacerSizes={small:'Small',medium:'Medium',large:'Large'};
export const formSpacerSize=value=>Object.hasOwn(spacerSizes,value)?value:'';
const papers={plain:'Plain',ruled:'Ruled',grid:'Grid'};
const accents={sage:'Sage',slate:'Slate blue',plum:'Plum',ochre:'Ochre'};
const styleToken=(value,choices)=>typeof value==='string'&&Object.hasOwn(choices,value)?value:'';
export function formPageStyle(style){
 const paper=styleToken(style?.paper,papers),accent=formAccent(style?.accent);
 return {...(paper?{paper}:{}),...(accent?{accent}:{})};
}
export const formAccent=value=>styleToken(value,accents);
const styleOptions=(choices,selected,placeholder)=>[ ['',placeholder],...Object.entries(choices)].map(([value,label])=>`<option value="${value}" ${selected===value?'selected':''}>${label}</option>`).join('');
const accentAttribute=(name,value)=>value?` data-${name}="${value}"`:'';
const styleEditor=style=>`<details class="custom-page-style"><summary>Page style</summary><div><label>Paper<select aria-label="Paper" data-custom-page-style="paper">${styleOptions(papers,style.paper||'','Notebook default')}</select></label><label>Page accent<select aria-label="Page accent" data-custom-page-style="accent">${styleOptions(accents,style.accent||'','Notebook default')}</select></label></div></details>`;

export function formWebsiteUrl(value){
 if(typeof value!=='string')return null;
 const candidate=value.trim();
 if(candidate.length>2048||!/^https?:\/\/[^/\\?#]/i.test(candidate)||/[\s\u0000-\u001f\u007f\\]/.test(candidate))return null;
 try{
  const url=new URL(candidate);
  return ['http:','https:'].includes(url.protocol)&&url.hostname&&!url.username&&!url.password?url:null;
 }catch{return null;}
}
const websiteHint=(value,url)=>url?'Opens in a new tab.':value.trim()?'Enter a full address starting with https:// or http://.':'No website added yet.';
function renderWebsiteLink(c,key,read,esc,polished){
 const raw=String(read(key)||''),url=formWebsiteUrl(raw);
 return `<div class="custom-website"><a class="secondary custom-website-open" data-form-website-link="${c.id}" ${url?`href="${esc(url.href)}"`:'hidden'} target="_blank" rel="noopener noreferrer">${url?`Visit ${esc(url.hostname)}`:''}</a>
 <p class="custom-website-hint" data-form-website-hint="${c.id}">${websiteHint(raw,url)}</p>
 ${polished?'':`<label>Website address<input type="url" inputmode="url" data-entry="${key}" data-preserve-case data-form-website-address maxlength="2048" aria-label="Website address for ${esc(c.title||'this link')}" placeholder="https://example.com" autocapitalize="off" spellcheck="false" value="${esc(raw)}"></label>`}</div>`;
}
function renderInformationBox(c,key,read,esc,polished){
 const raw=String(read(key)||'');
 return polished?`<p class="custom-information-text" data-form-information="${c.id}">${esc(raw||'No information added yet.')}</p>`
  :`<label class="custom-information-editor">Information text<textarea rows="4" maxlength="2000" data-preserve-case data-sentence-typing autocapitalize="sentences" data-entry="${key}" aria-label="Information text for ${esc(c.title||'this box')}" placeholder="Add instructions or a short note for this page.">${esc(raw)}</textarea></label>`;
}

export {goalTrackerProgress};
const goalTrackerNumber=new Intl.NumberFormat('en-GB',{maximumSignificantDigits:12});
const goalTrackerLabel=result=>result.message||(result.complete?'Goal reached · 100%':`${result.percent}% · ${goalTrackerNumber.format(result.remaining)} remaining`);
const goalForecastDay=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'});
const goalMinorUnits=value=>{
 const raw=String(value??'').trim();
 if(!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw))return null;
 const [whole,part='']=raw.split('.'),result=Number(whole)*100+Number(part.padEnd(2,'0'));
 return Number.isSafeInteger(result)?result:null;
};
export function goalCompletionEstimate(current,target,contribution,firstDate){
 const start=goalMinorUnits(current==null||current===''?'0':current),goal=goalMinorUnits(target),monthly=goalMinorUnits(contribution);
 const failure=message=>({message});
 if(!contribution&&!firstDate)return failure('Enter a monthly contribution and its first date to see an estimate.');
 if(start===null||goal===null||goal<=0)return failure('Enter a valid current amount and target, using up to two decimal places.');
 if(start>=goal)return failure('Goal already reached.');
 if(!monthly)return failure('Enter a monthly contribution greater than zero, using up to two decimal places.');
 const date=readFormDate(firstDate);
 if(!date.ok)return failure('Choose a valid first contribution date.');
 const count=Math.ceil((goal-start)/monthly);
 if(count>600)return failure('The estimate is beyond 50 years at this contribution.');
 const estimated=new Date(date.value*86400000),originalDay=estimated.getUTCDate();
 estimated.setUTCDate(1);estimated.setUTCMonth(estimated.getUTCMonth()+count-1);
 const endOfMonth=new Date(estimated);endOfMonth.setUTCMonth(endOfMonth.getUTCMonth()+1,0);
 estimated.setUTCDate(Math.min(originalDay,endOfMonth.getUTCDate()));
 const iso=estimated.toISOString().slice(0,10);
 if(!readFormDate(iso).ok)return failure('This estimate falls outside the supported calendar range.');
 return {count,date:iso,message:`Estimated ${goalForecastDay.format(estimated)} · ${count} contribution${count===1?'':'s'}`};
}
function renderGoalTracker(form,c,read,esc){
 const current=entryKey(form,c,'goal-current'),target=entryKey(form,c,'goal-target'),contribution=entryKey(form,c,'goal-contribution'),firstDate=entryKey(form,c,'goal-first-date');
 const validInput=value=>readFormNumber(value).ok?String(value).trim():'';
 const title=esc(c.title||'Goal tracker'),result=goalTrackerProgress(read(current),read(target));
 const forecast=goalCompletionEstimate(read(current),read(target),read(contribution),read(firstDate));
 return `<div class="custom-goal-tracker" data-form-goal-tracker="${c.id}"><div class="custom-goal-amounts">
  <label>Current amount<input type="number" min="0" step="any" inputmode="decimal" data-preserve-case data-form-goal-amount="current" data-entry="${current}" aria-label="Current amount for ${title}" value="${esc(validInput(read(current)))}" placeholder="0"></label>
  <label>Target amount<input type="number" min="0" step="any" inputmode="decimal" data-preserve-case data-form-goal-amount="target" data-entry="${target}" aria-label="Target amount for ${title}" value="${esc(validInput(read(target)))}" placeholder="Set a target"></label>
 </div><progress aria-label="${title} progress" max="100" value="${result.percent??0}" ${result.message?'hidden':''}></progress><output data-form-goal-status>${esc(goalTrackerLabel(result))}</output>
 <details class="custom-input-suggestion custom-goal-forecast" ${read(contribution)||read(firstDate)?'open':''}><summary>Estimate completion date</summary><div class="custom-goal-amounts">
  <label>Monthly contribution<input type="number" min="0" step="0.01" inputmode="decimal" data-preserve-case data-form-goal-forecast="contribution" data-entry="${contribution}" aria-label="Monthly contribution for ${title}" value="${esc(validInput(read(contribution)))}"></label>
  <label>First contribution date<input type="date" data-preserve-case data-form-goal-forecast="date" data-entry="${firstDate}" aria-label="First contribution date for ${title}" value="${readFormDate(read(firstDate)).ok?esc(read(firstDate)):''}"></label></div>
  <output data-form-goal-estimate>${esc(forecast.message)}</output><p class="planner-guide">Assumes the same amount each month, with no interest. This does not schedule payments.</p>
 </details></div>`;
}

function readStatusAction(raw){
 try{const action=JSON.parse(raw);return {target:safeId(action.target),choice:safeId(action.choice),enabled:action.enabled===true};}
 catch{return {target:'',choice:'',enabled:false};}
}
function statusActionDestination(action,fields){
 const field=fields.find(c=>c.id===action.target&&c.type==='status'),choice=field?.items?.find(c=>c.id===action.choice);
 return choice?{field,choice}:null;
}
const statusTriggerField=field=>['checkbox','goal-tracker'].includes(field?.type);
function competingStatusAction(form,trigger,action,fields,entry){
 return fields.some(other=>{
  if(!statusTriggerField(other)||other.id===trigger.id)return false;
  const candidate=readStatusAction(entry(entryKey(form,other,'status-action')));
  return candidate.enabled&&candidate.target===action.target&&statusActionDestination(candidate,fields)!==null;
 });
}
function plannedStatusChange(form,trigger,fields,entry){
 const action=readStatusAction(entry(entryKey(form,trigger,'status-action')));
 if(!action.enabled||competingStatusAction(form,trigger,action,fields,entry))return null;
 const destination=statusActionDestination(action,fields);
 return destination?{key:entryKey(form,destination.field),value:destination.choice.id,label:destination.choice.label}:null;
}
export function checkboxStatusChange(form,checkbox,fields,entry){
 return checkbox?.type==='checkbox'?plannedStatusChange(form,checkbox,fields,entry):null;
}
export function goalStatusChange(form,goal,fields,entry,before){
 if(goal?.type!=='goal-tracker'||!before)return null;
 const target=entry(entryKey(form,goal,'goal-target'));
 if(before.target!==target)return null;
 const previous=goalTrackerProgress(before.current,target),updated=goalTrackerProgress(entry(entryKey(form,goal,'goal-current')),target);
 if(previous.complete!==false||updated.complete!==true)return null;
 return plannedStatusChange(form,goal,fields,entry);
}
const inputCurrency=field=>['GBP','EUR','USD'].includes(field?.unit)?field.unit:'GBP';
export function currencyFormSuggestions(field,fields){
 if(field?.type!=='currency')return [];
 const unit=inputCurrency(field),formulas=fields.filter(c=>c.type==='calculation').map(c=>c.formula||{});
 const suggestions=[
  {id:'annual',label:'Monthly amount → annual equivalent',title:'Annual equivalent',formula:{op:'annual',left:field.id}},
  {id:'monthly',label:'Annual amount → monthly equivalent',title:'Monthly equivalent',formula:{op:'monthly',left:field.id}}
 ].filter(({formula})=>!formulas.some(item=>item.op===formula.op&&item.left===field.id));
 const matching=fields.filter(c=>c.type==='currency'&&inputCurrency(c)===unit).map(c=>c.id);
 if(matching.length>1&&matching.length<=SUMMARY_FIELD_LIMIT&&!formulas.some(formula=>{
  if(formula.op!=='sum')return false;
  const sources=formulaSources(formula.sources);
  return sources.length===matching.length&&matching.every(id=>sources.includes(id));
 })){
  suggestions.push({id:'sum',label:`Add total of ${matching.length} ${unit} amounts`,title:'Total of money amounts',formula:{op:'sum',sources:matching}});
 }
 return suggestions;
}
function renderStatusAction(form,trigger,fields,entry,esc,polished){
 const action=readStatusAction(entry(entryKey(form,trigger,'status-action'))),statuses=fields.filter(c=>c.type==='status');
 if(!statuses.length&&!action.target)return '';
 const field=statuses.find(c=>c.id===action.target),destination=statusActionDestination(action,fields),goal=trigger.type==='goal-tracker';
 const when=goal?'When progress reaches the target':'When checked';
 const conflict=!!destination&&competingStatusAction(form,trigger,action,fields,entry);
 const summary=action.enabled?(destination&&!conflict?`${when}, set ${field.title} to ${destination.choice.label}.`:conflict?'Paused: another rule also controls this status.':'Paused: the selected status or option is no longer available.'):'Status rule is off.';
 if(polished)return action.enabled?`<p class="planner-guide">${esc(summary)}</p>`:'';
 return `<details class="custom-input-suggestion custom-status-action"><summary>${when}: change a status</summary>
  <div class="custom-rule-controls">
   <label>Status field<select aria-label="Status field to change" data-custom-status-config="${trigger.id}" data-status-part="target"><option value="">Choose a status field</option>${statuses.map(c=>`<option value="${c.id}" ${c.id===action.target?'selected':''}>${esc(c.title)}</option>`).join('')}</select></label>
   <label>Set to<select aria-label="Status to set" data-custom-status-config="${trigger.id}" data-status-part="choice" ${!field?'disabled':''}><option value="">Choose a status</option>${(field?.items||[]).map(c=>`<option value="${c.id}" ${c.id===action.choice?'selected':''}>${esc(c.label)}</option>`).join('')}</select></label>
  </div>
  <p>${esc(!action.enabled&&conflict?'Another rule already controls this status.':summary)} ${goal?'Runs only when you finish editing the current amount in Use mode. Lowering the amount will not reverse it.':'Unchecking will not reverse the change.'}</p>
  <button type="button" data-custom-status-toggle="${trigger.id}" ${!action.enabled&&(!destination||conflict)?'disabled':''}>${action.enabled?'Turn off status rule':'Enable status rule'}</button>
 </details>`;
}

// Apply only to newly entered prose. Never rewrite an existing saved sentence.
export function sentenceInsertion(before,inserted){
 if(!inserted)return inserted;
 const start=/(?:^|\n)[ \t\u00a0]*$/u.test(before);
 const afterSentence=/[.!?][”’"')\]]*[ \t\u00a0]+$/u.test(before)&&!/(?:\b(?:Mr|Mrs|Ms|Dr|Prof|St|vs|etc)|\b[a-z])\.[ \t\u00a0]+$/iu.test(before);
 const text=start?inserted.replace(/^[ \t\u00a0]+/u,''):inserted;
 if(!start&&!afterSentence)return text;
 if(/^(?:https?:\/\/|www\.|[^\s]+@[^\s]+\.|[\p{L}\d]+[-_/][\p{L}\d]+)(?:\S*)$/iu.test(text))return text;
 return text.replace(/^([ \t\u00a0“‘"'([{]*)(\p{L})/u,(_,prefix,letter)=>prefix+letter.toLocaleUpperCase('en-GB'));
}
function beforeProseSelection(editor){
 if(typeof editor.selectionStart==='number')return editor.value.slice(0,editor.selectionStart);
 const selection=editor.ownerDocument.getSelection();
 if(!selection?.rangeCount)return null;
 const chosen=selection.getRangeAt(0);
 if(!editor.contains(chosen.startContainer)||!editor.contains(chosen.endContainer))return null;
 const parent=chosen.startContainer.nodeType===1?chosen.startContainer:chosen.startContainer.parentElement;
 const block=parent.closest('p,div,li');
 const line=block&&editor.contains(block)?block:editor;
 const preceding=editor.ownerDocument.createRange();
 preceding.selectNodeContents(line);preceding.setEnd(chosen.startContainer,chosen.startOffset);
 const fragment=preceding.cloneContents();
 const walker=editor.ownerDocument.createTreeWalker(fragment,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
 let text='',node;
 while((node=walker.nextNode())){
  if(node.nodeType===3)text+=node.nodeValue;
  else if(node.localName==='br')text+='\n';
 }
 return text.split('\n').at(-1);
}
function mountSentenceTyping(editor){
 editor.addEventListener('beforeinput',event=>{
  if(event.inputType!=='insertText'||event.isComposing||!event.cancelable||typeof event.data!=='string')return;
  const before=beforeProseSelection(editor);
  if(before===null)return;
  const text=sentenceInsertion(before,event.data);
  if(text===event.data)return;
  if(!text){event.preventDefault();return;}
  // Browser-native insertion preserves the caret, rich text and undo history.
  if(editor.ownerDocument.execCommand('insertText',false,text))event.preventDefault();
 });
}
const formattedNoteLimit=12000;
const richNotePrefix='unbound-rich-note:v1:';
const richNoteTags=new Set(['p','div','br','strong','em','ul','ol','li']);
const emptyNote='<p class="planner-guide">No note written yet.</p>';
function richNoteNodes(nodes,esc,depth=0){
 if(!Array.isArray(nodes)||depth>64)return '';
 return nodes.map(node=>{
  if(typeof node==='string')return esc(node);
  if(!Array.isArray(node)||!richNoteTags.has(node[0]))return '';
  const [tag,children]=node;
  return tag==='br'?'<br>':`<${tag}>${richNoteNodes(children,esc,depth+1)}</${tag}>`;
 }).join('');
}
function richNoteFromEditor(editor){
 const collect=(parent,depth=0)=>Array.from(parent.childNodes).flatMap(node=>{
  if(depth>64)return [node.textContent||''];
  if(node.nodeType===3)return [node.nodeValue||''];
  if(node.nodeType!==1)return [];
  const name=node.localName,tag=name==='b'?'strong':name==='i'?'em':name;
  const children=collect(node,depth+1);
  return richNoteTags.has(tag)?[[tag,children]]:children;
 });
 if(!editor.textContent.trim())return '';
 if(editor.textContent.length>formattedNoteLimit)return null;
 const text=richNotePrefix+JSON.stringify(collect(editor));
 return text.length<=100000?text:null;
}
function richNoteContents(raw,esc){
 const html=renderFormattedNoteText(raw,esc);
 return html===emptyNote?'':html;
}
const noteCommands={bold:'bold',italic:'italic',bullets:'insertUnorderedList',numbers:'insertOrderedList'};
const formatActions={bold:'Bold',italic:'Italic',bullets:'Bulleted list',numbers:'Numbered list'};
export function renderFormattedNoteText(raw,esc){
 raw=String(raw||'');
 if(raw.startsWith(richNotePrefix)&&raw.length<=100000){
  try{return richNoteNodes(JSON.parse(raw.slice(richNotePrefix.length)),esc)||emptyNote;}catch{}
 }
 const text=raw.slice(0,formattedNoteLimit).replace(/\r\n?/g,'\n');
 if(!text.trim())return emptyNote;
 const inline=line=>{
  let output='',position=0;
  for(const match of line.matchAll(/\*\*([^*\n]+)\*\*|(?<!\*)\*([^*\n]+)\*(?!\*)/g)){
   output+=esc(line.slice(position,match.index));
   output+=match[1]===undefined?`<em>${esc(match[2])}</em>`:`<strong>${esc(match[1])}</strong>`;
   position=match.index+match[0].length;
  }
  return output+esc(line.slice(position));
 };
 let result='',group='',lines=[];
 const flush=()=>{
  if(!lines.length)return;
  result+=group==='p'?`<p>${lines.join('<br>')}</p>`:`<${group}>${lines.map(line=>`<li>${line}</li>`).join('')}</${group}>`;
  lines=[];
 };
 for(const line of text.split('\n')){
  if(!line.trim()){flush();group='';continue;}
  const bullet=/^\s*[-*]\s+(\S.*)$/.exec(line),numbered=/^\s*\d+\.\s+(\S.*)$/.exec(line);
  const next=bullet?'ul':numbered?'ol':'p';
  if(group!==next){flush();group=next;}
  lines.push(inline(bullet?.[1]||numbered?.[1]||line));
 }
 flush();return result;
}
const noteEditorIcons={
 bold:'M7 4h6a4 4 0 0 1 0 8H7zm0 8h7a4 4 0 0 1 0 8H7z',
 italic:'M10 4h9M5 20h9m1-16L9 20',
 bullets:'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
 numbers:'m3 5 2-1v5m-2 0h4m-4 4c1-2 5-1 3 1l-3 3h4M10 7h11m-11 8h11',
 edit:'m4 16-1 5 5-1 12-12-4-4L4 16zm10-10 4 4',
 done:'m5 12 4 4L19 6'
};
const noteEditorIcon=icon=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${noteEditorIcons[icon]}"/></svg>`;
function renderFormattedNote(form,c,entry,esc,polished){
 const key=entryKey(form,c),raw=entry(key),id=`form-note-${esc(c.id)}`;
 return `<div class="custom-formatted-note" data-formatted-note="${esc(c.id)}">
  <div class="custom-note-toolbar">
   <div class="custom-note-format-tools" role="group" aria-label="Note formatting" ${polished?'hidden':''}>${Object.entries(formatActions).map(([action,label])=>`<button type="button" aria-label="${label}" title="${label}" data-custom-note-format="${esc(c.id)}" data-format-action="${action}">${noteEditorIcon(action)}</button>`).join('')}</div>
   <button type="button" class="custom-note-toggle" data-custom-note-editor="${esc(c.id)}" aria-controls="${id}" aria-label="${polished?'Edit note':'Done editing'}" aria-expanded="${!polished}"><span data-note-open>${noteEditorIcon('edit')} Edit note</span><span data-note-close>${noteEditorIcon('done')} Done</span></button>
  </div>
  <div id="${id}" data-formatted-note-editor ${polished?'hidden':''}>
   <div class="custom-rich-editor" contenteditable="true" role="textbox" aria-multiline="true" data-formatted-note-input data-note-key="${esc(key)}" data-sentence-typing autocapitalize="sentences" aria-label="${esc(c.title)} text" aria-placeholder="Write here. Select text to format it.">${richNoteContents(raw,esc)}</div>
  </div>
  <div class="custom-note-preview-group"><div class="custom-note-preview" data-formatted-note-preview>${renderFormattedNoteText(raw,esc)}</div></div>
 </div>`;
}
function titleInput(c,esc){return `<input class="custom-component-title" data-custom-title="${c.id}" value="${esc(c.title)}" aria-label="Component heading" maxlength="100">`;}

export function renderComponent({form,component:c,entry,esc,polished=false,fields=[],result,rowUndo=false,resolveBudgetLink,canCompleteLinkedTask,resolveFormReference,resolveNoteLink,resolveMediaLink,calendarDateReview,taskDateReview}){
 const structural=structureTypes.includes(c.type),accent=formAccent(c.accent),space=formSpacerSize(c.spacing)||'medium';
 const style=accentAttribute('component-accent',accent);
 if(polished&&c.type==='heading')return `<section class="custom-structure-heading size-wide" data-custom-component="${c.id}"${style}><h2>${esc(c.title)}</h2></section>`;
 if(polished&&c.type==='subheading')return `<h3 class="custom-structure-subheading size-wide" data-custom-component="${c.id}"${style}>${esc(c.title)}</h3>`;
 if(polished&&c.type==='spacer')return `<div class="custom-structure-spacer size-wide" data-custom-component="${c.id}" data-spacer-size="${space}" aria-hidden="true"></div>`;
 if(polished&&c.type==='divider')return `<hr class="custom-structure-divider size-wide" data-custom-component="${c.id}"${style}>`;
 const key=entryKey(form,c),head=`<header>${polished?`<h2>${esc(c.title)}</h2>`:c.type==='spacer'?'<strong>Space</strong>':titleInput(c,esc)}${polished?'':control(form,c,esc)}</header>`;
 let body=c.type==='divider'?'<hr class="custom-structure-divider">':renderSimpleInput({c,key,entry,esc,polished,deadlineStatus})||'';
 if(c.type==='website-link')body=renderWebsiteLink(c,key,entry,esc,polished);
 if(c.type==='info-box')body=renderInformationBox(c,key,entry,esc,polished);
 if(c.type==='spacer')body=`<label class="custom-formula-field">Space size<select aria-label="Space size" data-custom-spacer-size="${c.id}">${Object.entries(spacerSizes).map(([size,label])=>`<option value="${size}" ${space===size?'selected':''}>${label}</option>`).join('')}</select></label><div class="custom-structure-spacer spacer-preview" data-spacer-size="${space}" aria-hidden="true"></div>`;
 if(['milestone','days-since'].includes(c.type))body=renderDateTracker(form,c,entry,esc);
 if(c.type==='habit-tracker')body=renderHabitTracker(form,c,entry,esc);
 if(c.type==='goal-tracker')body=renderGoalTracker(form,c,entry,esc);
 if(c.type==='notebook-media'){
  const raw=entry(entryKey(form,c,'notebook-media')),link=resolveMediaLink?.(raw);
  body=`<figure class="custom-linked-media" data-form-media="${c.id}"><img ${link?.asset.image?`src="${esc(link.asset.data)}"`:'hidden'} alt="${esc(link?.asset.name||'')}" loading="lazy" decoding="async"><figcaption>${link?`${esc(link.asset.name)} · ${esc(link.page.title)}`:raw?'This attachment is unavailable.':'Choose or attach a file stored in Notes &amp; Ideas.'}</figcaption></figure>
   <div class="custom-form-link-actions"><button type="button" data-custom-media-link="${c.id}" data-note-link-action="open" ${link?'':'hidden'}>Open source attachment</button>
   ${polished?'':`<button type="button" data-custom-media-link="${c.id}" data-note-link-action="choose">${raw?'Change attachment':'Choose an attachment'}</button><button type="button" data-custom-media-link="${c.id}" data-note-link-action="attach">Attach a new file</button>${raw?`<button type="button" class="text-action" data-custom-media-link="${c.id}" data-note-link-action="remove">Unlink attachment</button>`:''}`}</div>`;
 }
 if(c.type==='note-link'){
  const raw=entry(entryKey(form,c,'notebook-note')),link=resolveNoteLink?.(raw);
  body=`<p class="planner-guide" data-form-note-caption="${c.id}">${link?`${esc(link.kind)} · ${esc(link.title)}`:raw?'This notebook page is unavailable.':'Choose a page from Notes &amp; Ideas.'}</p>
   <div class="custom-form-link-actions"><button type="button" data-custom-note-link="${c.id}" data-note-link-action="open" ${link?'':'hidden'}>Open original page</button>
   ${polished?'':`<button type="button" data-custom-note-link="${c.id}" data-note-link-action="choose">${raw?'Change page':'Choose a notebook page'}</button>${raw?`<button type="button" class="text-action" data-custom-note-link="${c.id}" data-note-link-action="remove">Unlink page</button>`:''}`}</div>`;
 }
 if(c.type==='progress'){
  const sources=fields.filter(canTrackProgress),answer=formAnswer(form,fields,entry),value=progressFor(c,fields,answer);
  body=`${polished?'':`<label class="custom-formula-field">Track completion of<select aria-label="Progress source" data-custom-progress-source="${c.id}"><option value="">Choose a checklist or checkbox</option>${sources.map(source=>`<option value="${source.id}" ${c.progressSource===source.id?'selected':''}>${esc(source.title||'Untitled field')}</option>`).join('')}</select></label>`}<div class="custom-linked-progress" data-custom-linked-progress="${c.id}"><progress max="100" value="${value??0}" aria-label="${esc(c.title)}"></progress><output>${value==null?'Choose a source':`${value}%`}</output></div>`;
 }
 if(c.type==='table')body=renderTable({form,c,entry,esc,polished,rowUndo});
 if(isNumericField(c)&&!['calculation','reference-number','reference-budget'].includes(c.type)){
  const unit=c.type==='currency'?(c.unit==='USD'?'$':c.unit==='EUR'?'€':'£'):c.type==='percentage'?'%':'';
  const units=[['GBP','GBP (£)'],['EUR','EUR (€)'],['USD','USD ($)']];
  body=`<div class="custom-numeric"><label><span class="sr-only">${esc(c.title)}${unit?` (${unit})`:''}</span><input type="number" step="any" inputmode="decimal" value="${esc(entry(key))}" data-entry="${key}" data-custom-number>${unit?`<span aria-hidden="true">${unit}</span>`:''}</label>${!polished&&c.type==='currency'?`<label class="custom-formula-field">Currency<select aria-label="Currency unit" data-custom-unit="${c.id}">${units.map(([code,label])=>`<option value="${code}" ${(c.unit||'GBP')===code?'selected':''}>${label}</option>`).join('')}</select></label>`:''}</div>`;
 }
 if(!polished&&c.type==='currency'){
  const rate=fields.find(field=>field.type==='percentage');
  const hasPreset=fields.some(field=>field.type==='calculation'&&field.formula?.op==='percentOf'&&field.formula.right===c.id);
  const shortcuts=currencyFormSuggestions(c,fields).map(({id,label})=>`<button type="button" data-custom-money-hint="${esc(c.id)}" data-money-suggestion="${id}">${esc(label)}</button>`).join('');
  body+=`<details class="custom-input-suggestion custom-money-suggestions"><summary>Suggestions</summary><div class="custom-form-link-actions">${shortcuts}${!hasPreset&&rate?`<button type="button" data-custom-percent-hint="${c.id}">Calculate ${esc(rate.title||'a percentage')} of this amount</button>`:''}</div>${!shortcuts&&(!rate||hasPreset)?'<p>The available calculations have already been added.</p>':''}</details>`;
 }
 if(c.type==='currency'){
  const link=entry(entryKey(form,c,'budget-row')),budget=link&&resolveBudgetLink?.(link);
  if(link||!polished){
   const money=minor=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(minor/100);
   body+=`<details class="custom-budget-link custom-form-links" ${link?'open':''}><summary>Budget Planner link</summary>
    ${budget?`<p><strong>${esc(budget.name)}</strong> · ${esc(budget.month)}<br>Planned <strong>${money(budget.planned)}</strong>${budget.actual===null?'':` · Actual <strong>${money(budget.actual)}</strong>`}${budget.dueDate?`<br>Due ${esc(budget.dueDate)}`:''}</p>`:link?'<p role="status">This budget entry is unavailable.</p>':'<p>Show an existing budget entry here. Edit its figures in Budget Planner; this field stays separate.</p>'}
    <div class="custom-form-link-actions">${budget?`<button type="button" data-custom-budget="${c.id}" data-budget-link-action="open">Open Budget Planner</button>`:''}${budget?.canReviewPlanned&&inputCurrency(c)==='GBP'?`<button type="button" data-custom-budget="${c.id}" data-budget-link-action="review-planned">Review planned amount</button>`:''}${!polished?`<button type="button" data-custom-budget="${c.id}" data-budget-link-action="choose">${link?'Change budget link':'Link a budget entry'}</button>`:''}${link?`<button type="button" class="text-action" data-custom-budget="${c.id}" data-budget-link-action="remove">Unlink budget entry</button>`:''}</div></details>`;
  }
 }
 if(c.type==='reference-budget'){
  const raw=entry(entryKey(form,c,'budget-row')),row=resolveBudgetLink?.(raw),result=linkedBudgetAmount(row,c.budgetAmount);
  const label=result.ok?budgetAmountFormat.format(result.value):result.message;
  body=`<output class="custom-formula-result" data-form-budget-value="${c.id}" aria-label="${esc(c.title)} result">${esc(label)}</output>
   <p class="planner-guide" data-form-budget-caption>${row?esc(`${c.budgetAmount==='actual'?'Actual':'Planned'} · ${row.name} · ${row.month}`):''}</p>
   ${polished?'':`<label class="custom-formula-field">Amount to read<select aria-label="Budget amount to read" data-custom-budget-amount="${c.id}"><option value="planned">Planned</option><option value="actual" ${c.budgetAmount==='actual'?'selected':''}>Actual</option></select></label>`}
   <div class="custom-form-link-actions"><button type="button" data-custom-budget="${c.id}" data-budget-link-action="open" ${row?'':'hidden'}>Open Budget Planner</button>
   ${polished?'':`<button type="button" data-custom-budget="${c.id}" data-budget-link-action="choose">${raw?'Change budget link':'Link a budget entry'}</button>${raw?`<button type="button" class="text-action" data-custom-budget="${c.id}" data-budget-link-action="remove">Unlink budget entry</button>`:''}`}</div>`;
 }
 if(c.type==='reference-number'){
  const raw=entry(entryKey(form,c,'form-reference')),reference=resolveFormReference?.(form,raw);
  body=`<output class="custom-formula-result" data-form-reference-value="${c.id}" aria-label="${esc(c.title)} result">${esc(linkedNumberLabel(raw,reference))}</output>
   <p class="planner-guide" data-form-reference-caption="${c.id}">${reference?`Read from ${esc(reference.formTitle)} · ${esc(reference.fieldTitle)}.`:''}</p>
   <div class="custom-form-link-actions"><button type="button" data-custom-form-reference="${c.id}" data-reference-action="open" ${reference?'':'hidden'}>Open original form</button>
   ${!polished?`<button type="button" data-custom-form-reference="${c.id}" data-reference-action="choose">${raw?'Change source':'Choose number field'}</button>${raw?`<button type="button" class="text-action" data-custom-form-reference="${c.id}" data-reference-action="remove">Unlink number</button>`:''}`:''}</div>`;
 }
 if(c.type==='calculation'){
  const formula=c.formula||{},op=formula.op||'add',parts=formulaParts(op),assumptions=forecastAssumptions(op);
  const labels=op==='ifGreater'?{left:'Compare this field',right:'Against this field',third:'Show if greater',fourth:'Show otherwise'}:op==='monthsToSave'?{left:'Already saved',right:'Savings target',third:'Monthly contribution'}:op==='monthsToRepay'?{left:'Outstanding debt',right:'Monthly repayment',third:'Annual interest rate (optional)'}:op==='daysBetween'?{left:'Start date',right:'End date'}:parts.length===1?{left:'Source field'}:{left:'First field',right:'Second field'};
  const operand=part=>{
   const selected=formula[part],sources=fields.filter(field=>field.id!==c.id&&acceptsFormulaOperand(field,op,part)),label=labels[part];
   return `<label class="custom-formula-field">${label}<select aria-label="${label}" data-custom-formula="${c.id}" data-formula-part="${part}"><option value="">${op==='monthsToRepay'&&part==='third'?'No interest (0%)':'Choose a field'}</option>${selected&&!sources.some(field=>field.id===selected)?`<option value="${esc(selected)}" selected disabled>Unavailable field</option>`:''}${sources.map((field,index)=>`<option value="${esc(field.id)}" ${field.id===selected?'selected':''}>${esc(`${index+1}. ${field.title||'Untitled field'}`)}</option>`).join('')}</select></label>`;
  };
  const picked=formulaSources(formula.sources),available=fields.filter(field=>field.id!==c.id&&isNumericField(field));
  const selectedFields=isSummaryFormula(op)?`<fieldset class="custom-formula-summary"><legend>Fields to include</legend>
   <p class="planner-guide">Blank numbers are skipped. Choose up to ${SUMMARY_FIELD_LIMIT} fields.</p>
   <div class="custom-summary-picks">${available.map(field=>`<label><input type="checkbox" data-custom-summary-source="${c.id}" data-source-id="${esc(field.id)}" ${picked.includes(field.id)?'checked':picked.length>=SUMMARY_FIELD_LIMIT?'disabled':''}> <span>${esc(field.title||'Number field')}</span></label>`).join('')}${picked.filter(id=>!available.some(field=>field.id===id)).map((id,index)=>`<label><input type="checkbox" data-custom-summary-source="${c.id}" data-source-id="${esc(id)}" checked> <span>Unavailable field ${index+1}</span></label>`).join('')}</div>
   ${available.length?'':'<p>No number fields are available yet.</p>'}</fieldset>`:'';
  body=`${polished?'':`<div class="custom-formula-design">${parts.length?operand(parts[0]):''}<label class="custom-formula-field">Operation<select aria-label="Operation" data-custom-formula="${c.id}" data-formula-part="op">${Object.entries(FORMULA_OPERATIONS).map(([id,label])=>`<option value="${id}" ${op===id?'selected':''}>${label}</option>`).join('')}</select></label>${parts.slice(1).map(operand).join('')}${selectedFields}</div>${op==='ifGreater'?'<p class="planner-guide">If the first field is greater than the comparison field, show the first result. Otherwise, show the second result.</p>':''}`}<output class="custom-formula-result" data-custom-result="${c.id}" data-result-state="${result?.ok?'ready':'notice'}" aria-label="${esc(c.title)} result">${esc(displayFormCalculation(result))}</output>${assumptions?`<p class="planner-guide">${esc(assumptions)}</p>`:''}`;
 }
 if(c.type==='formatted-note')body=renderFormattedNote(form,c,entry,esc,polished);
 if(c.type==='note')body=`<textarea class="ruled custom-note" data-sentence-typing data-preserve-case autocapitalize="sentences" data-entry="${key}" aria-label="${esc(c.title)}" placeholder="Write, dictate or use iPad Scribble…">${esc(entry(key))}</textarea>`;
 if(c.type==='checklist'){
  const items=c.items||[],period=checklistPeriod(form,c,entry),isChecked=item=>entry(checklistMarkKey(form,c,item.id,period))==='yes',done=items.filter(isChecked).length;
  const cadence=period?c.cadence:'';
  const setting=polished?'':`<details class="custom-input-suggestion" ${cadence?'open':''}><summary>Repeat checklist</summary><label class="custom-formula-field">Start a fresh checklist<select aria-label="Checklist repeat" data-custom-checklist-cadence="${c.id}"><option value="">Never (keep ticks)</option>${Object.entries(checklistCadences).map(([key,label])=>`<option value="${key}" ${cadence===key?'selected':''}>${label}</option>`).join('')}</select></label><p>Each period has its own ticks. Turning repeat off brings back your original checklist.</p></details>`;
  body=`${setting}<div data-checklist-status="${c.id}" data-checklist-period="${period}">${period?`<small class="checklist-current-period" data-checklist-period-label>${esc(checklistPeriodLabel(period))}</small>`:''}<div class="custom-progress"><progress value="${done}" max="${Math.max(1,items.length)}" aria-label="Checklist progress"></progress><span>${done}/${items.length}</span></div>
   <div class="custom-checklist">${items.map(item=>`<div class="custom-check-row"><button type="button" class="habit-check ${isChecked(item)?'checked':''}" data-custom-check="${c.id}" data-period="${period}" data-item="${item.id}" aria-label="${esc(item.label||'Checklist item')}" aria-pressed="${isChecked(item)}">${isChecked(item)?'✓':''}</button>
   ${polished?`<span class="custom-check-label">${esc(item.label)}</span>`:`<input data-custom-item-label="${c.id}" data-item="${item.id}" value="${esc(item.label)}" aria-label="Checklist item"><button type="button" data-custom-item-move="${c.id}" data-item="${item.id}" data-direction="-1" aria-label="Move item up">↑</button><button type="button" data-custom-item-move="${c.id}" data-item="${item.id}" data-direction="1" aria-label="Move item down">↓</button><button type="button" data-custom-item-remove="${c.id}" data-item="${item.id}" aria-label="Remove item">×</button>`}</div>`).join('')}</div>${polished?'':`<button type="button" class="text-action" data-custom-item-add="${c.id}">+ Add item</button>`}</div>`;
 }
 if(c.type==='drawing')body=`<div class="custom-ink-toolbar" role="toolbar" aria-label="Drawing tools">${[['pen','Ink pen'],['pencil','Pencil'],['eraser','Eraser']].map(([tool,label])=>`<button type="button" data-custom-ink-tool="${tool}" data-component="${c.id}" aria-label="${label}" title="${label}" aria-pressed="${tool==='pen'}">${drawingIcon(tool)}</button>`).join('')}<label class="custom-ink-colour" title="Ink colour"><span class="sr-only">Ink colour</span><input type="color" data-custom-ink-colour="${c.id}" value="#313a41" aria-label="Ink colour"></label><details class="custom-size-picker"><summary aria-label="Pen and eraser thickness" title="Thickness">${drawingIcon('size')}<output>3</output></summary><label>Thickness <output data-size-value>3</output><input type="range" min="1" max="40" step="1" value="3" data-custom-ink-size="${c.id}" aria-label="Pen and eraser size"></label></details>${[['undo','Undo'],['redo','Redo'],['clear','Clear drawing']].map(([tool,label])=>`<button type="button" data-custom-ink-${tool}="${c.id}" aria-label="${label}" title="${label}">${drawingIcon(tool)}</button>`).join('')}</div><canvas class="custom-drawing-canvas" data-custom-canvas="${c.id}" aria-label="${esc(c.title)} drawing area"></canvas>`;
 if(c.type==='voice'){
  const audio=entry(entryKey(form,c,'audio')),name=entry(entryKey(form,c,'name'))||c.title,duration=entry(entryKey(form,c,'duration'))||'0:00';
  body=`<div class="custom-voice"><input data-entry="${entryKey(form,c,'name')}" value="${esc(name)}" aria-label="Voice memo name"><span data-voice-duration="${c.id}">${esc(duration)}</span><button type="button" data-custom-record="${c.id}">${recordContent(audio?'Record again':'Record')}</button>${audio?`<audio controls src="${esc(audio)}"></audio><button type="button" data-custom-audio-delete="${c.id}" class="text-action danger">Delete recording</button>`:''}</div>`;
 }
 if(c.type==='rating'){
  const value=entry(key)||'0',style=c.ratingStyle||'stars';
  body=`${polished?'':`<label class="custom-rating-style">Rating style<select data-custom-rating-select="${c.id}" aria-label="Rating style"><option value="stars" ${style==='stars'?'selected':''}>Stars</option><option value="percentage" ${style==='percentage'?'selected':''}>Percentage</option><option value="levels" ${style==='levels'?'selected':''}>Low / Med / High</option></select></label>`}${style==='stars'?`<div class="custom-stars">${[1,2,3,4,5].map(n=>`<button type="button" data-custom-rating="${c.id}" data-value="${n}" aria-pressed="${Number(value)===n}">${Number(value)>=n?'★':'☆'}</button>`).join('')}</div>`:style==='percentage'?`<label class="custom-slider"><input type="range" min="0" max="100" value="${Number(value)||0}" data-entry="${key}"><output>${Number(value)||0}%</output></label>`:`<div class="custom-levels">${['Low','Medium','High'].map(label=>`<button type="button" data-custom-rating="${c.id}" data-value="${label}" aria-pressed="${value===label}">${label}</button>`).join('')}</div>`}`;
 }
 if(c.type==='stopwatch'){
  const elapsed=Number(entry(entryKey(form,c,'elapsed')))||0,running=entry(entryKey(form,c,'running'))==='yes';
  body=`<div class="custom-stopwatch"><output data-stopwatch="${c.id}" data-elapsed="${elapsed}" data-running="${running}" data-started="${esc(entry(entryKey(form,c,'started')))}">${formatTime(elapsed)}</output><button type="button" data-custom-stopwatch="${c.id}" data-command="${running?'pause':'start'}">${running?'Pause':elapsed?'Resume':'Start'}</button><button type="button" data-custom-stopwatch="${c.id}" data-command="reset">Reset</button></div>`;
 }
 const linkedCalendar=entry(entryKey(form,c,'calendar-event')),linkedTask=entry(entryKey(form,c,'task'));
 const chosenDate=entry(key),hasDate=readFormDate(chosenDate).ok;
 const calendarButton=`<button type="button" data-custom-calendar="${c.id}" ${linkedCalendar||hasDate?'':'disabled'}>${linkedCalendar?'Open linked event':'Add to calendar'}</button>`;
 const dateReview=linkedCalendar&&hasDate&&linkableDates.includes(c.type)&&calendarDateReview?.(linkedCalendar,chosenDate)?`<button type="button" data-custom-calendar="${esc(c.id)}" data-calendar-preset="review-date">Review date change</button>`:'';
 const calendarPresets=linkedCalendar||c.type==='checkbox'?'':[
  ['reminder','Set a reminder'],['yearly','Repeat annually']
 ].map(([preset,label])=>`<button type="button" data-custom-calendar="${c.id}" data-calendar-preset="${preset}" ${hasDate?'':'disabled'}>${label}</button>`).join('');
 const taskAction=entry(entryKey(form,c,'task-action')),eligibleTask=c.type==='checkbox'&&linkedTask&&canCompleteLinkedTask?.(linkedTask);
 const taskActionOn=!!taskAction&&taskAction===linkedTask;
 const taskRule=c.type!=='checkbox'||!linkedTask||(!eligibleTask&&!taskActionOn)?'':`
   <div class="custom-input-suggestion custom-task-rule">
    <p><strong>When checked:</strong> ${taskActionOn?(eligibleTask?'Complete the linked To-Do task.':'Paused because the linked task is no longer available in this notebook.'):'Do not change the linked task.'}</p>
    ${!polished?`<button type="button" data-custom-task-action="${c.id}">${taskActionOn?'Turn off linked task completion':'Enable linked task completion'}</button><p>Unchecking the box will not reopen a task. This rule only works with a Ringbound task in this notebook.</p>`:''}
   </div>`;
 const proposedTaskDate=linkedTask&&hasDate&&linkableDates.includes(c.type)&&taskDateReview?.(linkedTask,chosenDate)?`<button type="button" data-custom-task="${esc(c.id)}" data-task-preset="review-date">Review task due date</button>`:'';
 const taskButton=`<button type="button" data-custom-task="${c.id}">${linkedTask?'Open linked task':'Create a task'}</button>`;
 const pickExisting=(kind,label)=>`<button type="button" data-custom-existing-record="${c.id}" data-record-kind="${kind}">${label}</button>`;
 const unlink=(kind,label)=>`<button type="button" class="text-action" data-custom-unlink="${c.id}" data-link-kind="${kind}">Unlink ${label}</button>`;
 if(c.type==='deadline'){
  const status=deadlineStatus(chosenDate);
  body=`<div class="custom-deadline"><input type="date" data-entry="${key}" value="${esc(chosenDate)}" aria-label="${esc(c.title)} date"><output class="deadline-badge ${status.includes('overdue')?'overdue':''}" data-custom-countdown="${esc(key)}">${esc(status||'Choose a date')}</output>${calendarButton}</div>`;
 }
 const timeFields=!polished&&!linkedCalendar&&linkableDates.includes(c.type)?fields.filter(field=>field.type==='time'):[];
 const timeSetting=!polished&&!linkedCalendar&&linkableDates.includes(c.type)&&(timeFields.length||c.calendarTimeSource)?`
  <label class="custom-formula-field">Start time for new events<select data-custom-calendar-time-source="${esc(c.id)}" aria-label="Start time for new events">
   <option value="">No time field</option>${c.calendarTimeSource&&!timeFields.some(field=>field.id===c.calendarTimeSource)?`<option value="${esc(c.calendarTimeSource)}" disabled selected>Time field unavailable</option>`:''}${timeFields.map(field=>`<option value="${esc(field.id)}" ${field.id===c.calendarTimeSource?'selected':''}>${esc(field.title||'Time')}</option>`).join('')}
  </select></label><p>Uses the current answer as the start time for new drafts only. You can review and change the time before saving.</p>`:'';
 if(linkableDates.includes(c.type)||c.type==='checkbox'){
  body+=`<details class="custom-form-links"><summary>${c.type==='checkbox'?'To-Do link':'Calendar and To-Do'}</summary>
   <p>Link an existing record or save a new one. ${c.type==='checkbox'?'Completing a checkbox does not change its linked task unless you turn on the rule.':'Later edits here do not change the linked record.'}</p>
   <div class="custom-form-link-actions">${linkableDates.includes(c.type)&&c.type!=='deadline'?calendarButton:''}${calendarPresets}${dateReview}${taskButton}${proposedTaskDate}${linkableDates.includes(c.type)&&!linkedCalendar?pickExisting('calendar-event','Link an existing event'):''}${!linkedTask?pickExisting('task','Link an existing task'):''}${linkedCalendar&&c.type!=='checkbox'?unlink('calendar-event','event'):''}${linkedTask?unlink('task','task'):''}</div>${timeSetting}${taskRule}</details>`;
 }
 if(linkableDates.includes(c.type)){
  const reminder=entry(entryKey(form,c,'notebook-reminder'));
  body+=`<details class="custom-notebook-reminder"><summary>Notebook reminder${Object.hasOwn(notebookReminderLead,reminder)?' · On':''}</summary><label>Show in Planning Tools<select data-custom-notebook-reminder="${esc(c.id)}" aria-label="Notebook reminder for ${esc(c.title)}">${[['','Off'],['due','On the due date'],['1-day','1 day before'],['7-days','7 days before'],['30-days','30 days before']].map(([value,label])=>`<option value="${value}" ${(reminder||'')===value?'selected':''}>${label}</option>`).join('')}</select></label><p>Stays visible after the date until you turn it off${c.type==='milestone'?' or mark the milestone complete':''}. This does not send notifications.</p></details>`;
 }
 if(statusTriggerField(c))body+=renderStatusAction(form,c,fields,entry,esc,polished);
 if(c.type==='location'){
  const address=entry(key),description=entry(entryKey(form,c,'description')),maps=`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
  body=`<div class="custom-location"><input data-entry="${key}" value="${esc(address)}" placeholder="Address" aria-label="Address"><input data-entry="${entryKey(form,c,'description')}" value="${esc(description)}" placeholder="Location description (optional)" aria-label="Location description"><a class="secondary" data-custom-map="${c.id}" href="${maps}" target="_blank" rel="noopener" ${address?'':'hidden'}>Open directions in Google Maps</a></div>`;
 }
 if(!polished&&canTrackProgress(c)&&!fields.some(field=>field.type==='progress'&&field.progressSource===c.id)){
  body+=`<details class="custom-input-suggestion"><summary>Suggestions</summary><button type="button" data-custom-progress-hint="${c.id}">Add linked progress bar</button></details>`;
 }
 const conditional=polished?'':ruleEditor({component:c,fields:fields.filter(field=>Object.hasOwn(COMPONENTS,field.type)),esc});
 const layout=formSectionLayout(c.sectionLayout);
 const sectionControl=polished||c.type!=='heading'?'':`<div class="custom-section-controls"><label>Section layout<select aria-label="Section layout for ${esc(c.title||'this section')}" data-custom-section-layout="${c.id}">${styleOptions(sectionLayouts,layout,'Heading only')}</select></label>${layout?`<small>Groups the components below, up to the next heading.${layout==='two'?' Set fields to Half to place them side by side.':''}</small><div class="custom-section-move"><button type="button" data-custom-section-move="${c.id}" data-direction="-1" aria-label="Move section ${esc(c.title)} up">↑ Section</button><button type="button" data-custom-section-move="${c.id}" data-direction="1" aria-label="Move section ${esc(c.title)} down">↓ Section</button></div>`:''}</div>`;
 const appearance=polished||c.type==='spacer'?'':`<label class="custom-field-accent">Accent<select aria-label="Accent for ${esc(c.title||'this component')}" data-custom-component-style="${c.id}">${styleOptions(accents,accent,'Page default')}</select></label>`;
 const settings=appearance||conditional?`<details class="custom-component-style custom-field-settings"><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6"/></svg><span>Field settings</span>${c.rule?.action?'<small>Rule</small>':''}</summary><div class="custom-field-settings-inner">${appearance}${conditional}</div></details>`:'';
 return `<section class="custom-component ${c.type==='info-box'?'custom-information-box':''} ${structural?'custom-structure-edit':''} size-${esc(structural?'wide':c.size||'wide')}" data-custom-component="${c.id}" data-custom-drop="${c.id}"${polished&&groupByComponent.has(c.type)?` data-builder-group="${groupByComponent.get(c.type)}"`:""}${style}>${head}${c.type==='heading'?'':`<div class="custom-component-body">${body}</div>`}${sectionControl}${settings}</section>`;

}

const studioPaths={
 page:'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7',
 new:'M5 3h10l4 4v14H5zM14 3v5h5M8 14h8m-4-4v8',
 form:'M5 3h10l4 4v14H5zM14 3v5h5m-11 7 2.5 2.5 5-5',
 template:'M9 3h11v13H9zM5 7H4v14h13v-1M12 7h5m-5 4h5',
};
const studioIcon=key=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${studioPaths[key]}"/></svg>`;
function formSaveActions(saved){
 return `<div class="custom-save-actions" role="group" aria-label="Save options"><button type="button" class="custom-save-action save-form" data-template-save-sheet aria-label="Save form"><span class="custom-save-glyph">${studioIcon('form')}</span><span><strong>Save form</strong><small>${saved?'Saved in Build Your Own':'Keep this form and its answers'}</small></span></button><button type="button" class="custom-save-action save-template" data-template-save aria-label="Save as Template"><span class="custom-save-glyph">${studioIcon('template')}</span><span><strong>Save as Template</strong><small>Reuse the layout without answers</small></span></button></div>`;
}
export function renderBuilder({record,definition,entry,esc,undoAvailable=false,editingTemplate='',tableUndo='',resolveBudgetLink,canCompleteLinkedTask,resolveFormReference,resolveNoteLink,resolveMediaLink,calendarDateReview,taskDateReview}){
 if(!definition)return `<div class="custom-builder"><div class="planner-toolbar"><button class="notebook-back" data-custom-library>Back to forms</button></div><div class="custom-empty" role="status"><strong>${esc(record.title)}</strong><span>${unreadableFormMessage}</span></div></div>`;
 const pageStyle=formPageStyle(definition.pageStyle);
 const sources=formFormulaFields(record.key,definition.components,entry,resolveFormReference,resolveBudgetLink);
 const results=calculateFormResults(sources,id=>entry(`form:${record.key}:custom:${id}:value`));
 const polished=definition.presentation==='form'&&entry(`form:${record.key}:layout-edit`)!=='yes';
 const modeBar=`<div class="custom-mode-bar"><div class="custom-mode-switch" role="group" aria-label="Form mode"><button type="button" data-custom-layout="design" aria-pressed="${!polished}">Design</button><button type="button" data-custom-layout="use" aria-pressed="${polished}">Use</button></div><p>${polished?'Fill in your form. Switch to Design to change its layout.':'Add and arrange components to make this page your own.'}</p></div>`;
 const renderField=c=>renderComponent({form:record.key,component:c,entry,esc,polished,fields:sources,result:results.get(c.id),rowUndo:tableUndo===c.id,resolveBudgetLink,canCompleteLinkedTask,resolveFormReference,resolveNoteLink,resolveMediaLink,calendarDateReview,taskDateReview});
 const pageContent=groupFormSections(definition.components).map(group=>{
  const layout=formSectionLayout(group.heading?.sectionLayout),parts=group.fields.map(renderField).join('');
  return layout?`<section class="custom-layout-section" data-form-section="${group.heading.id}" data-section-layout="${layout}" aria-label="${esc(group.heading.title||'Form section')}">${parts}</section>`:parts;
 }).join('');
 const positions=definition.components.length?`<label class="custom-place-label">Insert at <select data-custom-position><option value="">End of page</option>${definition.components.map((c,i)=>`<option value="${c.id}">${i+1}. Before ${esc(c.title||'Untitled')}</option>`).join('')}</select></label>`:'';
 const library=COMPONENT_GROUPS.map(group=>`<section class="custom-picker-group" data-builder-group="${group.key}" aria-label="${group.label}"><header class="custom-picker-group-heading"><span>${pickerGroupIcon(group.key)}</span><div><h3>${group.label}</h3><p>${group.description}</p></div></header><div>${group.types.map(type=>{const item=COMPONENTS[type];return `<div class="custom-picker-item"><button type="button" data-custom-add="${type}"><span aria-hidden="true">${item.icon}</span><strong>${item.label}</strong><small>${componentHelp[type]}</small></button><span class="custom-picker-grip" aria-hidden="true" data-custom-drag-add="${type}" title="Drag ${item.label} onto the page">⋮⋮</span></div>`;}).join('')}</div></section>`).join('');
 return compactFormToolbar(`<div class="custom-builder ${polished?'polished-form':''}"><div class="planner-toolbar"><button type="button" class="notebook-back" data-custom-library>Back to Build Your Own</button>${editingTemplate?`<button class="secondary form-secondary-action" data-template-update="${esc(editingTemplate)}">Update Template</button>`:''}<button class="secondary form-secondary-action" data-custom-form-duplicate="${record.key}">Duplicate form</button>${undoAvailable?'<button class="secondary" data-custom-undo>Undo removal</button>':''}<button type="button" class="form-delete" data-planner-delete="${record.key}" aria-label="Delete form" title="Delete form"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg><span class="form-delete-label">Delete</span></button></div>${formSaveActions(entry(`form:${record.key}:saved-sheet`)==='yes')}${modeBar}${polished?'':`<div class="custom-form-name"><label>Form name<input data-entry="form:${record.key}:title" value="${esc(record.title)}" maxlength="120"></label></div>${styleEditor(pageStyle)}<details class="custom-component-library" open><summary>Component library</summary><p class="custom-picker-instructions">Tap a component to add it, or drag its grip onto the page.</p>${positions}<div class="custom-picker-groups">${library}</div></details>`}<div class="custom-page" data-custom-page${accentAttribute('page-paper',pageStyle.paper)}${accentAttribute('page-accent',pageStyle.accent)}>${!polished&&definition.components.length>1?'<p class="custom-move-hint">Drag a grip or use the arrow buttons to arrange your page.</p>':''}${polished?`<div class="form-letterhead"><span class="form-wordmark"><svg viewBox="0 0 128 128" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="M40 14h54a13 13 0 0 1 13 13v58a13 13 0 0 1-13 13H40a13 13 0 0 1-13-13V27a13 13 0 0 1 13-13ZM41 34a6.4 6.4 0 1 0 0 12.8A6.4 6.4 0 0 0 41 34Zm0 28a6.4 6.4 0 1 0 0 12.8A6.4 6.4 0 0 0 41 62Z"/><path d="M25 35h16a5.4 5.4 0 0 1 0 10.8H25a5.4 5.4 0 0 1 0-10.8Zm0 28h16a5.4 5.4 0 0 1 0 10.8H25a5.4 5.4 0 0 1 0-10.8Z" fill="none" stroke="currentColor" stroke-width="5.5"/><path d="M45 100h21v18l-10.5-8-10.5 8Z" fill="currentColor"/></svg> Ringbound</span><h1>${esc(record.title)}</h1><span>Your space to plan</span></div>`:''}${pageContent||`<div class="custom-empty" ${polished?'':'data-custom-drop'}><strong>${polished?'This page is empty.':'Start with one component'}</strong><span>${polished?'Switch to Design to build your form.':'Choose something from the library above to add it to your page.'}</span></div>`}${polished&&pageContent?formSeal:''}</div></div>`);
}

// Keep the full records available for navigation/recovery. Only the user-facing
// saved lists hide sheets proven to contain no work beyond opening metadata.
const previewMetadata=new Set(['type','title','rows','edited','accessed','created','pinned','archived','deleted','custom-definition','layout-edit','saved-sheet']);
export function formHasSavedWork({record,fields={},definition,hasInk=false,hasExternalData=false}){
 if(record.pinned||record.tabbed||record.archived||fields['saved-sheet']==='yes'||hasInk||hasExternalData)return true;
 const type=record.template.id,title=String(record.title||'').trim();
 if(Number(fields.rows)>4)return true;
 if(type==='custom'){
  if(definition===null)return true;
  if(definition?.components?.length||Object.keys(formPageStyle(definition?.pageStyle)).length)return true;
  if(title&&!['My planning page','Custom planning page','Custom form'].includes(title))return true;
 }else if(title&&title!==record.template.title)return true;
 return Object.entries(fields).some(([name,value])=>{
  if(previewMetadata.has(name)||value===null||value===undefined)return false;
  return typeof value==='string'?value.trim()!=='':true;
 });
}
export function renderSavedFormCard({record,esc,kind='planner-card',subtitle='',icon='',search=false,selectable=false}){
 const saved=record.explicitlySaved===true,tab=record.tabbed===true||record.pinned===true;
 const match=search?` data-saved-match="${esc((record.title+' '+record.template.title).toLowerCase())}"`:'';
 const select=selectable?`<label class="planner-record-select" hidden><input type="checkbox" data-planner-bulk-select="${esc(record.key)}" aria-label="Select ${esc(record.title)}">Select</label>`:'';
 const restore=record.archived?`<button type="button" class="text-action" data-planner-restore="${esc(record.key)}" aria-label="Restore ${esc(record.title)}">Restore</button>`:'';
 return `<article class="planner-record-card ${saved?'planner-record-explicit':''}" data-planner-record="${esc(record.key)}"${match}><button type="button" class="${kind}" data-planner-open="${esc(record.key)}">${icon}<strong>${esc(record.title)}</strong><span>${esc(subtitle||record.template.title)}</span></button><div class="planner-record-footer">${select}${saved?'<span class="planner-record-badge">Saved</span>':''}${tab?`<span class="planner-record-badge on-tab">${record.tabHidden?'Hidden tab':'On a tab'}</span>`:''}${record.archived?'':pinTabButton({attrs:`data-planner-pin="${esc(record.key)}"`,pinned:tab&&!record.tabHidden,hidden:record.tabHidden,label:esc(record.title)})}${restore}<button type="button" class="text-action danger" data-planner-delete="${esc(record.key)}" aria-label="Delete ${esc(record.title)}">Delete</button></div></article>`;
}
export function renderFormBatch({records,archived=false,cards}){
 if(!records.length)return cards;
 return `<div data-planner-batch="${archived?'archived':'active'}"><div class="planner-toolbar planner-batch-toolbar"><button type="button" class="secondary" data-planner-batch-mode aria-pressed="false">Select forms</button><button type="button" class="secondary" data-planner-batch-all hidden>Select all shown</button><button type="button" class="secondary ${archived?'danger':''}" data-planner-batch-apply="${archived?'delete':'archive'}" hidden disabled>${archived?'Delete selected':'Archive selected'}</button>${archived?'<button type="button" class="secondary danger" data-planner-batch-apply="delete-all">Delete all archived</button>':''}<span data-planner-batch-count aria-live="polite" hidden></span></div>${cards}</div>`;
}
export function renderCustomLibrary({records,esc}){
 const active=records.filter(r=>!r.archived),archived=records.filter(r=>r.archived);
 const card=record=>renderSavedFormCard({record,esc,subtitle:record.explicitlySaved?'Saved form':'Custom form',icon:`<span class="custom-studio-card-icon">${studioIcon(record.explicitlySaved?'form':'page')}</span>`,selectable:true});
 const cards=group=>`<div class="planner-cards custom-studio-grid">${group.map(card).join('')}</div>`;
 return `<div class="custom-library custom-studio"><div class="planner-toolbar"><button type="button" class="notebook-back" data-planner-root>Back to Planning Tools</button></div><header class="custom-studio-heading"><div class="custom-studio-heading-icon">${studioIcon('page')}</div><div><p class="custom-studio-kicker">RINGBOUND · FORM BUILDER</p><h1>Build Your Own</h1><p>Start with a blank page. Add the fields you need, then use the form right here in your notebook.</p></div><button type="button" class="custom-studio-new" data-custom-new>${studioIcon('new')}<span>New custom form</span></button></header><section class="custom-studio-forms" aria-labelledby="custom-studio-forms-title"><div class="custom-studio-list-heading"><h2 id="custom-studio-forms-title">Your forms</h2>${active.length?`<span>${active.length} ${active.length===1?'form':'forms'}</span>`:''}</div><p class="planner-guide">Forms you edit appear here. Use <strong>Save form</strong> to mark one you want to keep using.</p>${active.length?renderFormBatch({records:active,cards:cards(active)}):`<div class="custom-studio-empty">${studioIcon('page')}<strong>No forms yet</strong><span>Make a blank form, then add your first field.</span></div>`}</section>${archived.length?`<details class="planner-extra" data-planner-archive-list><summary>Archived forms (${archived.length})</summary>${renderFormBatch({records:archived,archived:true,cards:cards(archived)})}</details>`:''}</div>`;
}

export function formatTime(ms){const total=Math.max(0,Math.floor(Number(ms||0)/1000)),hours=Math.floor(total/3600),minutes=Math.floor(total%3600/60),seconds=total%60;return hours?`${hours}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`:`${minutes}:${String(seconds).padStart(2,'0')}`;}

export function createPlanningBuilder(options){
 const {entries,ink,save,render,toast,id,esc,schedule,linkTask}=options;let removed=null,removedRow=null,stopReorder=null,timers=[],voiceTimer=null;
 const rowSearches=new Map(),rowStatusFilters=new Map();let rowSearchNotebook;
 const definitionKey=form=>`form:${form}:custom-definition`;
 const get=form=>parseDefinition(entries()[definitionKey(form)],entries()[`form:${form}:title`]);
 const requireDefinition=form=>{const value=get(form);if(!value)throw Error(unreadableFormMessage);return value;};
 const set=(form,value)=>{requireDefinition(form);const raw=serialiseDefinition(value);if(!parseDefinition(raw))throw Error(unreadableFormMessage);entries()[definitionKey(form)]=raw;save();};
 const current=()=>options.current();
 const finish=form=>{const def=get(form);if(!def)return false;entries()[definitionKey(form)]=serialiseDefinition({...def,presentation:'form'});entries()[`form:${form}:layout-edit`]='no';return true;};
 const create=(title='My planning page',definition=blankDefinition(title))=>{const raw=serialiseDefinition({...definition,title});if(!parseDefinition(raw))throw Error(unreadableFormMessage);const key=id();entries()[`form:${key}:type`]='custom';entries()[`form:${key}:title`]=title;entries()[definitionKey(key)]=raw;save();options.open(key);return key;};
 const updateComponent=(form,componentId,fn)=>{const def=get(form),index=def?.components.findIndex(c=>c.id===componentId);if(index==null||index<0)return;fn(def.components[index],def);set(form,def);};
 const setTableCalendarFocus=(form,table,value,control)=>{
  if(!table||options.blocked?.()||!readTableCalendarFocus(value)||!['previous','next','day','undated','month'].includes(control))return;
  const read=key=>entries()[key];
  if(tableViewPreference(form,table,read).view!=='calendar')return;
  const key=tableBase(form,table.id)+':calendar-focus',old=read(key);
  if(old===value)return;
  entries()[key]=value;
  if(save({acceptRecoveryMirror:true})===false){if(old===undefined)delete entries()[key];else entries()[key]=old;}
  render();
  const doc=globalThis.document,root=doc?.querySelector(`[data-table-calendar="${table.id}"]`);
  const selector=control==='month'?'[data-custom-table-calendar-month]':control==='day'?`[data-table-calendar-focus="${value}"]`:`[data-table-calendar-control="${control}"]`;
  (root?.querySelector(selector)||root?.querySelector('[data-custom-table-calendar-month]'))?.focus({preventScroll:true});
 };
 const saveStatusAction=(form,field,action)=>{
  const data=entries(),key=entryKey(form,field,'status-action'),before=data[key];
  data[key]=JSON.stringify(action);
  if(save({acceptRecoveryMirror:true,skipGoogleTaskSync:true})===false){
   if(before===undefined)delete data[key];else data[key]=before;
   toast('The status rule could not be saved.');
   return false;
  }
  return true;
 };
 const revealStatusAction=(field,selector)=>{
  render();
  const details=globalThis.document?.querySelector(`[data-custom-component="${field.id}"] .custom-status-action`);
  if(details){details.open=true;details.querySelector(selector)?.focus({preventScroll:true});}
 };
 const activeSearchKey=(form,id)=>{
  const notebook=options.notebookIdentity?.();
  if(rowSearchNotebook!==notebook){rowSearchNotebook=notebook;rowSearches.clear();rowStatusFilters.clear();}
  return `${form}:${id}`;
 };
 const refreshTableSearch=search=>{
  const root=search?.closest('[data-custom-component]');if(!root)return;
  const toolbar=search.closest('[data-table-search]'),terms=tableSearchTerms(search.value),rows=[...root.querySelectorAll('[data-smart-row]')];
  const filter=toolbar.querySelector('[data-custom-table-status-filter]')?.value||'',active=!!(terms.length||filter);
  let visible=0;
  for(const row of rows){
   const cells=[...row.querySelectorAll('[data-custom-table-cell],[data-table-calculated]')];
   const statusMatches=tableStatusFilterMatches(filter,col=>cells.find(cell=>cell.dataset.tableFilterColumn===col)?.value);
   const match=statusMatches&&(!terms.length||tableRowMatches(terms,cells.map(cell=>cell.tagName==='SELECT'?cell.selectedOptions[0]?.textContent:cell.value)));
   row.toggleAttribute('data-filtered-out',!match);row.hidden=!match;
   if(match)visible++;
  }
  const count=toolbar.querySelector('[data-table-search-count]'),clear=toolbar.querySelector('[data-custom-table-search-clear]');
  root.toggleAttribute('data-row-search-active',active);clear.hidden=!(search.value||filter);
  count.hidden=!active;
  const label=active?`${visible===0?'No matching records':`${visible} of ${rows.length} records`}. Totals include all records. Clear filters to add or reorder.`:'';
  if(count.textContent!==label)count.textContent=label;
 };
 const refreshTableSearches=(page,restore=false)=>{
  for(const search of page?.querySelectorAll('[data-custom-table-search]')||[]){
   if(restore){
    const key=activeSearchKey(current(),search.dataset.customTableSearch),status=search.closest('[data-table-search]').querySelector('[data-custom-table-status-filter]');
    search.value=rowSearches.get(key)||'';
    if(status){status.value=rowStatusFilters.get(key)||'';if(!status.value)status.value='';}
    if(!status?.value)rowStatusFilters.delete(key);
   }
   refreshTableSearch(search);
  }
 };
 const handle=async data=>{
  const form=current();
  if('customLibrary'in data){options.library();return true;}
  if('customNew'in data){create();return true;}
  if(!form||!get(form)){toast(unreadableFormMessage);return true;}
  if(data.customNoteEditor||data.customNoteFormat){
   const field=get(form)?.components.find(c=>c.type==='formatted-note'&&c.id===(data.customNoteEditor||data.customNoteFormat));
   const root=field&&globalThis.document?.querySelector(`[data-formatted-note="${field.id}"]`);
   const editor=root?.querySelector('[data-formatted-note-editor]'),area=editor?.querySelector('[data-formatted-note-input]');
   if(!area||options.blocked?.())return true;
   if(data.customNoteEditor){
    editor.hidden=!editor.hidden;
    const toggle=root.querySelector('[data-custom-note-editor]');
    root.querySelector('.custom-note-format-tools').hidden=editor.hidden;
    toggle.setAttribute('aria-label',editor.hidden?'Edit note':'Done editing');
    toggle.setAttribute('aria-expanded',String(!editor.hidden));
    if(!editor.hidden)area.focus();
    return true;
   }
   const command=Object.hasOwn(noteCommands,data.formatAction)&&noteCommands[data.formatAction];
   if(editor.hidden||!command)return true;
   const selection=document.getSelection(),remembered=noteRanges.get(area);
   const range=selection?.rangeCount&&area.contains(selection.getRangeAt(0).commonAncestorContainer)?selection.getRangeAt(0).cloneRange():remembered;
   area.focus({preventScroll:true});
   if(range&&area.contains(range.commonAncestorContainer)){selection.removeAllRanges();selection.addRange(range);}
   document.execCommand('styleWithCSS',false,false);
   document.execCommand(command,false,null);
   updateRichNote(area);
   return true;
  }
  if(data.customTableSearchClear){
   const search=globalThis.document?.querySelector(`[data-custom-table-search="${CSS.escape(data.customTableSearchClear)}"]`);
   if(search){
    const key=activeSearchKey(form,data.customTableSearchClear),status=search.closest('[data-table-search]').querySelector('[data-custom-table-status-filter]');
    rowSearches.delete(key);rowStatusFilters.delete(key);if(status)status.value='';
    search.value='';refreshTableSearch(search);search.focus();
   }
   return true;
  }
  if(data.customLayout==='design'||data.customLayout==='use'){
   const def=requireDefinition(form),editKey=`form:${form}:layout-edit`,use=def.presentation==='form'&&entries()[editKey]!=='yes';
   if(use===(data.customLayout==='use'))return true;
   entries()[editKey]=data.customLayout==='design'?'yes':'no';
   set(form,{...def,presentation:'form'});
   render();globalThis.document?.querySelector(`[data-custom-layout="${data.customLayout}"]`)?.focus({preventScroll:true});
   return true;
  }
  if(data.customAdd&&Object.hasOwn(COMPONENTS,data.customAdd)){
   const anchor=globalThis.document?.querySelector('[data-custom-position]')?.value||'';
   set(form,addComponent(requireDefinition(form),data.customAdd,id(),{anchor}));
   render();
   globalThis.document?.querySelector(`[data-custom-add="${data.customAdd}"]`)?.focus({preventScroll:true});
   toast(`${COMPONENTS[data.customAdd].label} added.`);
   return true;
  }
  if(data.customSectionMove){
   if(options.blocked?.())return true;
   const def=requireDefinition(form),direction=Number(data.direction),sectionId=data.customSectionMove;
   if(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes')return true;
   const next=moveFormSection(def,sectionId,direction);
   if(next===def){toast(direction<0?'Already the first section.':'Already the last section.');return true;}
   set(form,next);render();
   globalThis.document?.querySelector(`[data-custom-section-move="${sectionId}"][data-direction="${direction}"]`)?.focus({preventScroll:true});
   toast('Section and its components moved together.');
   return true;
  }
  if(data.customMove){
   const def=requireDefinition(form),direction=Number(data.direction),from=def.components.findIndex(c=>c.id===data.customMove);
   if(from<0||![-1,1].includes(direction))return true;
   if(!def.components[from+direction]){toast(direction<0?'Already at the top.':'Already at the bottom.');return true;}
   set(form,moveComponent(def,data.customMove,direction));render();
   globalThis.document?.querySelector(`[data-custom-move="${def.components[from].id}"][data-direction="${direction}"]`)?.focus({preventScroll:true});
   toast(`Moved to position ${from+direction+1} of ${def.components.length}.`);
   return true;
  }
  if(data.customDuplicate){const newId=id(),prefix=`form:${form}:custom:${data.customDuplicate}:`,target=`form:${form}:custom:${newId}:`;set(form,duplicateComponent(get(form),data.customDuplicate,newId));for(const [key,value] of Object.entries(entries()))if(key.startsWith(prefix)&&!isFormRelationshipKey(key))entries()[target+key.slice(prefix.length)]=value;save();render();return true;}
  if(data.customRemove){const result=removeComponent(get(form),data.customRemove);removed={form,notebook:options.notebookIdentity?.()||entries(),component:result.removed,index:result.index};set(form,result.definition);render();toast('Component removed. Undo is available.');return true;}
  if('customUndo'in data&&removed?.component&&removed.form===form&&removed.notebook===(options.notebookIdentity?.()||entries())){const def=requireDefinition(form);if(def.components.some(c=>c.id===removed.component.id)){removed=null;render();return true;}def.components.splice(Math.max(0,removed.index),0,removed.component);set(removed.form,def);removed=null;render();return true;}
  if(data.customTableAction){
   const def=requireDefinition(form),table=def.components.find(c=>c.id===data.tableId&&c.type==='table');
   if(!table)return true;
   const base=tableBase(form,table.id),order=readTableOrder(entries()[base+':order']),action=data.customTableAction;
   if(!order){toast('Table data kept unchanged.');return true;}
   if(action==='calendar-focus'){setTableCalendarFocus(form,table,data.tableCalendarFocus,data.tableCalendarControl);return true;}
   if(action==='change-view'){
    const preference=data.tableView,old=entries()[base+':view'];
    if(options.blocked?.()||!Object.hasOwn(TABLE_VIEWS,preference)||(['dates','calendar'].includes(preference)&&!tableDateColumns(table).length)||(preference==='chart'&&!tableNumericColumns(table).length)||(['board','checklist'].includes(preference)&&!tableStatusColumns(table).length)||preference===tableViewPreference(form,table,key=>entries()[key]).view)return true;
    entries()[base+':view']=preference;
    if(save()===false){if(old===undefined)delete entries()[base+':view'];else entries()[base+':view']=old;return true;}
    render();globalThis.document?.querySelector(`[data-table-id="${table.id}"][data-table-view="${preference}"]`)?.focus({preventScroll:true});
    return true;
   }
   const rows=tableVisibleRows(order,base,key=>entries()[key]),row=data.tableRow,notebook=options.notebookIdentity?.()||entries();
   if(action==='add-row'&&rows.length<100){
    const rowId=id();entries()[base+':order']=JSON.stringify([...order,rowId]);save();render();
    globalThis.document?.querySelector(`[data-smart-row="${rowId}"] :is(input,select)`)?.focus();
   }else if(action==='remove-row'&&rows.includes(row)){
    entries()[base+':removed:'+row]='yes';removedRow={form,table:table.id,row,notebook};save();render();toast('Row removed. Undo is available.');
   }else if(action==='undo-row'&&removedRow?.form===form&&removedRow.table===table.id&&removedRow.notebook===notebook&&order.includes(removedRow.row)){
    delete entries()[base+':removed:'+removedRow.row];removedRow=null;save();render();toast('Row restored.');
   }else if(['move-up','move-down'].includes(action)&&rows.includes(row)){
    const target=rows[rows.indexOf(row)+(action==='move-up'?-1:1)];
    if(target){
     const from=order.indexOf(row),to=order.indexOf(target);[order[from],order[to]]=[order[to],order[from]];
     entries()[base+':order']=JSON.stringify(order);save();render();
     globalThis.document?.querySelector(`[data-table-id="${table.id}"][data-table-row="${row}"][data-custom-table-action="${action}"]`)?.focus({preventScroll:true});
    }
   }else if(['add-column','hide-column','restore-column'].includes(action)){
    const cols=table.columns||tableDefaultColumns(table.id),selected=cols.find(col=>col.id===data.tableColumn);
    if(action==='add-column'&&cols.length<8)cols.push({id:id(),label:'New column',type:'text'});
    if(action==='hide-column'&&selected&&cols.filter(col=>!col.hidden).length>1)selected.hidden=true;
    if(action==='restore-column'&&selected)delete selected.hidden;
    table.columns=cols;set(form,def);render();openTableEditor(table.id);
   }
   return true;
  }
  if(data.customProgressHint){
   const def=requireDefinition(form),source=def.components.find(c=>c.id===data.customProgressHint&&canTrackProgress(c));
   if(!source||def.components.some(c=>c.type==='progress'&&c.progressSource===source.id))return true;
   const field=id(),next=addComponent(def,'progress',field,{anchor:source.id,side:'after'});
   next.components.find(c=>c.id===field).progressSource=source.id;
   set(form,next);render();toast('Progress bar added.');return true;
  }
  if(data.customDateHint){
   updateComponent(form,data.customDateHint,c=>{if(c.type==='date')c.showCountdown=!c.showCountdown;});render();return true;
  }
  if(data.customMoneyHint){
   const def=get(form),amount=def?.components.find(c=>c.id===data.customMoneyHint&&c.type==='currency');
   if(!amount||options.blocked?.()||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return true;
   const suggestion=currencyFormSuggestions(amount,def.components).find(item=>item.id===data.moneySuggestion);
   if(!suggestion)return true;
   const field=id(),next=addComponent(def,'calculation',field,{anchor:amount.id,side:'after'});
   const component=next.components.find(c=>c.id===field);
   Object.assign(component,{title:suggestion.title,formula:suggestion.formula});
   const key=definitionKey(form),dataEntries=entries(),previous=dataEntries[key];
   dataEntries[key]=serialiseDefinition(next);
   if(save({acceptRecoveryMirror:true,skipGoogleTaskSync:true})===false){
    if(previous===undefined)delete dataEntries[key];else dataEntries[key]=previous;
    toast('The calculation could not be saved.');
    return true;
   }
   render();
   globalThis.document?.querySelector(`[data-custom-title="${field}"]`)?.focus();
   toast('Calculation added.');
   return true;
  }
  if(data.customPercentHint){
   const def=requireDefinition(form),amount=def.components.find(c=>c.id===data.customPercentHint&&c.type==='currency'),rate=def.components.find(c=>c.type==='percentage');
   if(!amount||!rate||def.components.some(c=>c.type==='calculation'&&c.formula?.op==='percentOf'&&c.formula.right===amount.id))return true;
   const field=id(),next=addComponent(def,'calculation',field,{anchor:amount.id,side:'after'}),item=next.components.find(c=>c.id===field);
   item.title='Percentage amount';item.formula={op:'percentOf',left:rate.id,right:amount.id};
   set(form,next);render();toast('Percentage calculation added.');return true;
  }
  if(data.customItemAdd){
   const added=id();
   updateComponent(form,data.customItemAdd,c=>{c.items??=[];c.items.push({id:added,label:c.type==='multiple-choice'?'':isChoiceInput(c.type)?'New option':'New item'});});
   render();
   const input=globalThis.document?.querySelector(`[data-custom-item-label="${CSS.escape(data.customItemAdd)}"][data-item="${CSS.escape(added)}"]`);
   input?.closest('details.custom-option-editor')?.setAttribute('open','');
   input?.focus({preventScroll:true});return true;
  }
  if(data.customItemMove){updateComponent(form,data.customItemMove,c=>{const items=c.items||[],from=items.findIndex(item=>item.id===data.item),to=from+Number(data.direction);if(from>=0&&to>=0&&to<items.length)[items[from],items[to]]=[items[to],items[from]];});render();return true;}
  if(data.customItemRemove){updateComponent(form,data.customItemRemove,c=>c.items=(c.items||[]).filter(item=>item.id!==data.item));render();globalThis.document?.querySelector(`[data-custom-component="${data.customItemRemove}"] .custom-option-editor`)?.setAttribute('open','');return true;}
  if(data.customStatusToggle){
   const def=get(form),field=def?.components.find(c=>statusTriggerField(c)&&c.id===data.customStatusToggle);
   if(!field||options.blocked?.()||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return true;
   const read=key=>entries()[key],action=readStatusAction(read(entryKey(form,field,'status-action')));
   if(!action.enabled&&(!statusActionDestination(action,def.components)||competingStatusAction(form,field,action,def.components,read)))return true;
   saveStatusAction(form,field,{...action,enabled:!action.enabled});
   revealStatusAction(field,'[data-custom-status-toggle]');
   return true;
  }
  if(data.customHabit){
   const field=get(form)?.components.find(c=>c.id===data.customHabit&&c.type==='habit-tracker'),card=globalThis.document?.querySelector(`[data-habit-tracker="${field?.id||''}"]`);
   if(!field||!card||options.blocked?.())return true;
   const notebook=entries(),read=key=>notebook[key],period=habitPanelState(form,field,read,card.dataset.habitHistory);
   if(data.habitNav==='previous'||data.habitNav==='next'){
    const week=shiftHabitDay(period.week,data.habitNav==='previous'?-7:7);
    if(week&&week<=period.currentWeek){
     card.dataset.habitHistory=week===period.currentWeek?'':week;
     refreshHabitTracker(card,form,field);
     if(data.habitNav==='next'&&week===period.currentWeek)card.querySelector('[data-habit-nav="previous"]')?.focus({preventScroll:true});
    }
    return true;
   }
   const day=data.habitDay;
   if(!period.days.includes(day)||day>period.today){refreshHabitTracker(card,form,field);return true;}
   const key=habitDayKey(form,field,day),zoneKey=habitZoneKey(form,field),before=read(key),beforeZone=read(zoneKey);
   if(!beforeZone)notebook[zoneKey]=localChecklistZone();
   notebook[key]=before==='yes'?'no':'yes';
   if(save({acceptRecoveryMirror:true})===false){
    if(before===undefined)delete notebook[key];else notebook[key]=before;
    if(beforeZone===undefined)delete notebook[zoneKey];else notebook[zoneKey]=beforeZone;
    toast('The habit tick could not be saved.');
   }
   refreshHabitTracker(card,form,field);return true;
  }
  if(data.customCheck){
   if(options.blocked?.())return true;
   const field=requireDefinition(form).components.find(c=>c.id===data.customCheck&&c.type==='checklist');
   if(!field?.items?.some(item=>item.id===data.item))return true;
   const dataEntries=entries(),read=key=>dataEntries[key],period=checklistPeriod(form,field,read);
   if((data.period||'')!==period){refreshChecklistStatus();refreshFormEffects();toast('A new checklist period started. Tap again to tick this period.');return true;}
   const key=checklistMarkKey(form,field,data.item,period),zoneKey=entryKey(form,field,'checklist-zone'),previous=read(key),previousZone=read(zoneKey);
   if(period&&!previousZone)dataEntries[zoneKey]=localChecklistZone();
   dataEntries[key]=previous==='yes'?'no':'yes';
   if(save()===false){
    if(previous===undefined)delete dataEntries[key];else dataEntries[key]=previous;
    if(previousZone===undefined)delete dataEntries[zoneKey];
    return true;
   }
   render();return true;
  }
  if(data.customRatingStyle){updateComponent(form,data.customRatingStyle,c=>c.ratingStyle=data.style);render();return true;}
  if(data.customRating){entries()[`form:${form}:custom:${data.customRating}:value`]=String(data.value);save();render();return true;}
  if(data.customStopwatch){const base=`form:${form}:custom:${data.customStopwatch}:`,elapsed=Number(entries()[base+'elapsed'])||0,running=entries()[base+'running']==='yes';if(data.command==='reset'){entries()[base+'elapsed']='0';entries()[base+'running']='no';delete entries()[base+'started'];}else if(data.command==='pause'&&running){entries()[base+'elapsed']=String(elapsed+(Date.now()-Number(entries()[base+'started']||Date.now())));entries()[base+'running']='no';delete entries()[base+'started'];}else if(data.command==='start'&&!running){entries()[base+'started']=String(Date.now());entries()[base+'running']='yes';}save();render();return true;}
  if(data.customNoteLink||data.customMediaLink){
   const media=!!data.customMediaLink,type=media?'notebook-media':'note-link',componentId=data.customMediaLink||data.customNoteLink;
   const resolve=media?options.resolveMediaLink:options.resolveNoteLink;
   const component=requireDefinition(form).components.find(field=>field.id===componentId&&field.type===type);
   const blocked=()=>options.blocked?.()||current()!==form;
   if(!component||blocked())return true;
   const key=entryKey(form,component,media?'notebook-media':'notebook-note'),previous=entries()[key],identity=options.notebookIdentity?.();
   const update=value=>{
    if(blocked()||identity!==options.notebookIdentity?.()||entries()[key]!==previous||!get(form)?.components.some(c=>c.id===component.id&&c.type===type))return false;
    if(value!==undefined&&!resolve?.(value))return false;
    if(value===undefined)delete entries()[key];else entries()[key]=value;
    let saved=false;
    try{saved=save({acceptRecoveryMirror:true,skipGoogleTaskSync:true})!==false;}catch{}
    if(!saved){if(previous===undefined)delete entries()[key];else entries()[key]=previous;toast('The page link could not be saved.');return false;}
    render();return true;
   };
   if(data.noteLinkAction==='open')(media?options.openMediaLink:options.openNoteLink)?.(previous);
   else if(get(form).presentation!=='form'||entries()[`form:${form}:layout-edit`]==='yes'){
    if(data.noteLinkAction==='choose')(media?options.chooseMediaLink:options.chooseNoteLink)?.({value:previous,update});
    if(media&&data.noteLinkAction==='attach')options.attachMediaLink?.({update});
    if(data.noteLinkAction==='remove'&&previous&&update())toast(media?'Link removed. The original attachment is unchanged.':'Link removed. The original page is unchanged.');
   }
   return true;
  }
  if(data.customFormReference){
   const component=requireDefinition(form).components.find(field=>field.id===data.customFormReference&&field.type==='reference-number');
   const blocked=()=>options.blocked?.()||current()!==form;
   if(!component||blocked())return true;
   const key=entryKey(form,component,'form-reference'),previous=entries()[key],identity=options.notebookIdentity?.();
   const update=value=>{
    if(blocked()||identity!==options.notebookIdentity?.()||entries()[key]!==previous||!get(form)?.components.some(c=>c.id===component.id&&c.type==='reference-number'))return false;
    if(value===undefined)delete entries()[key];else entries()[key]=value;
    if(save()===false){if(previous===undefined)delete entries()[key];else entries()[key]=previous;toast('The number link could not be saved.');return false;}
    render();return true;
   };
   if(data.referenceAction==='choose')options.chooseFormReference?.({form,value:previous,update});
   if(data.referenceAction==='open')options.openFormReference?.(form,previous);
   if(data.referenceAction==='remove'&&previous&&update())toast('Link removed. The original number is unchanged.');
   return true;
  }
  if(data.customBudget){
   const component=requireDefinition(form).components.find(field=>field.id===data.customBudget&&['currency','reference-budget'].includes(field.type));
   const blocked=()=>options.blocked?.()||current()!==form;
   if(!component||blocked())return true;
   const key=entryKey(form,component,'budget-row'),previous=entries()[key],notebook=options.notebookIdentity?.();
   const update=value=>{
    if(blocked()||notebook!==options.notebookIdentity?.()||!get(form)?.components.some(c=>c.id===component.id&&c.type===component.type)||entries()[key]!==previous)return false;
    if(value===undefined)delete entries()[key];else entries()[key]=value;
    if(save()===false){if(previous===undefined)delete entries()[key];else entries()[key]=previous;toast('The budget link could not be saved.');return false;}
    render();return true;
   };
   if(data.budgetLinkAction==='choose')options.chooseBudgetLink?.({value:previous,update});
   if(data.budgetLinkAction==='open')options.openBudgetLink?.(previous);
   if(data.budgetLinkAction==='review-planned'&&component.type==='currency'&&inputCurrency(component)==='GBP'&&previous){
    const valueKey=entryKey(form,component),amount=entries()[valueKey],isCurrent=()=>{
     const latest=get(form)?.components.find(c=>c.id===component.id);
     return !blocked()&&notebook===options.notebookIdentity?.()&&entries()[key]===previous&&entries()[valueKey]===amount&&latest?.type==='currency'&&inputCurrency(latest)==='GBP';
    };
    options.reviewBudgetLink?.({value:previous,amount,isCurrent});
   }

   if(data.budgetLinkAction==='remove'&&previous&&update())toast('Link removed. The budget entry is unchanged.');
   return true;
  }
  if(data.customTaskAction){
   const c=requireDefinition(form).components.find(field=>field.id===data.customTaskAction&&field.type==='checkbox');
   if(!c||options.blocked?.()||(get(form).presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return true;
   const key=entryKey(form,c,'task-action'),old=entries()[key],linked=entries()[entryKey(form,c,'task')];
   const disable=old&&old===linked;
   if(!disable&&(!linked||!options.canCompleteLinkedTask?.(linked)))return true;
   if(disable)delete entries()[key];else entries()[key]=linked;
   if(save()===false){if(old===undefined)delete entries()[key];else entries()[key]=old;return true;}
   render();
   const control=globalThis.document?.querySelector(`[data-custom-task-action="${c.id}"]`);
   control?.closest('details')?.setAttribute('open','');control?.focus({preventScroll:true});
   toast(disable?'Linked task completion is off.':'Enabled. The next tick will complete the linked task.');
   return true;
  }
  if(data.customExistingRecord){
   const field=get(form)?.components.find(c=>c.id===data.customExistingRecord);
   const kind=data.recordKind,isEvent=kind==='calendar-event';
   const valid=c=>c&&(isEvent?linkableDates.includes(c.type):kind==='task'&&(c.type==='checkbox'||linkableDates.includes(c.type)));
   if(!valid(field)||options.blocked?.())return true;
   const key=entryKey(form,field,kind),previous=entries()[key],identity=options.notebookIdentity?.();
   if(previous)return true;
   options.chooseExistingFormRecord?.(kind,recordId=>{
    if(options.blocked?.()||current()!==form||identity!==options.notebookIdentity?.()||entries()[key]!==previous||!valid(get(form)?.components.find(c=>c.id===field.id)))return false;
    const data=entries();data[key]=recordId;
    if(save({acceptRecoveryMirror:true,skipGoogleTaskSync:true})===false){if(previous===undefined)delete data[key];else data[key]=previous;return false;}
    render();toast('Linked. The original record was not changed.');return true;
   });
   return true;
  }
  if(data.customCalendar||data.customTask||data.customUnlink){
   const fields=requireDefinition(form).components,c=fields.find(field=>field.id===(data.customCalendar||data.customTask||data.customUnlink));
   if(!c||(!linkableDates.includes(c.type)&&c.type!=='checkbox')||options.blocked?.())return true;
   const source=`form:${form}:custom:${c.id}`,value=entries()[entryKey(form,c)];
   if(data.customUnlink&&['task','calendar-event'].includes(data.linkKind)){
    const keys=[`${source}:${data.linkKind}`];
    if(data.linkKind==='task')keys.push(`${source}:task-action`);
    const previous=keys.map(key=>entries()[key]);keys.forEach(key=>delete entries()[key]);
    if(save()===false){keys.forEach((key,index)=>{if(previous[index]!==undefined)entries()[key]=previous[index];});return true;}
    render();toast('Link removed. The original record is still saved.');return true;
   }
   const validDate=linkableDates.includes(c.type)&&readFormDate(value).ok;
   if(data.customCalendar&&c.type!=='checkbox'&&(validDate||entries()[`${source}:calendar-event`]))schedule({title:c.title,date:validDate?value:'',time:resolveFormCalendarTime(c,fields,field=>entries()[entryKey(form,field)]),source,preset:['reminder','yearly','review-date'].includes(data.calendarPreset)?data.calendarPreset:''});
   else if(data.customTask)linkTask?.({title:c.title,date:validDate?value:'',source,preset:data.taskPreset==='review-date'?'review-date':''});
   return true;
  }
  if(data.customAudioDelete){if(voice.session){toast('Stop recording before deleting a voice memo.');return true;}delete entries()[`form:${form}:custom:${data.customAudioDelete}:audio`];delete entries()[`form:${form}:custom:${data.customAudioDelete}:duration`];save();render();return true;}
  if(data.customRecord){await recordAudio(form,data.customRecord);return true;}
  if(data.customFormDuplicate){const old=data.customFormDuplicate,source=requireDefinition(old),title=(entries()[`form:${old}:title`]||'Custom form')+' copy',next=create(title,{...clone(source),title}),prefix=`form:${old}:custom:`;for(const [key,value] of Object.entries(entries()))if(key.startsWith(prefix)&&!isFormRelationshipKey(key))entries()[`form:${next}:custom:`+key.slice(prefix.length)]=value;for(const [key,value] of Object.entries(ink()))if(key.startsWith(`planner:${old}:`))ink()[`planner:${next}:`+key.slice(`planner:${old}:`.length)]=clone(value);save();render();return true;}
  if(data.customInkUndo||data.customInkRedo||data.customInkClear||data.customInkTool)return true;
  return false;
 };
 const refreshCalculations=()=>{
  const outputs=globalThis.document?.querySelectorAll('[data-custom-result]');if(!outputs?.length)return;
  const form=current(),def=form&&get(form);if(!def)return;
  const sources=formFormulaFields(form,def.components,key=>entries()[key],options.resolveFormReference,options.resolveBudgetLink);
  const results=calculateFormResults(sources,field=>entries()[`form:${form}:custom:${field}:value`]);
  for(const output of outputs){const result=results.get(output.dataset.customResult),value=displayFormCalculation(result);if(output.value!==value)output.value=value;output.dataset.resultState=result?.ok?'ready':'notice';}
 };
 const openTableEditor=id=>globalThis.document?.querySelector(`[data-custom-component="${id}"] .custom-table-design`)?.setAttribute('open','');
 const refreshReferenceFields=()=>{
  const form=current(),outputs=globalThis.document?.querySelectorAll('[data-form-reference-value]');
  if(!form||!outputs?.length)return;
  for(const output of outputs){
   const id=output.dataset.formReferenceValue,raw=entries()[`form:${form}:custom:${id}:form-reference`],reference=options.resolveFormReference?.(form,raw);
   const label=linkedNumberLabel(raw,reference);
   if(output.value!==label)output.value=label;
   const body=output.parentElement,caption=body.querySelector('[data-form-reference-caption]'),open=body.querySelector('[data-reference-action="open"]');
   if(caption)caption.textContent=reference?`Read from ${reference.formTitle} · ${reference.fieldTitle}.`:'';
   if(open)open.hidden=!reference;
  }
 };
 const refreshBudgetReferences=()=>{
  const form=current(),outputs=globalThis.document?.querySelectorAll('[data-form-budget-value]'),def=form&&get(form);
  if(!def||!outputs?.length)return;
  for(const output of outputs){
   const c=def.components.find(field=>field.id===output.dataset.formBudgetValue&&field.type==='reference-budget');if(!c)continue;
   const row=options.resolveBudgetLink?.(entries()[entryKey(form,c,'budget-row')]),result=linkedBudgetAmount(row,c.budgetAmount);
   const label=result.ok?budgetAmountFormat.format(result.value):result.message;
   if(output.value!==label)output.value=label;
   const caption=output.parentElement.querySelector('[data-form-budget-caption]'),open=output.parentElement.querySelector('[data-budget-link-action="open"]');
   if(caption)caption.textContent=row?`${c.budgetAmount==='actual'?'Actual':'Planned'} · ${row.name} · ${row.month}`:'';
   if(open)open.hidden=!row;
  }
 };
 const refreshTableSummaries=()=>{
  const outputs=globalThis.document?.querySelectorAll('[data-custom-table-total]'),charts=globalThis.document?.querySelectorAll('[data-smart-chart]'),dashboards=globalThis.document?.querySelectorAll('[data-smart-dashboard]'),running=globalThis.document?.querySelectorAll('[data-table-running-total]'),calculated=globalThis.document?.querySelectorAll('[data-table-calculated]');
  if(!outputs?.length&&!charts?.length&&!dashboards?.length&&!running?.length&&!calculated?.length)return;
  const form=current(),def=form&&get(form);if(!def)return;
  const entry=key=>entries()[key];
  for(const el of outputs||[]){
   const table=def.components.find(c=>c.type==='table'&&c.id===el.dataset.customTableTotal);
   const col=table&&(table.columns||tableDefaultColumns(table.id)).find(c=>c.id===el.dataset.tableColumn);if(!col)continue;
   const base=tableBase(form,table.id),order=readTableOrder(entry(base+':order'));
   if(!order)continue;
   const value=tableSummaryText(col,tableVisibleRows(order,base,entry),base,entry,table.columns||tableDefaultColumns(table.id));
   if(el.value!==value)el.value=value;
  }
  for(const output of calculated||[]){
   const {tableCalculated,tableColumn,tableRow}=output.dataset,table=def.components.find(c=>c.type==='table'&&c.id===tableCalculated);
   const columns=table&&(table.columns||tableDefaultColumns(table.id)),column=columns?.find(c=>c.type==='calculated'&&c.id===tableColumn);
   if(!column)continue;
   const result=tableRowCalculation(column,tableRow,tableBase(form,table.id),entry,columns),label=displayFormCalculation(result);
   if(output.value!==label)output.value=label;
   output.dataset.resultState=result.ok?'ready':'notice';
  }
  const cumulative=new Map();
  for(const output of running||[]){
   const {tableRunningTotal,tableColumn,tableRow}=output.dataset,id=tableRunningTotal+':'+tableColumn;
   if(!cumulative.has(id)){
    const table=def.components.find(c=>c.type==='table'&&c.id===tableRunningTotal);
    const col=table&&(table.columns||tableDefaultColumns(table.id)).find(c=>c.id===tableColumn&&c.type==='number'&&!c.hidden&&c.runningTotal===true);
    const base=table&&tableBase(form,table.id),order=base&&readTableOrder(entry(base+':order'));
    cumulative.set(id,col&&order?tableRunningTotals(col,tableVisibleRows(order,base,entry),base,entry):new Map());
   }
   const value=cumulative.get(id).get(tableRow)??'—';
   if(output.value!==value)output.value=value;
  }
  for(const chart of charts||[]){
   const field=def.components.find(c=>c.type==='table'&&c.id===chart.dataset.smartChart);
   if(!field)continue;
   const base=tableBase(form,field.id),order=readTableOrder(entry(base+':order'));if(!order)continue;
   chart.innerHTML=renderNumericChart(form,field,tableVisibleRows(order,base,entry),entry,esc);
  }
  for(const dashboard of dashboards||[]){
   const field=def.components.find(c=>c.type==='table'&&c.id===dashboard.dataset.smartDashboard);
   if(!field)continue;
   const base=tableBase(form,field.id),order=readTableOrder(entry(base+':order'));if(!order)continue;
   const markup=renderTableDashboard(form,field,tableVisibleRows(order,base,entry),entry,esc);
   if(dashboard.innerHTML!==markup)dashboard.innerHTML=markup;
  }
 };
 const refreshFormEffects=()=>{
  const page=globalThis.document?.querySelector('[data-custom-page]');if(!page)return;
  const form=current(),def=form&&get(form);if(!def)return;
  const use=def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes';
  const fields=def.components,byId=new Map(fields.map(c=>[c.id,c])),answer=formAnswer(form,fields,key=>entries()[key]);
  for(const block of page.querySelectorAll('[data-custom-component]')){
   const field=byId.get(block.dataset.customComponent);if(!field)continue;
   const effect=use?evaluateRule(field,fields,answer):'';
   block.hidden=effect==='hidden';block.classList.toggle('custom-rule-highlight',effect==='highlight');
  }
  for(const bar of page.querySelectorAll('[data-custom-linked-progress]')){
   const field=byId.get(bar.dataset.customLinkedProgress);if(!field)continue;
   const value=progressFor(field,fields,answer);
   bar.querySelector('progress').value=value??0;bar.querySelector('output').value=value==null?'Choose a source':`${value}%`;
  }
 };
 const refreshChecklistStatus=()=>{
  const page=globalThis.document?.querySelector('[data-custom-page]'),form=current(),def=form&&get(form);
  if(!page||!def)return false;
  const byId=new Map(def.components.filter(field=>field.type==='checklist').map(field=>[field.id,field])),read=key=>entries()[key];
  let changedPeriod=false;
  for(const block of page.querySelectorAll('[data-checklist-status]')){
   const field=byId.get(block.dataset.checklistStatus);if(!field)continue;
   const period=checklistPeriod(form,field,read);
   if(block.dataset.checklistPeriod!==period){
    block.dataset.checklistPeriod=period;changedPeriod=true;
    const label=block.querySelector('[data-checklist-period-label]');if(label)label.textContent=checklistPeriodLabel(period);
   }
   let done=0;
   for(const button of block.querySelectorAll('[data-custom-check]')){
    const checked=read(checklistMarkKey(form,field,button.dataset.item,period))==='yes';
    button.dataset.period=period;
    button.setAttribute('aria-pressed',String(checked));button.classList.toggle('checked',checked);
    const mark=checked?'✓':'';if(button.textContent!==mark)button.textContent=mark;
    if(checked)done++;
   }
   const progress=block.querySelector('.custom-progress progress'),count=block.querySelector('.custom-progress span');
   if(progress&&progress.value!==done)progress.value=done;
   if(count){const text=`${done}/${field.items?.length||0}`;if(count.textContent!==text)count.textContent=text;}
  }
  return changedPeriod;
 };
 const refreshWebsite=(component,value)=>{
  const link=component?.querySelector('[data-form-website-link]'),hint=component?.querySelector('[data-form-website-hint]');
  if(!link||!hint)return;
  const raw=String(value||''),url=formWebsiteUrl(raw);
  if(url)link.href=url.href;else link.removeAttribute('href');
  link.hidden=!url;link.textContent=url?`Visit ${url.hostname}`:'';
  hint.textContent=websiteHint(raw,url);
 };
 const refreshGoalTracker=(card,syncInputs=false)=>{
  if(!card)return;
  const read=(selector,isDate=false)=>{
   const control=card.querySelector(selector);
   if(!control)return '';
   if(syncInputs&&control!==document.activeElement){
    const value=entries()[control.dataset.entry];
    control.value=(isDate?readFormDate(value):readFormNumber(value)).ok?String(value).trim():'';
   }
   return control.value;
  };
  const current=read('[data-form-goal-amount="current"]'),target=read('[data-form-goal-amount="target"]');
  const result=goalTrackerProgress(current,target),bar=card.querySelector('progress'),text=card.querySelector('[data-form-goal-status]');
  if(bar){bar.hidden=!!result.message;bar.value=result.percent??0;}
  const label=goalTrackerLabel(result);if(text&&text.textContent!==label)text.textContent=label;
  const forecast=card.querySelector('[data-form-goal-estimate]'),estimate=goalCompletionEstimate(current,target,read('[data-form-goal-forecast="contribution"]'),read('[data-form-goal-forecast="date"]',true));
  if(forecast&&forecast.textContent!==estimate.message)forecast.textContent=estimate.message;
 };
 const refreshDateTracker=card=>{
  const input=card?.querySelector('input[type="date"]'),output=card?.querySelector('output');
  if(!input||!output)return;
  const status=formDateTrackerStatus(card.dataset.formDateTracker,input.validity.badInput?'invalid':input.value,card.querySelector('input[type="checkbox"]')?.checked);
  if(output.value!==status)output.value=status;
  output.classList.toggle('overdue',status.endsWith(' overdue'));
 };
 const refreshHabitTracker=(card,form,field)=>{
  const data=entries(),read=key=>data[key],period=habitPanelState(form,field,read,card.dataset.habitHistory);
  if(!period.week)return;
  if(card.dataset.habitWeek!==period.week){
   card.dataset.habitWeek=period.week;
   card.querySelector('[data-habit-days]').innerHTML=habitTrackerDays(form,field,read,period,esc);
   card.querySelector('[data-habit-week-label]').textContent=checklistPeriodLabel('weekly:'+period.week);
  }
  card.querySelector('[data-habit-nav="next"]').disabled=period.week===period.currentWeek;
  let done=0;
  for(const button of card.querySelectorAll('[data-habit-day]')){
   const day=button.dataset.habitDay,checked=read(habitDayKey(form,field,day))==='yes';
   button.disabled=day>period.today;
   if(day===period.today)button.setAttribute('aria-current','date');else button.removeAttribute('aria-current');
   button.setAttribute('aria-pressed',String(checked));
   const mark=button.querySelector('[data-habit-mark]'),label=checked?'✓':'○';
   if(mark.textContent!==label)mark.textContent=label;
   if(checked)done++;
  }
  const output=card.querySelector('[data-habit-count]'),text=`${done} of 7 days checked`;
  if(output.value!==text)output.value=text;
 };
 const refreshHabitTrackers=page=>{
  const form=current(),cards=page.querySelectorAll('[data-habit-tracker]');
  if(!form||!cards.length)return;
  const fields=new Map(get(form)?.components.filter(c=>c.type==='habit-tracker').map(c=>[c.id,c]));
  for(const card of cards){const field=fields.get(card.dataset.habitTracker);if(field)refreshHabitTracker(card,form,field);}
 };
 const refreshCountdown=(badge,value)=>{
  const status=deadlineStatus(value),label=status||'Choose a date';
  if(badge.value!==label)badge.value=label;
  badge.classList.toggle('overdue',status.includes('overdue'));
 };
 const noteRanges=new WeakMap(),renderedNoteValues=new WeakMap();
 const refreshFormattedNote=(input,value)=>{
  const output=input.closest('[data-formatted-note]')?.querySelector('[data-formatted-note-preview]');
  if(!output)return;
  const preview=renderFormattedNoteText(value,esc);
  if(output.innerHTML!==preview)output.innerHTML=preview;
 };
 const updateRichNote=editor=>{
  if(options.blocked?.())return;
  const key=editor.dataset.noteKey,data=entries(),value=richNoteFromEditor(editor);
  if(value===null){
   editor.innerHTML=richNoteContents(data[key],esc);
   toast('This note has reached its length limit.');
   return;
  }
  const previous=data[key];
  if((previous??'')!==value){
   data[key]=value;
   if(save({acceptRecoveryMirror:true,skipGoogleTaskSync:true})===false){
    if(previous===undefined)delete data[key];else data[key]=previous;
    toast('This note could not be saved. Keep this page open and copy your text.');
    return;
   }
  }
  renderedNoteValues.set(editor,value);
  refreshFormattedNote(editor,value);
 };
 const refreshSimpleFields=()=>{
  const page=globalThis.document?.querySelector('[data-custom-page]');if(!page)return;
  for(const card of page.querySelectorAll('[data-form-goal-tracker]'))refreshGoalTracker(card,true);
  for(const link of page.querySelectorAll('[data-form-website-link]')){
   const component=link.closest('[data-custom-component]'),field=component?.querySelector('[data-form-website-address]');
   refreshWebsite(component,field===document.activeElement?field.value:entries()[`form:${current()}:custom:${link.dataset.formWebsiteLink}:value`]);
  }
  for(const figure of page.querySelectorAll('[data-form-media]')){
   const raw=entries()[`form:${current()}:custom:${figure.dataset.formMedia}:notebook-media`],link=options.resolveMediaLink?.(raw),image=figure.querySelector('img');
   if(image){
    if(link?.asset.image){if(image.getAttribute('src')!==link.asset.data)image.setAttribute('src',link.asset.data);}else image.removeAttribute('src');
    image.alt=link?.asset.name||'';image.hidden=!link?.asset.image;
   }
   const caption=figure.querySelector('figcaption');
   if(caption)caption.textContent=link?`${link.asset.name} · ${link.page.title}`:raw?'This attachment is unavailable.':'Choose an image or file already in Notes & Ideas.';
   const open=figure.nextElementSibling?.querySelector('[data-note-link-action="open"]');if(open)open.hidden=!link;
  }
  for(const caption of page.querySelectorAll('[data-form-note-caption]')){
   const raw=entries()[`form:${current()}:custom:${caption.dataset.formNoteCaption}:notebook-note`],link=options.resolveNoteLink?.(raw);
   caption.textContent=link?`${link.kind} · ${link.title}`:raw?'This notebook page is unavailable.':'Choose a page from Notes & Ideas.';
   const open=caption.nextElementSibling?.querySelector('[data-note-link-action="open"]');if(open)open.hidden=!link;
  }
  for(const editor of page.querySelectorAll('[data-formatted-note-input]')){
   const value=entries()[editor.dataset.noteKey];
   if(editor!==document.activeElement&&renderedNoteValues.get(editor)!==value){
    editor.innerHTML=richNoteContents(value,esc);
    renderedNoteValues.set(editor,value);
   }
   refreshFormattedNote(editor,value);
  }
  for(const box of page.querySelectorAll('[data-form-information]'))box.textContent=entries()[`form:${current()}:custom:${box.dataset.formInformation}:value`]||'No information added yet.';
  for(const input of page.querySelectorAll('[data-custom-answer]'))if(input!==document.activeElement)input.checked=entries()[input.dataset.customAnswer]==='yes';
  refreshHabitTrackers(page);
  for(const card of page.querySelectorAll('[data-form-date-tracker]'))refreshDateTracker(card);
  for(const input of page.querySelectorAll('[data-custom-range]')){
   const value=Math.max(0,Math.min(100,Number(entries()[input.dataset.entry])||0));
   if(input!==document.activeElement)input.value=value;
   input.nextElementSibling.value=input.value;
  }
  for(const badge of page.querySelectorAll('[data-custom-countdown]')){
   refreshCountdown(badge,entries()[badge.dataset.customCountdown]);
  }
 };
 const input=target=>{
  const form=current();if(!form)return false;
  if(target.hasAttribute('data-formatted-note-input')){if(!target.richNoteComposing)updateRichNote(target);return true;}
  if(target.dataset.customTableSearch){
   const key=activeSearchKey(form,target.dataset.customTableSearch),value=target.value;
   if(value){rowSearches.set(key,value);if(rowSearches.size>50)rowSearches.delete(rowSearches.keys().next().value);}
   else rowSearches.delete(key);
   refreshTableSearch(target);return true;
  }
  if(target.type==='date')refreshDateTracker(target.closest('[data-form-date-tracker]'));
  if(target.hasAttribute('data-form-goal-amount')||target.hasAttribute('data-form-goal-forecast'))refreshGoalTracker(target.closest('[data-form-goal-tracker]'));
  if(target.hasAttribute('data-form-website-address'))refreshWebsite(target.closest('[data-custom-component]'),target.value);
  if(target.hasAttribute('data-custom-number')||target.hasAttribute('data-custom-table-cell')||target.type==='date'&&target.dataset.entry?.startsWith(`form:${form}:custom:`))refreshCalculations();
  if(target.type==='date'&&target.dataset.entry?.startsWith(`form:${form}:custom:`)&&target.dataset.entry.endsWith(':value')){
   const id=target.dataset.entry.split(':').at(-2),link=entries()[`form:${form}:custom:${id}:calendar-event`];
   const component=target.closest('[data-custom-component]');
   const badge=component?.querySelector('[data-custom-countdown]');
   if(badge)refreshCountdown(badge,target.value);
   for(const button of component?.querySelectorAll('[data-custom-calendar]')||[])button.disabled=!link&&!readFormDate(target.value).ok;
  }
  if(target.hasAttribute('data-custom-table-cell'))refreshTableSummaries();
  if(target.dataset.customTableLabel){
   updateComponent(form,target.dataset.customTableLabel,c=>{const col=c.columns?.find(option=>option.id===target.dataset.tableColumn);if(col)col.label=target.value;});return true;
  }
  if(target.hasAttribute('data-custom-range'))target.nextElementSibling.value=target.value;
  if(target.dataset.entry?.startsWith(`form:${form}:custom:`))refreshFormEffects();
  if(target.dataset.customTitle){updateComponent(form,target.dataset.customTitle,c=>c.title=target.value);return true;}
  if(target.dataset.customItemLabel){
   const fieldId=target.dataset.customItemLabel,itemId=target.dataset.item;
   updateComponent(form,fieldId,c=>{const item=(c.items||[]).find(x=>x.id===itemId);if(item)item.label=target.value;});
   const def=get(form),source=def?.components.find(c=>c.id===fieldId);
   if(isChoiceInput(source?.type)){
    const label=target.value||`Option ${source.items.findIndex(item=>item.id===itemId)+1}`;
    for(const option of target.closest('[data-custom-component]')?.querySelectorAll('select.custom-form-select option')||[])if(option.value===itemId)option.textContent=label;
    for(const field of def.components.filter(c=>c.rule?.source===fieldId)){
     const editor=globalThis.document?.querySelector(`[data-custom-component="${CSS.escape(field.id)}"] .custom-rule-editor`);
     for(const option of editor?.querySelectorAll('[data-rule-part="compare"] option')||[])if(option.value===itemId)option.textContent=label;
     const description=editor?.querySelector('.custom-rule-description');
     if(description)description.textContent=describeRule(field.rule,source);
    }
   }
   return true;
  }
  if(target.getAttribute('aria-label')==='Address'){const componentId=target.dataset.entry?.split(':').at(-2),link=document.querySelector(`[data-custom-map="${componentId}"]`);if(link){link.href=`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target.value)}`;link.hidden=!target.value.trim();}}
  if(target.matches('.custom-slider input'))target.nextElementSibling.textContent=target.value+'%';
  return false;
 };
 const goalStarts=new WeakMap();
 const changed=target=>{
  if(target.dataset.formGoalForecast)return;
  if(target.dataset.customTableStatusFilter){
   const key=activeSearchKey(current(),target.dataset.customTableStatusFilter);
   if(target.value){rowStatusFilters.set(key,target.value);if(rowStatusFilters.size>50)rowStatusFilters.delete(rowStatusFilters.keys().next().value);}
   else rowStatusFilters.delete(key);
   refreshTableSearch(target.closest('[data-table-search]')?.querySelector('[data-custom-table-search]'));
   return;
  }

  if(target.dataset.formGoalAmount==='current'){
   const before=goalStarts.get(target);goalStarts.delete(target);
   const form=current(),def=get(form),data=entries(),key=target.dataset.entry;
   if(!before||before.notebook!==(options.notebookIdentity?.()||data)||def?.presentation!=='form'||data[`form:${form}:layout-edit`]==='yes'||options.blocked?.()||target.validity?.badInput||data[key]!==target.value)return;
   const goal=def.components.find(c=>c.type==='goal-tracker'&&entryKey(form,c,'goal-current')===key);
   const change=goalStatusChange(form,goal,def.components,k=>data[k],before);
   if(!change||data[change.key]===change.value)return;
   const saved=data[change.key];data[change.key]=change.value;
   if(save({acceptRecoveryMirror:true,skipGoogleTaskSync:true})===false){
    if(saved===undefined)delete data[change.key];else data[change.key]=saved;
    toast('The goal’s status change could not be saved.');
    return;
   }
   const control=target.closest?.('[data-custom-page]')?.querySelector(`select[data-entry="${CSS.escape(change.key)}"]`);
   if(control)control.value=change.value;
   refreshFormEffects();
   toast(`Status set to ${change.label}.`);
   return;
  }

  if(target.dataset.customCalendarTimeSource){
   const form=current(),def=get(form),field=def?.components.find(c=>c.id===target.dataset.customCalendarTimeSource&&linkableDates.includes(c.type));
   if(!field)return;
   const value=target.value,previous=field.calendarTimeSource;
   if(options.blocked?.()||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes')||(value&&!def.components.some(c=>c.id===value&&c.type==='time'))){target.value=previous||'';return;}
   const data=entries(),key=definitionKey(form),raw=data[key];
   if(value)field.calendarTimeSource=value;else delete field.calendarTimeSource;
   data[key]=serialiseDefinition(def);
   if(save({acceptRecoveryMirror:true,skipGoogleTaskSync:true})===false){if(raw===undefined)delete data[key];else data[key]=raw;target.value=previous||'';}
   return;
  }

  if(target.dataset.customTableRepeat){
   const form=current(),field=get(form)?.components.find(c=>c.type==='table'&&c.id===target.dataset.customTableRepeat);
   if(!field)return;
   const data=entries(),key=tableBase(form,field.id)+':recurrence',raw=data[key],previous=readTableRecurrence(raw),part=target.dataset.repeatPart,dates=tableDateColumns(field),value=target.value;
   const cadence=part==='cadence'?value:previous?.cadence||'';
   const column=part==='column'?dates.find(col=>col.id===value):dates.find(col=>col.id===previous?.column)||dates[0];
   if(options.blocked?.()||!['cadence','column'].includes(part)||(cadence&&(!column||!Object.hasOwn(TABLE_RECURRENCE,cadence)))){target.value=(part==='cadence'?previous?.cadence:previous?.column)||'';return;}
   if(cadence)data[key]=JSON.stringify({cadence,column:column.id,zone:previous?.zone||localChecklistZone()});
   else delete data[key];
   if(save({acceptRecoveryMirror:true,skipGoogleTaskSync:true})===false){if(raw===undefined)delete data[key];else data[key]=raw;}
   render();
   const control=globalThis.document?.querySelector(`[data-custom-table-repeat="${field.id}"][data-repeat-part="${part}"]`);
   control?.closest('details')?.setAttribute('open','');control?.focus({preventScroll:true});
   return;
  }
  if(target.dataset.customNotebookReminder){
   const form=current(),field=get(form)?.components.find(c=>c.id===target.dataset.customNotebookReminder&&linkableDates.includes(c.type));
   if(!field)return;
   const key=entryKey(form,field,'notebook-reminder'),old=entries()[key],value=target.value;
   if(options.blocked?.()||(value&&!Object.hasOwn(notebookReminderLead,value))){target.value=old||'';return;}
   if(value)entries()[key]=value;else delete entries()[key];
   if(save({acceptRecoveryMirror:true})===false){if(old===undefined)delete entries()[key];else entries()[key]=old;target.value=old||'';}
   target.closest('details')?.querySelector('summary').replaceChildren('Notebook reminder'+(target.value?' · On':''));
   return;
  }
  if(target.dataset.customSectionLayout){
   const form=current(),def=get(form),layout=target.value,section=target.dataset.customSectionLayout;
   if(!def||options.blocked?.()||(layout&&!formSectionLayout(layout))||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return;
   const heading=def.components.find(c=>c.id===section&&c.type==='heading');
   if(!heading)return;
   if(layout)heading.sectionLayout=layout;else delete heading.sectionLayout;
   set(form,def);render();
   globalThis.document?.querySelector(`[data-custom-section-layout="${section}"]`)?.focus({preventScroll:true});
   return;
  }
  if(target.dataset.customPageStyle||target.dataset.customComponentStyle){
   const form=current(),def=get(form),part=target.dataset.customPageStyle,id=target.dataset.customComponentStyle;
   if(!def||options.blocked?.()||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return;
   const value=target.value;
   let selector;
   if(id){
    const field=def.components.find(c=>c.id===id);
    if(!field||(value&&!formAccent(value)))return;
    if(value)field.accent=value;else delete field.accent;
    selector=`[data-custom-component-style="${id}"]`;
   }else {
    const choices=part==='paper'?papers:part==='accent'?accents:null;
    if(!choices||(value&&!styleToken(value,choices)))return;
    const style=formPageStyle({...formPageStyle(def.pageStyle),[part]:value});
    if(Object.keys(style).length)def.pageStyle=style;else delete def.pageStyle;
    selector=`[data-custom-page-style="${part}"]`;
   }
   const key=definitionKey(form),raw=entries()[key];
   entries()[key]=serialiseDefinition(def);
   if(save({acceptRecoveryMirror:true})===false){if(raw===undefined)delete entries()[key];else entries()[key]=raw;}
   render();
   const control=globalThis.document?.querySelector(selector);
   control?.closest('details')?.setAttribute('open','');
   control?.focus({preventScroll:true});
   return;
  }

  if(target.dataset.customTableCalendarMonth){
   const form=current(),table=get(form)?.components.find(c=>c.id===target.dataset.customTableCalendarMonth&&c.type==='table');
   setTableCalendarFocus(form,table,target.value,'month');
   return;
  }
  if(target.dataset.customTableCheckRow||target.dataset.customTableChecklistFilter){
   const form=current(),row=target.dataset.customTableCheckRow,id=target.dataset.customTableChecklistFilter||target.dataset.tableId;
   const table=get(form)?.components.find(c=>c.id===id&&c.type==='table');
   if(!table||options.blocked?.())return;
   const read=key=>entries()[key],base=tableBase(form,id),{view,statusColumn}=tableViewPreference(form,table,read);
   if(view!=='checklist'||!statusColumn)return;
   if(row){
    const order=readTableOrder(read(base+':order'));
    if(!order||!tableVisibleRows(order,base,read).includes(row))return;
   }
   const key=row?tableCell(base,row,statusColumn.id):base+':checklist-open',old=read(key);
   const value=row?(target.checked?'done':'todo'):(target.checked?'yes':'no');
   if(old===value)return;
   entries()[key]=value;
   if(save({acceptRecoveryMirror:true})===false){if(old===undefined)delete entries()[key];else entries()[key]=old;}
   render();
   const doc=globalThis.document;
   const filter=doc?.querySelector(`[data-custom-table-checklist-filter="${id}"]`);
   const same=row&&doc?.querySelector(`[data-custom-table-check-row="${row}"][data-table-id="${id}"]`);
   const next=row&&!same&&filter?.closest('.custom-record-checklist')?.querySelector('[data-custom-table-check-row]');
   (same||next||filter)?.focus({preventScroll:!!(same||next)});
   return;
  }
  if(target.dataset.customTableDateColumn||target.dataset.customTableChartColumn||target.dataset.customTableStatusColumn){
   const columns=[['date',target.dataset.customTableDateColumn,tableDateColumns,':group-date'],['chart',target.dataset.customTableChartColumn,tableNumericColumns,':chart-column'],['status',target.dataset.customTableStatusColumn,tableStatusColumns,':group-status']];
   const [kind,id,list,suffix]=columns.find(([,id])=>id);
   const form=current(),field=get(form)?.components.find(c=>c.id===id&&c.type==='table');
   if(!field||options.blocked?.()||!list(field).some(col=>col.id===target.value))return;
   const key=tableBase(form,field.id)+suffix,old=entries()[key];
   if(old===target.value)return;
   entries()[key]=target.value;
   if(save()===false){if(old===undefined)delete entries()[key];else entries()[key]=old;return;}
   render();globalThis.document?.querySelector(`[data-custom-table-${kind}-column="${field.id}"]`)?.focus({preventScroll:true});
   return;
  }
  if(target.hasAttribute?.('data-table-group-date')||target.hasAttribute?.('data-table-group-status')){
   const active=target===globalThis.document?.activeElement,entryKey=target.dataset.entry;
   render();
   if(active&&entryKey){
    const doc=globalThis.document,restored=doc?.querySelector(`[data-entry="${CSS.escape(entryKey)}"]`);
    const tableId=entryKey.split(':')[3];
    (restored||doc?.querySelector(`[data-table-calendar="${tableId}"] [aria-pressed="true"]`))?.focus({preventScroll:true});
   }
   return;
  }
  if(target.dataset.customChecklistCadence){
   const form=current(),cadence=target.value,field=requireDefinition(form).components.find(c=>c.id===target.dataset.customChecklistCadence&&c.type==='checklist');
   if(!field||options.blocked?.()||(cadence&&!Object.hasOwn(checklistCadences,cadence)))return;
   const zoneKey=entryKey(form,field,'checklist-zone');
   if(cadence&&!entries()[zoneKey])entries()[zoneKey]=localChecklistZone();
   updateComponent(form,field.id,c=>{if(cadence)c.cadence=cadence;else delete c.cadence;});
   render();
   const control=globalThis.document?.querySelector(`[data-custom-checklist-cadence="${field.id}"]`);
   control?.closest('details')?.setAttribute('open','');control?.focus({preventScroll:true});return;
  }
  if(target.dataset.customRule){
   const form=current(),id=target.dataset.customRule,part=target.dataset.rulePart,value=target.value;
   const def=get(form),component=def?.components.find(c=>c.id===id);if(!component)return;
   if(options.blocked?.()||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]==='no'))return;
   const source=def.components.find(c=>c.id===component.rule?.source),before=component.rule||{};
   if(part==='target'){
    const next=def.components.find(c=>c.id===value);
    if(!source||!next||next===component||next===source||next.rule&&Object.values(next.rule).some(Boolean))return;
    next.rule=before;delete component.rule;set(form,def);render();
    const action=globalThis.document?.querySelector(`[data-custom-rule="${CSS.escape(value)}"][data-rule-part="action"]`);
    action?.closest('.custom-field-settings')?.setAttribute('open','');
    action?.closest('.custom-rule-editor')?.setAttribute('open','');action?.focus({preventScroll:true});return;
   }
   if(part==='source'&&(value&&!def.components.some(c=>c.id===value&&c.id!==id&&ruleConditions(c))))return;
   if(part==='condition'&&value&&!Object.hasOwn(ruleConditions(source)||{},value))return;
   if(part==='action'&&value&&!Object.hasOwn(RULE_ACTIONS,value))return;
   if(!['source','condition','action','compare'].includes(part))return;
   if(part==='compare'&&source?.type==='multiple-choice'&&value&&!source.items?.some(item=>item.id===value))return;
   updateComponent(form,id,c=>{c.rule={...c.rule,[part]:value};if(part==='source')Object.assign(c.rule,{condition:'',compare:''});else if(part==='condition'&&source?.type!=='multiple-choice')c.rule.compare='';});
   if(part==='compare'&&target.tagName!=='SELECT'){const desc=target.closest('.custom-rule-editor')?.querySelector('.custom-rule-description');if(desc)desc.textContent=describeRule({...before,compare:value},source);return;}
   render();
   const next=globalThis.document?.querySelector(`[data-custom-rule="${id}"][data-rule-part="${part}"]`);
   next?.closest('.custom-field-settings')?.setAttribute('open','');
   next?.closest('.custom-rule-editor')?.setAttribute('open','');next?.focus({preventScroll:true});return;
  }
  if(target.dataset.customProgressSource){
   const form=current(),key=target.dataset.customProgressSource,value=target.value;
   if(value&&!get(form)?.components.some(c=>c.id===value&&canTrackProgress(c)))return;
   updateComponent(form,key,c=>{if(c.type==='progress')c.progressSource=value;});refreshFormEffects();return;
  }
  if(target.dataset.customTableCalculation){
   const form=current(),def=get(form),id=target.dataset.customTableCalculation,columnId=target.dataset.tableColumn;
   const part=target.dataset.tablePart,value=target.value;
   if(!def||options.blocked?.()||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return;
   const table=def.components.find(c=>c.type==='table'&&c.id===id),columns=table?.columns;
   const column=columns?.find(c=>c.type==='calculated'&&c.id===columnId&&!c.hidden);
   if(!column||!['operation','left','right'].includes(part))return;
   if(value&&!(part==='operation'?Object.hasOwn(TABLE_ROW_OPERATIONS,value):tableCalculationSources(columns).some(c=>c.id===value)))return;
   const key=definitionKey(form),data=entries(),before=data[key],previous=column.calc?.[part]||'';
   if(previous===value)return;
   column.calc={...column.calc,[part]:value};data[key]=serialiseDefinition(def);
   if(save({acceptRecoveryMirror:true})===false){data[key]=before;target.value=previous;toast('The column calculation could not be saved.');return;}
   refreshTableSummaries();refreshCalculations();return;
  }
  if(target.dataset.customTableRunning){
   const form=current(),id=target.dataset.customTableRunning,column=target.dataset.tableColumn,def=get(form);
   if(!def||options.blocked?.()||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return;
   const setting=def.components.find(field=>field.id===id&&field.type==='table')?.columns?.find(col=>col.id===column&&col.type==='number'&&!col.hidden);
   if(!setting||(setting.runningTotal===true)===target.checked)return;
   updateComponent(form,id,c=>{const col=c.columns.find(col=>col.id===column);if(target.checked)col.runningTotal=true;else delete col.runningTotal;});
   render();openTableEditor(id);
   globalThis.document?.querySelector(`[data-custom-table-running="${id}"][data-table-column="${column}"]`)?.focus({preventScroll:true});
   return;
  }
  if(target.dataset.customTableType||target.dataset.customTableAggregate){
   const field=target.dataset.customTableType||target.dataset.customTableAggregate,typeChange=!!target.dataset.customTableType;
   if(typeChange?!Object.hasOwn(TABLE_COLUMN_TYPES,target.value):target.value&&!Object.hasOwn(TABLE_TOTALS,target.value))return;
   updateComponent(current(),field,c=>{
    const col=c.columns?.find(option=>option.id===target.dataset.tableColumn);if(!col)return;
    if(typeChange)col.type=target.value;
    else if(target.value)col.aggregate=target.value;
    else delete col.aggregate;
   });render();openTableEditor(field);return;
  }
  if(target.dataset.customStatusConfig){
   const form=current(),def=get(form),field=def?.components.find(c=>statusTriggerField(c)&&c.id===target.dataset.customStatusConfig);
   if(!field||options.blocked?.()||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return;
   const part=target.dataset.statusPart,value=target.value,action=readStatusAction(entries()[entryKey(form,field,'status-action')]);
   if(!['target','choice'].includes(part)||value===action[part])return;
   if(value&&!(part==='target'?def.components.some(c=>c.type==='status'&&c.id===value):statusActionDestination({...action,choice:value},def.components)))return;
   saveStatusAction(form,field,{...action,[part]:value,...(part==='target'?{choice:''}:{}),enabled:false});
   revealStatusAction(field,`[data-status-part="${part}"]`);return;
  }
  if(target.dataset.customAnswer){
   const form=current(),key=target.dataset.customAnswer,fields=get(form)?.components||[],component=fields.find(field=>field.type==='checkbox'&&entryKey(form,field)===key||field.type==='milestone'&&entryKey(form,field,'done')===key||field.type==='multiple-choice'&&field.items?.some(item=>entryKey(form,field)+':choice:'+item.id===key));
   if(!component||options.blocked?.())return;
   const data=entries(),before=data[key],next=target.checked?'yes':'no';
   if((before==='yes')===target.checked)return;
   const linked=component.type==='checkbox'&&data[entryKey(form,component,'task')],enabled=data[entryKey(form,component,'task-action')],undoTask=target.checked&&linked&&linked===enabled?options.completeLinkedTask?.(linked):null;
   const change=target.checked?checkboxStatusChange(form,component,fields,k=>data[k]):null;
   const previousStatus=change?data[change.key]:undefined,updateStatus=change&&previousStatus!==change.value;
   data[key]=next;
   if(updateStatus)data[change.key]=change.value;
   if(save(undoTask?{skipGoogleTaskSync:true}:undefined)===false){
    if(updateStatus){if(previousStatus===undefined)delete data[change.key];else data[change.key]=previousStatus;}
    if(before===undefined)delete data[key];else data[key]=before;
    if(typeof undoTask==='function')undoTask();
    target.checked=before==='yes';if(component.type==='milestone')refreshDateTracker(target.closest('[data-form-date-tracker]'));return;
   }
   if(component.type==='milestone')refreshDateTracker(target.closest('[data-form-date-tracker]'));
   refreshFormEffects();
   if(updateStatus){
    const control=target.closest?.('[data-custom-page]')?.querySelector(`select[data-entry="${CSS.escape(change.key)}"]`);
    if(control)control.value=change.value;
    toast(`Status set to ${change.label}.`);
   }else if(undoTask)toast('Linked To-Do task completed.');
   return;
  }
  if(target.dataset.customSummarySource){
   const form=current(),def=get(form),field=def?.components.find(c=>c.id===target.dataset.customSummarySource&&c.type==='calculation'),source=target.dataset.sourceId;
   if(!field||!isSummaryFormula(field.formula?.op)||options.blocked?.()||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return;
   const previous=formulaSources(field.formula.sources);
   if(target.checked){
    const sources=formFormulaFields(form,def.components,key=>entries()[key],options.resolveFormReference,options.resolveBudgetLink);
    if(previous.includes(source)||previous.length>=SUMMARY_FIELD_LIMIT||!sources.some(f=>f.id!==field.id&&f.id===source&&isNumericField(f)))return;
   }
   const next=target.checked?[...previous,source]:previous.filter(id=>id!==source);
   const key=definitionKey(form),data=entries(),before=data[key];
   field.formula={...field.formula,sources:next};data[key]=serialiseDefinition(def);
   if(save({acceptRecoveryMirror:true})===false){data[key]=before;target.checked=previous.includes(source);toast('The selected fields could not be saved.');return;}
   for(const input of target.closest?.('fieldset')?.querySelectorAll('[data-custom-summary-source]')||[])input.disabled=!input.checked&&next.length>=SUMMARY_FIELD_LIMIT;
   refreshCalculations();return;
  }
  if(target.dataset.customFormula){
   const form=current(),field=target.dataset.customFormula,part=target.dataset.formulaPart,value=target.value;
   const def=get(form),calc=def?.components.find(c=>c.id===field&&c.type==='calculation');if(!calc)return;
   const sources=formFormulaFields(form,def.components,key=>entries()[key],options.resolveFormReference,options.resolveBudgetLink);
   const allows=(id,op,operand)=>sources.some(candidate=>candidate.id===id&&candidate.id!==field&&acceptsFormulaOperand(candidate,op,operand));
   if(part==='op'){
    if(!Object.hasOwn(FORMULA_OPERATIONS,value))return;
    updateComponent(form,field,c=>{
     const next={op:value};
     if(isSummaryFormula(value))next.sources=formulaSources(isSummaryFormula(c.formula?.op)?c.formula.sources:[c.formula?.left,c.formula?.right]).filter(id=>allows(id,value));
     for(const operand of formulaParts(value))if(allows(c.formula?.[operand],value,operand))next[operand]=c.formula[operand];
     c.formula=next;
    });
    render();globalThis.document?.querySelector(`[data-custom-formula="${field}"][data-formula-part="op"]`)?.focus({preventScroll:true});
   }else if(formulaParts(calc.formula?.op||'add').includes(part)){
    if(value&&!allows(value,calc.formula?.op||'add',part))return;
    updateComponent(form,field,c=>{c.formula={...c.formula,[part]:value};});refreshCalculations();
   }
   return;
  }
  if(target.dataset.customBudgetAmount){
   const form=current(),def=get(form),field=def?.components.find(c=>c.id===target.dataset.customBudgetAmount&&c.type==='reference-budget'),value=target.value;
   if(!field||options.blocked?.()||!['planned','actual'].includes(value)||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return;
   const key=definitionKey(form),before=entries()[key],previous=field.budgetAmount||'planned';
   if(value==='actual')field.budgetAmount='actual';else delete field.budgetAmount;
   entries()[key]=serialiseDefinition(def);
   if(save({acceptRecoveryMirror:true})===false){
    entries()[key]=before;target.value=previous;toast('The amount setting could not be saved.');
   }
   refreshBudgetReferences();refreshCalculations();return;
  }
  if(target.dataset.customUnit&&['GBP','EUR','USD'].includes(target.value)){
   const field=target.dataset.customUnit;
   updateComponent(current(),field,c=>{if(c.type==='currency')c.unit=target.value;});render();
   globalThis.document?.querySelector(`[data-custom-unit="${field}"]`)?.focus({preventScroll:true});
   return;
  }
  if(target.dataset.customSpacerSize){
   const form=current(),def=get(form),field=def?.components.find(c=>c.id===target.dataset.customSpacerSize&&c.type==='spacer');
   const size=formSpacerSize(target.value);
   if(!size||!field||options.blocked?.()||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return;
   const key=definitionKey(form),data=entries(),before=data[key],previous=formSpacerSize(field.spacing)||'medium';
   if(previous===size)return;
   if(size==='medium')delete field.spacing;else field.spacing=size;
   data[key]=serialiseDefinition(def);
   if(save({acceptRecoveryMirror:true})===false){data[key]=before;target.value=previous;toast('The spacing could not be saved.');}
   const preview=target.closest('[data-custom-component]')?.querySelector('.spacer-preview');
   if(preview)preview.dataset.spacerSize=target.value;
   return;
  }
  if(target.dataset.customWidth&&['wide','compact','tall'].includes(target.value)){
   const form=current(),field=target.dataset.customWidth;
   updateComponent(form,field,c=>{if(!structureTypes.includes(c.type))c.size=target.value;});
   render();globalThis.document?.querySelector(`[data-custom-width="${field}"]`)?.focus({preventScroll:true});
   return;
  }
  if(target.dataset.customRatingSelect){updateComponent(current(),target.dataset.customRatingSelect,c=>c.ratingStyle=target.value);render();return;}
  if(target.dataset.entry?.startsWith(`form:${current()}:custom:`)&&(target.type==='date'||target.getAttribute('aria-label')==='Address')){
   const id=target.closest('[data-custom-component]')?.dataset.customComponent;
   const linksOpen=target.closest('[data-custom-component]')?.querySelector('.custom-form-links[open]');
   render();
   if(id&&linksOpen)globalThis.document?.querySelector(`[data-custom-component="${id}"] .custom-form-links`)?.setAttribute('open','');
  }
 };
 const voice=createVoiceRecorder({
  capture:()=>{
   if(!globalThis.isSecureContext)throw Error('Voice recording needs a secure HTTPS connection. Open Ringbound directly in Safari or Chrome.');
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Voice recording is unavailable here. Open Ringbound directly in Safari or Chrome and allow microphone access.');
   return navigator.mediaDevices.getUserMedia({audio:true});
  },
  Recorder:()=>window.MediaRecorder,
  readBlob:blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('Could not read the recording. Your previous memo has been kept.'));reader.readAsDataURL(blob);}),
  store:(session,data,duration)=>{
   if(options.blocked?.()||(options.notebookIdentity?.()||entries())!==session.notebook)throw Error('The notebook changed while recording. The memo was not added to a different account.');
   if(!get(session.form)?.components.some(c=>c.id===session.component&&c.type==='voice'))throw Error('The voice memo component was removed before recording finished.');
   const base=`form:${session.form}:custom:${session.component}:`;
   entries()[base+'audio']=data;entries()[base+'duration']=formatTime(duration);save();
  },
  changed:()=>{updateVoiceControls();if(!voice.session)render();},error:toast
 });
 const recordAudio=(form,componentId)=>voice.toggle(form,componentId,options.notebookIdentity?.()||entries());
 function updateVoiceControls(){
  clearInterval(voiceTimer);voiceTimer=null;
  const update=()=>{
   const session=voice.session;
   document.querySelectorAll('[data-custom-record]').forEach(button=>{
    const active=session?.form===current()&&session?.component===button.dataset.customRecord;
    const audio=entries()[`form:${current()}:custom:${button.dataset.customRecord}:audio`];
    const label=active?(session.phase==='requesting'?'Allow microphone…':session.phase==='saving'?'Saving…':'Stop recording'):(audio?'Record again':'Record');
    button.innerHTML=recordContent(label);button.setAttribute('aria-label',label);
    button.disabled=!!session&&(!active||session.phase!=='recording');
    button.setAttribute('aria-pressed',String(active&&session.phase==='recording'));
    const wrapper=button.closest('.custom-voice');
    wrapper?.querySelectorAll('[data-custom-audio-delete]').forEach(b=>b.disabled=!!session);
    if(active){const duration=wrapper?.querySelector('[data-voice-duration]');if(duration)duration.textContent=session.phase==='recording'?formatTime(Date.now()-session.startedAt):session.phase==='requesting'?'Waiting for microphone permission':'Saving recording…';}
   });
   let banner=document.getElementById('planning-voice-status');
   if(!session){banner?.remove();return;}
   if(!banner){banner=document.createElement('div');banner.id='planning-voice-status';banner.className='planning-voice-status';banner.setAttribute('role','status');document.body.append(banner);}
   banner.replaceChildren();const label=document.createElement('span');label.textContent=session.phase==='recording'?`Voice memo · Recording ${formatTime(Date.now()-session.startedAt)}`:session.phase==='requesting'?'Voice memo · Allow microphone access in your browser':'Voice memo · Saving…';banner.append(label);
   const stop=document.createElement('button');stop.type='button';stop.textContent=session.phase==='requesting'?'Cancel':'Stop recording';stop.disabled=session.phase==='saving';stop.onclick=()=>session.phase==='requesting'?voice.cancel():voice.stop();banner.append(stop);
  };
  update();if(voice.session?.phase==='recording')voiceTimer=setInterval(update,500);
 }
 globalThis.addEventListener?.('beforeunload',event=>{if(voice.session){event.preventDefault();event.returnValue='';}});
 const applyRepeatingRows=(form,page)=>{
  if(!page?.isConnected||current()!==form||options.blocked?.()||options.canRepeatRows?.()===false)return;
  const def=get(form),data=entries(),read=key=>data[key];
  if(def?.presentation!=='form'||read(`form:${form}:layout-edit`)==='yes'||read(`form:${form}:archived`)==='yes'||read(`form:${form}:deleted`)==='yes')return;
  const now=new Date(),changes=Object.assign({},...def.components.filter(c=>c.type==='table').map(field=>nextRecurringTableRow(form,field,read,recurringChecklistPeriod,now)));
  const keys=Object.keys(changes);
  if(!keys.length)return;
  const previous=keys.map(key=>[key,read(key)]);
  Object.assign(data,changes);
  if(save({acceptRecoveryMirror:true,skipGoogleTaskSync:true})===false){
   for(const [key,value] of previous)if(value===undefined)delete data[key];else data[key]=value;
  }else render();
 };
 const mount=()=>{
  finishDrawing();updateVoiceControls();
  timers.forEach(clearInterval);timers=[];
  document.querySelectorAll('[data-stopwatch][data-running="true"]').forEach(output=>{const tick=()=>output.textContent=formatTime(Number(output.dataset.elapsed||0)+Date.now()-Number(output.dataset.started||Date.now()));tick();timers.push(setInterval(tick,1000));});
  stopReorder?.();
  document.querySelectorAll('[data-custom-drag], [data-custom-drag-add]').forEach(handle=>mountReorder(handle,current()));
  const page=document.querySelector('[data-custom-page]');
  for(const editor of page?.querySelectorAll('[data-sentence-typing]')||[])mountSentenceTyping(editor);
  for(const editor of page?.querySelectorAll('[data-formatted-note-input]')||[]){
   renderedNoteValues.set(editor,entries()[editor.dataset.noteKey]);
   const capture=()=>{
    const selection=document.getSelection();
    if(selection?.rangeCount&&editor.contains(selection.getRangeAt(0).commonAncestorContainer))noteRanges.set(editor,selection.getRangeAt(0).cloneRange());
   };
   editor.addEventListener('focusout',capture);
   editor.closest('[data-formatted-note]').querySelector('.custom-note-format-tools').addEventListener('pointerdown',event=>{
    if(event.target.closest('button')){capture();if(event.pointerType==='mouse')event.preventDefault();}
   });
   editor.addEventListener('paste',event=>{
    event.preventDefault();
    if(options.blocked?.())return;
    const text=event.clipboardData?.getData('text/plain');
    if(text)document.execCommand('insertText',false,text);
   });
   editor.addEventListener('drop',event=>event.preventDefault());
   editor.addEventListener('compositionstart',()=>editor.richNoteComposing=true);
   editor.addEventListener('compositionend',()=>{editor.richNoteComposing=false;updateRichNote(editor);});
  }
  const form=current();
  if(form&&page?.closest('.polished-form'))queueMicrotask(()=>applyRepeatingRows(form,page));
  if(page?.closest('.polished-form')){
   page.addEventListener('input',event=>{
    const target=event.target,key=target.dataset?.entry;
    if(target.dataset?.formGoalAmount!=='current'||!key?.startsWith(`form:${current()}:custom:`)||!key.endsWith(':goal-current')||goalStarts.has(target))return;
    const data=entries();
    goalStarts.set(target,{notebook:options.notebookIdentity?.()||data,current:data[key],target:data[key.slice(0,-7)+'target']});
   },{capture:true});
   page.addEventListener('focusout',event=>queueMicrotask(()=>goalStarts.delete(event.target)));
  }

  page?.addEventListener('notebook-content-updated',()=>{refreshReferenceFields();refreshBudgetReferences();refreshCalculations();refreshSimpleFields();refreshTableSummaries();refreshChecklistStatus();refreshTableSearches(page);refreshFormEffects();});
  refreshTableSearches(page,true);
  page?.addEventListener('focusout',event=>{
   if(event.target.hasAttribute('data-custom-table-cell')){
    // Do not hide a row while a click on one of its actions is still landing.
    const row=event.target.closest('[data-smart-row]');
    if(!event.relatedTarget||row?.contains(event.relatedTarget))return;
    const search=event.target.closest('[data-custom-component]')?.querySelector('[data-custom-table-search]');
    if(search&&(search.value||search.closest('[data-table-search]')?.querySelector('[data-custom-table-status-filter]')?.value))queueMicrotask(()=>{if(search.isConnected)refreshTableSearch(search);});
   }
  });
  const calendarRules=current()&&get(current())?.components.some(field=>isDateRule(field.rule));
  if(page&&(calendarRules||page.querySelector('[data-form-date-tracker],[data-habit-tracker],[data-custom-countdown]'))){
   let ruleDay=new Date().toDateString();
   timers.push(setInterval(()=>{
    if(!page.isConnected||document.hidden)return;
    refreshHabitTrackers(page);
    for(const card of page.querySelectorAll('[data-form-date-tracker]'))refreshDateTracker(card);
    for(const badge of page.querySelectorAll('[data-custom-countdown]'))refreshCountdown(badge,entries()[badge.dataset.customCountdown]);
    if(calendarRules){const day=new Date().toDateString();if(ruleDay!==day){ruleDay=day;refreshFormEffects();}}
   },30000));
  }
  if(page?.querySelector('[data-checklist-period-label]')){
   const interval=setInterval(()=>{
    if(!page.isConnected){clearInterval(interval);return;}
    if(refreshChecklistStatus())refreshFormEffects();
   },30000);
   timers.push(interval);
  }
  refreshFormEffects();
  document.querySelectorAll('[data-custom-canvas]').forEach(canvas=>mountCanvas(canvas,current()));
 };
 function mountReorder(handle,form){
  const type=handle.dataset.customDragAdd;
  const page=handle.closest('.custom-builder')?.querySelector('[data-custom-page]');
  const componentSource=handle.closest('[data-custom-drop]'),source=componentSource||handle.closest('.custom-picker-item');
  if(!page||!source)return;
  let drag=null;
  function locate(x,y){
   const candidate=document.elementFromPoint(x,y)?.closest('[data-custom-drop]');
   const target=candidate&&page.contains(candidate)&&candidate!==componentSource?candidate:null;
   const rect=target?.getBoundingClientRect();
   const side=rect&&y>=rect.top+rect.height/2?'after':'before';
   if(drag.target===target&&drag.side===side)return;
   if(drag.target)delete drag.target.dataset.dropPosition;
   drag.target=target;drag.side=side;
   if(target)target.dataset.dropPosition=side;
  }
  function scrollAtEdge(){
   if(!drag?.started)return;
   const {x,y}=drag;
   if(y>=0&&y<55)window.scrollBy(0,-12);
   else if(y>window.innerHeight-55&&y<window.innerHeight)window.scrollBy(0,12);
   locate(x,y);
   drag.frame=requestAnimationFrame(scrollAtEdge);
  }
  function end(event,commit=false){
   if(!drag||(event&&event.pointerId!==drag.pointer))return;
   if(commit&&drag.started)locate(event.clientX,event.clientY);
   const {target,side,started,notebook,pointer,frame}=drag;drag=null;
   if(frame)cancelAnimationFrame(frame);
   if(target)delete target.dataset.dropPosition;
   delete source.dataset.dragMoving;
   stopReorder=null;
   if(handle.hasPointerCapture(pointer))handle.releasePointerCapture(pointer);
   if(!commit||!started||!target||form!==current()||options.blocked?.()||(options.notebookIdentity?.()||entries())!==notebook)return;
   const def=get(form);if(!def||(def.presentation==='form'&&entries()[`form:${form}:layout-edit`]!=='yes'))return;
   if(type&&Object.hasOwn(COMPONENTS,type)){
    set(form,addComponent(def,type,id(),{anchor:target.dataset.customDrop,side}));
    render();toast(`${COMPONENTS[type].label} added.`);
    return;
   }
   const next=moveComponentBeside(def,handle.dataset.customDrag,target.dataset.customDrop,side);
   if(next===def)return;
   set(form,next);render();toast(`Moved to position ${next.components.findIndex(c=>c.id===handle.dataset.customDrag)+1} of ${next.components.length}.`);
  }
  handle.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||drag||options.blocked?.())return;
   stopReorder?.();
   drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY,notebook:options.notebookIdentity?.()||entries()};
   stopReorder=()=>end();
   e.preventDefault();handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove',e=>{
   if(drag?.pointer!==e.pointerId)return;
   drag.x=e.clientX;drag.y=e.clientY;
   if(!drag.started&&Math.hypot(drag.x-drag.originX,drag.y-drag.originY)<6)return;
   if(!drag.started){drag.started=true;source.dataset.dragMoving='yes';drag.frame=requestAnimationFrame(scrollAtEdge);}
   locate(drag.x,drag.y);
  });
  handle.addEventListener('pointerup',e=>end(e,true));
  handle.addEventListener('pointercancel',e=>end(e));
  handle.addEventListener('lostpointercapture',e=>end(e));
 }
 const canvasHistory=new Map(),canvasMounts=[];
 function mountCanvas(canvas,form){
  const key=`planner:${form}:${canvas.dataset.customCanvas}`;
  const historyKey=(options.notebookIdentity?.()||'')+':'+key;
  const history=canvasHistory.get(historyKey)||{undo:[],redo:[]};
  canvasHistory.set(historyKey,history);
  canvasMounts.push(mountPlanningCanvas(canvas,key,history,options));
 }
 const finishDrawing=()=>{canvasMounts.forEach(mount=>mount.dispose());canvasMounts.length=0;};

 return {create,get,set,finish,requireDefinition,handle,input,changed,mount,tableUndo:()=>removedRow?.form===current()&&removedRow?.notebook===(options.notebookIdentity?.()||entries())?removedRow.table:'',hasUndo:()=>!!removed?.component&&removed.form===current()&&removed.notebook===(options.notebookIdentity?.()||entries()),definitionFromTemplate,finishDrawing,cancelRecording:()=>voice.cancel()};
}


// A form drawing keeps the same normalized stroke records as Notes. The active
// path lives in memory, with a recovery checkpoint and one completed save.
export function mountPlanningCanvas(canvas,key,history,options){
 const toolbar=canvas.previousElementSibling;
 const notebook=options.notebookIdentity?.();
 const sameNotebook=()=>!options.notebookIdentity||options.notebookIdentity()===notebook;
 const canWrite=()=>sameNotebook()&&!options.blocked?.();
 const {undo,redo}=history;
 let paths=clone(options.ink()[key]||[]),active=null,activePointerId=null,activePointerType=null;
 let tool='pen',colour='#313a41',size=3,ctx,width=0,height=0,dpr=0,frame=null;
 let redoBeforeStroke=[],lastCheckpoint=0,disposed=false,straightener=null;
 canvas.style.touchAction='none';

 const draw=()=>{
  if(!ctx||!width||!height)return;
  ctx.clearRect(0,0,width,height);
  for(const path of paths)drawInkStroke(ctx,path,width,height);
  ctx.globalCompositeOperation='source-over';
 };
 const resize=()=>{
  if(disposed||!canvas.isConnected)return;
  const r=canvas.getBoundingClientRect(),scale=globalThis.devicePixelRatio||1;
  if(r.width<=0||r.height<=0)return;
  const pixelsWide=Math.max(1,Math.round(r.width*scale));
  const pixelsHigh=Math.max(1,Math.round(r.height*scale));
  // Reallocating either dimension clears the canvas. Do it only on an
  // actual change; painting an active stroke should never reset the bitmap.
  if(canvas.width!==pixelsWide)canvas.width=pixelsWide;
  if(canvas.height!==pixelsHigh)canvas.height=pixelsHigh;
  width=r.width;height=r.height;dpr=scale;
  ctx=canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  draw();
 };
 const requestDraw=()=>{
  if(frame!==null)return;
  frame=requestAnimationFrame(()=>{
   frame=null;
   if(disposed||!canvas.isConnected)return;
   if((globalThis.devicePixelRatio||1)!==dpr)resize();
   else draw();
  });
 };
 const checkpoint=(force=false)=>{
  if(!canWrite())return;
  const now=Date.now();
  options.ink()[key]=paths;
  // Keep the active path recoverable on long strokes without serialising
  // the notebook on each pointer sample.
  if(options.protectInk&&(force||now-lastCheckpoint>=250)){
   lastCheckpoint=now;options.protectInk(key,paths);
  }
 };
 const commit=()=>{
  if(!canWrite())return;
  if(options.commitInk)options.commitInk(key,paths);
  else{options.ink()[key]=clone(paths);options.save();}
 };
 const release=id=>{
  try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}
 };
 const finish=e=>{
  if(activePointerId===null||e&&e.pointerId!==activePointerId)return;
  const id=activePointerId;
  if(e?.type==='pointerup'&&active&&canWrite()){
   const rect=canvas.getBoundingClientRect();
   if(straightener?.snapped)straightener.update(eventToInkPoint(e,rect));
   else appendPointerSamples(active.points,e,rect);
  }
  straightener?.cancel();straightener=null;
  if(canvas.dataset)delete canvas.dataset.inkSnapped;
  activePointerId=null;activePointerType=null;
  if(active){active=null;commit();}
  release(id);
  requestDraw();
 };
 const abortFinger=()=>{
  // A real pen takes over a palm-first contact, even if finger drawing is
  // enabled. Restore the pre-contact drawing and history before starting it.
  const id=activePointerId;
  straightener?.cancel();straightener=null;if(canvas.dataset)delete canvas.dataset.inkSnapped;
  activePointerId=null;activePointerType=null;active=null;
  paths=undo.pop()||paths;
  redo.splice(0,redo.length,...redoBeforeStroke);
  release(id);
 };
 canvas.onpointerdown=e=>{
  if(disposed||!canWrite()||e.button>0)return;
  if(e.pointerType==='touch'&&!options.allowFinger?.()&&navigator.maxTouchPoints>1)return;
  const p=eventToInkPoint(e,canvas.getBoundingClientRect());
  if(!p)return;
  const takingOver=activePointerId!==null;
  if(takingOver){
   if(e.pointerType!=='pen'||activePointerType!=='touch')return;
   abortFinger();
  }else paths=clone(options.ink()[key]||[]);
  e.preventDefault();
  activePointerId=e.pointerId;activePointerType=e.pointerType;
  try{canvas.setPointerCapture(e.pointerId);}catch{
   // The browser may have cancelled the contact before capture.
   activePointerId=null;activePointerType=null;if(takingOver)commit();requestDraw();return;
  }
  undo.push(clone(paths));redoBeforeStroke=redo.slice();redo.length=0;
  active={tool,color:colour,size:tool==='eraser'?size*3:size,points:[p]};
  paths.push(active);
  if(['pen','pencil','highlighter'].includes(tool)){
   const stroke=active;
   straightener=createHoldStraightener({stroke,getSize:()=>canvas.getBoundingClientRect(),
    isCurrent:()=>!disposed&&canvas.isConnected&&canWrite()&&active===stroke&&activePointerId!==null,
    onChange:()=>{checkpoint(true);requestDraw();},
    onSnap:kind=>{if(canvas.dataset)canvas.dataset.inkSnapped=kind;options.toast?.(kind==='line'?'Line straightened · drag to adjust':'Shape straightened');}});
  }
  checkpoint(true);requestDraw();
 };
 canvas.onpointermove=e=>{
  if(disposed||!active||e.pointerId!==activePointerId||!canWrite())return;
  e.preventDefault();
  const count=active.points.length,rect=canvas.getBoundingClientRect();
  if(straightener?.snapped)straightener.update(eventToInkPoint(e,rect));
  else {
   const last=appendPointerSamples(active.points,e,rect);
   straightener?.update(last);
   if(active.points.length!==count){checkpoint();requestDraw();}
  }
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish;
 // iOS may also emit TouchEvents for an active Pencil contact. Do not let
 // those compete with PointerEvents, and do not intercept other UI gestures.
 const guard=e=>{
  if(canWrite()&&(activePointerId!==null||Array.from(e.changedTouches||[]).some(t=>t.touchType==='stylus')))
   e.preventDefault();
 };
 canvas.addEventListener('touchstart',guard,{passive:false});
 canvas.addEventListener('touchmove',guard,{passive:false});
 const updated=()=>{
  if(!active&&sameNotebook()){paths=clone(options.ink()[key]||[]);requestDraw();}
 };
 canvas.addEventListener('notebook-content-updated',updated);
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 const action=(button,change)=>{if(button)button.onclick=()=>{
  if(!canWrite()||disposed)return;
  finish();if(change()){commit();requestDraw();}
 };};
 toolbar?.querySelectorAll('[data-custom-ink-tool]').forEach(button=>button.onclick=()=>{
  if(!canWrite()||disposed)return;
  finish();
  tool=button.dataset.customInkTool;
  toolbar.querySelectorAll('[data-custom-ink-tool]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));
 });
 const sizePicker=toolbar?.querySelector('[data-custom-ink-size]');
 if(sizePicker)sizePicker.oninput=e=>{size=Number(e.target.value);toolbar.querySelectorAll('.custom-size-picker output').forEach(o=>o.textContent=size);};
 toolbar?.querySelectorAll('.custom-size-picker').forEach(p=>p.addEventListener('toggle',()=>{if(p.open)toolbar.querySelectorAll('.custom-size-picker').forEach(other=>{if(other!==p)other.open=false;});}));
 const picker=toolbar?.querySelector('[data-custom-ink-colour]');
 if(picker)picker.oninput=e=>colour=e.target.value;
 const undoButton=toolbar?.querySelector('[data-custom-ink-undo]');
 action(undoButton,()=>{if(!undo.length)return false;redo.push(clone(paths));paths=undo.pop();return true;});
 const redoButton=toolbar?.querySelector('[data-custom-ink-redo]');
 action(redoButton,()=>{if(!redo.length)return false;undo.push(clone(paths));paths=redo.pop();return true;});
 action(toolbar?.querySelector('[data-custom-ink-clear]'),()=>{if(!paths.length)return false;undo.push(clone(paths));redo.length=0;paths=[];return true;});
 return {
  finish:()=>finish(),
  dispose:()=>{
   if(disposed)return;
   finish();disposed=true;
   observer.disconnect();
   if(frame!==null)cancelAnimationFrame(frame);
   frame=null;
   canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null;
   canvas.removeEventListener('touchstart',guard);
   canvas.removeEventListener('touchmove',guard);
   canvas.removeEventListener('notebook-content-updated',updated);
  }
 };
}

export {COMPONENTS};

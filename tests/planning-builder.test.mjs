import test from 'node:test';
import assert from 'node:assert/strict';
import {blankDefinition,parseDefinition,serialiseDefinition,addComponent,moveComponent,moveComponentBeside,removeComponent,duplicateComponent,definitionFromTemplate,deadlineStatus,formDateTrackerStatus,formNotebookReminders,formCalendarDraftTimes,linkedLocalDateChange,linkedLocalTaskDateChange,habitTrackerWeek,checkboxStatusChange,goalStatusChange,goalCompletionEstimate,linkedBudgetAmount,currencyFormSuggestions,formSpacerSize,sentenceInsertion,renderFormattedNoteText,renderCustomLibrary,createPlanningBuilder,formHasSavedWork,formExistingRecords,recurringChecklistPeriod,checklistMarkKey,localTaskForFormAction,isFormRelationshipKey,resolveNumericFormReference,groupFormSections,moveFormSection} from '../planning-builder.js';

import {mergeNotebook,resolveConflict} from "../sync.js";
test('custom form definitions remain string-backed and preserve component order',()=>{
 let form=blankDefinition('Ward round');
 form=addComponent(form,'note','a');
 form=addComponent(form,'checklist','b');
 form=moveComponent(form,'b',-1);
 assert.deepEqual(form.components.map(c=>c.type),['checklist','note']);
 const restored=parseDefinition(serialiseDefinition(form));
 assert.equal(restored.title,'Ward round');
 assert.deepEqual(restored.components.map(c=>c.id),['b','a']);
});

test('duplicate and reversible removal do not mutate the source definition',()=>{
 const source=addComponent(blankDefinition(),'rating','rating-a');
 const copy=duplicateComponent(source,'rating-a','rating-b');
 assert.equal(source.components.length,1);
 assert.equal(copy.components.length,2);
 const removed=removeComponent(copy,'rating-a');
 assert.equal(removed.removed.type,'rating');
 assert.equal(removed.index,0);
 assert.deepEqual(removed.definition.components.map(c=>c.id),['rating-b']);
});

test('ready-made forms convert to editable notebook components',()=>{
 const template={id:'trip',title:'Plan a trip',columns:['Day','Place']};
 const flow={contextTitle:'Trip outline',tableTitle:'Itinerary',columns:['Day','Place']};
 const result=definitionFromTemplate(template,flow,'My trip');
 assert.equal(result.sourceTemplate,'trip');
 assert.deepEqual(result.components.map(c=>c.type),['note','checklist','deadline','rating']);
 assert.equal(result.components[1].items[1].label,'Place');
});

test('deadline badges distinguish remaining, due and overdue days',()=>{
 const today=new Date(2026,9,19);
 assert.equal(deadlineStatus('2026-10-21',today),'2 days remaining');
 assert.equal(deadlineStatus('2026-10-19',today),'Due today');
 assert.equal(deadlineStatus('2026-10-18',today),'1 day overdue');
});

test('existing version-one layouts round trip without changing component or checklist identities',()=>{
 const types=['note','checklist','drawing','voice','rating','stopwatch','deadline','location'];
 const form=types.reduce((def,type)=>addComponent(def,type,type+'-old'),blankDefinition('Legacy'));
 form.components[1].items.push({id:'back-up-1',label:'Kept'});
 form.sourceTemplate='saved-original';
 form.futureMetadata={retained:true};
 assert.deepEqual(parseDefinition(serialiseDefinition(form)),form);
 assert.deepEqual(parseDefinition(serialiseDefinition(blankDefinition())),blankDefinition());
 assert.deepEqual(parseDefinition(undefined,'Uninitialised'),blankDefinition('Uninitialised'));
});

test('unreadable definitions are not treated as blank or partially understood',()=>{
 const note={id:'note-old',type:'note'};
 for(const raw of [null,'', '{broken', '{"version":2,"components":[]}',
  JSON.stringify({version:1,components:[note,{...note,type:'unknown',id:'other'}]}),
  JSON.stringify({version:1,components:[note,note]}),
  JSON.stringify({version:1,components:[{id:'list',type:'checklist',items:[{id:'bad id'}]}]})
 ])assert.equal(parseDefinition(raw),null);
});

test('editing, copying or finishing an unreadable sheet leaves layout, answers and ink intact',async()=>{
 const raw=JSON.stringify({version:2,components:[{id:'note-old',type:'future-field'}]});
 const entries={'form:legacy:type':'custom','form:legacy:title':'Legacy','form:legacy:custom-definition':raw,'form:legacy:custom:note-old:value':'Keep'};
 const ink={'planner:legacy:drawing-old':[{points:[{x:.4,y:.5}]}]},before=structuredClone({entries,ink}),messages=[];
 const builder=createPlanningBuilder({entries:()=>entries,ink:()=>ink,current:()=>'legacy',id:()=>'new',save:()=>assert.fail('must not save'),render:()=>assert.fail('must not render'),toast:m=>messages.push(m)});
 assert.equal(builder.get('legacy'),null);
 assert.equal(builder.finish('legacy'),false);
 assert.throws(()=>builder.set('legacy',blankDefinition()),/kept/);
 assert.throws(()=>builder.create('Copy',JSON.parse(raw)),/kept/);
 assert.equal(await builder.handle({customAdd:'note'}),true);
 assert.equal(await builder.handle({customFormDuplicate:'legacy'}),true);
 assert.equal(messages.length,2);
 assert.deepEqual({entries,ink},before);
});

test('simultaneous layout reorders and deletion versus edit stay explicit conflicts',()=>{
 const key='form:legacy:custom-definition',answer='form:legacy:custom:a:value';
 const original=['a','b','c'].reduce((def,id)=>addComponent(def,'note',id),blankDefinition());
 const changes=[
  [moveComponent(original,'a',1),moveComponent(original,'c',-1)],
  [removeComponent(original,'a').definition,{...original,components:original.components.map(c=>c.id==='a'?{...c,title:'Other device title'}:c)}]
 ];
 for(const [mine,theirs] of changes){
  const base={entries:{[key]:serialiseDefinition(original),[answer]:'old'}},local={entries:{...base.entries,[key]:serialiseDefinition(mine)}},remote={entries:{...base.entries,[key]:serialiseDefinition(theirs),[answer]:'new'}};
  const result=mergeNotebook(base,local,remote);
  assert.deepEqual(result.conflicts.map(c=>c.path),[['entries',key]]);
  assert.equal(result.data.entries[answer],'new');
  resolveConflict(result.data,result.conflicts[0],'remote');
  assert.deepEqual(parseDefinition(result.data.entries[key]),theirs);
 }
});


test('drop before and after use stable identities and do not change the source',()=>{
 const initial=['a','b','c','d'].reduce((form,id)=>addComponent(form,'note',id),blankDefinition());
 const ids=form=>form.components.map(c=>c.id).join('');
 assert.equal(ids(moveComponentBeside(initial,'a','c','after')),'bcad');
 assert.equal(ids(moveComponentBeside(initial,'d','b','before')),'adbc');
 assert.equal(ids(initial),'abcd');
 assert.equal(moveComponentBeside(initial,'a','b','before'),initial);
 assert.equal(moveComponentBeside(initial,'a','missing','after'),initial);
 assert.equal(moveComponentBeside(initial,'a','a','after'),initial);
});


test('structural components insert relative to stable anchors without replacing answers or IDs',()=>{
 const original=addComponent(blankDefinition(),'note','existing-note');
 const section=addComponent(original,'heading','section-a',{anchor:'existing-note'});
 const divided=addComponent(section,'divider','divider-a',{anchor:'section-a',side:'after'});
 assert.deepEqual(divided.components.map(x=>x.id),['section-a','divider-a','existing-note']);
 assert.deepEqual(parseDefinition(serialiseDefinition(divided)),divided);
 assert.equal(original.components.length,1);
 assert.equal(divided.components[0].size,'wide');
});

test('link references belong to the original component, not copied answers',async()=>{
 const {isFormRelationshipKey}=await import('../planning-builder.js');
 assert.equal(isFormRelationshipKey('form:source:custom:deadline:calendar-event'),true);
 assert.equal(isFormRelationshipKey('form:source:custom:deadline:task'),true);
 assert.equal(isFormRelationshipKey('form:source:custom:deadline:value'),false);
 assert.equal(isFormRelationshipKey('form:source:custom:table:table:cell:row:task'),false);
});

test('saved lists ignore opening metadata but preserve work, legacy layouts and tabs',()=>{
 const custom={title:'My planning page',template:{id:'custom',title:'Custom planning page'}};
 const generic={title:'Learning plan',template:{id:'learning-plan',title:'Learning plan'}};
 const fields={rows:'4',accessed:'2040-07-01',edited:'2040-07-01','layout-edit':'yes'};
 assert.equal(formHasSavedWork({record:custom,fields,definition:blankDefinition()}),false);
 assert.equal(formHasSavedWork({record:custom,fields,definition:{...blankDefinition(),pageStyle:{paper:'grid'}}}),true);
 assert.equal(formHasSavedWork({record:generic,fields}),false);
 assert.equal(formHasSavedWork({record:custom,fields,definition:null}),true);
 assert.equal(formHasSavedWork({record:custom,fields,definition:addComponent(blankDefinition(),'note','a')}),true);
 assert.equal(formHasSavedWork({record:generic,fields:{...fields,'flow-cell-0-0':'0'}}),true);
 assert.equal(formHasSavedWork({record:generic,fields:{...fields,'saved-sheet':'yes'}}),true);
 assert.equal(formHasSavedWork({record:{...generic,tabbed:true},fields}),true);
 assert.equal(formHasSavedWork({record:generic,fields,hasInk:true}),true);
 assert.equal(formHasSavedWork({record:generic,fields,hasExternalData:true}),true);
});

test('recurring checklists use local calendar periods without replacing existing tick keys',()=>{
 const at=new Date('2040-06-01T00:15:00Z');
 assert.equal(recurringChecklistPeriod('daily',at,'UTC'),'daily:2040-06-01');
 assert.equal(recurringChecklistPeriod('daily',at,'America/New_York'),'daily:2040-05-31');
 assert.equal(recurringChecklistPeriod('weekly',new Date('2040-06-04T00:15:00Z')),'weekly:2040-06-04');
 assert.equal(recurringChecklistPeriod('monthly',at),'monthly:2040-06-01');
 assert.equal(recurringChecklistPeriod('monthly',at,'America/New_York'),'monthly:2040-05-01');
 assert.equal(recurringChecklistPeriod('invalid',at),'');
 assert.equal(checklistMarkKey('f',{id:'c'},'item'),'form:f:custom:c:checked-item');
 assert.equal(checklistMarkKey('f',{id:'c'},'item','daily:2040-06-01'),'form:f:custom:c:checklist-period:daily:2040-06-01:item');
});

test('form action targets only known non-Google tasks and never copies its opt-in',()=>{
 const local={id:'a',listId:'local'},named={id:'b',listId:'named'},remote={id:'c',listId:'gt:work'},synced={id:'d',listId:'local',googleTask:{id:'remote'}},archived={id:'e',archived:true},missingList={id:'f',listId:'missing'},mappedList={id:'g',listId:'named-remote'};
 const all=[local,named,remote,synced,archived,missingList,mappedList];
 const lists=[{id:'named'},{id:'named-remote',googleList:{id:'remote'}}];
 assert.strictEqual(localTaskForFormAction(all,lists,'a'),local);
 assert.strictEqual(localTaskForFormAction(all,lists,'b'),named);
 for(const id of ['c','d','e','f','g','none'])assert.equal(localTaskForFormAction(all,lists,id),null);
 assert.equal(isFormRelationshipKey('form:f:custom:item:task-action'),true);
});

test('a rejected checkbox save rolls back the linked completion and answer together',()=>{
 const key='form:f:custom:check:value',source='form:f:custom:check:',values={
  'form:f:custom-definition':serialiseDefinition(addComponent(blankDefinition(),'checkbox','check')),
  [source+'task']:'local-job',[source+'task-action']:'local-job'
 };
 let done=false,attempts=0;
 const builder=createPlanningBuilder({entries:()=>values,current:()=> 'f',ink:()=>({}),save:options=>{assert.equal(options.skipGoogleTaskSync,true);assert.equal(done,true);attempts++;return false;},completeLinkedTask:id=>{assert.equal(id,'local-job');done=true;return ()=>{done=false;};}});
 const control={dataset:{customAnswer:key},checked:true};
 builder.changed(control);
 assert.equal(attempts,1);assert.equal(done,false);assert.equal(control.checked,false);assert.equal(values[key],undefined);
});

test('cross-form links resolve another active form’s number and retain zero',()=>{
 const record={key:'source',title:'Source',template:{id:'custom'}};
 const field={id:'amount',type:'currency',title:'Amount',unit:'EUR'},raw=JSON.stringify({form:'source',field:'amount'});
 const options={destination:'target',recordFor:id=>id==='source'?record:null,definitionFor:()=>({components:[field]}),answerFor:()=>0};
 const reference=resolveNumericFormReference(raw,options);
 assert.deepEqual(reference.value,{ok:true,value:0});assert.equal(reference.unit,'EUR');
 assert.equal(resolveNumericFormReference(raw,{...options,destination:'source'}),null);
 assert.equal(resolveNumericFormReference(raw,{...options,recordFor:()=>({...record,archived:true})}),null);
 assert.equal(resolveNumericFormReference(raw,{...options,definitionFor:()=>({components:[{...field,type:'calculation'}]})}).value.code,'missing');
 assert.equal(resolveNumericFormReference('broken',options),null);
 assert.equal(isFormRelationshipKey('form:x:custom:y:form-reference'),true);
});

test('form styles export only supported paper and accent names and no answer data',async()=>{
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 const source={...addComponent(blankDefinition(),'note','note'),pageStyle:{paper:'ruled',accent:'plum',css:'not a style'}};
 source.components[0].accent='ochre';source.components[0].value='PRIVATE ANSWER';
 const layout=templateDefinitionForTransfer(source,'A layout');
 assert.deepEqual(layout.pageStyle,{paper:'ruled',accent:'plum'});
 assert.equal(layout.components[0].accent,'ochre');
 assert.equal(layout.components[0].value,undefined);
 source.pageStyle={paper:'__proto__',accent:['sage']};source.components[0].accent='url(outside)';
 const safe=templateDefinitionForTransfer(source,'A layout');
 assert.equal(safe.pageStyle,undefined);assert.equal(safe.components[0].accent,undefined);
});

test('grouped sections can move without changing fields or absorbing the preface',async()=>{
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 const fields=[
  {id:'p',type:'note'},
  {id:'h1',type:'heading',sectionLayout:'two'},
  {id:'n',type:'number',size:'compact'},
  {id:'h2',type:'heading',sectionLayout:'one'},
  {id:'c',type:'checkbox'},
  {id:'h3',type:'heading',sectionLayout:'invalid'}
 ];
 const def={version:1,title:'Planner',components:fields};
 assert.deepEqual(groupFormSections(fields).map(s=>s.fields.map(f=>f.id)),[['p'],['h1','n'],['h2','c'],['h3']]);
 assert.equal(moveFormSection(def,'h1',-1),def);
 assert.equal(moveFormSection(def,'h3',-1),def);
 const moved=moveFormSection(def,'h2',-1);
 assert.deepEqual(moved.components.map(f=>f.id),['p','h2','c','h1','n','h3']);
 assert.deepEqual(def.components.map(f=>f.id),['p','h1','n','h2','c','h3']);
 const imported=templateDefinitionForTransfer(moved,'Planner');
 assert.equal(imported.components[1].sectionLayout,'one');
 assert.equal(imported.components[3].sectionLayout,'two');
 assert.equal(imported.components[5].sectionLayout,undefined);
});

test('website blocks accept full web URLs and never render disallowed schemes or credentials',async()=>{
 const {formWebsiteUrl,renderComponent}=await import('../planning-builder.js');
 assert.equal(formWebsiteUrl(' https://example.test/path?q=1#top ').href,'https://example.test/path?q=1#top');
 assert.equal(formWebsiteUrl('http://example.test/').hostname,'example.test');
 for(const value of ['example.test','//example.test','mailto:hello@example.test','file:///notes','javascript:void(0)','https://user:secret@example.test/','https:///example.test','https://exa mple.test','https://example.test/\\no',null]){
  assert.equal(formWebsiteUrl(value),null,String(value));
 }
 const link={id:'link',type:'website-link',title:'Link'},esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
 assert.doesNotMatch(renderComponent({form:'sheet',component:link,entry:()=> 'javascript:void(0)',esc,polished:true}),/href=|javascript:/);
 assert.match(renderComponent({form:'sheet',component:link,entry:()=> 'https://example.test/',esc,polished:true}),/href="https:\/\/example.test\/" target="_blank" rel="noopener noreferrer"/);
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 const template=templateDefinitionForTransfer({version:1,components:[{...link,value:'https://private.example.test/'},{id:'info',type:'info-box',title:'Info',value:'Private text'}]},'Example');
 assert.deepEqual(template.components.map(c=>c.type),['website-link','info-box']);
 assert.ok(template.components.every(c=>c.value===undefined));
});

test('goal tracker validates inputs, handles zero and caps completion without rounding a partial goal to complete',async()=>{
 const {goalTrackerProgress}=await import('../planning-builder.js');
 assert.deepEqual(goalTrackerProgress('', '100'),{percent:0,remaining:100,complete:false});
 assert.deepEqual(goalTrackerProgress('29','100'),{percent:29,remaining:71,complete:false});
 assert.deepEqual(goalTrackerProgress('1.25','2.50'),{percent:50,remaining:1.25,complete:false});
 assert.equal(goalTrackerProgress('9999','10000').percent,99);
 for(const value of ['100','120','1e308'])assert.deepEqual(goalTrackerProgress(value,'100'),{percent:100,remaining:0,complete:true});
 for(const [current,target] of [['',''],['1','0'],['1','-2'],['1','Infinity'],['-1','5'],['words','5']])assert.ok(goalTrackerProgress(current,target).message);
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 const clean=templateDefinitionForTransfer({version:1,components:[{id:'g',type:'goal-tracker',title:'Goal',current:25,target:50}]},'Goals');
 assert.deepEqual(clean.components,[{id:'g',type:'goal-tracker',title:'Goal'}]);
});

test('notebook page links resolve existing identities and never become copied template data',async()=>{
 const {resolveFormNoteLink}=await import('../planning-builder.js');
 const notes=[{id:'note',title:'  My note  ',text:'Private body'},{id:'idea',idea:true,sharedTitle:'Shared idea'},{id:'page',parentIdeaId:'idea',idea:true},{id:'deleted',deleted:true},{id:'archived',archived:true}];
 assert.deepEqual(resolveFormNoteLink(notes,'note'),{id:'note',title:'My note',kind:'Note'});
 assert.deepEqual(resolveFormNoteLink(notes,'idea'),{id:'idea',title:'Shared idea',kind:'Idea'});
 assert.deepEqual(resolveFormNoteLink(notes,'page'),{id:'page',title:'Untitled page',kind:'Idea page'});
 for(const id of ['deleted','archived','missing',undefined])assert.equal(resolveFormNoteLink(notes,id),null);
 assert.equal(isFormRelationshipKey('form:draft:custom:link:notebook-note'),true);
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 const clean=templateDefinitionForTransfer({version:1,components:[{id:'link',type:'note-link',title:'Reference',source:'note'}]},'Example');
 assert.deepEqual(clean.components,[{id:'link',type:'note-link',title:'Reference'}]);
});

test('linked media allows only existing notebook files and safe embedded image previews',async()=>{
 const {readFormMediaAssets,resolveFormMediaLink}=await import('../planning-builder.js');
 const image={id:'png',name:'Photo',type:'image/png',data:'data:image/png;base64,aGVsbG8='};
 const file={id:'file',name:'Document',type:'application/pdf',data:'data:application/pdf;base64,aGVsbG8='};
 const source=JSON.stringify([image,file,{...image,id:'svg',type:'image/svg+xml',data:'data:image/svg+xml;base64,aGVsbG8='},{...image,id:'remote',data:'https://example.test/image.png'},{...image,id:'wrong',data:'data:image/jpeg;base64,aGVsbG8='}]);
 assert.deepEqual(readFormMediaAssets(source),[{id:'png',name:'Photo',image:true,data:image.data},{id:'file',name:'Document',image:false,data:''}]);
 const notes=[{id:'source',title:'Files'},{id:'trash',title:'Deleted',deleted:true}],ref=(page,asset)=>JSON.stringify({page,asset});
 assert.equal(resolveFormMediaLink(notes,()=>source,ref('source','png')).page.title,'Files');
 assert.equal(resolveFormMediaLink(notes,()=>source,ref('trash','png')),null);
 assert.equal(resolveFormMediaLink(notes,()=>source,ref('source','remote')),null);
 assert.equal(resolveFormMediaLink(notes,()=>source,'{'),null);
 assert.equal(isFormRelationshipKey('form:sheet:custom:asset:notebook-media'),true);
});

test('date trackers count local calendar days and keep completion independent of the date',()=>{
 const today=new Date(2026,2,29,19);
 assert.equal(formDateTrackerStatus('milestone','2026-03-29',false,today),'Due today');
 assert.equal(formDateTrackerStatus('milestone','2026-03-28',false,today),'1 day overdue');
 assert.equal(formDateTrackerStatus('milestone','2026-03-28',true,today),'Completed');
 assert.equal(formDateTrackerStatus('milestone','2026-03-31',false,today),'2 days remaining');
 assert.equal(formDateTrackerStatus('milestone','',false,today),'Choose a target date');
 assert.equal(formDateTrackerStatus('days-since','2026-02-30',false,today),'Enter a valid start date');
 assert.equal(formDateTrackerStatus('days-since','2026-03-28',false,today),'1 day elapsed');
 assert.equal(formDateTrackerStatus('days-since','2026-03-31',false,today),'Starts in 2 days');
 assert.equal(formDateTrackerStatus('days-since','2026-03-29',false,today),'Starts today');
});

test('habit week starts Monday, uses a fixed timezone and rejects future or invalid weeks',()=>{
 const clock=new Date('2026-03-29T23:30:00Z');
 const london=habitTrackerWeek(clock,'Europe/London');
 assert.equal(london.week,'2026-03-30');
 assert.deepEqual(london.days,['2026-03-30','2026-03-31','2026-04-01','2026-04-02','2026-04-03','2026-04-04','2026-04-05']);
 assert.equal(habitTrackerWeek(clock,'America/New_York').today,'2026-03-29');
 assert.equal(habitTrackerWeek(clock,'Europe/London','2026-03-23').week,'2026-03-23');
 assert.equal(habitTrackerWeek(clock,'Europe/London','2026-04-06').week,london.week);
 assert.equal(habitTrackerWeek(clock,'Europe/London','2026-03-31').week,london.week);
});

test('status automation is opt-in, rejects competing rules and saves or rolls back atomically',()=>{
 const check={type:'checkbox',id:'check'},other={type:'checkbox',id:'other'},status={type:'status',id:'status',items:[{id:'done',label:'Done'}]},fields=[check,other,status];
 const source='form:f:custom:check:',checkKey=source+'value',statusKey='form:f:custom:status:value',
  action={target:'status',choice:'done',enabled:true},data={'form:f:custom-definition':serialiseDefinition({version:1,components:fields}),[statusKey]:'waiting'};
 const resolve=()=>checkboxStatusChange('f',check,fields,key=>data[key]);
 assert.equal(resolve(),null);
 data[source+'status-action']=JSON.stringify({...action,enabled:false});assert.equal(resolve(),null);
 data[source+'status-action']=JSON.stringify(action);assert.equal(resolve().key,statusKey);
 data['form:f:custom:other:status-action']=JSON.stringify(action);assert.equal(resolve(),null);
 delete data['form:f:custom:other:status-action'];
 assert.equal(isFormRelationshipKey(source+'status-action'),true);
 let accept=false,count=0,lastToast='';
 const builder=createPlanningBuilder({entries:()=>data,current:()=> 'f',ink:()=>({}),save:()=>{count++;return accept;},toast:x=>lastToast=x});
 const control={dataset:{customAnswer:checkKey},checked:true};
 builder.changed(control);assert.equal(data[statusKey],'waiting');assert.equal(data[checkKey],undefined);assert.equal(control.checked,false);
 accept=true;control.checked=true;
 builder.changed(control);assert.equal(data[statusKey],'done');assert.equal(data[checkKey],'yes');assert.match(lastToast,/Done/);
 data[statusKey]='waiting';
 builder.changed(control);assert.equal(data[statusKey],'waiting');
 control.checked=false;builder.changed(control);assert.equal(data[statusKey],'waiting');assert.equal(data[checkKey],'no');assert.equal(count,3);
});

test('linked budget amounts use signed minor units, preserve zero and do not substitute missing actuals',()=>{
 assert.equal(linkedBudgetAmount(undefined).code,'reference');
 assert.deepEqual(linkedBudgetAmount({planned:12345,actual:null}),{ok:true,value:123.45});
 assert.equal(linkedBudgetAmount({planned:12345,actual:null},'actual').code,'empty');
 assert.deepEqual(linkedBudgetAmount({actual:0},'actual'),{ok:true,value:0});
 assert.deepEqual(linkedBudgetAmount({actual:-123},'actual'),{ok:true,value:-1.23});
 assert.equal(linkedBudgetAmount({actual:1.4},'actual').code,'invalid');
});

test('subheadings and spaces stay inside their section and round-trip as layout components',async()=>{
 let form=blankDefinition('Weekend notes');
 for(const type of ['heading','subheading','spacer','note','divider'])form=addComponent(form,type,type);
 form.components[0].sectionLayout='two';form.components[2].spacing='large';
 const loaded=parseDefinition(serialiseDefinition(form));
 const groups=groupFormSections(loaded.components);
 assert.equal(groups.length,1);
 assert.deepEqual(groups[0].fields.map(x=>x.type),['heading','subheading','spacer','note','divider']);
 assert.equal(formSpacerSize(groups[0].fields[2].spacing),'large');
 assert.equal(formSpacerSize('1400px'),'');
 const {templateDefinitionForTransfer}=await import('../form-templates.js');
 const transfer=templateDefinitionForTransfer(loaded,'Weekend notes');
 assert.equal(transfer.components[2].spacing,'large');
 assert.equal(transfer.components[1].type,'subheading');
});

test('Build Your Own offers blank creation without a starter layout picker',()=>{
 const markup=renderCustomLibrary({records:[],esc:String});
 assert.match(markup,/data-custom-new/);
 assert.doesNotMatch(markup,/Start from a layout|data-custom-starter/);
 assert.deepEqual(blankDefinition('New page').components,[]);
});

test('formatted note preview renders a small safe subset and preserves literal text',()=>{
 const esc=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const html=renderFormattedNoteText('**Bold** and *italic*\n<mark>literal</mark>\n\n- One\n- Two\n\n1. First\n2. Second',esc);
 assert.equal(html,'<p><strong>Bold</strong> and <em>italic</em><br>&lt;mark&gt;literal&lt;/mark&gt;</p><ul><li>One</li><li>Two</li></ul><ol><li>First</li><li>Second</li></ol>');
 assert.match(renderFormattedNoteText('  ',esc),/No note written/);
 const rich='unbound-rich-note:v1:'+JSON.stringify([['p',[['strong',[['em',['Visible <text>']]]],' *literal*']],['script',['not rendered']]]);
 assert.equal(renderFormattedNoteText(rich,esc),'<p><strong><em>Visible &lt;text&gt;</em></strong> *literal*</p>');
});

test('existing record picker excludes unavailable records and does not change the notebook',()=>{
 const model={events:[{id:'one',title:'Existing meeting',date:'2027-01-04'},{id:'gone',title:'Hidden event',deleted:true}],
  lists:[{id:'named'},{id:'remote',googleList:{id:'g'}}],tasks:[
   {id:'ok',title:'Local task',listId:'named'},
   {id:'done',title:'Finished local task',done:true},
   {id:'a',title:'Archived',archived:true},{id:'d',title:'Deleted',deleted:true},
   {id:'o',title:'Task with uncertain save',taskSyncUncertain:true},{id:'r',title:'Google-linked list',listId:'remote'},
   {id:'g',title:'Google task',googleTask:{id:'g'}},{id:'e',title:'Sync problem',taskSyncError:'missing'}]};
 const before=JSON.stringify(model);
 assert.deepEqual(formExistingRecords('calendar-event',model).map(r=>r.id),['one']);
 assert.deepEqual(formExistingRecords('task',model).map(r=>r.id),['done','ok']);
 assert.deepEqual(formExistingRecords('unknown',model),[]);
 assert.equal(JSON.stringify(model),before);
});

test('notebook reminders are opt-in, respect calendar-day windows and skip inactive records',()=>{
 const definitions={active:[['due','date'],['future','deadline'],['late','deadline'],['complete','milestone'],['invalid','date'],['off','date'],['stale','note']],archive:[['due','deadline']]};
 const entries={};
 for(const [key,parts] of Object.entries(definitions)){
  entries['form:'+key+':custom-definition']=serialiseDefinition(parts.reduce((def,[name,type])=>addComponent(def,type,name),blankDefinition(key)));
 }
 const dates={due:['2029-03-04','7-days'],future:['2029-03-05','7-days'],late:['2029-03-01','due'],complete:['2029-03-03','due','yes'],invalid:['2029-02-30','30-days'],off:['2029-03-04',''],stale:['2029-03-03','due'],missing:['2029-03-03','due']};
 for(const [id,[date,lead,done]] of Object.entries(dates)){
  entries['form:active:custom:'+id+':value']=date;
  entries['form:active:custom:'+id+':notebook-reminder']=lead;
  if(done)entries['form:active:custom:'+id+':done']=done;
 }
 entries['form:archive:custom:due:value']='2029-02-26';
 entries['form:archive:custom:due:notebook-reminder']='due';
 const records=[{key:'active',title:'Active form',template:{id:'custom'}},{key:'archive',title:'Archived',template:{id:'custom'},archived:true}];
 const read=key=>entries[key];
 assert.deepEqual(formNotebookReminders(records,read,new Date(2029,1,25,23)).map(x=>[x.date,x.days]),[['2029-03-04',7]]);
 assert.deepEqual(formNotebookReminders(records,read,new Date(2029,2,1)).map(x=>[x.date,x.days]),[['2029-03-01',0],['2029-03-04',3],['2029-03-05',4]]);
 assert.equal(isFormRelationshipKey('form:active:custom:due:notebook-reminder'),true);
});

test('Smart Form calendar times are validated and keep their civil date through midnight',()=>{
 assert.deepEqual(formCalendarDraftTimes('2026-12-03','14:25'),{time:'14:25',endDate:'2026-12-03',endTime:'14:40'});
 assert.deepEqual(formCalendarDraftTimes('2026-12-31','23:55'),{time:'23:55',endDate:'2027-01-01',endTime:'00:10'});
 for(const time of ['',undefined,'7:05','24:00','09:60','07:05:00'])assert.equal(formCalendarDraftTimes('2026-12-03',time),null);
 assert.equal(formCalendarDraftTimes('2026-02-30','09:00'),null);
});

test('cross-form calculation links resolve one result, detect cycles and bound long paths',()=>{
 const definitions={},entries={};
 const ref=(form,field='result')=>JSON.stringify({form,field});
 const numeric=(form,value)=>{definitions[form]={components:[{id:'input',type:'number'},{id:'result',type:'calculation',formula:{op:'annual',left:'input'}}]};
  entries[`form:${form}:custom:input:value`]=value;};
 const linked=(form,source)=>{
  definitions[form]={components:[{id:'linked',type:'reference-number'},{id:'result',type:'calculation',formula:{op:'annual',left:'linked'}}]};
  entries[`form:${form}:custom:linked:form-reference`]=ref(source);
 };
 const options={destination:'consumer',recordFor:key=>({key,title:key,template:{id:'custom'}}),definitionFor:key=>definitions[key],entryFor:key=>entries[key],answerFor:(form,id)=>entries[`form:${form}:custom:${id}:value`]};
 numeric('source','5');linked('bridge','source');
 assert.deepEqual(resolveNumericFormReference(ref('bridge'),options).value,{ok:true,value:720});
 definitions.source.components.push({id:'unrelated',type:'calculation',formula:{op:'annual',left:'unrelated'}});
 assert.deepEqual(resolveNumericFormReference(ref('bridge'),options).value,{ok:true,value:720});
 linked('source','bridge');
 assert.equal(resolveNumericFormReference(ref('bridge'),options).value.code,'cycle');
 numeric('source','6');
 assert.deepEqual(resolveNumericFormReference(ref('bridge'),options).value,{ok:true,value:864});
 for(let i=0;i<18;i++)linked('nested-'+i,i===17?'bridge':'nested-'+(i+1));
 assert.equal(resolveNumericFormReference(ref('nested-0'),options).value.code,'depth');
});

test('goal status actions require an opted-in fresh crossing and share the conflict guard',()=>{
 const goal={id:'goal',type:'goal-tracker'},check={id:'check',type:'checkbox'},status={id:'stage',type:'status',items:[{id:'done',label:'Done'}]};
 const fields=[goal,check,status],base='form:form:custom:';
 const values={[base+'goal:goal-target']:'100',[base+'goal:goal-current']:'100'};
 const entry=key=>values[key],before={current:'90',target:'100'},state={target:'stage',choice:'done',enabled:true};
 const evaluate=previous=>goalStatusChange('form',goal,fields,entry,previous);
 assert.equal(evaluate(before),null);
 values[base+'goal:status-action']=JSON.stringify(state);
 assert.deepEqual(evaluate(before),{key:base+'stage:value',value:'done',label:'Done'});
 assert.equal(evaluate({current:'105',target:'100'}),null);
 assert.equal(evaluate({current:'90',target:'105'}),null);
 assert.equal(evaluate({current:'-1',target:'100'}),null);
 values[base+'check:status-action']=JSON.stringify(state);
 assert.equal(evaluate(before),null);assert.equal(checkboxStatusChange('form',check,fields,entry),null);
 delete values[base+'check:status-action'];
 values[base+'goal:goal-current']='99.99';
 assert.equal(evaluate(before),null);
});

test('currency shortcuts stay opt-in, exclude other currencies and do not duplicate formulas',()=>{
 const amount={id:'monthly',type:'currency'},fee={id:'fee',type:'currency',unit:'GBP'},euros={id:'euros',type:'currency',unit:'EUR'};
 const fields=[amount,fee,euros,{id:'n',type:'number'}];
 const moves=currencyFormSuggestions(amount,fields);
 assert.deepEqual(moves.map(m=>m.formula),[{op:'annual',left:'monthly'},{op:'monthly',left:'monthly'},{op:'sum',sources:['monthly','fee']}]);
 assert.equal(currencyFormSuggestions(euros,fields).some(m=>m.id==='sum'),false);
 fields.push({type:'calculation',id:'total',formula:{op:'sum',sources:['fee','monthly']}},{type:'calculation',id:'annual',formula:moves[0].formula});
 assert.deepEqual(currencyFormSuggestions(amount,fields).map(m=>m.id),['monthly']);
 assert.deepEqual(currencyFormSuggestions({id:'x',type:'number'},fields),[]);
 const many=Array.from({length:21},(_,i)=>({id:'amount-'+i,type:'currency'}));
 assert.equal(currencyFormSuggestions(many[0],many).some(m=>m.id==='sum'),false);
});

test('linked local calendar date review keeps the duration and excludes managed appointments',()=>{
 const event={date:'2026-12-31',endDate:'2027-01-01',lastDate:'2026-12-31',time:'21:30',endTime:'00:00',repeat:'none'};
 assert.deepEqual(linkedLocalDateChange(event,'2027-02-03'),{date:'2027-02-03',endDate:'2027-02-04',lastDate:'2027-02-03'});
 assert.deepEqual(linkedLocalDateChange({date:'2026-12-01',endDate:'2026-12-03',allDay:true},'2027-02-27'),{date:'2027-02-27',endDate:'2027-03-01',lastDate:'2027-03-01'});
 assert.equal(linkedLocalDateChange(event,event.date),null);
 assert.equal(linkedLocalDateChange(event,'2027-02-30'),null);
 assert.equal(linkedLocalDateChange({...event,google:{}},'2027-02-03'),null);
 assert.equal(linkedLocalDateChange({...event,repeat:'weekly'},'2027-02-03'),null);
 assert.equal(linkedLocalDateChange({...event,source:'budget-debt-payoff'},'2027-02-03'),null);
 assert.equal(linkedLocalDateChange({...event,mealPlannerId:'meal'},'2027-02-03'),null);
});

test('linked task date changes apply only to open notebook tasks and valid new dates',()=>{
 const task={id:'local-job',listId:'local',done:false};
 const run=(changes,target='2026-12-05')=>linkedLocalTaskDateChange({...task,...changes},[],target);
 assert.deepEqual(run({}),{date:'2026-12-05'});
 assert.deepEqual(run({date:'2026-12-03'}),{date:'2026-12-05'});
 for(const change of [{date:'2026-12-05'},{date:'2026-02-30'},{done:true},{repeat:'weekly'},{googleTask:{}},{archived:true},{deleted:true},{taskSyncError:'pending'},{listId:'gt:work'}])assert.equal(run(change),null);
 assert.equal(run({},'2026-13-05'),null);
});

test('goal estimates use exact minor units, monthly date anchors and bounded dates',()=>{
 assert.deepEqual(goalCompletionEstimate('10','130','40','2027-01-31'),{count:3,date:'2027-03-31',message:'Estimated 31 Mar 2027 · 3 contributions'});
 assert.equal(goalCompletionEstimate('0','60','30','2028-01-31').date,'2028-02-29');
 assert.equal(goalCompletionEstimate('0','60','30','2027-01-31').date,'2027-02-28');
 assert.equal(goalCompletionEstimate('0','60','30','2027-12-31').date,'2028-01-31');
 assert.equal(goalCompletionEstimate('0.1','0.3','0.2','2027-01-31').count,1);
 assert.match(goalCompletionEstimate('31','20','10','2027-01-31').message,/already reached/);
 assert.match(goalCompletionEstimate('0','20','0','2027-01-31').message,/greater than zero/);
 assert.match(goalCompletionEstimate('0','20','10','2027-02-30').message,/valid first/);
 assert.match(goalCompletionEstimate('0.123','20','10','2027-02-28').message,/two decimal/);
 assert.match(goalCompletionEstimate('0','601','1','2027-01-31').message,/beyond 50 years/);
});

test('sentence typing capitalises new prose without rewriting other content',()=>{
 assert.equal(sentenceInsertion('', '  hello'),'Hello');
 assert.equal(sentenceInsertion('', '   '),'');
 assert.equal(sentenceInsertion('Hi. ', 'next'),'Next');
 assert.equal(sentenceInsertion('Dr. ', 'smith'),'smith');
 assert.equal(sentenceInsertion('Line\n', '  next'),'Next');
 assert.equal(sentenceInsertion('First', '  words'),'  words');
 assert.equal(sentenceInsertion('', 'ref-aBc'),'ref-aBc');
 assert.equal(sentenceInsertion('', 'https://example.example'),'https://example.example');
});

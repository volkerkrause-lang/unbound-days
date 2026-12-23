import test from 'node:test';
import assert from 'node:assert/strict';
import {exportTemplateFile,importTemplateFile} from '../form-templates.js';

const layout={version:1,title:'Original title',components:[
 {id:'note',type:'note',title:'Journal',value:'secret-answer',audio:'private-recording'},
 {id:'checks',type:'checklist',title:'Weekly work',cadence:'weekly',items:[{id:'one',label:'First',checked:true}]},
 {id:'progress',type:'progress',title:'Progress',progressSource:'checks'},
 {id:'amount',type:'currency',title:'Amount',unit:'GBP'},
 {id:'list',type:'table',title:'List',columns:[{id:'value',label:'Value',type:'number',aggregate:'sum',values:[123]}]},
 {id:'sum',type:'calculation',title:'Sum',formula:{op:'add',left:'amount',right:'table:list:value',value:15},rule:{source:'amount',condition:'above',action:'highlight',compare:'5'}},
 {id:'due',type:'date',title:'Due date',showCountdown:true,calendarEventId:'private-event-id'}
],ink:'private-ink'};
test('template transfer preserves supported layout and strips unrelated data at every level',()=>{
 const json=exportTemplateFile({name:'A portable layout',description:'An example template',definition:layout,id:'private-id',parent:'private-folder',entries:{secret:'private-entries'}});
 for(const secret of ['secret-answer','private-recording','private-ink','private-event-id','private-id','private-folder','private-entries','"values"','"checked"'])assert.ok(!json.includes(secret),secret);
 const decoded=importTemplateFile(json),fields=decoded.definition.components;
 assert.equal(decoded.definition.title,'A portable layout');
 assert.equal(fields[1].cadence,'weekly');assert.equal(fields[2].progressSource,'checks');
 assert.deepEqual(fields[5].formula,{op:'add',left:'amount',right:'table:list:value'});
 assert.deepEqual(fields[5].rule,{source:'amount',condition:'above',action:'highlight',compare:'5'});
 assert.equal(fields[6].showCountdown,true);
 assert.equal(Object.hasOwn(decoded,'id'),false);
});
test('template import rejects invalid files and strips external references or unknown values',()=>{
 assert.throws(()=>importTemplateFile('not json'),/not a readable/);
 assert.throws(()=>importTemplateFile('{"format":"unbound-smart-form-template","version":42}'),/exported from Ringbound/);
 assert.throws(()=>importTemplateFile(' '.repeat(256*1024+1)),/256 KB/);
 const json=JSON.parse(exportTemplateFile({name:'Safe test',definition:layout}));
 json.template.definition.components[5].formula.right='external-record-id';
 const safe=importTemplateFile(JSON.stringify(json));
 assert.equal(safe.definition.components[5].formula.right,undefined);
 json.template.definition.components[0].type='other-unsupported';
 assert.throws(()=>importTemplateFile(JSON.stringify(json)),/unsupported or invalid/);
});

test('portable forecast layouts keep the approved third operand, not its value',()=>{
 const definition={version:1,components:[
  {id:'balance',type:'currency'},{id:'payment',type:'currency'},{id:'rate',type:'percentage',value:'do not include'},
  {id:'estimate',type:'calculation',formula:{op:'monthsToRepay',left:'balance',right:'payment',third:'rate'}}
 ]};
 const file=exportTemplateFile({name:'Debt months',definition});
 assert.ok(!file.includes('do not include'));
 assert.equal(importTemplateFile(file).definition.components[3].formula.third,'rate');
});

test('portable goal rules keep relationships but not goal amounts',()=>{
 const condition={source:'target',condition:'goalReached',action:'show'};
 const file=exportTemplateFile({name:'Goal layout',definition:{version:1,components:[
  {id:'target',type:'goal-tracker',title:'Target',current:'private-current',target:'private-target'},
  {id:'followup',type:'note',title:'Next step',rule:{...condition,compare:'private-comparison'}}
 ]}});
 assert.ok(!file.includes('private-'));
 assert.deepEqual(importTemplateFile(file).definition.components[1].rule,condition);
});

test('calendar time sources travel as layout relationships and never import an answer',()=>{
 const file=exportTemplateFile({name:'Appointments',definition:{version:1,components:[
  {id:'date',type:'date',title:'Visit',calendarTimeSource:'clock'},
  {id:'deadline',type:'deadline',title:'Target date',calendarTimeSource:'missing'},
  {id:'clock',type:'time',title:'Arrival',value:'17:53'}
 ]}});
 const fields=importTemplateFile(file).definition.components;
 assert.equal(fields[0].calendarTimeSource,'clock');
 assert.equal(fields[1].calendarTimeSource,undefined);
 assert.ok(!file.includes('17:53'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateRule,describeRule,progressFor} from '../form-rules.js';
const checked={id:'done',type:'checkbox',title:'Done'};
const status={id:'status',type:'status',title:'Status',items:[{id:'waiting',label:'Waiting'}]};
const date={id:'date',type:'date',title:'Deadline'};
const number={id:'amount',type:'number',title:'Amount'};
const fields=[checked,status,date,number];
const run=(rule,values)=>evaluateRule({id:'notes',rule},fields,id=>values[id],new Date(2026,11,3));

test('rules compare checked states, stable option IDs, amounts and calendar dates',()=>{
 assert.equal(run({source:'done',condition:'checked',action:'show'},{done:'no'}),'hidden');
 assert.equal(run({source:'done',condition:'checked',action:'show'},{done:'yes'}),'');
 assert.equal(run({source:'status',condition:'choice',compare:'waiting',action:'highlight'},{status:'waiting'}),'highlight');
 assert.equal(run({source:'amount',condition:'above',compare:'10',action:'hide'},{amount:'10.25'}),'hidden');
 assert.equal(run({source:'date',condition:'overdue',action:'highlight'},{date:'2026-12-02'}),'highlight');
 assert.equal(run({source:'date',condition:'overdue',action:'highlight'},{date:'2026-12-03'}),'');
});

test('incomplete, missing and invalid references leave fields visible and unchanged',()=>{
 assert.equal(run({source:'missing',condition:'checked',action:'show'},{}),'');
 assert.equal(run({source:'amount',condition:'above',compare:'10',action:'show'},{}),'');
 assert.equal(run({source:'status',condition:'choice',compare:'removed',action:'show'},{}),'');
 assert.equal(run({source:'date',condition:'overdue',action:'constructor'},{date:'2026-12-02'}),'');
 assert.equal(describeRule({condition:'checked',action:'constructor'},checked),'Choose an answer, a condition and an action.');
});

test('progress follows checked items without rewriting answers or definitions',()=>{
 const list={id:'list',type:'checklist',items:[{id:'first'},{id:'second'}]},values={done:'yes','list/checked-first':'yes'};
 const answer=(id,part)=>part?values[id+'/'+part]:values[id];
 assert.equal(progressFor({progressSource:'done'},[checked,list],answer),100);
 assert.equal(progressFor({progressSource:'list'},[checked,list],answer),50);
 assert.equal(progressFor({progressSource:'unknown'},[checked,list],answer),null);
 assert.deepEqual(values,{done:'yes','list/checked-first':'yes'});
});

test('upcoming date rules include today and their endpoint, but not past, invalid or completed milestones',()=>{
 const milestone={id:'mile',type:'milestone',title:'Renewal'};
 const today=new Date(2026,11,3);
 const rule={source:'mile',condition:'withinDays',compare:'3',action:'highlight'};
 const result=(value,done='no',changed=rule)=>evaluateRule({id:'target',rule:changed},[milestone],(_id,key)=>key==='done'?done:value,today);
 assert.equal(result('2026-12-03'),'highlight');
 assert.equal(result('2026-12-06'),'highlight');
 assert.equal(result('2026-12-07'),'');
 assert.equal(result('2026-12-02'),'');
 assert.equal(result('2026-12-05','yes'),'');
 assert.equal(result('2026-12-02','no',{...rule,condition:'overdue'}),'highlight');
 assert.equal(result('2026-12-02','yes',{...rule,condition:'overdue'}),'');
 assert.equal(result('2026-12-03','no',{...rule,compare:'0'}),'highlight');
 for(const compare of ['-1','3.1','','3651'])assert.equal(result('2026-12-03','no',{...rule,compare}),'');
 assert.match(describeRule(rule,milestone),/incomplete.*next 3 days/);
});

test('goals can trigger rules at the exact target and invalid amounts leave the form unchanged',()=>{
 const goal={id:'savings',type:'goal-tracker',title:'Trip savings'};
 const base={source:goal.id};
 const run=(condition,action,current,target)=>evaluateRule({id:'next-step',rule:{...base,condition,action}},[goal],(_id,key)=>({'goal-current':current,'goal-target':target})[key]);
 assert.equal(run('goalReached','show','99.99','100'),'hidden');
 assert.equal(run('goalReached','show','100','100'),'');
 assert.equal(run('goalReached','highlight','110','100'),'highlight');
 assert.equal(run('goalBelow','highlight','0','100'),'highlight');
 assert.equal(run('goalBelow','highlight','','100'),'highlight');
 assert.equal(run('goalBelow','highlight','100','100'),'');
 assert.equal(run('goalReached','show','102',''),'');
 assert.equal(run('goalReached','hide','102','0'),'');
 assert.equal(run('goalBelow','highlight','-5','100'),'');
 assert.equal(describeRule({...base,condition:'goalReached',action:'show'},goal),'If Trip savings has reached its target, show this component.');
});

test('multiple selections use individual stable option IDs and preserve invalid rules',()=>{
 const multi={id:'choices',type:'multiple-choice',title:'Activities',items:[{id:'hike',label:'Hiking'},{id:'jazz',label:'Jazz'}]};
 const base={source:multi.id,compare:'hike',action:'show'};
 const run=(condition,hike,compare='hike')=>evaluateRule({id:'gear',rule:{...base,condition,compare}},[multi],(_id,part)=>({'value:choice:hike':hike,'value:choice:jazz':'yes'})[part]);
 assert.equal(run('selected','yes'),'');
 assert.equal(run('selected','no'),'hidden');
 assert.equal(run('notSelected','no'),'');
 assert.equal(run('notSelected','yes'),'hidden');
 assert.equal(run('selected','yes','removed'),'');
 assert.match(describeRule({...base,condition:'selected'},multi),/Hiking.*is selected.*Activities/);
});

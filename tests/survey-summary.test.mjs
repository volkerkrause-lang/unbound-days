import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarizeSurvey} from '../survey-summary.js';

test('Calculates question-level denominators, ties, rating averages and written replies',()=>{
 const questions=[
  {prompt:'Choice?',kind:'choice',options:['A','B','C']},
  {prompt:'Rate?',kind:'rating'},
  {prompt:'Why?',kind:'text'}
 ];
 const report=summarizeSurvey(questions,[
  {answers:[0,5,'One']},{answers:[1,2,'Two']},{answers:[0,2,' ']},{answers:[1,4,null]},
  {answers:[0.5,12,'Three']}
 ]);
 assert.equal(report.responses,5);
 assert.equal(report.questions,3);
 assert.equal(report.comments,3);
 assert.deepEqual(report.items[0].top,[
  {label:'A',count:2,percent:50},{label:'B',count:2,percent:50}
 ]);
 assert.equal(report.items[1].mean,3.25);
 assert.deepEqual(report.items[2].comments,['One','Two','Three']);
 const empty=summarizeSurvey(questions,[]);
 assert.equal(empty.items[1].mean,null);
 assert.deepEqual(empty.items[0].top,[]);
 assert.equal(empty.comments,0);
});

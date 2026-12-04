import test from 'node:test';
import assert from 'node:assert/strict';
import {surveyInvitation,responseCell,surveyCsv} from '../survey-distribution.js';
const questions=[{kind:'choice',prompt:'Pick, please?',options:['Yes','No']},{kind:'rating',prompt:'How useful?'},{kind:'text',prompt:'Say "why"'}];
test('share message includes the title, description, a labelled estimate, and the original link',()=>{
 const link='https://unbound-development.pages.dev/surveys.html#s=test';
 const invitation=surveyInvitation({title:'A survey',intro:'About your day',questions},link);
 assert.match(invitation.detail,/3 questions.*About 2 minutes \(estimated\)/);
 assert.match(invitation.message,/A survey[^]*About your day[^]*No sign-in needed/);
 assert.equal(invitation.message.split('\n').at(-1),link);
});
test('results map correctly and export as UTF-8 CSV text without executing cell content',()=>{
 assert.equal(responseCell(questions[0],1),'No');
 assert.equal(responseCell(questions[1],0),'');
 const csv=surveyCsv(questions,[{answers:[0,4,'  =1+1']},{answers:[1,5,'Quote "and"\ncomma,']}]);
 assert.equal(csv.codePointAt(0),0xfeff);
 assert.ok(csv.includes('"Q3: Say ""why"""'));
 assert.ok(csv.includes(`"1","Yes","4","'  =1+1"`));
 assert.ok(csv.includes('"2","No","5","Quote ""and""\ncomma,"'));
});

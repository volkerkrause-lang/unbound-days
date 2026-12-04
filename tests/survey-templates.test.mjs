import test from 'node:test';
import assert from 'node:assert/strict';
import {surveyTemplates,templateDraft} from '../survey-templates.js';
test('survey template drafts are editable copies and satisfy published question limits',()=>{
 assert.equal(surveyTemplates.length,10);assert.equal(new Set(surveyTemplates.map(x=>x.id)).size,10);
 assert.equal(templateDraft('missing'),null);
 for(const template of surveyTemplates){
  const draft=templateDraft(template.id);assert.ok(draft.questions.length>0&&draft.questions.length<=12);
  assert.ok(draft.title.length<=120&&draft.intro.length<=600);
  for(const q of draft.questions){
   assert.ok(q.prompt.length<=180);
   assert.ok(['choice','rating','text'].includes(q.kind));
   if(q.kind==='choice'){
    const options=q.options.split('\n');assert.ok(options.length>=2&&options.length<=6);
    assert.equal(new Set(options.map(s=>s.toLowerCase())).size,options.length);
    assert.ok(options.every(s=>s.length>0&&s.length<=60));
   }
  }
  draft.questions[0].prompt='changed';
  assert.notEqual(templateDraft(template.id).questions[0].prompt,'changed');
 }
});

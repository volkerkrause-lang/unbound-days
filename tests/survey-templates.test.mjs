import test from 'node:test';
import assert from 'node:assert/strict';
import {surveyTemplates,templateDraft,privateTemplate,editableTemplateCopy} from '../survey-templates.js';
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

test('private template copies only definitions and remaps conditions without replies or dates',()=>{
 let i=0;
 const newKey=()=>String(++i);
 const original={title:'Survey',intro:'About it',answers:[['secret']],responses:1,surveyId:'shared-key',opens_at:'2025-09-01',closes_at:'2025-09-01',thank_you:'Thank you',questions:[
  {kind:'choice',prompt:'Ready?',options:['Yes','No'],receipt:'secret'},
  {kind:'text',prompt:'Why?',required:false}
 ],routing:[null,{source:0,option:1}]};
 const saved=privateTemplate(original,newKey);
 assert.deepEqual(Object.keys(saved).sort(),['intro','isTemplate','questions','thanks','title']);
 assert.equal(saved.isTemplate,true);
 assert.equal(saved.questions[0].receipt,undefined);
 assert.deepEqual(saved.questions[1].rule,{source:'1',choice:'No'});
 const copy=editableTemplateCopy(saved,newKey);
 assert.equal(copy.isTemplate,undefined);
 assert.deepEqual(copy.questions[1].rule,{source:'3',choice:'No'});
 assert.notEqual(copy.questions[0].key,saved.questions[0].key);
 assert.equal(original.responses,1);
});

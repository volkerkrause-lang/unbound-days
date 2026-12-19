import test from 'node:test';
import assert from 'node:assert/strict';
import {createDiyWorkshop,workshopChapterIds} from '../diy-workshop.js';
import {lessonItems,nextLessonSection} from '../diy-workshop-lesson.js';
import {plumbingLessons} from '../diy-workshop-plumbing.js';
import {serviceLessons} from '../diy-workshop-services.js';
import {fixingLessons} from '../diy-workshop-fixings.js';
import {validNotebookEntry} from '../account-sync.js';
import {patchLesson,finishLessons,switchesLesson} from '../diy-workshop-finishes.js';
const newChapters=[...plumbingLessons,...serviceLessons,...fixingLessons,patchLesson,...finishLessons,switchesLesson];
test('all expanded lessons follow the interactive curriculum and legacy chapter order is stable',()=>{
 assert.deepEqual(workshopChapterIds,['measure','patch','prep','hinge','dripping-tap','wall-mounting','blocked-sink','running-toilet','radiators','household-electrics','door-repairs','switches-dimmers','sand-stain','seat-upholstery','fasteners-joinery']);
 assert.equal(newChapters.length,12);
 for(const ch of newChapters){
  assert.ok(ch.title&&ch.medal&&ch.difficulty&&ch.intro&&ch.time>0);
  assert.ok(ch.principles.length>=3&&ch.diagram.length>=3&&ch.tools.length>=3&&ch.safety.length>=3);
  assert.ok(ch.steps.length>=5&&ch.trouble.length>=3&&ch.practice.length===2&&ch.quiz.length>=5&&ch.sources.length>=2);
  assert.equal(new URL(ch.video.url).protocol,'https:');
  for(const q of ch.quiz){
   assert.equal(q.answers.length,3);
   assert.equal(new Set(q.answers).size,3);
   assert.ok(q.answers[q.correct]);
   assert.equal(q.explanations.length,q.answers.length);
   assert.ok(q.explanations.every(Boolean));
  }
  assert.equal(nextLessonSection(ch,()=>false),'understand');
  assert.equal(nextLessonSection(ch,id=>id==='read'),'guide');
  assert.equal(nextLessonSection(ch,id=>['read','guide'].includes(id)),'practice');
  assert.equal(nextLessonSection(ch,id=>['read','guide','practice-0','practice-1'].includes(id)),'quiz');
  for(const item of lessonItems(ch))assert.ok(validNotebookEntry('diy-workshop:'+ch.id+':'+item,'yes'));
 }
});
test('completed legacy medals survive; wrong answers do not write, and correct answers save independently',async()=>{
 const entries=Object.fromEntries(['measure','patch'].flatMap(ch=>['read','practice-0','practice-1','quiz'].map(x=>['diy-workshop:'+ch+':'+x,'yes'])));
 const patches=[];
 const make=()=>createDiyWorkshop({entries:()=>entries,saveEntries:async patch=>{patches.push(patch);Object.assign(entries,patch);return true;},render(){},toast(){assert.fail('unexpected save error');},scope:()=> 'demo',canEdit:()=>true,isOpen:()=>false});
 const w=make();
 assert.match(w.render(),/True Measure earned/);
 assert.match(w.render(),/Smooth Finish earned/);
 const lesson=newChapters.find(x=>x.id==='dripping-tap');
 w.handle({diyOpen:lesson.id});
 w.handle({diySection:'quiz'});
 const wrong=(lesson.quiz[0].correct+1)%3;
 w.handle({diyQuestion:'0',diyAnswer:String(wrong)});
 assert.match(w.render(),/Not quite/);
 assert.equal(patches.length,0);
 w.handle({diyQuestion:'0',diyAnswer:String(lesson.quiz[0].correct)});
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(patches,[{'diy-workshop:dripping-tap:quiz-0':'yes'}]);
 const secondDevice=make();
 assert.match(secondDevice.render(),/data-diy-open="dripping-tap">Continue learning/);
 for(const item of lessonItems(lesson))entries['diy-workshop:dripping-tap:'+item]='yes';
 assert.ok(w.render().includes(lesson.medal+' medal earned'));
 assert.match(make().render(),/True Measure earned/);
});

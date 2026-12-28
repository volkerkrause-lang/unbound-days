import test from 'node:test';
import assert from 'node:assert/strict';
import {meditationLessons,meditationSessions,meditationDuration,meditationElapsed,meditationCue,meditationEvent,meditationLogs,meditationStats} from '../meditation-data.js';
import {courseStages,courseSources,courseLessons,lessonWordCount,lessonPauseSeconds,lessonDurationSeconds,lessonTiming,lessonPresenterBrief,courseCreatorPrompt} from '../meditation-course.js';
import {validateMeditationFile} from '../meditation-media.js';
import {eventOnDate} from '../calendar.js';

test('original beginner pathway and sessions have unique, complete content',()=>{
 assert.equal(meditationLessons.length,16);assert.equal(new Set(meditationLessons.map(x=>x.id)).size,16);
 for(const id of ['begin','posture','wander','breath','body','kindness','routine'])assert.ok(meditationLessons.some(l=>l.id===id),'existing media ID preserved');
 assert.equal(meditationSessions.length,8);assert.equal(new Set(meditationSessions.map(x=>x.id)).size,8);
 for(const l of meditationLessons) assert.ok(l.text&&l.practice&&l.prompt);
 for(const s of meditationSessions)assert.ok(s.cues.length&&s.minutes>=1&&s.minutes<=60);
});
test('timer tracks elapsed time, excludes paused time, and stays within chosen duration',()=>{
 const record={elapsedMs:2000,startedAt:10000,totalMs:60000,running:true};
 assert.equal(meditationElapsed(record,13000),5000);assert.equal(meditationElapsed({...record,running:false},20000),2000);
 assert.equal(meditationElapsed(record,100000),60000);assert.equal(meditationDuration(99),60);assert.equal(meditationDuration(-1),1);
 assert.equal(meditationCue(meditationSessions[0],0,60000),meditationSessions[0].cues[0]);
 assert.equal(meditationCue(meditationSessions[0],60000,60000),meditationSessions[0].cues.at(-1));
});
test('calendar appointment uses real local times, recurrence and midnight end',()=>{
 const e=meditationEvent({day:'2026-12-27',time:'23:55',sessionId:'first',minutes:5,repeat:'weekly',reminder:'5'},'evt');
 assert.equal(e.source,'meditation');assert.equal(e.endDate,'2026-12-28');assert.equal(e.endTime,'00:00');assert.equal(e.lastDate,'2026-12-27');assert.equal(e.reminder,'5');
 assert.equal(eventOnDate(e,'2027-01-03'),true);assert.equal(eventOnDate(e,'2027-01-04'),false);
 assert.throws(()=>meditationEvent({day:'2027-02-30',time:'12:00',minutes:3},'bad'));
});
test('statistics count actual sessions only, not scheduled appointments or invalid media',()=>{
 const logs=meditationLogs({'note:meditation:log:a':JSON.stringify({id:'a',day:'2026-12-27',session:'first',seconds:120,completedAt:'2026-12-27T09:00:00Z'}),
  'note:meditation:log:b':JSON.stringify({id:'b',day:'2026-12-22',session:'silent',seconds:660,completedAt:'2026-12-22T09:00:00Z'}),
  'note:meditation:log:c':JSON.stringify({id:'c',day:'2026-11-30',session:'ground',seconds:30,completedAt:'2026-11-30T09:00:00Z'}),
  'note:meditation:log:d':JSON.stringify({id:'d',day:'2026-12-28',session:'first',seconds:99999}),'note:meditation:media:a':'invalid','unrelated':'keep'});
 const stats=meditationStats(logs,new Date(2026,11,27,12));
 assert.equal(logs.length,3);assert.equal(stats.weekSeconds,780);assert.equal(stats.monthSeconds,780);assert.equal(stats.totalSeconds,810);assert.equal(stats.daysPractised,3);
});
test('video and sound recordings are validated before being kept in browser storage',()=>{
 const file={type:'video/mp4',size:1234};assert.equal(validateMeditationFile(file,'video'),file);
 assert.throws(()=>validateMeditationFile({type:'text/html',size:100},'video'));assert.throws(()=>validateMeditationFile({type:'video/mp4',size:49*1024*1024},'video'));
 assert.throws(()=>validateMeditationFile({type:'video/mp4',size:10},'audio'));
});

test('beginner course includes timed original narration and independent evidence, accessible stages',()=>{
 assert.equal(courseStages.length,5);
 for(const lesson of courseLessons){
  const count=lessonWordCount(lesson);
  assert.ok(count>=90&&count<=130,lesson.id+' actual words');
  assert.ok(lessonPauseSeconds(lesson)>=20);
  assert.ok(lessonDurationSeconds(lesson)>=60&&lessonDurationSeconds(lesson)<=90);
  assert.equal(lesson.captions.length,3);
  assert.ok(courseStages.some(x=>x.id===lesson.stage));
  assert.ok(meditationSessions.some(x=>x.id===lesson.session));
  assert.ok(lesson.refs.every(r=>courseSources[r]?.url.startsWith('https://')));
  assert.match(lessonPresenterBrief(lesson),/\[PAUSE 10s\]/);
  assert.match(lessonPresenterBrief(lesson),/spoken words/);assert.equal(Math.round(lessonTiming(lesson).at(-1).next),lessonDurationSeconds(lesson));
 }
 assert.match(courseCreatorPrompt,/No mysticism/);
});

import {foundationLessons,foundationStages,practiceOptions,clampPractice,guidedTimeline} from '../meditation-foundation.js';
import {guidedRecordings} from '../meditation-recordings.js';
test('ten-part syllabus and adaptive practice limits stay faithful to the supplied course',()=>{
 assert.equal(foundationLessons.length,10);assert.equal(foundationStages.length,4);
 assert.deepEqual(foundationLessons.map(l=>l.maxSeconds),[180,180,180,300,300,300,300,300,300,300]);
 for(const l of foundationLessons){
  assert.ok(l.intro.split(/\s+/).length>=90&&l.intro.split(/\s+/).length<=130,l.id);
  assert.equal(l.cues.length,6);
  assert.equal(practiceOptions(l)[0],30);assert.equal(practiceOptions(l).at(-1),l.maxSeconds);
  assert.equal(clampPractice(l,999),l.maxSeconds);assert.equal(clampPractice(l,0),30);
  for(const seconds of practiceOptions(l)){
   const timeline=guidedTimeline(l.cues,seconds,guidedRecordings[l.id]?.clips);
   assert.equal(timeline[0].start,0);assert.equal(timeline[0].index,0);assert.equal(timeline.at(-1).index,5);
   assert.ok(timeline.at(-1).start+timeline.at(-1).duration<=seconds+.001,l.id+' '+seconds);
   for(let i=1;i<timeline.length;i++)assert.ok(timeline[i].start>timeline[i-1].start+timeline[i-1].duration);
   if(seconds===30)assert.deepEqual(timeline.map(c=>c.index),[0,1,5]);
   if(seconds===l.maxSeconds)assert.equal(timeline.length,6);
  }
 }
});

import {recordedGuide} from '../meditation-guided-audio.js';
test('unapproved meditation auditions remain archived but are not playable',()=>{
 assert.equal(guidedRecordings.breath.voice,'Riko');
 assert.equal(guidedRecordings.breath.approved,false);
 assert.equal(recordedGuide('breath'),null);
 assert.equal(recordedGuide('unknown'),null);
});

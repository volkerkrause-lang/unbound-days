import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calendarDayHelp,settingsHelp,plannerFeatureHelp,settingsHeading,featureHelpIcon,createHelpNarrator} from '../feature-help.js';
test('all sixteen day features have distinct static explanations and accessible controls',()=>{
 assert.equal(Object.keys(calendarDayHelp).length,16);
 assert.equal(new Set(Object.values(calendarDayHelp).map(x=>x.text)).size,16);
 for(const [key,entry] of Object.entries(calendarDayHelp)){
  assert.ok(entry.text.length>20);
  assert.match(featureHelpIcon(key),new RegExp('data-feature-help="'+key+'"'));
  assert.match(featureHelpIcon(key),/aria-label="Help: /);
 }
 assert.equal(featureHelpIcon('unknown'),'');
});
test('narrator supports pause, resume, stop, completion and stale callbacks',()=>{
 let current,cancelled=0,paused=0,resumed=0;
 const host={SpeechSynthesisUtterance:class{constructor(text){this.text=text}},speechSynthesis:{speak(u){current=u},cancel(){cancelled++},pause(){paused++},resume(){resumed++}}};
 const states=[],n=createHelpNarrator(host,s=>states.push(s));
 assert.ok(n.isSupported);
 assert.ok(n.play('First'));const old=current;assert.equal(n.isPlaying,true);
 n.pause();assert.equal(n.state,'paused');assert.equal(paused,1);
 n.resume();assert.equal(n.state,'playing');assert.equal(resumed,1);
 n.play('Second');assert.equal(cancelled,1);
 old.onend();assert.equal(n.isPlaying,true);
 current.onend();assert.equal(n.state,'ended');
 n.play('Third');const third=current;n.stop();third.onerror();assert.equal(n.state,'idle');
 assert.deepEqual(states.filter(x=>x==='ended'),['ended']);
});
test('unavailable speech does not remove written help or throw',()=>{
 const n=createHelpNarrator({});
 assert.equal(n.isSupported,false);assert.equal(n.play('example'),false);
 assert.equal(n.state,'unavailable');n.stop();assert.equal(n.state,'idle');
});

test('settings help has static copy and accessible grouped headings',()=>{for(const [id,item] of Object.entries(settingsHelp)){assert.ok(item.text.length>30);assert.match(settingsHeading(id,item.title,'guide'),new RegExp('data-feature-help="'+id+'"'));assert.match(featureHelpIcon(id),/aria-label="Help: /);}});

test('task and flashcard help uses accessible separate controls',()=>{for(const key of ['todo-task','todo-reminder','todo-ritual','flashcards-ai']){assert.ok(plannerFeatureHelp[key].text.length>50);assert.match(featureHelpIcon(key),/aria-haspopup="dialog"/);}});

test("recipe instructions describe both copy-and-paste workflows without exposing data",()=>{for(const id of ["recipe-ai","recipe-web"]){assert.match(featureHelpIcon(id), /aria-haspopup="dialog"/);assert.match(plannerFeatureHelp[id].text,/return to Ringbound/i);}assert.match(plannerFeatureHelp["recipe-ai"].text,/Copy recipe prompt & open AI/);assert.match(plannerFeatureHelp["recipe-web"].text,/Paste link & import/);});

test("shopping action help distinguishes the main list and one-meal sharing",()=>{assert.match(plannerFeatureHelp["recipe-shopping-add"].text,/main Shopping List/);assert.match(plannerFeatureHelp["recipe-shopping-share"].text,/this meal only/);assert.match(featureHelpIcon("recipe-shopping-add"),/data-feature-help="recipe-shopping-add"/);assert.match(featureHelpIcon("recipe-shopping-share"),/data-feature-help="recipe-shopping-share"/);});

test('Plant by Plant help explains real care versus automatic watering and the AI handoff',()=>{
 for(const key of ['verdant-care','verdant-ai']){assert.match(featureHelpIcon(key),/aria-haspopup="dialog"/);assert.ok(plannerFeatureHelp[key].text.length>50);}
 assert.match(plannerFeatureHelp['verdant-care'].text,/Still damp/);
 assert.match(plannerFeatureHelp['verdant-ai'].text,/Paste result/);
});

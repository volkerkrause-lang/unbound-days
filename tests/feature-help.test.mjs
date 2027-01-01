import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calendarDayHelp,settingsHelp,plannerFeatureHelp,settingsHeading,featureHelpIcon,createHelpNarrator} from '../feature-help.js';
test('all twenty-two day explanations have distinct static explanations and accessible controls',()=>{
 assert.equal(Object.keys(calendarDayHelp).length,22);
 assert.equal(new Set(Object.values(calendarDayHelp).map(x=>x.text)).size,22);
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

test('Open the Day shares a versioned static recording and complete readable transcript',async()=>{
 const {OPEN_DAY_AUDIO,OPEN_DAY_TRANSCRIPT,helpTranscriptMarkup}=await import('../feature-help.js');
 const {readFile}=await import('node:fs/promises');
 const {createHash}=await import('node:crypto');
 assert.equal(calendarDayHelp.open.audio,OPEN_DAY_AUDIO);
 assert.equal(calendarDayHelp.open.transcript,OPEN_DAY_TRANSCRIPT);
 const url=new URL(OPEN_DAY_AUDIO);assert.match(url.pathname,/assets\/narration\/open-the-day\.mp3$/);
 const bytes=await readFile(url);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'580c3d04fcaf20e59a6997959bebd1e0451b80c4827ad2f161019dab1de6945e');
 assert.match(url.search,/580c3d04/);
 assert.match(OPEN_DAY_TRANSCRIPT.join(' '),/tasks you've set yourself for today, any reminders you've previously set, and your daily rituals/);
 assert.match(helpTranscriptMarkup(OPEN_DAY_TRANSCRIPT),/<details class="help-transcript"><summary>Read full transcript<\/summary>/);
 assert.equal(OPEN_DAY_TRANSCRIPT.filter(x=>x.trim()).length,16);
 assert.deepEqual(Object.keys(calendarDayHelp).filter(key=>!!calendarDayHelp[key].audio),['open','open-summary','close-summary','close','rituals','agenda','countdowns','plant-care','reminders','meal-summary','tasks']);
});

test('static recording starts only on play, chooses Audio not TTS, pauses/resumes and cancels on stop',async()=>{
 const {OPEN_DAY_AUDIO}=await import('../feature-help.js');
 let instances=[],spoken=0,cancelled=0;
 class Audio{constructor(){instances.push(this);}play(){this.playCount=(this.playCount||0)+1;return Promise.resolve();}pause(){this.paused=true;}removeAttribute(key){if(key==='src')this.src='';}load(){this.loaded=true;}}
 const n=createHelpNarrator({Audio,SpeechSynthesisUtterance:class{},speechSynthesis:{speak(){spoken++},cancel(){cancelled++}}});
 assert.equal(instances.length,0,'no audio prefetch or constructor on startup');
 assert.ok(n.play('fallback text',OPEN_DAY_AUDIO));await Promise.resolve();
 assert.equal(instances[0].src,OPEN_DAY_AUDIO);assert.equal(spoken,0);assert.equal(n.state,'playing');
 n.pause();assert.ok(instances[0].paused);n.resume();await Promise.resolve();assert.equal(instances[0].playCount,2);
 n.stop();assert.equal(instances[0].src,'');assert.ok(instances[0].loaded);assert.equal(cancelled,0);
 instances[0].onended();assert.equal(n.state,'idle');
 n.play('other explanation');assert.equal(spoken,1);n.stop();assert.equal(cancelled,1);
});

test('recorded explanation remains playable when browser speech synthesis is unavailable',async()=>{
 class Audio{play(){return Promise.reject(new Error('no audio'));}}
 const n=createHelpNarrator({Audio});
 assert.equal(n.isSupported,false);assert.equal(n.supports('recording.mp3'),true);
 n.play('read instead','recording.mp3');await new Promise(resolve=>setImmediate(resolve));assert.equal(n.state,'unavailable');
});

test('Close the Day has the approved concise explanation and a distinct recorded asset',async()=>{
 const {CLOSE_DAY_AUDIO,OPEN_DAY_AUDIO,helpCompactSummaryMarkup,narrationToggleMarkup}=await import('../feature-help.js');
 const {readFile}=await import('node:fs/promises');
 const {createHash}=await import('node:crypto');
 const close=calendarDayHelp.close;
 assert.equal(close.title,'Close the Day');assert.equal(close.audio,CLOSE_DAY_AUDIO);assert.notEqual(close.audio,OPEN_DAY_AUDIO);
 assert.equal(close.text,'Take a few moments to bring your day to a thoughtful conclusion.');
 assert.deepEqual(close.bullets,[
  "Look back: Review and appreciate what you've accomplished.",
  'Unfinished tasks: Carry them forward to tomorrow, move them to another day or simply let them go.',
  'Reflect: Write a little something about your day. A single line to remember.',
  'Start bedtime: Choose your favourite sleep story or sleep sound.'
 ]);
 assert.equal(close.ending,'And now, it’s time to rest.');
 assert.equal(close.compactAudio,true);assert.equal(close.transcript,undefined);
 assert.match(helpCompactSummaryMarkup(close),/<ul class="help-summary-points">/);
 assert.match(narrationToggleMarkup('data-help-listen',close.title),/aria-label="Listen: Close the Day"/);
 const url=new URL(CLOSE_DAY_AUDIO);assert.match(url.pathname,/assets\/narration\/close-the-day\.mp3$/);
 assert.equal(createHash('sha256').update(await readFile(url)).digest('hex'),'716d72425d73a6d6a43da7fb0b50fbdde422dc1432510340e5d3f7888b09e8f9');
 assert.match(url.search,/716d7242/);
});

test('starting any other narration immediately stops the previous recording even while loading',async()=>{
 const {OPEN_DAY_AUDIO,CLOSE_DAY_AUDIO}=await import('../feature-help.js');
 const media=[];
 class Audio{constructor(){media.push(this);}play(){return new Promise(resolve=>{this.started=resolve;});}pause(){this.paused=true;}removeAttribute(){this.src='';}load(){this.reset=true;}}
 let spoken=0;const host={Audio,SpeechSynthesisUtterance:class{},speechSynthesis:{speak(){spoken++;},cancel(){}}};
 const a=createHelpNarrator(host),b=createHelpNarrator(host);
 a.play('Close',CLOSE_DAY_AUDIO);assert.equal(a.state,'loading');
 b.play('Open',OPEN_DAY_AUDIO);assert.equal(a.state,'idle');assert.ok(media[0].paused&&media[0].reset&&!media[0].src);
 media[0].started();await Promise.resolve();assert.equal(a.state,'idle','stale callback cannot resume stopped narration');
 a.play('Calendar');assert.equal(spoken,1);assert.ok(media[1].paused&&media[1].reset);
 a.stop();b.stop();
});

test('recorded ritual guidance chooses measured audio cues, not wall-clock playback time',async()=>{
 const {ritualNarrationCue,RITUAL_NARRATION_CUES}=await import('../feature-help.js');
 const targets=mode=>RITUAL_NARRATION_CUES[mode].map(c=>[c.at,c.target]);
 assert.deepEqual(targets('open'),[[0,'intro'],[7.19,'lookahead'],[38.53,'today'],[43.53,'tasks'],[50.03,'rituals'],[60.71,'yesterday'],[70.28,'plan'],[72.45,'priorities'],[85.62,'intention'],[101.17,'finish']]);
 assert.deepEqual(targets('close'),[[0,'intro'],[4.8,'accomplished'],[15.07,'unfinished'],[25.45,'reflection'],[41.12,'bedtime']]);
 for(const mode of ['open','close']){
  for(const [i,cue] of RITUAL_NARRATION_CUES[mode].entries()){
   assert.equal(ritualNarrationCue(mode,cue.at),cue);
   if(i)assert.equal(ritualNarrationCue(mode,cue.at-.001),RITUAL_NARRATION_CUES[mode][i-1]);
  }
 }
 assert.equal(ritualNarrationCue('unknown',30),null);
 assert.equal(ritualNarrationCue('open',50.03).fallback,'today');
});

test('the in-page morning guide has its own contextual opening and audio',async()=>{
 const {OPEN_DAY_AUDIO,OPEN_DAY_GUIDE_AUDIO,OPEN_DAY_TRANSCRIPT,OPEN_DAY_GUIDE_TRANSCRIPT}=await import('../feature-help.js');
 assert.notEqual(OPEN_DAY_AUDIO,OPEN_DAY_GUIDE_AUDIO);
 assert.match(OPEN_DAY_GUIDE_TRANSCRIPT[0],/^On the day page of your calendar/);
 assert.deepEqual(OPEN_DAY_GUIDE_TRANSCRIPT.slice(1),OPEN_DAY_TRANSCRIPT.slice(2));
});

test('the Day page morning introduction is a distinct compact recording',async()=>{
 const {OPEN_DAY_SUMMARY_AUDIO,OPEN_DAY_GUIDE_AUDIO,OPEN_DAY_SUMMARY_TEXT}=await import('../feature-help.js');
 assert.notEqual(OPEN_DAY_SUMMARY_AUDIO,OPEN_DAY_GUIDE_AUDIO);
 assert.equal(calendarDayHelp['open-summary'].audio,OPEN_DAY_SUMMARY_AUDIO);
 assert.equal(calendarDayHelp['open-summary'].compactAudio,true);
 assert.match(OPEN_DAY_SUMMARY_TEXT,/For more information, open the feature and tap the info button/);
});

test('the Day page evening introduction is a distinct compact recording',async()=>{
 const {CLOSE_DAY_SUMMARY_AUDIO,CLOSE_DAY_AUDIO,CLOSE_DAY_SUMMARY_TEXT}=await import('../feature-help.js');
 assert.notEqual(CLOSE_DAY_SUMMARY_AUDIO,CLOSE_DAY_AUDIO);
 assert.equal(calendarDayHelp['close-summary'].audio,CLOSE_DAY_SUMMARY_AUDIO);
 assert.equal(calendarDayHelp['close-summary'].compactAudio,true);
 assert.match(CLOSE_DAY_SUMMARY_TEXT,/Nightfall, Ringbound’s sleep app/);
});

test('Plan a Meal has a dedicated Day page recording without replacing the planner explanation',async()=>{
 const {MEAL_SUMMARY_AUDIO,MEAL_SUMMARY_TEXT}=await import('../feature-help.js');
 assert.equal(calendarDayHelp['meal-summary'].audio,MEAL_SUMMARY_AUDIO);
 assert.equal(calendarDayHelp['meal-summary'].compactAudio,true);
 assert.equal(calendarDayHelp['meal-summary'].text,MEAL_SUMMARY_TEXT);
 assert.equal(calendarDayHelp.meal.audio,undefined);
 assert.match(MEAL_SUMMARY_TEXT,/open the feature with the Meal icon/);
});

test('Day page Daily Habits uses its revised compact recording',async()=>{
 const {RITUALS_SUMMARY_AUDIO,RITUALS_SUMMARY_TEXT}=await import('../feature-help.js');
 const {readFile}=await import('node:fs/promises');
 const {createHash}=await import('node:crypto');
 assert.equal(RITUALS_SUMMARY_TEXT,'Habits help you build meaningful routines, track your progress and stay consistent with what matters to you.');
 assert.equal(calendarDayHelp.rituals.audio,RITUALS_SUMMARY_AUDIO);
 assert.equal(calendarDayHelp.rituals.text,RITUALS_SUMMARY_TEXT);
 assert.equal(calendarDayHelp.rituals.compactAudio,true);
 assert.equal(createHash('sha256').update(await readFile(new URL(RITUALS_SUMMARY_AUDIO))).digest('hex'),'410737aa665bae294e771c83ce663e4a078ec9a35462fa9c330e7ac5793268d0');
 assert.equal(plannerFeatureHelp['todo-ritual'].audio,undefined);
});

test('Detailed Meal Planner guide has the approved recording, exact script and timed cue order',async()=>{
 const {MEAL_GUIDE_AUDIO,MEAL_GUIDE_TRANSCRIPT,MEAL_GUIDE_CUES,MEAL_SUMMARY_AUDIO,plannerFeatureHelp,ritualNarrationCue}=await import('../feature-help.js');
 const bytes=await (await import('node:fs/promises')).readFile(new URL(MEAL_GUIDE_AUDIO));
 assert.equal((await import('node:crypto')).createHash('sha256').update(bytes).digest('hex'),'3a37e185df861ff50e4c62e1173f33f30e643a3563446d9a77fb3ec31e390cbf');
 assert.match(MEAL_GUIDE_AUDIO,/3a37e185$/);assert.notEqual(MEAL_GUIDE_AUDIO,MEAL_SUMMARY_AUDIO);
 assert.equal(plannerFeatureHelp['meal-guide'].audio,MEAL_GUIDE_AUDIO);assert.equal(plannerFeatureHelp['meal-guide'].transcript,MEAL_GUIDE_TRANSCRIPT);
 assert.equal(MEAL_GUIDE_TRANSCRIPT.join(' ').replace('mealtimes','meal times').split(/\s+/).length,171);
 assert.equal(MEAL_GUIDE_CUES.length,16);assert.ok(MEAL_GUIDE_CUES.every((v,i)=>i===0?v.at===0:v.at>MEAL_GUIDE_CUES[i-1].at&&v.at<58.25825));
 assert.equal(ritualNarrationCue('meal-guide',20.1).target,'ai-copy');assert.equal(ritualNarrationCue('meal-guide',52.4).target,'shopping-date');
});

test('To-Do, Planning Tools and Notes use distinct verified static recordings and timed steps',async()=>{
 const m=await import('../feature-help.js'),{readFile}=await import('node:fs/promises'),{createHash}=await import('node:crypto');
 for(const [id,url,hash,cues] of [
 ['todo-guide',m.TODO_GUIDE_AUDIO,'4be9ba96c2fed6082d2db6473878d16ccb3ce14e9f2e011f9c2f3d7a3ee634ef',m.TODO_GUIDE_CUES],
 ['planning-guide',m.PLANNING_GUIDE_AUDIO,'80a2d319cc3f5889d2662dcb5d558fd8318afa6a9b2c2e453b08a7260af74363',m.PLANNING_GUIDE_CUES],
 ['notes-guide',m.NOTES_GUIDE_AUDIO,'e5b203ebb7abf0a60735ef5170eb0bc1145353fd30e4773801c7acbbea9ba3f1',m.NOTES_GUIDE_CUES]
 ]){
  assert.equal(createHash('sha256').update(await readFile(new URL(url))).digest('hex'),hash);
  assert.equal(m.plannerFeatureHelp[id].audio,url);assert.equal(m.PAGE_GUIDES[id].cues,cues);
  assert.ok(cues.every((cue,i)=>i===0?cue.at===0:cue.at>cues[i-1].at));
  assert.equal(m.ritualNarrationCue(id,cues.at(-1).at).target,cues.at(-1).target);
 }
});

test('five new Day help recordings are exact approved text, distinct and content-versioned',async()=>{
 const {readFile}=await import('node:fs/promises');const {createHash}=await import('node:crypto');
 const fixtures=[
 ['countdowns','Countdowns are set in Open the Day under Look Ahead and show how much time remains until important dates or events.','1c2f5b082d49479492f12182dbb873781d8075e0fd71efa9c122c3c7d3a6c8f3'],
 ['plant-care','Plant Care sits within Things to do and shows which plants need attention today. Tap its heading to expand the list, tick individual checks as you complete them, or open Plant by Plant for details.','eb31a61cce6ac6db4fab83ff8a826cd0d00214c0b2e3edac40bc68f4a7658bac'],
 ['tasks','Things to do brings together today\'s tasks and can synchronise with Google Tasks. Tap plus Task to add one. Choose a date, a time and an optional reminder. Expand Plant Care to see and tick off your plant checks.','ecd504db5dc7eb4f5da8835aa48207f1e09b2d24ce03e87a052f4ab19483a910'],
 ['reminders','Reminders highlight the things you do not want to forget today, including important actions, appointments or personal notes.','e462199c9b35bc574da4c7ebf4c178843b52d4f9df6c25ec672b8c03ef5976af'],
 ['agenda','On the agenda shows what is scheduled in your calendar today. It can be synchronised with Google Calendar.','1eb1c6ca43d81f45e63310e48e81eb91690500755ca37b958602a339858ebd71']];
 const urls=new Set();for(const [key,expected,hash] of fixtures){const item=calendarDayHelp[key],asset=new URL(item.audio);assert.equal(item.text,expected);assert.equal(item.compactAudio,true);assert.equal(asset.search,'?v='+hash.slice(0,8));assert.equal(createHash('sha256').update(await readFile(asset)).digest('hex'),hash);urls.add(item.audio);}
 assert.equal(urls.size,5);
});

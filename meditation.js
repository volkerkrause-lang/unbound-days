import {meditationLessons,meditationSessions,sessionById,meditationDuration,meditationElapsed,meditationCue,meditationLogs,meditationStats,meditationDateKey,meditationEvent} from './meditation-data.js?v=0.4.428';
import {courseStages,courseSources,courseCreatorPrompt,lessonPresenterBrief,lessonScript,lessonDurationSeconds} from './meditation-course.js?v=0.4.428';
import {meditationMediaStore,verifyMediaPlayback} from './meditation-media.js?v=0.4.428';
const artURL=new URL('./assets/meditation/quiet-garden.svg',import.meta.url).href;
const styleURL=new URL('./meditation.css?v=0.4.428',import.meta.url).href;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;', "'":'&#39;'}[c]));
const clock=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const minutes=s=>s>=60?Math.round(s/60*10)/10+' min':Math.round(s)+' sec';
const art=(type='sun')=>({sun:'<circle cx="48" cy="35" r="20" fill="#efd18d"/><path d="M2 82Q29 46 58 70T98 50v48H2" fill="#91b2a1"/><path d="M2 87Q38 70 63 83T98 75v23H2" fill="#577e70"/>',leaf:'<path d="M49 87C15 68 19 29 60 12c24 47 13 64-11 75Z" fill="#91b482"/><path d="M58 24 49 86" stroke="#476b57" stroke-width="3" fill="none"/>',cloud:'<path d="M10 65c-4-16 9-24 23-21 1-21 37-24 44-6 25-2 28 31 9 35H24q-11 0-14-8" fill="#ada9cb"/><path d="M15 84h70" stroke="#89a7a1" stroke-width="3" stroke-linecap="round"/>',ripple:'<circle cx="50" cy="50" r="34" fill="#c1dbd1"/><g fill="none" stroke="#609790" stroke-width="3"><ellipse cx="50" cy="50" rx="28" ry="14"/><ellipse cx="50" cy="50" rx="19" ry="9"/><ellipse cx="50" cy="50" rx="8" ry="4"/></g>',hill:'<path d="M2 86 35 30 57 62 74 39 98 86" fill="#b3aa90"/><path d="M2 90 40 49 66 90" fill="#789e85"/><circle cx="77" cy="22" r="12" fill="#f2cb83"/>',heart:'<path d="M50 85C35 73 11 56 15 36 19 12 43 14 50 32 62 12 85 16 86 37 87 57 66 75 50 85" fill="#d69c91"/><path d="M50 77V45m0 18q-17 0-19-14 17 0 19 14m0-3q18 0 18-14-17 0-18 14" stroke="#6f8c74" fill="none" stroke-width="3"/>'}[type]||'');
const icon=type=>'<svg viewBox="0 0 100 100" aria-hidden="true">'+art(type)+'</svg>';
const lessonScene=l=>'<div class="md-lesson-motion md-motion-'+l.id+'" aria-hidden="true"><svg viewBox="0 0 220 124"><path d="M0 101Q40 74 108 92T220 76V124H0Z" fill="#b9cdb3"/><g class="md-thought"><path d="M138 39q-6-15 12-19 7-15 25-3 20-1 21 15 15 17-4 24h-42q-18-3-12-17z" fill="#b6b3ca"/></g><g class="md-anchor"><ellipse cx="93" cy="105" rx="59" ry="9" fill="#6f9d98" opacity=".52"/><ellipse cx="93" cy="105" rx="39" ry="6" fill="none" stroke="#f4fbef" stroke-width="2"/><ellipse cx="93" cy="105" rx="19" ry="3" fill="none" stroke="#f4fbef" stroke-width="2"/></g><path d="M94 91C60 84 64 48 85 33c15-10 28-17 38-34 11 29 14 59-2 79-8 10-18 15-27 13z" fill="#88ad7f" stroke="#587a66" stroke-width="2"/><path d="M82 69q5 5 9 0m12-2q5 5 9 0m-18 9q4 4 8 0" fill="none" stroke="#456957" stroke-width="2" stroke-linecap="round"/></svg></div>';
const voicePrompt=(s,mins)=>'Create one original natural British English meditation narration, warm, reassuring, calm and unhurried. Do not add music, ASMR or pitch processing. Read the following exact cues, leaving generous SILENT gaps between them so the total recording is about '+mins+' minutes. Speak the first cue at the beginning; cue timestamps below are timing guides, not words to read. Do not add medical claims or tell the listener to control breathing.\n\n'+s.cues.map((cue,i)=>Math.round(i*mins*60/s.cues.length)+' seconds: '+cue).join('\n\n')+'\n\nFinish with silence. Export a single MP3 or WAV.';
const safety='Practise only when it is safe to pause, never while driving. Keep your eyes open or change anchor if that feels better. Stop if you feel distressed or uncomfortable. Meditation is not a substitute for professional care.';
function installStyle(){if(!document.querySelector('#meditation-style')){const l=document.createElement('link');l.id='meditation-style';l.rel='stylesheet';l.href=styleURL;document.head.append(l);}}
export function createMeditation({scope:initialScope,entries,saveEntries,schedule,events,openCalendar,toast,canEdit,makeId=()=>crypto.randomUUID()}){
 installStyle();
 let scope=initialScope,root=null,view='home',selected='first',duration=3,filter='All',lesson='',session=null,interval=null,scopeGen=0,visible=true,editable=true;
 let practiceMode='timer',preferRecording=true,mini=null,miniTimer=null;
 let bellEnabled=true,visual=true,media=null,mediaKind='',mediaId='',mediaURL='',audio=null,flushBusy=false,notice='',pendingOpen=null,bell=null,painting=false;
 const pendingKey=()=>scope+'-meditation-pending-v1';
 const store=()=>meditationMediaStore(scope);
 const courseKey=()=>scope+'-meditation-course-v1';
 function courseState(){try{const v=JSON.parse(localStorage.getItem(courseKey())||'{}');return {done:Array.isArray(v.done)?v.done.filter(id=>meditationLessons.some(l=>l.id===id)):[],stages:v.stages&&typeof v.stages==='object'?v.stages:{}};}catch{return{done:[],stages:{}};}}
 function saveCourse(v){try{localStorage.setItem(courseKey(),JSON.stringify(v));return true;}catch{return false;}}
 function nextLesson(){const done=courseState().done;return meditationLessons.find(l=>!done.includes(l.id))||meditationLessons[0];}
 function stopMini(){clearInterval(miniTimer);miniTimer=null;mini=null;}
 function miniTick(){if(!mini||!root?.isConnected||!visible)return stopMini();const left=Math.max(0,Math.ceil((mini.end-Date.now())/1000));const el=root.querySelector('[data-md-mini-clock]');if(el)el.textContent=left?left+' seconds':'Finished. Return to your surroundings.';const step=root.querySelector('[data-md-mini-step]');if(step&&left>0)step.textContent=mini.blocks[left>10?0:1];if(!left){stopMini();const button=root.querySelector('[data-md-mini]');if(button)button.textContent='Try the 20-second practice';}}
 function startMini(l){if(mini){stopMini();paint();return;}mini={end:Date.now()+20000,blocks:[l.blocks[2].text,l.blocks[3].text]};paint();miniTimer=setInterval(miniTick,250);miniTick();}
 function recordingSeconds(){return mediaKind==='audio'&&mediaId===selected&&Number.isFinite(media?.duration)&&media.duration>0&&media.duration<=3600?media.duration:0;}
 function currentElapsed(){return session?.mode==='recording'&&audio?Math.min(session.totalMs,Math.max(0,audio.currentTime*1000)):session?meditationElapsed(session):0;}
 const recordClock=sec=>{const n=Math.round(sec);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');};
 function pending(){try{const p=JSON.parse(localStorage.getItem(pendingKey())||'{}');return p&&typeof p==='object'&&!Array.isArray(p)?p:{};}catch{return{};}}
 function savePending(p){try{localStorage.setItem(pendingKey(),JSON.stringify(p));return true;}catch{return false;}}
 const allLogs=()=>meditationLogs({...entries(),...pending()});
 async function flush(){
  if(flushBusy||!editable||!canEdit())return;
  const p=pending(),keys=Object.keys(p);if(!keys.length)return;
  const owner=scope,gen=scopeGen;flushBusy=true;
  try{
   const patch=Object.fromEntries(keys.filter(k=>entries()[k]!==p[k]).map(k=>[k,p[k]]));
   if(Object.keys(patch).length&&!(await saveEntries(patch)))return;
   if(scope!==owner||gen!==scopeGen)return;
   const next=pending();for(const k of keys)if(next[k]===p[k])delete next[k];savePending(next);
  }catch{/* device queue remains available */}finally{flushBusy=false;}
 }
 function clearMedia(){if(audio){audio.pause();audio=null;}if(mediaURL)URL.revokeObjectURL(mediaURL);mediaURL='';media=null;mediaKind='';mediaId='';}
 async function loadMedia(kind,id){
  if(mediaKind===kind&&mediaId===id)return;
  clearMedia();mediaKind=kind;mediaId=id;const gen=scopeGen,owner=scope;
  try{const item=await store().get(kind,id);if(gen!==scopeGen||scope!==owner||mediaKind!==kind||mediaId!==id||!visible)return;if(item?.file){
   if(!Number.isFinite(item.duration)||item.duration<=0){try{item.duration=await verifyMediaPlayback(item.file,kind);}catch{item.duration=null;}}
   if(gen!==scopeGen||scope!==owner||mediaKind!==kind||mediaId!==id||!visible)return;
   media=item;mediaURL=URL.createObjectURL(item.file);
   if(kind==='audio'&&!session&&preferRecording&&recordingSeconds())practiceMode='recording';
  }paint();}
  catch{if(scope===owner&&visible){notice='Device media could not be read. You can choose the original file again.';paint();}}
 }
 function route(next){
  stopMini();
  if(next!=='session'&&session?.running)pause();
  if(next!=='session')clearMedia();
  view=next;notice='';paint();
  if(next==='learn'&&lesson)void loadMedia('video',lesson);
  if(next==='session')void loadMedia('audio',selected);
 }
 function choose(id,mins){
  if(session){notice='Finish or discard your current practice before starting another.';view='session';paint();return;}
  selected=sessionById(id).id;duration=meditationDuration(mins??sessionById(id).minutes);practiceMode='timer';preferRecording=mins==null;route('session');
 }
 const tabs=()=>'<nav class="md-tabs" aria-label="Meditation pages">'+[['home','Practise'],['learn','Learn'],['schedule','Schedule'],['progress','Progress']].map(([v,l])=>'<button type="button" data-md-nav="'+v+'" aria-pressed="'+(view===v||v==='home'&&view==='session')+'">'+l+'</button>').join('')+'</nav>';
 function renderHome(){
  const recent=allLogs()[0],recommend=recent?sessionById(recent.session):sessionById('first');
  const choices=['All','Beginner','Focus','Reset','Unwind','Kindness','Timer'];
  return '<div class="md-hero"><img src="'+artURL+'" alt="Illustrated leaf character resting by a peaceful pond"><div><span class="md-eyebrow">A little space for yourself</span><h1>Meditation</h1><p>Pause, notice, and return to your day at your own pace.</p><button class="md-primary" type="button" data-md-choose="'+recommend.id+'">Start '+esc(recommend.title)+' <span>· '+recommend.minutes+' min</span></button></div></div>'+
  (session?'<button class="md-resume" type="button" data-md-nav="session">Return to your paused practice →</button>':'')+
  '<div class="md-course-invite"><div><span class="md-eyebrow">New to meditation?</span><strong>Learn in a minute at a time</strong><p>16 original short lessons, with gentle guided pauses.</p></div><button type="button" class="md-secondary" data-md-lesson="'+nextLesson().id+'">'+(courseState().done.length?'Continue learning':'Start here')+' →</button></div>'+
  '<section class="md-section"><div class="md-heading"><h2>Choose a practice</h2><small>Go at your own pace</small></div><div class="md-filters" aria-label="Practice type">'+choices.map(c=>'<button type="button" data-md-filter="'+c+'" aria-pressed="'+(filter===c)+'">'+c+'</button>').join('')+'</div><div class="md-grid">'+meditationSessions.filter(s=>filter==='All'||s.category===filter).map(s=>'<button type="button" class="md-card" data-md-choose="'+s.id+'"><span class="md-card-art md-'+s.image+'">'+icon(s.image)+'</span><span><strong>'+esc(s.title)+'</strong><small>'+s.minutes+' min · '+s.category+'</small><span>'+esc(s.description)+'</span></span><b aria-hidden="true">›</b></button>').join('')+'</div></section>'+

  '<details class="md-fold"><summary>Before you begin</summary><p>'+safety+'</p></details>';
 }
 function mediaPanel(kind,id){
  const current=mediaKind===kind&&mediaId===id&&media;
  const accept=kind==='video'?'video/mp4,video/webm,video/quicktime':'audio/mpeg,audio/mp4,audio/wav,audio/ogg,audio/aac,audio/webm';
  return '<div class="md-media"><strong>'+ (kind==='video'?'Your lesson video':'Your narration recording')+'</strong><p>'+ (current?esc(media.name)+(Number.isFinite(media.duration)?' · '+recordClock(media.duration):''):kind==='video'?'Video slot ready. Add your recorded teaching video when it is available. The written lesson works today.':'Optional: add a pre-recorded guide. The original recording plays at its own length; the flexible timer remains separate.')+'</p>'+
  (current&&kind==='video'?'<video controls playsinline preload="metadata" src="'+esc(mediaURL)+'" aria-label="Your uploaded meditation explainer"></video>':'')+
  (current&&kind==='audio'&&!session?'<audio controls preload="metadata" src="'+esc(mediaURL)+'" aria-label="Preview uploaded narration"></audio>':'')+
  '<div class="md-inline"><label class="md-secondary md-upload">'+(current?'Replace file':'Choose '+(kind==='video'?'video':'audio'))+'<input type="file" data-md-upload="'+kind+'" data-md-media-id="'+id+'" accept="'+accept+'" '+(!editable?'disabled':'')+'></label>'+
  (current?'<a class="md-secondary" href="'+esc(mediaURL)+'" download="'+esc(media.name)+'">Download original</a><button class="md-link" type="button" data-md-remove="'+kind+'" data-md-media-id="'+id+'">Remove</button>':'')+'</div><small>Kept on this device, not Supabase. Download to Files or your own cloud to use it on another device.</small></div>';
 }
 function renderLearn(){
  const l=meditationLessons.find(x=>x.id===lesson),state=courseState(),next=nextLesson();
  if(!l){
   const groups=courseStages.map(stage=>{
    const list=meditationLessons.filter(m=>m.stage===stage.id),count=list.filter(m=>state.done.includes(m.id)).length;
    const isOpen=Object.hasOwn(state.stages,stage.id)?state.stages[stage.id]:stage.id===next.stage;
    return '<details class="md-fold md-stage md-stage-'+stage.colour+'" data-md-course-stage="'+stage.id+'" '+(isOpen?'open':'')+'><summary><span>'+esc(stage.title)+'</span><small>'+count+' / '+list.length+' reviewed</small></summary><p>'+esc(stage.description)+'</p><div class="md-lesson-list">'+list.map(m=>'<button type="button" class="md-card" data-md-lesson="'+m.id+'"><span class="md-card-art md-'+m.image+'">'+icon(m.image)+'</span><span><small>Lesson '+(meditationLessons.indexOf(m)+1)+' · '+m.time+(state.done.includes(m.id)?' · ✓ Reviewed':'')+'</small><strong>'+esc(m.title)+'</strong><span>'+esc(m.summary)+'</span></span><b aria-hidden="true">›</b></button>').join('')+'</div></details>';
   }).join('');
   return '<div class="md-intro"><span class="md-eyebrow">Start here</span><h2>Learn to meditate</h2><p>Five gentle stages, 16 short lessons. Each has a written lesson and a space for a teaching video. Start anywhere, or follow the recommended order.</p><div class="md-inline"><button type="button" class="md-primary" data-md-lesson="'+next.id+'">'+(state.done.length?'Continue learning':'Begin learning')+' →</button><small>'+state.done.length+' of '+meditationLessons.length+' reviewed · no deadline</small></div></div>'+groups+'<details class="md-fold"><summary>Before you begin</summary><p>'+safety+'</p></details><details class="md-fold"><summary>Presenter’s course guide <small>Reusable prompt</small></summary><p>Write recording-ready lessons in the original Ringbound style. The presenter records the videos separately.</p><textarea readonly rows="9" aria-label="Reusable teaching video prompt">'+esc(courseCreatorPrompt)+'</textarea><button type="button" class="md-secondary" data-md-copy-course>Copy course prompt</button></details>';
  }
  const index=meditationLessons.indexOf(l),stage=courseStages.find(x=>x.id===l.stage),actualVideo=mediaKind==='video'&&mediaId===l.id&&media;
  const written=l.blocks.slice(0,2).map(b=>'<p>'+esc(b.text)+'</p>').join('');
  const videoSection='<details class="md-fold" open><summary>Watch the teaching video <small>'+(actualVideo?'Video available':'Video space ready')+'</small></summary>'+mediaPanel('video',l.id)+'</details>';
  return '<button type="button" class="md-link" data-md-lessons>← All lessons</button><div class="md-lesson-hero md-'+l.image+'">'+lessonScene(l)+'<span class="md-eyebrow">'+esc(stage.title)+' · Lesson '+(index+1)+' of '+meditationLessons.length+' · '+l.time+'</span><h2>'+esc(l.title)+'</h2><p>'+esc(l.summary)+'</p></div>'+(actualVideo?videoSection:'')+'<div class="md-lesson-copy"><small>Why this matters</small>'+written+'<div class="md-tip"><strong>Try this</strong><p>'+esc(l.practice)+'</p><p data-md-mini-step>'+esc(mini?mini.blocks[0]:'Take a short pause, eyes open or closed as you prefer.')+'</p><small data-md-mini-clock aria-live="polite"></small><button type="button" class="md-secondary" data-md-mini>'+ (mini?'Stop practice':'Try the 20-second practice')+'</button></div><p>'+esc(l.blocks[4].text)+'</p></div>'+(!actualVideo?videoSection:'')+'<details class="md-fold"><summary>Read the full narration <small>'+lessonDurationSeconds(l)+' sec</small></summary>'+l.blocks.map(b=>'<p>'+esc(b.text)+'</p>'+(b.pause?'<small>Pause '+b.pause+' seconds</small>':'')).join('')+'</details><details class="md-fold"><summary>Presenter’s recording notes</summary><p><strong>Learning goal:</strong> '+esc(l.goal)+'</p><p><strong>On-screen captions:</strong> '+esc(l.captions.join(' · '))+'</p><p><strong>Original visual:</strong> '+esc(l.visual)+'</p><textarea readonly rows="8" aria-label="Recording script and presenter notes">'+esc(lessonPresenterBrief(l))+'</textarea><button class="md-secondary" type="button" data-md-copy-script="'+l.id+'">Copy recording brief</button><details class="md-fold"><summary>Evidence and limits</summary><p>'+esc(l.confidence)+': '+esc(l.evidence)+'</p>'+l.refs.map(r=>'<p><a href="'+esc(courseSources[r].url)+'" target="_blank" rel="noopener noreferrer">'+esc(courseSources[r].title)+'</a><br><small>'+esc(courseSources[r].note)+'</small></p>').join('')+'</details></details><details class="md-fold"><summary>Create a visual clip with AI</summary><p>Create only the original visual; record the narration yourself. Copy the prompt into your preferred tool and upload the finished video.</p><textarea readonly rows="5" aria-label="Original explainer prompt">'+esc(l.prompt)+'</textarea><button class="md-secondary" type="button" data-md-copy="'+l.id+'">Copy visual prompt</button><a class="md-link" href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer">Open Gemini ↗</a></details><details class="md-fold"><summary>Practise safely</summary><p>'+safety+'</p></details><div class="md-inline"><button type="button" class="md-primary" data-md-choose="'+esc(l.session)+'">Try a longer practice</button><button type="button" class="md-secondary" data-md-mark="'+l.id+'">'+(state.done.includes(l.id)?'✓ Reviewed · undo':'Mark reviewed')+'</button>'+ (index<meditationLessons.length-1?'<button type="button" class="md-secondary" data-md-lesson="'+meditationLessons[index+1].id+'">Next lesson →</button>':'<button type="button" class="md-secondary" data-md-nav="schedule">Make a little time →</button>')+'</div>';
 }
 function renderSchedule(){
  const now=new Date(),day=meditationDateKey(now),scheduled=events().filter(e=>e.source==='meditation'&&!e.deleted).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  return '<div class="md-intro"><span class="md-eyebrow">Make time for yourself</span><h2>Schedule a meditation</h2><p>Give your practice an ordinary place in your Ringbound calendar. A scheduled session is not counted as completed until you practise.</p></div><form class="md-form" data-md-schedule><label>Practice<select name="session">'+meditationSessions.map(s=>'<option value="'+s.id+'" '+(s.id===selected?'selected':'')+'>'+esc(s.title)+'</option>').join('')+'</select></label><label>Duration (minutes)<input type="number" name="minutes" min="1" max="60" value="'+duration+'" required></label><label>Day<input type="date" name="day" value="'+day+'" required></label><label>Time<input type="time" name="time" value="08:00" required></label><label>Repeat<select name="repeat"><option value="none">Once</option><option value="daily">Every day</option><option value="weekly">Every week</option></select></label><label>Reminder<select name="reminder"><option value="">None</option><option value="5">5 minutes before</option></select></label><button type="submit" class="md-primary" '+(!editable?'disabled':'')+'>Add to Ringbound calendar</button></form><details class="md-fold" open><summary>Your scheduled practices <small>'+scheduled.length+'</small></summary>'+ (scheduled.length?scheduled.map(e=>'<div class="md-scheduled"><span><strong>'+esc(e.title)+'</strong><small>'+esc(e.date)+' · '+esc(e.time||'All day')+' · '+esc(e.repeat==='none'?'Once':e.repeat)+'</small></span><button type="button" class="md-secondary" data-md-calendar="'+esc(e.date)+'">Calendar →</button></div>').join(''):'<p>No sessions scheduled yet. Pick a day that suits you.</p>')+'</details>';
 }
 function renderProgress(){
  const logs=allLogs(),stats=meditationStats(logs),max=Math.max(60,...stats.days.map(d=>d.seconds));
  return '<div class="md-intro"><span class="md-eyebrow">Notice the time you made</span><h2>Your practice</h2><p>These are moments you chose for yourself. There is no target or score.</p></div><div class="md-stats"><div><strong>'+minutes(stats.weekSeconds)+'</strong><small>Last seven days</small></div><div><strong>'+minutes(stats.monthSeconds)+'</strong><small>This month</small></div><div><strong>'+stats.sessions+'</strong><small>Sessions</small></div></div><div class="md-chart" aria-label="Minutes meditated over the last seven days">'+stats.days.map(d=>'<div title="'+d.day+': '+minutes(d.seconds)+'"><small>'+Math.round(d.seconds/60*10)/10+'</small><i style="--bar:'+Math.max(0,d.seconds/max*100)+'%"></i><span>'+d.label+'</span></div>').join('')+'</div><p class="md-total">'+minutes(stats.totalSeconds)+' altogether · '+stats.daysPractised+' '+(stats.daysPractised===1?'day':'days')+' of practice</p><details class="md-fold"><summary>Practice history <small>'+logs.length+'</small></summary>'+ (logs.length?logs.slice(0,100).map(l=>'<div class="md-scheduled"><span><strong>'+esc(sessionById(l.session).title)+'</strong><small>'+esc(l.day)+' · '+minutes(l.seconds)+'</small></span><button type="button" class="md-link" data-md-delete-log="'+esc(l.id)+'">Remove</button></div>').join(''):'<p>Your first practice will appear here after you finish.</p>')+'</details>';
 }
 function renderSession(){
  const s=sessionById(selected),elapsed=currentElapsed(),rec=recordingSeconds(),total=session?session.totalMs:practiceMode==='recording'&&rec?Math.round(rec*1000):duration*60000;
  return '<button type="button" class="md-link" data-md-nav="home">← All practices</button><section class="md-session"><div class="md-session-heading"><span class="md-eyebrow">'+s.category+'</span><h2>'+esc(s.title)+'</h2><p>'+esc(s.description)+'</p></div><div class="md-orb '+(session?.running&&visual?'is-breathing':'')+'" aria-hidden="true"><span></span><span></span><span>'+icon(s.image)+'</span></div><div class="md-clock" data-md-clock>'+clock(total-elapsed)+'</div><p class="md-cue" data-md-cue>'+esc((session?.mode==='recording'||!session&&practiceMode==='recording'&&rec)?'Follow the recording at your own pace. You can pause or stop anytime.':meditationCue(s,elapsed,total))+'</p><div class="md-progress-track" role="progressbar" aria-label="Practice elapsed" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.floor(elapsed/total*100)+'"><i style="width:'+(elapsed/total*100)+'%"></i></div>'+
  (!session?(rec?'<div class="md-mode" role="group" aria-label="Practice type"><button type="button" data-md-mode="recording" class="md-secondary" aria-pressed="'+(practiceMode==='recording')+'">Listen to recording · '+recordClock(rec)+'</button><button type="button" data-md-mode="timer" class="md-secondary" aria-pressed="'+(practiceMode==='timer')+'">Timed practice</button><small>Recording plays at its original speed and length. The flexible timer is separate.</small></div>':'')+'<div class="md-duration" '+(practiceMode==='recording'&&rec?'hidden':'')+'><label>Minutes <input type="number" data-md-duration min="1" max="60" value="'+duration+'"></label><div>'+[3,5,10,15,20].map(m=>'<button type="button" data-md-minutes="'+m+'" aria-pressed="'+(duration===m)+'">'+m+'</button>').join('')+'</div></div><div class="md-inline md-center"><button type="button" class="md-primary" data-md-start '+(!editable?'disabled':'')+'>Begin practice</button><button type="button" class="md-secondary" data-md-nav="schedule">Schedule instead</button></div>':
  '<div class="md-inline md-center"><button type="button" class="md-primary" data-md-pause>'+ (session.running?'Pause':'Resume')+'</button><button type="button" class="md-secondary" data-md-finish>Finish &amp; log</button><button type="button" class="md-link" data-md-discard>Discard</button></div>')+
  '<details class="md-fold"><summary>Session settings</summary><label class="md-check"><input type="checkbox" data-md-bell '+(bellEnabled?'checked':'')+'> Closing chime</label><label class="md-check"><input type="checkbox" data-md-visual '+(visual?'checked':'')+'> Gentle animation</label>'+(!session&&s.id!=='silent'?mediaPanel('audio',selected)+'<details class="md-fold md-voice-prompt"><summary>Create a natural voice recording</summary><p>Generate once in your preferred AI assistant, then upload and reuse the finished recording. Do not read the timing markers aloud.</p><textarea readonly rows="5" aria-label="Narration script and timing">'+esc(voicePrompt(s,duration))+'</textarea><button type="button" class="md-secondary" data-md-copy-voice>Copy narration prompt</button></details>':'')+'<p>'+safety+'</p></details></section>';
 }
 function paint(){
  if(painting||!root||!visible||!root.isConnected)return;
  painting=true;try{
  const body={home:renderHome,learn:renderLearn,schedule:renderSchedule,progress:renderProgress,session:renderSession}[view]||renderHome;
  root.innerHTML='<div class="md-shell">'+tabs()+(notice?'<p class="md-notice" role="status">'+esc(notice)+'</p>':'')+body()+'</div>';
  root.querySelectorAll('button,input,select').forEach(b=>{if(!editable&&(b.matches('[data-md-start],[data-md-upload],[data-md-remove],[data-md-mark],[data-md-finish],[data-md-delete-log],[type=submit]')))b.disabled=true;});
  }finally{painting=false;}
 }
 function playAudio(){
  if(session?.mode!=='recording')return;
  if(mediaKind!=='audio'||mediaId!==selected||!mediaURL||!recordingSeconds()){pause();notice='The recording is not available yet. Try Resume once loaded, or finish the session.';paint();return;}
  if(!audio){audio=new Audio(mediaURL);audio.preload='auto';audio.volume=.85;const elapsed=session.elapsedMs/1000,recording=audio;
   recording.addEventListener('loadedmetadata',()=>{if(audio===recording&&Number.isFinite(recording.duration))recording.currentTime=Math.min(elapsed,recording.duration);},{once:true});
   recording.addEventListener('ended',()=>{if(audio===recording&&session?.running&&session.mode==='recording'){chime();void finish(true);}});
  }
  audio.play().catch(()=>{pause();notice='Narration could not start. Resume when ready, or discard and choose the timed practice.';paint();});
 }
 function prepareBell(){if(!bellEnabled)return;try{bell??=new (window.AudioContext||window.webkitAudioContext)();void bell.resume();}catch{}}
 function chime(){if(!bellEnabled||!bell||bell.state!=='running')return;try{const tone=bell.createOscillator(),gain=bell.createGain(),t=bell.currentTime;tone.type='sine';tone.frequency.value=523.25;gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.055,t+.08);gain.gain.exponentialRampToValueAtTime(.001,t+1.5);tone.connect(gain);gain.connect(bell.destination);tone.start(t);tone.stop(t+1.6);}catch{}}
 function tick(){if(!session||!session.running)return;const elapsed=currentElapsed(),left=session.totalMs-elapsed;if(root?.isConnected&&visible){const c=root.querySelector('[data-md-clock]'),cue=root.querySelector('[data-md-cue]'),bar=root.querySelector('.md-progress-track');if(c)c.textContent=clock(left);if(cue&&session.mode!=='recording')cue.textContent=meditationCue(sessionById(selected),elapsed,session.totalMs);if(bar){const percent=Math.floor(elapsed/session.totalMs*100);bar.setAttribute('aria-valuenow',String(percent));bar.firstElementChild.style.width=percent+'%';}}if(left<=0){chime();void finish(true);}}
 function start(){
  if(session||!editable||!canEdit())return;
  duration=meditationDuration(root?.querySelector('[data-md-duration]')?.value||duration);
  const rec=recordingSeconds(),mode=practiceMode==='recording'&&rec?'recording':'timer';
  session={id:makeId(),mode,totalMs:mode==='recording'?Math.round(rec*1000):duration*60000,elapsedMs:0,startedAt:Date.now(),running:true};
  prepareBell();playAudio();clearInterval(interval);interval=setInterval(tick,250);paint();
 }
 function pause(){
  if(!session?.running)return;session.elapsedMs=currentElapsed();session.running=false;clearInterval(interval);interval=null;audio?.pause();
 }
 function resume(){if(!session||session.running)return;session.startedAt=Date.now();session.running=true;prepareBell();playAudio();clearInterval(interval);interval=setInterval(tick,250);paint();}
 async function finish(automatic=false){
  if(!session||!editable||!canEdit())return;
  pause();const seconds=Math.min(3600,Math.floor(session.elapsedMs/1000)),done=session;
  if(seconds<1){notice='Take a moment to practise before logging it.';paint();return;}
  const now=new Date(),record={id:done.id,session:selected,seconds,day:meditationDateKey(now),completedAt:now.toISOString(),completed:automatic||seconds>=done.totalMs/1000};
  const k='note:meditation:log:'+record.id,value=JSON.stringify(record);
  const p=pending();p[k]=value;
  if(!savePending(p)){
   if(!(await saveEntries({[k]:value}))){notice='Your practice could not be saved. Try Finish & log again.';paint();return;}
  }
  session=null;clearMedia();view='progress';notice='Practice saved · '+minutes(seconds)+' of time for yourself.';paint();void flush();
 }
 function setContext(nextScope,isVisible,isEditable){
  if(nextScope!==scope){stopMini();pause();clearMedia();if(bell){void bell.close().catch(()=>{});bell=null;}scope=nextScope;scopeGen++;session=null;view='home';lesson='';selected='first';duration=3;notice='';flushBusy=false;}
  if(!isVisible||!isEditable){stopMini();pause();clearMedia();}
  visible=isVisible;editable=isEditable;if(visible){void flush();}
 }
 async function click(e){
  const b=e.target.closest('[data-md-nav],[data-md-choose],[data-md-filter],[data-md-lesson],[data-md-lessons],[data-md-minutes],[data-md-start],[data-md-pause],[data-md-finish],[data-md-discard],[data-md-calendar],[data-md-copy],[data-md-copy-voice],[data-md-copy-script],[data-md-copy-course],[data-md-mark],[data-md-mini],[data-md-mode],[data-md-remove],[data-md-delete-log]');if(!b||!root.contains(b))return;
  e.preventDefault();e.stopPropagation();const d=b.dataset;
  if(d.mdNav){route(d.mdNav);return;}
  if(d.mdChoose){choose(d.mdChoose);return;}
  if(d.mdFilter){filter=d.mdFilter;paint();return;}
  if(d.mdLesson){stopMini();lesson=d.mdLesson;notice='';if(view!=='learn')route('learn');else{paint();void loadMedia('video',lesson);}return;}
  if('mdLessons'in d){stopMini();lesson='';clearMedia();paint();return;}
  if(d.mdMinutes){practiceMode='timer';preferRecording=false;duration=meditationDuration(d.mdMinutes);paint();return;}
  if(d.mdMode){practiceMode=d.mdMode==='recording'&&recordingSeconds()?'recording':'timer';preferRecording=practiceMode==='recording';paint();return;}
  if('mdMini'in d){const l=meditationLessons.find(x=>x.id===lesson);if(l)startMini(l);return;}
  if(d.mdMark){if(!editable||!canEdit())return;const st=courseState();st.done=st.done.includes(d.mdMark)?st.done.filter(id=>id!==d.mdMark):[...st.done,d.mdMark];if(!saveCourse(st))notice='Review could not be saved on this device.';paint();return;}
  if('mdCopyCourse'in d||d.mdCopyScript){const l=meditationLessons.find(x=>x.id===d.mdCopyScript);try{await navigator.clipboard.writeText(l?lessonPresenterBrief(l):courseCreatorPrompt);toast('Teaching brief copied.');}catch{notice='Select and copy the teaching brief from the text field.';paint();}return;}
  if('mdStart'in d){start();return;}
  if('mdPause'in d){session?.running?(pause(),paint()):resume();return;}
  if('mdFinish'in d){await finish(false);return;}
  if('mdDiscard'in d){if(confirm('Discard this practice without logging it?')){pause();session=null;route('home');}return;}
  if(d.mdCalendar){openCalendar(d.mdCalendar);return;}
  if('mdCopyVoice'in d){try{await navigator.clipboard.writeText(voicePrompt(sessionById(selected),duration));toast('Narration prompt copied.');}catch{notice='Select and copy the narration prompt.';paint();}return;}
  if(d.mdCopy){const l=meditationLessons.find(x=>x.id===d.mdCopy);if(!l)return;try{await navigator.clipboard.writeText(l.prompt);toast('Video prompt copied.');}catch{notice='Select and copy the prompt from the text field.';paint();}return;}
  if(!editable||!canEdit())return;
  if(d.mdRemove){if(!confirm('Remove this local file? Keep the original in Files or your cloud if you want to reuse it.'))return;const gen=scopeGen;await store().remove(d.mdRemove,d.mdMediaId);if(gen!==scopeGen)return;clearMedia();paint();return;}
  if(d.mdDeleteLog){if(!confirm('Remove this practice from your history?'))return;const k='note:meditation:log:'+d.mdDeleteLog,p=pending();delete p[k];savePending(p);if(entries()[k]&&!(await saveEntries({[k]:undefined})))notice='Could not remove the practice. Try again.';paint();}
 }
 async function changed(e){
  const f=e.target;
  if(f.matches('[data-md-duration]')){practiceMode='timer';preferRecording=false;duration=meditationDuration(f.value);f.value=String(duration);const c=root.querySelector('[data-md-clock]');if(c)c.textContent=clock(duration*60000);root.querySelectorAll('[data-md-minutes]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.mdMinutes)===duration)));return;}
  if(f.matches('[data-md-bell]')){bellEnabled=f.checked;return;}
  if(f.matches('[data-md-visual]')){visual=f.checked;root.querySelector('.md-orb')?.classList.toggle('is-breathing',session?.running&&visual);return;}
  if(f.matches('[data-md-upload]')&&f.files?.[0]&&editable&&canEdit()){
   const owner=scope,gen=scopeGen,kind=f.dataset.mdUpload,id=f.dataset.mdMediaId,file=f.files[0];f.disabled=true;
   try{const measured=await verifyMediaPlayback(file,kind);if(gen!==scopeGen||scope!==owner||!canEdit())return;await store().put(kind,id,file,measured);if(gen!==scopeGen||scope!==owner)return;notice='File saved on this device.';clearMedia();await loadMedia(kind,id);paint();}
   catch(error){if(gen===scopeGen){notice=error.message||'File could not be saved.';paint();}}
  }
 }
 async function submit(e){if(!e.target.matches('[data-md-schedule]'))return;e.preventDefault();e.stopPropagation();if(!editable||!canEdit())return;const form=e.target,b=form.querySelector('[type=submit]'),values=Object.fromEntries(new FormData(form));b.disabled=true;try{await schedule(meditationEvent({...values,sessionId:values.session},makeId()));notice='Meditation added to your Ringbound calendar.';paint();}catch(error){notice=error.message||'Could not save your appointment.';paint();}}
 function courseToggle(e){const target=e.target;if(!target?.matches?.('[data-md-course-stage]')||!root?.contains(target))return;const st=courseState(),id=target.dataset.mdCourseStage;st.stages[id]=target.open;saveCourse(st);}
 function bind(el){root=el;if(!root)return;root.addEventListener('click',click);root.addEventListener('change',changed);root.addEventListener('submit',submit);root.addEventListener('toggle',courseToggle,true);if(pendingOpen){const p=pendingOpen;pendingOpen=null;choose(p.id,p.minutes);}else{paint();if(view==='session')void loadMedia('audio',selected);if(view==='learn'&&lesson)void loadMedia('video',lesson);}void flush();}
 function openPractice(id,minutes){pendingOpen={id,minutes};if(root?.isConnected&&visible){const p=pendingOpen;pendingOpen=null;choose(p.id,p.minutes);}}
 window.addEventListener('online',()=>{if(visible)void flush();});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible){tick();void flush();}});
 return {bind,setContext,openPractice};
}

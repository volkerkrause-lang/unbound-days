import {meditationLessons,meditationSessions,sessionById,meditationDuration,meditationElapsed,meditationCue,meditationLogs,meditationStats,meditationDateKey,meditationEvent} from './meditation-data.js?v=0.4.531';
import {foundationStages,foundationLessons,practiceOptions,clampPractice} from './meditation-foundation.js?v=0.4.531';
import {createGuidedAudio,recordedGuide} from './meditation-guided-audio.js?v=0.4.531';
import {meditationMediaStore,verifyMediaPlayback} from './meditation-media.js?v=0.4.531';
const artURL=new URL('./assets/meditation/quiet-garden.svg',import.meta.url).href;
const styleURL=new URL('./meditation.css?v=0.4.531',import.meta.url).href;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;', "'":'&#39;'}[c]));
const clock=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const minutes=s=>s>=60?Math.round(s/60*10)/10+' min':Math.round(s)+' sec';
const art=(type='sun')=>({sun:'<circle cx="48" cy="35" r="20" fill="#efd18d"/><path d="M2 82Q29 46 58 70T98 50v48H2" fill="#91b2a1"/><path d="M2 87Q38 70 63 83T98 75v23H2" fill="#577e70"/>',leaf:'<path d="M49 87C15 68 19 29 60 12c24 47 13 64-11 75Z" fill="#91b482"/><path d="M58 24 49 86" stroke="#476b57" stroke-width="3" fill="none"/>',cloud:'<path d="M10 65c-4-16 9-24 23-21 1-21 37-24 44-6 25-2 28 31 9 35H24q-11 0-14-8" fill="#ada9cb"/><path d="M15 84h70" stroke="#89a7a1" stroke-width="3" stroke-linecap="round"/>',ripple:'<circle cx="50" cy="50" r="34" fill="#c1dbd1"/><g fill="none" stroke="#609790" stroke-width="3"><ellipse cx="50" cy="50" rx="28" ry="14"/><ellipse cx="50" cy="50" rx="19" ry="9"/><ellipse cx="50" cy="50" rx="8" ry="4"/></g>',hill:'<path d="M2 86 35 30 57 62 74 39 98 86" fill="#b3aa90"/><path d="M2 90 40 49 66 90" fill="#789e85"/><circle cx="77" cy="22" r="12" fill="#f2cb83"/>',heart:'<path d="M50 85C35 73 11 56 15 36 19 12 43 14 50 32 62 12 85 16 86 37 87 57 66 75 50 85" fill="#d69c91"/><path d="M50 77V45m0 18q-17 0-19-14 17 0 19 14m0-3q18 0 18-14-17 0-18 14" stroke="#6f8c74" fill="none" stroke-width="3"/>'}[type]||'');
const icon=type=>'<svg viewBox="0 0 100 100" aria-hidden="true">'+art(type)+'</svg>';
const lessonScene=l=>'<div class="md-lesson-motion md-motion-'+l.id+'" aria-hidden="true"><svg viewBox="0 0 220 124"><path d="M0 101Q40 74 108 92T220 76V124H0Z" fill="#b9cdb3"/><g class="md-thought"><path d="M138 39q-6-15 12-19 7-15 25-3 20-1 21 15 15 17-4 24h-42q-18-3-12-17z" fill="#b6b3ca"/></g><g class="md-anchor"><ellipse cx="93" cy="105" rx="59" ry="9" fill="#6f9d98" opacity=".52"/><ellipse cx="93" cy="105" rx="39" ry="6" fill="none" stroke="#f4fbef" stroke-width="2"/><ellipse cx="93" cy="105" rx="19" ry="3" fill="none" stroke="#f4fbef" stroke-width="2"/></g><path d="M94 91C60 84 64 48 85 33c15-10 28-17 38-34 11 29 14 59-2 79-8 10-18 15-27 13z" fill="#88ad7f" stroke="#587a66" stroke-width="2"/><path d="M82 69q5 5 9 0m12-2q5 5 9 0m-18 9q4 4 8 0" fill="none" stroke="#456957" stroke-width="2" stroke-linecap="round"/></svg></div>';
const safety='Practise only when it is safe to pause, never while driving. Keep your eyes open or change anchor if that feels better. Stop if you feel distressed or uncomfortable. Meditation is not a substitute for professional care.';
function installStyle(){if(!document.querySelector('#meditation-style')){const l=document.createElement('link');l.id='meditation-style';l.rel='stylesheet';l.href=styleURL;document.head.append(l);}}
export function createMeditation({scope:initialScope,entries,saveEntries,schedule,events,openCalendar,toast,canEdit,makeId=()=>crypto.randomUUID()}){
 installStyle();
 let scope=initialScope,root=null,view='home',selected='first',duration=3,filter='All',lesson='',session=null,interval=null,scopeGen=0,visible=true,editable=true;
 let practiceMode='timer',preferRecording=true;
 const guideAudio=createGuidedAudio(),coreIds=new Set(foundationLessons.map(l=>l.id));
 const extras=meditationLessons.filter(l=>!coreIds.has(l.id)).map(l=>({...l,maxSeconds:l.stage==='foundations'?180:300, intro:l.blocks.slice(0,2).map(b=>b.text).join(' '),cues:['Settle comfortably, eyes open or closed.',l.practice,l.blocks[2].text,l.blocks[3].text,l.blocks[4].text,'Return gently to the room.']}));
 const lessons=[...foundationLessons,...extras],allLesson=id=>lessons.find(l=>l.id===id);
 let guideDuration=30,guideSound='none',guidePlan=null,guideLoading=false,guideGen=0,guideDevice=false,guideFallback=false;
 const resetGuide=()=>{guideGen++;guideLoading=false;guideAudio.halt();guidePlan=null;guideDuration=30;guideFallback=false;};

 let bellEnabled=true,visual=true,media=null,mediaKind='',mediaId='',mediaURL='',mediaGeneration=0,mediaPicker=null,pendingMediaPaint=false,audio=null,flushBusy=false,notice='',pendingOpen=null,bell=null,painting=false;
 const pendingKey=()=>scope+'-meditation-pending-v1';
 const store=()=>meditationMediaStore(scope);
 const courseKey=()=>scope+'-meditation-course-v1';
 function courseState(){try{const v=JSON.parse(localStorage.getItem(courseKey())||'{}');return {done:Array.isArray(v.practised)?v.practised.filter(id=>lessons.some(l=>l.id===id)):[],reviewed:Array.isArray(v.reviewed)?v.reviewed:Array.isArray(v.done)?v.done:[],stages:v.stages&&typeof v.stages==='object'?v.stages:{}};}catch{return{done:[],reviewed:[],stages:{}};}}
 function saveCourse(v){try{localStorage.setItem(courseKey(),JSON.stringify({done:v.reviewed||[],reviewed:v.reviewed||[],practised:v.done,stages:v.stages}));return true;}catch{return false;}}
 function nextLesson(){const done=courseState().done;return foundationLessons.find(l=>!done.includes(l.id))||foundationLessons[0];}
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
 function clearMedia(){mediaGeneration++;mediaPicker=null;pendingMediaPaint=false;if(audio){audio.pause();audio=null;}if(mediaURL)URL.revokeObjectURL(mediaURL);mediaURL='';media=null;mediaKind='';mediaId='';}
 function paintLoadedMedia(){if(mediaPicker?.isConnected){pendingMediaPaint=true;return;}paint();}
 function mediaTarget(kind,id){return visible&&(kind==='video'?view==='learn'&&lesson===id:view==='session'&&selected===id);}
 async function loadMedia(kind,id){
  if(mediaKind===kind&&mediaId===id)return;
  clearMedia();mediaKind=kind;mediaId=id;const gen=scopeGen,owner=scope,readGen=mediaGeneration;
  const current=()=>gen===scopeGen&&scope===owner&&readGen===mediaGeneration&&mediaKind===kind&&mediaId===id&&mediaTarget(kind,id);
  try{
   const item=await store().get(kind,id);
   // The empty slot already exists. Repainting on an empty async lookup
   // can destroy the original file input while its native chooser is open.
   if(!current()||!item?.file)return;
   if(!Number.isFinite(item.duration)||item.duration<=0){try{item.duration=await verifyMediaPlayback(item.file,kind);}catch{item.duration=null;}}
   if(!current())return;
   media=item;mediaURL=URL.createObjectURL(item.file);
   if(kind==='audio'&&!session&&preferRecording&&recordingSeconds())practiceMode='recording';
   paintLoadedMedia();
  }catch{if(current()){notice='Device media could not be read. You can choose the original file again.';paintLoadedMedia();}}
 }
 function route(next){
  if(next==='session'&&session?.mode==='guided')next='learn';
  if(guideLoading){resetGuide();}
  if(session?.running&&((session.mode==='guided'&&next!=='learn')||(session.mode!=='guided'&&next!=='session')))pause();
  if(next!=='session')clearMedia();
  view=next;notice='';paint();
  if(next==='learn'&&lesson)void loadMedia('video',lesson);
  if(next==='session')void loadMedia('audio',selected);
 }
 function choose(id,mins){
  if(session){notice='Finish or discard your current practice before starting another.';view=session.mode==='guided'?'learn':'session';paint();return;}
  selected=sessionById(id).id;duration=meditationDuration(mins??sessionById(id).minutes);practiceMode='timer';preferRecording=mins==null;route('session');
 }
 const tabs=()=>'<nav class="md-tabs" aria-label="Meditation pages">'+[['home','Practise'],['learn','Learn'],['schedule','Schedule'],['progress','Progress']].map(([v,l])=>'<button type="button" data-md-nav="'+v+'" aria-pressed="'+(view===v||v==='home'&&view==='session')+'">'+l+'</button>').join('')+'</nav>';
 function renderHome(){
  const recent=allLogs()[0],recommend=recent?sessionById(recent.session):sessionById('first');
  const choices=['All','Beginner','Focus','Reset','Unwind','Kindness','Timer'];
  return '<div class="md-hero"><img src="'+artURL+'" alt="Illustrated leaf character resting by a peaceful pond"><div><span class="md-eyebrow">A little space for yourself</span><h1>Meditation</h1><p>Pause, notice, and return to your day at your own pace.</p><button class="md-primary" type="button" data-md-choose="'+recommend.id+'">Start '+esc(recommend.title)+' <span>· '+recommend.minutes+' min</span></button></div></div>'+
  (session?'<button class="md-resume" type="button" data-md-nav="'+(session.mode==='guided'?'learn':'session')+'">Return to your paused practice →</button>':'')+
  '<div class="md-course-invite"><div><span class="md-eyebrow">New to meditation?</span><strong>Learn in a minute at a time</strong><p>Ten short introductions and guided practices, from 30 seconds to five minutes.</p></div><button type="button" class="md-secondary" data-md-lesson="'+nextLesson().id+'">'+(courseState().done.some(id=>coreIds.has(id))?'Continue learning':'Start here')+' →</button></div>'+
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
  const l=allLesson(lesson),state=courseState(),next=nextLesson(),done=foundationLessons.filter(m=>state.done.includes(m.id)).length;
  if(!l){
   const listHTML=list=>'<div class="md-lesson-list">'+list.map(m=>'<button type="button" class="md-card" data-md-lesson="'+m.id+'"><span class="md-card-art md-'+m.image+'">'+icon(m.image)+'</span><span><small>'+(m.number?'Lesson '+m.number+' · ':'')+'30 sec–'+m.maxSeconds/60+' min'+(state.done.includes(m.id)?' · ✓ Practised':'')+'</small><strong>'+esc(m.title)+'</strong><span>'+esc(m.summary)+'</span></span><b aria-hidden="true">›</b></button>').join('')+'</div>';
   const groups=foundationStages.map(stage=>{
    const list=foundationLessons.filter(m=>m.stage===stage.id),count=list.filter(m=>state.done.includes(m.id)).length;
    const isOpen=Object.hasOwn(state.stages,stage.id)?state.stages[stage.id]:stage.id===next.stage;
    return '<details class="md-fold md-stage md-stage-'+stage.colour+'" data-md-course-stage="'+stage.id+'" '+(isOpen?'open':'')+'><summary><span>'+esc(stage.title)+'</span><small>'+count+' / '+list.length+' practised</small></summary><p>'+esc(stage.description)+'</p>'+listHTML(list)+'</details>';
   }).join('');
   return '<div class="md-intro"><span class="md-eyebrow">Start here</span><h2>Learn to meditate</h2><p>Ten gentle lessons. Watch a short introduction, then try a guided practice at a length that suits you. No deadlines or scores.</p><div class="md-inline"><button type="button" class="md-primary" data-md-lesson="'+next.id+'">'+(done?'Continue learning':'Begin learning')+' →</button><small>'+done+' of 10 practised</small></div></div>'+groups+'<details class="md-fold"><summary>Additional lessons <small>Optional</small></summary>'+listHTML(extras)+'</details>';
  }
  const isGuided=session?.mode==='guided'&&session.lessonId===l.id,actualVideo=mediaKind==='video'&&mediaId===l.id&&media,active=!!isGuided,elapsed=active?currentElapsed():0,total=active?session.totalMs:guideDuration*1000,recording=recordedGuide(l.id);
  const currentCue=()=>guidePlan?.timeline?.filter(c=>c.start<=elapsed/1000).at(-1)?.text||l.cues[0];
  const index=foundationLessons.indexOf(l);
  return '<button type="button" class="md-link" data-md-lessons>← All lessons</button><div class="md-lesson-hero md-'+l.image+'">'+lessonScene(l)+'<span class="md-eyebrow">'+(l.number?'Lesson '+l.number+' of 10':'Additional lesson')+'</span><h2>'+esc(l.title)+'</h2><p>'+esc(l.summary)+'</p></div>'+
  '<section class="md-guided-section"><h3><span>1</span> Introduction</h3>'+ (actualVideo?'<video controls playsinline preload="metadata" src="'+esc(mediaURL)+'" aria-label="Introduction video"></video>':'<div class="md-video-slot"><span aria-hidden="true">▷</span><strong>Introduction video</strong><p>Video coming soon.</p></div><p class="md-intro-summary">'+esc(l.summary)+'</p>')+
  '<div class="md-inline md-video-tools"><label class="md-secondary md-upload">'+(actualVideo?'Replace video':'Add video')+'<input type="file" data-md-upload="video" data-md-media-id="'+l.id+'" accept="video/mp4,video/webm,video/quicktime" '+(!editable?'disabled':'')+'></label>'+(actualVideo?'<button type="button" class="md-link" data-md-remove="video" data-md-media-id="'+l.id+'">Remove video</button>':'')+'</div></section>'+
  '<section class="md-guided-section md-guided-practice"><h3><span>2</span> Guided practice</h3><p>Find a comfortable place. Keep your eyes open if you prefer, and stop or change focus anytime.</p>'+
  (!active?'<label class="md-guide-label">Practice length<select data-md-guide-duration '+(guideLoading?'disabled':'')+'>'+practiceOptions(l).map(n=>'<option value="'+n+'" '+(guideDuration===n?'selected':'')+'>'+recordClock(n)+'</option>').join('')+'</select></label><label class="md-guide-label">Background sound<select data-md-guide-sound '+(guideLoading?'disabled':'')+'>'+[['none','None'],['rain','Gentle rain'],['stream','Forest stream'],['ocean','Ocean waves']].map(([id,label])=>'<option value="'+id+'" '+(guideSound===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
  (!recording||guideFallback?'<label class="md-check"><input type="checkbox" data-md-guide-device '+(guideDevice?'checked':'')+'> Use device voice '+(recording?'(recording unavailable)':'until studio narration is available')+'</label>':'')+'<button type="button" class="md-primary" data-md-guide-start '+(guideLoading||!editable?'disabled':'')+'>'+(guideLoading?'Preparing audio…':'Begin guided practice')+'</button>':
  '<div class="md-orb '+(session.running&&visual?'is-breathing':'')+'" aria-hidden="true"><span></span><span></span><span>'+icon(l.image)+'</span></div><div class="md-clock" data-md-clock>'+clock(total-elapsed)+'</div><p class="md-cue" data-md-cue>'+esc(currentCue())+'</p><div class="md-progress-track" role="progressbar" aria-label="Practice elapsed" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.floor(elapsed/total*100)+'"><i style="width:'+(elapsed/total*100)+'%"></i></div><div class="md-inline md-center"><button type="button" class="md-primary" data-md-pause>'+(session.running?'Pause':'Resume')+'</button><button type="button" class="md-secondary" data-md-finish>Finish</button><button type="button" class="md-link" data-md-discard>Discard</button></div>')+'</section>'+
  (!active?'<div class="md-inline"><small>'+(state.done.includes(l.id)?'✓ Practised':'')+'</small>'+(index>=0&&index<foundationLessons.length-1?'<button type="button" class="md-secondary" data-md-lesson="'+foundationLessons[index+1].id+'">Next lesson →</button>':'')+'</div>':'');
 }
 async function startGuide(){
  const l=allLesson(lesson);if(!l||session||guideLoading||!editable||!canEdit())return;
  root.querySelectorAll('video').forEach(v=>v.pause());guideDuration=clampPractice(l,guideDuration);
  const gen=++guideGen,owner=scope;guideLoading=true;notice='';paint();
  try{
   const plan=await guideAudio.initialise(l,guideDuration,guideSound,guideDevice,guideFallback);
   if(gen!==guideGen||owner!==scope||!visible||lesson!==l.id||!editable||!canEdit())return;
   guidePlan=plan;selected=l.session;session={id:makeId(),mode:'guided',lessonId:l.id,totalMs:guideDuration*1000,elapsedMs:0,startedAt:Date.now(),running:true};
   guideLoading=false;if(!plan.recording&&!plan.deviceVoice&&guideDevice)notice='Voice is unavailable on this device. You can follow the written prompts.';prepareBell();guideAudio.play(plan);guideAudio.speak(plan,0);clearInterval(interval);interval=setInterval(tick,200);paint();
  }catch(error){if(gen===guideGen){guideLoading=false;guideFallback=true;guideSound='none';notice='Audio could not load. Try again with the device voice or written guidance.';paint();}}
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
  '<details class="md-fold"><summary>Session settings</summary><label class="md-check"><input type="checkbox" data-md-bell '+(bellEnabled?'checked':'')+'> Closing chime</label><label class="md-check"><input type="checkbox" data-md-visual '+(visual?'checked':'')+'> Gentle animation</label>'+(!session&&s.id!=='silent'?mediaPanel('audio',selected):'')+'<p>'+safety+'</p></details></section>';
 }
 function paint(){
  if(painting||!root||!visible||!root.isConnected)return;
  painting=true;try{
  const body={home:renderHome,learn:renderLearn,schedule:renderSchedule,progress:renderProgress,session:renderSession}[view]||renderHome;
  root.innerHTML='<div class="md-shell">'+tabs()+(notice?'<p class="md-notice" role="status">'+esc(notice)+'</p>':'')+body()+'</div>';
  root.querySelectorAll('button,input,select').forEach(b=>{if(!editable&&(b.matches('[data-md-start],[data-md-guide-start],[data-md-upload],[data-md-remove],[data-md-finish],[data-md-delete-log],[type=submit]')))b.disabled=true;});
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
 function tick(){if(!session||!session.running)return;const elapsed=currentElapsed(),left=session.totalMs-elapsed;if(session.mode==='guided')guideAudio.speak(guidePlan,elapsed/1000);if(root?.isConnected&&visible){const c=root.querySelector('[data-md-clock]'),cue=root.querySelector('[data-md-cue]'),bar=root.querySelector('.md-progress-track');if(c)c.textContent=clock(left);if(cue&&session.mode!=='recording')cue.textContent=session.mode==='guided'?(guidePlan?.timeline?.filter(c=>c.start<=elapsed/1000).at(-1)?.text||'Rest quietly.') :meditationCue(sessionById(selected),elapsed,session.totalMs);if(bar){const percent=Math.floor(elapsed/session.totalMs*100);bar.setAttribute('aria-valuenow',String(percent));bar.firstElementChild.style.width=percent+'%';}}if(left<=0){chime();void finish(true);}}
 function start(){
  if(session||!editable||!canEdit())return;
  duration=meditationDuration(root?.querySelector('[data-md-duration]')?.value||duration);
  const rec=recordingSeconds(),mode=practiceMode==='recording'&&rec?'recording':'timer';
  session={id:makeId(),mode,totalMs:mode==='recording'?Math.round(rec*1000):duration*60000,elapsedMs:0,startedAt:Date.now(),running:true};
  prepareBell();playAudio();clearInterval(interval);interval=setInterval(tick,250);paint();
 }
 function pause(){
  if(!session?.running)return;session.elapsedMs=currentElapsed();session.running=false;clearInterval(interval);interval=null;audio?.pause();if(session.mode==='guided')guideAudio.halt();
 }
 function resume(){if(!session||session.running)return;session.startedAt=Date.now();session.running=true;prepareBell();if(session.mode==='guided'){guideAudio.play(guidePlan,session.elapsedMs/1000);guideAudio.speak(guidePlan,session.elapsedMs/1000);}else playAudio();clearInterval(interval);interval=setInterval(tick,250);paint();}
 async function finish(automatic=false){
  if(!session||!editable||!canEdit())return;
  pause();const seconds=Math.min(3600,Math.floor(session.elapsedMs/1000)),done=session;
  if(seconds<1){notice='Take a moment to practise before logging it.';paint();return;}
  const now=new Date(),record={id:done.id,session:selected,seconds,day:meditationDateKey(now),completedAt:now.toISOString(),completed:automatic||seconds>=done.totalMs/1000,...(done.lessonId?{lessonId:done.lessonId}:{})};
  const k='note:meditation:log:'+record.id,value=JSON.stringify(record);
  const p=pending();p[k]=value;
  if(!savePending(p)){
   if(!(await saveEntries({[k]:value}))){notice='Your practice could not be saved. Try Finish & log again.';paint();return;}
  }
  session=null;if(done.mode==='guided'){guideAudio.halt();guidePlan=null;view='learn';lesson=done.lessonId;if(record.completed){const st=courseState();if(!st.done.includes(lesson)){st.done.push(lesson);saveCourse(st);}}notice='Practice saved · '+minutes(seconds)+' of time for yourself.';paint();if(mediaKind!=='video'||mediaId!==lesson)void loadMedia('video',lesson);}else{clearMedia();view='progress';notice='Practice saved · '+minutes(seconds)+' of time for yourself.';paint();}void flush();
 }
 function setContext(nextScope,isVisible,isEditable){
  if(nextScope!==scope){pause();resetGuide();guideAudio.close();clearMedia();if(bell){void bell.close().catch(()=>{});bell=null;}scope=nextScope;scopeGen++;session=null;view='home';lesson='';selected='first';duration=3;notice='';flushBusy=false;}
  if(!isVisible||!isEditable){if(guideLoading)resetGuide();pause();clearMedia();}
  visible=isVisible;editable=isEditable;if(visible){void flush();}
 }
 async function click(e){
  if(e.target.matches?.('[data-md-upload]')&&editable&&canEdit()){mediaPicker=e.target;return;}
  const b=e.target.closest('[data-md-nav],[data-md-choose],[data-md-filter],[data-md-lesson],[data-md-lessons],[data-md-minutes],[data-md-start],[data-md-pause],[data-md-finish],[data-md-discard],[data-md-calendar],[data-md-guide-start],[data-md-mode],[data-md-remove],[data-md-delete-log]');if(!b||!root.contains(b))return;
  e.preventDefault();e.stopPropagation();mediaPicker=null;pendingMediaPaint=false;const d=b.dataset;
  if(d.mdNav){route(d.mdNav);return;}
  if(d.mdChoose){choose(d.mdChoose);return;}
  if(d.mdFilter){filter=d.mdFilter;paint();return;}
  if(d.mdLesson){if(session&&session.mode!=='guided'){notice='Finish or discard the current practice before starting a lesson.';view='session';paint();return;}if(session&&session.mode==='guided'&&session.lessonId!==d.mdLesson){notice='Finish or discard this practice before choosing another lesson.';lesson=session.lessonId;view='learn';paint();return;}if(!session)resetGuide();lesson=d.mdLesson;notice='';if(view!=='learn')route('learn');else{paint();void loadMedia('video',lesson);}return;}
  if('mdLessons'in d){if(session?.mode==='guided'){notice='Finish or discard this practice before returning to the lessons.';paint();return;}resetGuide();lesson='';clearMedia();paint();return;}
  if(d.mdMinutes){practiceMode='timer';preferRecording=false;duration=meditationDuration(d.mdMinutes);paint();return;}
  if(d.mdMode){practiceMode=d.mdMode==='recording'&&recordingSeconds()?'recording':'timer';preferRecording=practiceMode==='recording';paint();return;}
  if('mdGuideStart'in d){void startGuide();return;}
  if('mdStart'in d){start();return;}
  if('mdPause'in d){session?.running?(pause(),paint()):resume();return;}
  if('mdFinish'in d){await finish(false);return;}
  if('mdDiscard'in d){if(confirm('Discard this practice without logging it?')){const guided=session?.mode==='guided';pause();session=null;if(guided){guidePlan=null;paint();}else route('home');}return;}
  if(d.mdCalendar){openCalendar(d.mdCalendar);return;}
  if(!editable||!canEdit())return;
  if(d.mdRemove){if(!confirm('Remove this local file? Keep the original in Files or your cloud if you want to reuse it.'))return;const gen=scopeGen;await store().remove(d.mdRemove,d.mdMediaId);if(gen!==scopeGen)return;clearMedia();paint();return;}
  if(d.mdDeleteLog){if(!confirm('Remove this practice from your history?'))return;const k='note:meditation:log:'+d.mdDeleteLog,p=pending();delete p[k];savePending(p);if(entries()[k]&&!(await saveEntries({[k]:undefined})))notice='Could not remove the practice. Try again.';paint();}
 }
 async function changed(e){
  const f=e.target;
  if(f===mediaPicker){mediaPicker=null;const deferred=pendingMediaPaint;pendingMediaPaint=false;if(!f.files?.length&&deferred)paint();}
  if(f.matches('[data-md-guide-duration]')){guideDuration=clampPractice(allLesson(lesson),f.value);return;}
  if(f.matches('[data-md-guide-sound]')){guideSound=f.value;return;}
  if(f.matches('[data-md-guide-device]')){guideDevice=f.checked;return;}
  if(f.matches('[data-md-duration]')){practiceMode='timer';preferRecording=false;duration=meditationDuration(f.value);f.value=String(duration);const c=root.querySelector('[data-md-clock]');if(c)c.textContent=clock(duration*60000);root.querySelectorAll('[data-md-minutes]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.mdMinutes)===duration)));return;}
  if(f.matches('[data-md-bell]')){bellEnabled=f.checked;return;}
  if(f.matches('[data-md-visual]')){visual=f.checked;root.querySelector('.md-orb')?.classList.toggle('is-breathing',session?.running&&visual);return;}
  if(f.matches('[data-md-upload]')&&f.files?.[0]&&editable&&canEdit()){
   const owner=scope,gen=scopeGen,kind=f.dataset.mdUpload,id=f.dataset.mdMediaId,file=f.files[0];f.disabled=true;
   try{const measured=await verifyMediaPlayback(file,kind);if(gen!==scopeGen||scope!==owner||!canEdit())return;await store().put(kind,id,file,measured);if(gen!==scopeGen||scope!==owner||!mediaTarget(kind,id)||!editable||!canEdit())return;notice='File saved on this device.';clearMedia();await loadMedia(kind,id);if(gen===scopeGen&&scope===owner&&mediaTarget(kind,id))paint();}
   catch(error){if(gen===scopeGen&&scope===owner&&mediaTarget(kind,id)){notice=error.message||'File could not be saved.';paint();}}
  }
 }
 async function submit(e){if(!e.target.matches('[data-md-schedule]'))return;e.preventDefault();e.stopPropagation();if(!editable||!canEdit())return;const form=e.target,b=form.querySelector('[type=submit]'),values=Object.fromEntries(new FormData(form));b.disabled=true;try{await schedule(meditationEvent({...values,sessionId:values.session},makeId()));notice='Meditation added to your Ringbound calendar.';paint();}catch(error){notice=error.message||'Could not save your appointment.';paint();}}
 function courseToggle(e){const target=e.target;if(!target?.matches?.('[data-md-course-stage]')||!root?.contains(target))return;const st=courseState(),id=target.dataset.mdCourseStage;st.stages[id]=target.open;saveCourse(st);}
 function bind(el){root=el;if(!root)return;mediaPicker=null;pendingMediaPaint=false;root.addEventListener('click',click);root.addEventListener('cancel',e=>{if(e.target===mediaPicker){mediaPicker=null;if(pendingMediaPaint){pendingMediaPaint=false;paint();}}},true);root.addEventListener('change',changed);root.addEventListener('submit',submit);root.addEventListener('toggle',courseToggle,true);if(pendingOpen){const p=pendingOpen;pendingOpen=null;choose(p.id,p.minutes);}else{paint();if(view==='session')void loadMedia('audio',selected);if(view==='learn'&&lesson)void loadMedia('video',lesson);}void flush();}
 function openPractice(id,minutes){pendingOpen={id,minutes};if(root?.isConnected&&visible){const p=pendingOpen;pendingOpen=null;choose(p.id,p.minutes);}}
 window.addEventListener('online',()=>{if(visible)void flush();});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible){tick();void flush();}});
 return {bind,setContext,openPractice};
}

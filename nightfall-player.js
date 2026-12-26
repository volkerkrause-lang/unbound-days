// The Nightfall player is session-only. Persist settings, never active audio.
export const MAX_SOUND_LAYERS=3;
export const TIMER_PRESETS=[15,30,45,60,90,120];
export const DEFAULT_TIMER={mode:'minutes',minutes:45,fade:60,clock:'23:30'};
export const DEFAULT_GAINS={story:.8,sound:.34,master:.65};
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const num=(x,f)=>Number.isFinite(Number(x))?Number(x):f;
export function normalizeTimer(input={},kind='sound'){
 const mode=['minutes','clock','continuous',...(kind==='story'?['end']:[])].includes(input.mode)?input.mode:(kind==='story'?'end':'minutes');
 return {mode,minutes:clamp(Math.round(num(input.minutes,45)),1,720),clock:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(input.clock)?input.clock:'23:30',fade:clamp(Math.round(num(input.fade,60)),0,120)};
}
export function timerDeadline(settings,now=Date.now(),kind='sound'){
 const t=normalizeTimer(settings,kind);
 if(t.mode==='minutes')return now+t.minutes*60000;
 if(t.mode==='clock'){
  const at=new Date(now),[h,m]=t.clock.split(':').map(Number);
  at.setHours(h,m,0,0);
  if(at.getTime()<=now)at.setDate(at.getDate()+1);
  return at.getTime();
 }
 return null;
}
export function fadeFactor(deadline,fade,now){
 return deadline==null?1:fade<=0?(now<deadline?1:0):clamp((deadline-now)/(fade*1000),0,1);
}
export function mixVolumes(layers,{story=DEFAULT_GAINS.story,master=DEFAULT_GAINS.master,storyActive=false}={}){
 const gains=layers.map(v=>clamp(num(v,0),0,1));
 const narration=storyActive?clamp(num(story,0),0,1):0;
 // Even correlated full-scale sources cannot exceed master.
 const sum=narration+gains.reduce((a,b)=>a+b,0);
 const factor=clamp(num(master,DEFAULT_GAINS.master),0,1)/Math.max(1,sum);
 return {story:narration*factor,layers:gains.map(v=>v*factor)};
}
export function readyMedia(asset){
 return !!(asset&&asset.ready===true&&typeof asset.src==='string'&&/^\.\/assets\/nightfall\/audio\/[a-z0-9][a-z0-9._-]*\.(?:mp3|m4a|ogg|wav|webm)(?:\?v=[a-zA-Z0-9._-]+)?$/.test(asset.src));
}
export function createNightfallPlayer({makeAudio=()=>new Audio(),now=()=>Date.now(),onChange=()=>{},onError=()=>{},onPlaying=()=>{},claim=()=>{},schedule=setTimeout,cancel=clearTimeout}={}){
 let story=null,sounds=new Map(),timerSettings={story:normalizeTimer({mode:'end'},'story'),sound:normalizeTimer(DEFAULT_TIMER)},deadlines={story:null,sound:null},master=DEFAULT_GAINS.master,storyGain=DEFAULT_GAINS.story,timer=null,disposed=false,volumeSupported=true;
 const all=()=>[...(story?[story]:[]),...sounds.values()];
 const isPlaying=t=>!t.media.paused&&!t.media.ended;
 const notify=()=>onChange(snapshot());
 function snapshot(){
  const track=t=>t&&({asset:t.asset,gain:t.gain,paused:!isPlaying(t),loading:t.loading,position:Number(t.media.currentTime)||0,duration:Number.isFinite(t.media.duration)?t.media.duration:t.asset.duration||0});
  return {story:track(story),sounds:[...sounds.values()].map(track),deadlines:{...deadlines},timerSettings:{story:{...timerSettings.story},sound:{...timerSettings.sound}},master,storyGain,volumeSupported,active:all().length>0,playing:all().some(isPlaying)};
 }
 function volumes(){
  const as=[...sounds.values()],storyLive=!!story&&isPlaying(story);
  const gains=mixVolumes(as.map(t=>isPlaying(t)?t.gain:0),{story:storyGain,storyActive:storyLive,master});
  const apply=(track,gain,kind)=>{
   const f=fadeFactor(deadlines[kind],timerSettings[kind].fade,now());
   try{track.media.volume=clamp(gain*f*clamp((now()-track.started)/1200,0,1),0,1);}catch{}
   // Mobile Safari may reserve volume for hardware controls. Mute works.
   track.media.muted=track.gain===0||master===0||(kind==='story'&&storyGain===0);
  };
  if(story)apply(story,gains.story,'story');
  as.forEach((t,i)=>apply(t,gains.layers[i],'sound'));
 }
 function release(t){
  if(!t)return;for(const [name,fn] of t.handlers)t.media.removeEventListener?.(name,fn);
  try{t.media.pause();t.media.removeAttribute?.('src');t.media.load?.();}catch{}
 }
 function stop(kind='all'){
  if(kind==='story'||kind==='all'){release(story);story=null;deadlines.story=null;}
  if(kind==='sound'||kind==='all'){for(const t of sounds.values())release(t);sounds.clear();deadlines.sound=null;}
  reconcile();
 }
 function removeSound(id){const t=sounds.get(id);if(!t)return;release(t);sounds.delete(id);if(!sounds.size)deadlines.sound=null;reconcile();}
 function fail(track,kind){
  if(!all().includes(track))return;
  onError('Could not play '+track.asset.title+'. Check your connection or download it for offline listening.');
  if(kind==='story')stop('story');else removeSound(track.asset.id);
 }
 function makeTrack(asset,kind,gain){
  const media=makeAudio(asset),t={asset,media,gain,started:now(),handlers:[],loading:true,reported:false};
  media.preload='metadata';media.crossOrigin='anonymous';media.loop=kind==='sound';media.playsInline=true;
  const bind=(event,fn)=>{t.handlers.push([event,fn]);media.addEventListener?.(event,fn);};
  bind('playing',()=>{if(all().includes(t)){t.loading=false;if(!t.reported){t.reported=true;onPlaying(t.asset);}volumes();notify();}});
  bind('waiting',()=>{if(all().includes(t)){t.loading=true;notify();}});
  bind('loadedmetadata',()=>{if(all().includes(t))notify();});
  bind('timeupdate',()=>{if(all().includes(t)&&deadlines[kind]!=null&&now()>=deadlines[kind])reconcile();});
  bind('pause',()=>{if(all().includes(t)){t.loading=false;volumes();notify();}});
  bind('ended',()=>{if(kind==='story'&&story===t)stop('story');});
  bind('error',()=>fail(t,kind));
  // Browsers which reserve volume for hardware controls cannot safely
  // balance parallel sources. Never pretend that layer sliders work there.
  try{media.volume=.25;volumeSupported=Math.abs(Number(media.volume)-.25)<.01;media.volume=0;}catch{volumeSupported=false;}
  media.src=asset.src;
  return t;
 }
 function playTrack(t,kind){
  if(!t)return;
  t.started=now();t.loading=true;
  try{Promise.resolve(t.media.play()).catch(()=>fail(t,kind));}catch{fail(t,kind);}
 }
 function startStory(asset){
  if(disposed||!readyMedia(asset))return false;
  claim();release(story);story=makeTrack(asset,'story',storyGain);if(!volumeSupported&&sounds.size){for(const t of sounds.values())release(t);sounds.clear();deadlines.sound=null;onError('This device uses hardware volume; playing the story on its own.');}deadlines.story=timerDeadline(timerSettings.story,now(),'story');
  playTrack(story,'story');reconcile();return true;
 }
 function addSound(asset,gain=DEFAULT_GAINS.sound,{replace=false,resetTimer=false}={}){
  if(disposed||!readyMedia(asset))return false;
  if(replace){for(const t of sounds.values())release(t);sounds.clear();deadlines.sound=null;}
  if(sounds.has(asset.id))return true;
  if(sounds.size>=MAX_SOUND_LAYERS){onError('Choose up to '+MAX_SOUND_LAYERS+' sound layers. Remove one first.');return false;}
  const t=makeTrack(asset,'sound',clamp(num(gain,DEFAULT_GAINS.sound),0,1));
  if(!volumeSupported&&sounds.size){release(t);onError('This device uses hardware volume. Only one sound can play safely at a time.');return false;}
  if(!volumeSupported&&story&&!replace){release(t);onError('This device uses hardware volume. Stop the story before adding a sound.');return false;}
  if(!volumeSupported&&story){release(story);story=null;deadlines.story=null;onError('This device uses hardware volume; playing the sound on its own.');}
  claim();const first=sounds.size===0;sounds.set(asset.id,t);
  if(first||resetTimer)deadlines.sound=timerDeadline(timerSettings.sound,now(),'sound');
  playTrack(t,'sound');reconcile();return true;
 }
 function startMix(layers){
  const valid=layers.filter(x=>readyMedia(x.asset)).slice(0,MAX_SOUND_LAYERS);
  if(!valid.length)return false;
  for(const t of sounds.values())release(t);sounds.clear();deadlines.sound=null;
  for(const {asset,gain} of valid){if(!addSound(asset,gain))break;}
  return true;
 }
 function pause(kind='all'){
  for(const t of all())if(kind==='all'||(kind==='story'?t===story:t!==story))t.media.pause();
  reconcile();
 }
 function resume(kind='all'){
  reconcile();if(!all().length)return;claim();
  for(const t of all())if(!isPlaying(t)&&(kind==='all'||(kind==='story'?t===story:t!==story)))playTrack(t,t===story?'story':'sound');
  reconcile();
 }
 function setTimer(kind,settings){
  if(!['story','sound'].includes(kind))return;
  timerSettings[kind]=normalizeTimer(settings,kind);
  deadlines[kind]=(kind==='story'?!!story:!!sounds.size)?timerDeadline(timerSettings[kind],now(),kind):null;
  reconcile();
 }
 function setMaster(value){master=clamp(num(value,master),0,1);volumes();notify();}
 function setStoryGain(value){storyGain=clamp(num(value,storyGain),0,1);if(story)story.gain=storyGain;volumes();notify();}
 function setSoundGain(id,value){const t=sounds.get(id);if(t){t.gain=clamp(num(value,t.gain),0,1);volumes();notify();}}
 function seek(seconds){if(story){try{story.media.currentTime=clamp(num(seconds,0),0,Number(story.media.duration)||story.asset.duration||0);}catch{}notify();}}
 function reconcile(){
  if(timer!==null){cancel(timer);timer=null;}
  const at=now();
  if(deadlines.story!=null&&at>=deadlines.story){release(story);story=null;deadlines.story=null;}
  if(deadlines.sound!=null&&at>=deadlines.sound){for(const t of sounds.values())release(t);sounds.clear();deadlines.sound=null;}
  volumes();notify();
  if(all().length&&!disposed){
   const nextDeadline=Math.min(...Object.values(deadlines).filter(v=>v!=null),Infinity);
   timer=schedule(reconcile,Math.max(0,Math.min(400,nextDeadline-at)));
  }
 }
 function dispose(){disposed=true;stop();}
 return {snapshot,startStory,addSound,startMix,pause,resume,stop,removeSound,setTimer,setMaster,setStoryGain,setSoundGain,seek,reconcile,dispose};
}

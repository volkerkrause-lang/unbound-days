import {guidedTimeline} from './meditation-foundation.js?v=0.4.521';
import {guidedRecordings} from './meditation-recordings.js?v=0.4.521';
const ambience={
 rain:'./assets/nightfall/audio/rain-window-9441ccc14f.mp3',
 stream:'./assets/nightfall/audio/forest-stream-c385d4c27f.mp3',
 ocean:'./assets/nightfall/audio/moonlit-ocean-239b4ec203.mp3'
};
// Only approved meditation recordings may play; retain auditions for review.
export const recordedGuide=id=>guidedRecordings[id]?.approved===true?guidedRecordings[id]:null;
export function createGuidedAudio(){
 let context=null,sources=[],run=0,voiceBuffer=null,ambientBuffer=null,voiceKey='',ambientKey='',speechIndex=-1;
 function halt(){
  run++;for(const s of sources){try{s.stop();}catch{}try{s.disconnect();}catch{}}sources=[];
  if(speechIndex>=0){try{window.speechSynthesis?.cancel();}catch{}}
  speechIndex=-1;
 }
 async function initialise(lesson,seconds,sound,deviceVoice,forceDevice=false){
  halt();const token=run,recording=forceDevice?null:recordedGuide(lesson.id);
  if(recording||sound!=='none'){
   context??=new (window.AudioContext||window.webkitAudioContext)();
   await context.resume();
   const decode=async url=>{
    let cache,response;try{cache=await caches.open('ringbound-meditation-guidance-v1');response=await cache.match(url);}catch{}
    if(!response?.ok)response=await fetch(url);
    if(!response.ok)throw Error('Audio could not be loaded.');
    const clone=response.clone(),buffer=await context.decodeAudioData(await response.arrayBuffer());
    if(cache)try{await cache.put(url,clone);}catch{}
    return buffer;
   };
   if(recording&&voiceKey!==recording.file){const b=await decode(recording.file);if(token!==run)throw Error('Cancelled');voiceBuffer=b;voiceKey=recording.file;}
   if(sound!=='none'&&ambientKey!==sound){const b=await decode(ambience[sound]);if(token!==run)throw Error('Cancelled');ambientBuffer=b;ambientKey=sound;}
  }
  if(token!==run)throw Error('Cancelled');
  return {timeline:guidedTimeline(lesson.cues,seconds,recording?.clips),recording:!!recording,sound,deviceVoice:!recording&&deviceVoice&&!!window.speechSynthesis};
 }
 function play(plan,elapsed=0){
  halt();
  if(!context||(!plan.recording&&plan.sound==='none'))return;
  void context.resume().catch(()=>{});const base=context.currentTime+.03;
  function source(buffer,gain,loop=false){
   const s=context.createBufferSource(),g=context.createGain();s.buffer=buffer;s.loop=loop;g.gain.value=gain;s.connect(g);g.connect(context.destination);sources.push(s);return s;
  }
  if(plan.sound!=='none'&&ambientBuffer){const s=source(ambientBuffer,.13,true);s.start(base,elapsed%ambientBuffer.duration);}
  if(plan.recording&&voiceBuffer)for(const cue of plan.timeline){
   if(cue.start+cue.duration<=elapsed)continue;
   const skip=Math.max(0,elapsed-cue.start),len=Math.min(cue.duration-skip,voiceBuffer.duration-cue.offset-skip);
   if(len>.02)source(voiceBuffer,.9).start(base+Math.max(0,cue.start-elapsed),cue.offset+skip,len);
  }
 }
 function speak(plan,elapsed){
  if(!plan?.deviceVoice)return;
  const i=plan.timeline.findIndex(x=>elapsed>=x.start&&elapsed<x.start+x.duration);
  if(i<0||speechIndex===i)return;
  speechIndex=i;
  try{
   const synth=window.speechSynthesis; synth.cancel();
   const u=new SpeechSynthesisUtterance(plan.timeline[i].text);u.lang='en-GB';u.rate=.9;
   const voices=synth.getVoices();const voice=voices.find(v=>v.lang==='en-GB'&&/Daniel|Oliver|Arthur/i.test(v.name))||voices.find(v=>v.lang==='en-GB');if(voice)u.voice=voice;
   synth.speak(u);
  }catch{}
 }
 function close(){halt();if(context){void context.close().catch(()=>{});context=null;}voiceKey=ambientKey='';voiceBuffer=ambientBuffer=null;}
 return {initialise,play,speak,halt,close};
}

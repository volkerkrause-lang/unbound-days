import {clockLabel} from './reading-room-data.js?v=0.4.540';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function createReadingPlayer({makeAudio=()=>new Audio(),now=Date.now,onChange=()=>{},onProgress=()=>{},onLog=()=>{},onError=()=>{},claim=()=>{}}={}){
 let audio=null,book=null,source='',releaseSource=null,handlers=[],lastSaved=0,lastTime=null,listened=0,deadline=null,chapterEnd=null,ready=false,generation=0,interval=null;
 const state=()=>({id:book?.id||'',title:book?.title||'',position:ready?Number(audio?.currentTime)||0:book?.position||0,duration:Number.isFinite(audio?.duration)?audio.duration:book?.duration||0,playing:!!audio&&!audio.paused&&!audio.ended,ready,speed:audio?.playbackRate||book?.speed||1,sleep:book?.sleep||'off',deadline,chapterEnd});
 const notify=()=>onChange(state());
 function save(force=false,completed=false){if(!audio||!book||!ready)return;if(force||now()-lastSaved>=5000){lastSaved=now();onProgress(book.id,{position:Math.max(0,Number(audio.currentTime)||0),duration:Number.isFinite(audio.duration)?audio.duration:book.duration||0,speed:audio.playbackRate,sleep:book.sleep,...(completed?{completed:true}:{})});}}
 function log(){const seconds=Math.floor(listened);if(book&&seconds>=1){listened-=seconds;onLog(book.id,seconds);}}
 function checkTimer(){if(!audio||audio.paused)return;if(deadline!==null&&now()>=deadline||chapterEnd!==null&&audio.currentTime>=chapterEnd){deadline=null;chapterEnd=null;audio.pause();save(true);log();notify();}}
 function timer(){clearInterval(interval);interval=null;if(audio&&!audio.paused)interval=setInterval(checkTimer,1000);}
 function setSleep(value){if(!book)return;book.sleep=['off','chapter','15','30','45','60'].includes(String(value))?String(value):'off';deadline=null;chapterEnd=null;
  if(book.sleep==='chapter'){chapterEnd=book.chapters?.find(x=>x.at>state().position+.1)?.at??(state().duration||null);}
  else if(book.sleep!=='off')deadline=now()+Number(book.sleep)*60000;
  save(true);notify();
 }
 function close(){++generation;if(audio){save(true);log();for(const [event,fn] of handlers)audio.removeEventListener(event,fn);try{audio.pause();audio.removeAttribute('src');audio.load();}catch{}}handlers=[];clearInterval(interval);interval=null;releaseSource?.();releaseSource=null;audio=null;book=null;source='';ready=false;lastTime=null;listened=0;deadline=null;chapterEnd=null;notify();}
 async function load(b,src,{release,autoplay=false}={}){
  if(!b||!src)throw Error('Audio is unavailable on this device.');
  close();const current=++generation;book=structuredClone(b);source=src;releaseSource=release;audio=makeAudio();audio.preload='metadata';audio.playsInline=true;
  audio.playbackRate=clamp(Number(b.speed)||1,.5,2.5);
  const bind=(event,fn)=>{handlers.push([event,fn]);audio.addEventListener(event,fn);};
  bind('loadedmetadata',()=>{if(current!==generation)return;ready=true;const duration=Number.isFinite(audio.duration)?audio.duration:b.duration||0;try{audio.currentTime=clamp(b.position||0,0,Math.max(0,duration-.05));}catch{}lastTime=audio.currentTime;if(book.sleep!=='off'&&!audio.paused)setSleep(book.sleep);save(true);notify();});
  bind('playing',()=>{if(current!==generation)return;lastTime=audio.currentTime;claim();if(book.sleep!=='off'&&deadline===null&&chapterEnd===null)setSleep(book.sleep);timer();notify();});
  bind('pause',()=>{if(current!==generation)return;lastTime=null;save(true);log();timer();notify();});
  bind('seeking',()=>{lastTime=null;});bind('seeked',()=>{lastTime=audio.currentTime;save(true);notify();});
  bind('timeupdate',()=>{if(current!==generation)return;const at=Number(audio.currentTime)||0;if(!audio.paused&&lastTime!==null){const delta=at-lastTime;if(delta>0&&delta<6*audio.playbackRate)listened+=delta/audio.playbackRate;}lastTime=at;save();checkTimer();notify();});
  bind('ended',()=>{if(current!==generation)return;save(true,true);log();timer();deadline=null;chapterEnd=null;notify();});
  bind('error',()=>{if(current!==generation)return;onError('This audio could not be played. Check your connection or reattach a supported file.');notify();});
  audio.src=src;audio.load();notify();if(autoplay)await play();return state();
 }
 async function play(){if(!audio)return false;claim();try{await audio.play();return true;}catch{onError('Tap Play to continue. Your position is saved.');notify();return false;}}
 function pause(){if(audio){audio.pause();save(true);log();}}
 function seek(at){if(!ready)return;try{audio.currentTime=clamp(Number(at)||0,0,state().duration||0);lastTime=null;save(true);notify();}catch{}}
 function speed(value){if(!audio)return;audio.playbackRate=clamp(Number(value)||1,.5,2.5);save(true);notify();}
 function chapter(mark){seek(mark);}
 function updateChapters(chapters){if(book)book.chapters=structuredClone(chapters||[]);}
 return {load,play,pause,close,seek,skip:delta=>seek(state().position+delta),speed,setSleep,chapter,updateChapters,state,checkTimer,format:clockLabel};
}

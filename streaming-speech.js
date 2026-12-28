// True streaming recogniser. Vosk/Kaldi delivers changing interim words and
// final phrases from continuous PCM. Model and microphone are independent.
import {capturePCM,supportsLocalSpeech} from './local-speech.js?v=0.4.441';
export {supportsLocalSpeech};
const RATE=16000,FRAME=3200,LIMIT=RATE*90;
// Keep quiet but genuine microphone speech audible to Kaldi. Do not turn
// digital silence into a fabricated signal; cap gain and protect peaks.
export function conditionSpeechFrame(pcm){
 let square=0,peak=0;for(const sample of pcm){const v=Number.isFinite(sample)?sample:0;square+=v*v;peak=Math.max(peak,Math.abs(v));}
 const rms=pcm.length?Math.sqrt(square/pcm.length):0;
 const gain=rms>=.0008&&rms<.035?Math.max(1,Math.min(8,.045/rms,.92/Math.max(peak,.001))):1;
 return pcm.map(v=>Math.max(-1,Math.min(1,(Number.isFinite(v)?v:0)*gain))*32768);
}
const join=(parts,n)=>{const a=new Float32Array(n);let offset=0;for(const p of parts){a.set(p,offset);offset+=p.length;}return a;};
export function createStreamingSpeechEngine({
 workerFactory=()=>{const url=new URL('./speech/vosk/worker.js',import.meta.url);url.search=new URL(import.meta.url).search;return new Worker(url);},
 getStream=()=>navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false}),
 Context=globalThis.AudioContext||globalThis.webkitAudioContext,capture=capturePCM,setTimer=setTimeout,clearTimer=clearTimeout
}={}){
 let worker=null,ready=null,resolveReady=null,rejectReady=null,id=0,idle=null,users=0;
 const runs=new Map();
 function clearIdle(){clearTimer(idle);idle=null;}
 function terminate(error){
  clearIdle();const old=worker;worker=null;ready=null;old?.terminate();rejectReady?.(error||Error('Private speech worker closed'));resolveReady=rejectReady=null;
  const owners=new Set([...runs.values()].map(r=>r.owner));runs.clear();for(const owner of owners)owner.fail(error||Error('Recognition stopped'));
 }
 function retain(){clearIdle();if(!users)idle=setTimer(()=>terminate(),10*60*1000);}
 function prepare(){
  clearIdle();if(ready)return ready;
  const loading=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});ready=loading;
  try{
   const w=workerFactory();worker=w;
   w.onmessage=e=>{
    if(worker!==w)return;const m=e.data;if(!m)return;
    if(m.event==='load'){if(m.result){resolveReady?.();resolveReady=rejectReady=null;}else terminate(Error('Private model could not load'));return;}
    if(m.event==='error'&&!m.recognizerId){terminate(Error('Private model could not load'));return;}
    const r=runs.get(m.recognizerId);if(!r)return;
    if(m.event==='error'){r.owner.fail(Error('Streaming recogniser failed'));return;}
    if(m.event!=='result'&&m.event!=='partialresult')return;
    if(m.terminal){runs.delete(r.id);r.ended=true;}
    else r.inflight=false;
    if(m.event==='result'){const text=String(m.result?.text||'').trim();if(text)r.finals.push(text);else if(m.terminal&&r.partial)r.finals.push(r.partial);r.partial='';}
    else r.partial=String(m.result?.partial||'').trim();
    r.owner.emit();if(m.terminal)r.owner.maybeEnd();else pump(r);
   };
   w.onerror=()=>{if(worker===w)terminate(Error('Private speech worker stopped'));};
   w.postMessage({action:'set',key:'logLevel',value:-1});w.postMessage({action:'load',modelUrl:'./model.tar.gz'});
  }catch(e){terminate(e);}
  return loading;
 }
 function pump(r){
  if(r.owner.cancelled||!r.created||r.inflight||r.ended||r.removing||!worker)return;
  if(r.queue.length){
   const pcm=r.queue.shift();r.queued-=pcm.length;r.inflight=true;
   const data=conditionSpeechFrame(pcm);worker.postMessage({action:'audioChunk',recognizerId:r.id,data,sampleRate:RATE},[data.buffer]);return;
  }
  if(r.closed){r.removing=true;worker.postMessage({action:'remove',recognizerId:r.id});}
 }
 function flush(r){if(!r.size)return;const frame=join(r.parts,r.size);r.parts=[];r.size=0;r.queue.push(frame);r.queued+=frame.length;pump(r);}
 return class StreamingRecognition{
  static warm(){return prepare().finally(retain);}
  static releaseIdle(){if(!users)terminate();}
  local=true;streaming=true;phase='idle';sequence=[];cancelled=false;
  onstart=null;onend=null;onerror=null;onresult=null;onprepare=null;onprocessing=null;
  get queued(){return this.sequence.reduce((n,r)=>n+r.queued+r.size+(r.inflight?FRAME:0),0);}
  start(){
   if(this.phase!=='idle')throw Object.assign(Error('Dictation already running'),{name:'InvalidStateError'});
   users++;this.owned=true;this.phase='starting';try{localStorage.setItem('ringbound-private-speech-used','1');}catch{}
   if(!ready)this.onprepare?.();this.begin();
  }
  resume(){if(this.cancelled||this.phase!=='finishing')return false;this.phase='starting';this.begin();return true;}
  begin(){
   const r={owner:this,id:'voice-'+ ++id,parts:[],size:0,queued:0,queue:[],finals:[],partial:'',closed:false,created:false,inflight:false,removing:false,ended:false};
   this.sequence.push(r);this.current=r;runs.set(r.id,r);
   void prepare().then(()=>{if(this.cancelled)return;r.created=true;worker.postMessage({action:'create',recognizerId:r.id,sampleRate:RATE});pump(r);}).catch(e=>this.fail(e));
   // Invoke permission and resume the audio context in this very gesture.
   let acquisition;try{r.context=new Context();r.context.resume?.()?.catch(()=>{});acquisition=Promise.resolve(getStream());}catch(e){this.fail(e);return;}
   void (async()=>{try{
    const stream=await acquisition;if(this.cancelled||r.stopping){stream.getTracks().forEach(t=>t.stop());return;}r.stream=stream;
    // Android/iOS permission sheets can suspend an already resumed context.
    r.context.resume?.()?.catch(()=>{});
    r.cap=await capture(r.context,stream,pcm=>{if(this.cancelled||r.closed)return;r.samples=(r.samples||0)+pcm.length;for(const value of pcm)r.peak=Math.max(r.peak||0,Math.abs(value));r.parts.push(pcm);r.size+=pcm.length;if(r.size>=FRAME)flush(r);if(r.queued+r.size>LIMIT&&!r.stopping){this.onbacklog?.();this.stop();}});
    if(this.cancelled||r.stopping){await r.cap.stop();return;}
    this.phase='recording';this.onstart?.();r.limit=setTimer(()=>this.stop(),15*60*1000);
    for(const track of stream.getTracks())track.addEventListener?.('ended',()=>{if(this.current===r&&!r.stopping&&!this.cancelled)this.stop();},{once:true});
   }catch(e){if(!this.cancelled&&!r.stopping)this.fail(e);}})();
  }
  emit(){
   if(this.cancelled)return;
   const segments=this.sequence.flatMap(r=>[...r.finals.map(transcript=>Object.assign([{transcript}],{isFinal:true})),...(r.partial?[Object.assign([{transcript:r.partial}],{isFinal:false})]:[])]);
   this.onresult?.({resultIndex:0,results:segments});
  }
  closeRun(r){
   if(!r||r.stopping)return;r.stopping=true;clearTimer(r.limit);
   r.stream?.getTracks().forEach(t=>t.stop());r.stream=null;
   void (async()=>{try{await r.cap?.stop();}catch{}finally{
    try{await r.context?.close();}catch{}
    if(this.cancelled)return;flush(r);r.closed=true;pump(r);
   }})();
  }
  stop(){if(!['starting','recording'].includes(this.phase))return;this.phase='finishing';this.onprocessing?.();this.closeRun(this.current);}
  maybeEnd(){
   if(this.cancelled||this.phase!=='finishing'||this.sequence.some(r=>!r.ended))return;
   if(!this.sequence.some(r=>r.finals.length)){const samples=this.sequence.reduce((n,r)=>n+(r.samples||0),0),peak=Math.max(0,...this.sequence.map(r=>r.peak||0));this.onerror?.({error:!samples||peak<1e-7?'audio-capture':peak<.003?'quiet-speech':'no-speech'});}
   this.phase='finished';this.release();this.onend?.();
  }
  release(){if(this.owned){this.owned=false;users--;retain();}}
  fail(e){if(this.cancelled||this.phase==='finished')return;this.abort(false);this.onerror?.({error:e?.name==='NotAllowedError'?'not-allowed':e?.name==='MicrophoneCaptureError'?'audio-capture':'local-speech'});}
  abort(notify=true){
   if(this.cancelled||this.phase==='finished')return;this.cancelled=true;this.phase='finished';
   for(const r of this.sequence){this.closeRun(r);r.parts=[];r.queue=[];runs.delete(r.id);if(r.created&&!r.ended&&!r.removing&&worker)try{worker.postMessage({action:'remove',recognizerId:r.id});}catch{}}
   this.release();if(notify)this.onend?.();
  }
 };
}

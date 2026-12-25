// Independent on-device speech engine for Apple touch browsers. Only the
// explicitly selected input receives text. Audio remains in RAM, never in
// storage or a network request; the worker downloads public model weights.
export const supportsLocalSpeech=()=>typeof Worker==='function'&&typeof DecompressionStream==='function'&&typeof MediaRecorder==='function'&&typeof (window.AudioContext||window.webkitAudioContext)==='function'&&!!navigator.mediaDevices?.getUserMedia;
export function createLocalSpeechEngine({
 workerFactory=()=>{const url=new URL('./speech/runtime-worker.mjs',import.meta.url);url.search=new URL(import.meta.url).search;return new Worker(url,{type:'module'});},
 getStream=()=>navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false}),
 Recorder=globalThis.MediaRecorder,
 Context=globalThis.AudioContext||globalThis.webkitAudioContext,
 setTimer=setTimeout,clearTimer=clearTimeout,
}={}){
 let worker=null,ready=null,next=0,pending=new Map(),idle=null;
 const terminate=()=>{
  if(idle)clearTimer(idle);idle=null;
  worker?.terminate();worker=null;ready=null;
  for(const {reject} of pending.values())reject(new Error('Speech preparation cancelled'));
  pending.clear();
 };
 const keepAlive=()=>{
  if(idle)clearTimer(idle);idle=setTimer(terminate,180000);
 };
 const call=(type,pcm)=>{
  if(!worker){
   const w=workerFactory();worker=w;
   w.onmessage=event=>{
    const msg=event.data,p=pending.get(msg.id);if(!p)return;
    pending.delete(msg.id);msg.error?p.reject(new Error(msg.error)):p.resolve(msg.text);
   };
   w.onerror=()=>terminate();
  }
  const id=++next;
  return new Promise((resolve,reject)=>{
   pending.set(id,{resolve,reject});
   try{worker.postMessage({id,type,pcm},pcm?[pcm.buffer]:[]);}
   catch(e){pending.delete(id);reject(e);}
  });
 };
 const prepare=()=>{
  if(idle)clearTimer(idle);idle=null;
  if(!ready)ready=call('prepare').catch(e=>{ready=null;throw e;});
  return ready;
 };
 // Each instance is exclusively held by one field. The shared dictation
 // controller owns cancellation, identity checks, caret and text persistence.
 return class LocalRecognition{
  local=true;phase='idle';onstart=null;onend=null;onerror=null;onresult=null;onprepare=null;
  start(){
   if(this.phase!=='idle')throw Object.assign(new Error('Speech already running'),{name:'InvalidStateError'});
   this.phase='preparing';this.cancelled=false;if(!ready)this.onprepare?.();
   // Open the audio context within the gesture, but do not acquire a
   // microphone until the model is ready. Cancelling here never records.
   try{this.context=new Context();this.context.resume?.().catch(()=>{});}catch{return this.fail();}
   void this.begin();
  }
  async begin(){
   try{
    await prepare();if(this.cancelled)return;
    this.stream=await getStream();
    if(this.cancelled){this.releaseMic();return;}
    const recorder=this.recorder=new Recorder(this.stream),chunks=this.chunks=[];
    recorder.ondataavailable=e=>{if(!this.cancelled&&e.data?.size)chunks.push(e.data);};
    recorder.onerror=()=>this.fail();
    recorder.onstop=()=>void this.transcribe();
    recorder.start();this.phase='recording';this.onstart?.();
    this.limit=setTimer(()=>this.stop(),60000);
   }catch(e){if(!this.cancelled)this.fail(e);}
  }
  releaseMic(){this.stream?.getTracks().forEach(track=>track.stop());this.stream=null;}
  closeContext(){try{this.context?.close()?.catch(()=>{});}catch{}this.context=null;}
  stop(){
   if(this.phase!=='recording'){this.abort();return;}
   clearTimer(this.limit);this.phase='transcribing';this.onprocessing?.();
   try{this.recorder.stop();}catch{this.releaseMic();this.fail();return;}
   this.releaseMic();
  }
  async transcribe(){
   try{
    if(this.cancelled)return;
    const blob=new Blob(this.chunks,{type:this.recorder?.mimeType||this.chunks[0]?.type});
    this.chunks=[];this.recorder=null;
    const buffer=await this.context.decodeAudioData(await blob.arrayBuffer());this.closeContext();
    if(this.cancelled)return;
    const pcm=normaliseAudio(buffer);
    if(pcm.length>=2400&&pcm.some(v=>Math.abs(v)>.003)){
     const text=await call('transcribe',pcm);
     if(this.cancelled)return;
     if(typeof text==='string'&&text.trim())this.onresult?.({resultIndex:0,results:[Object.assign([{transcript:text}],{isFinal:true})]});
     else this.onerror?.({error:'no-speech'});
    }else this.onerror?.({error:'no-speech'});
    if(!this.cancelled){this.phase='finished';this.onend?.();keepAlive();}
   }catch(e){if(!this.cancelled)this.fail(e);}
  }
  fail(e){
   if(this.cancelled)return;
   this.abort(false);
   this.onerror?.({error:e?.name==='NotAllowedError'?'not-allowed':'local-speech',message:'Device transcription could not finish. Your text is kept.'});
  }
  abort(notify=true){
   if(this.cancelled)return;
   this.cancelled=true;clearTimer(this.limit);
   const old=this.phase;this.phase='finished';
   if(this.recorder){this.recorder.onstop=this.recorder.ondataavailable=this.recorder.onerror=null;try{if(this.recorder.state!=='inactive')this.recorder.stop();}catch{}}
   this.recorder=null;this.chunks=[];this.releaseMic();this.closeContext();
   if(['preparing','transcribing'].includes(old))terminate();else keepAlive();
   if(notify)this.onend?.();
  }
 };
}
export function normaliseAudio(buffer){
 const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
 const rate=buffer.sampleRate,count=Math.floor(buffer.length*16000/rate),out=new Float32Array(count);
 for(let i=0;i<count;i++){
  const pos=i*rate/16000,a=Math.floor(pos),b=Math.min(buffer.length-1,a+1),f=pos-a;
  let sample=0;for(const channel of channels)sample+=channel[a]*(1-f)+channel[b]*f;
  out[i]=sample/channels.length;
 }
 return out;
}

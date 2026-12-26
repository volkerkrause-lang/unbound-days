// Private phrase-by-phrase recognition. The microphone and model warm up in
// parallel. Public weights are cached; no audio leaves the device.
export const supportsLocalSpeech=()=>typeof Worker==='function'&&typeof DecompressionStream==='function'&&typeof (globalThis.AudioContext||globalThis.webkitAudioContext)==='function'&&!!globalThis.navigator?.mediaDevices?.getUserMedia;
const SAMPLE_RATE=16000,MIN_VOICE=2400,MAX_PHRASE=72000,PAUSE=5600,PRE_ROLL=4000;
const combine=(parts,length)=>{const output=new Float32Array(length);let i=0;for(const part of parts){output.set(part,i);i+=part.length;}return output;};
// A quiet boundary is preferable to cutting across a word. A bounded chunk
// still delivers text in long uninterrupted speech. Silence is never sent.
export function createPhraseBuffer(emit){
 let parts=[],size=0,voice=0,quiet=0,pre=new Float32Array(0);
 const flush=()=>{if(voice>=MIN_VOICE&&size)emit(combine(parts,size));parts=[];size=voice=quiet=0;};
 return {push(pcm){
   if(!pcm?.length)return;
   let energy=0;for(const v of pcm)energy+=v*v;
   const spoken=Math.sqrt(energy/pcm.length)>.007;
   if(!voice&&!spoken){
    const joined=combine([pre,pcm],pre.length+pcm.length);pre=joined.slice(-PRE_ROLL);return;
   }
   if(!size&&pre.length){parts.push(pre);size+=pre.length;pre=new Float32Array(0);}
   parts.push(pcm);size+=pcm.length;
   if(spoken){voice+=pcm.length;quiet=0;}else quiet+=pcm.length;
   if(size>=MAX_PHRASE||(voice>=MIN_VOICE&&quiet>=PAUSE))flush();
  },flush,reset(){parts=[];size=voice=quiet=0;pre=new Float32Array(0);}};
}
export function normaliseAudio(buffer){
 const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
 const rate=buffer.sampleRate,count=Math.floor(buffer.length*SAMPLE_RATE/rate),out=new Float32Array(count);
 for(let i=0;i<count;i++){
  const pos=i*rate/SAMPLE_RATE,a=Math.floor(pos),b=Math.min(buffer.length-1,a+1),f=pos-a;
  let sample=0;for(const channel of channels)sample+=channel[a]*(1-f)+channel[b]*f;
  out[i]=sample/channels.length;
 }
 return out;
}
function monoPCM(samples,rate){return rate===SAMPLE_RATE?new Float32Array(samples):normaliseAudio({numberOfChannels:1,sampleRate:rate,length:samples.length,getChannelData:()=>samples});}
// A microphone permission grant can interrupt an AudioContext on a mobile
// browser. Wait for real PCM frames, not just a connected audio graph; if the
// AudioWorklet does not run, switch to the existing ScriptProcessor path.
export async function capturePCM(context,stream,onPCM,{WorkletNode=globalThis.AudioWorkletNode,setTimer=setTimeout,clearTimer=clearTimeout,firstFrameMs=850}={}){
 const source=context.createMediaStreamSource(stream),silent=context.createGain();silent.gain.value=0;
 let node=null,worklet=false,closed=false,firstFrame=null,zeroFrames=0,heardSignal=false,switched=false,connected=false;
 const restart=()=>{try{const resumed=context.resume?.();resumed?.catch?.(()=>{});}catch{}};
 function detach(){if(!node)return;try{source.disconnect(node);}catch{}try{node.disconnect();}catch{}if(worklet)node.port.onmessage=null;else node.onaudioprocess=null;node=null;}
 function connect(){source.connect(node);node.connect(silent);if(!connected){silent.connect(context.destination);connected=true;}restart();}
 function receive(pcm){
  if(closed||!pcm?.length)return;
  const signal=pcm.some(v=>Math.abs(v)>1e-7);heardSignal||=signal;
  if(firstFrame){const ready=firstFrame;firstFrame=null;ready();}
  onPCM(pcm);
  // Some devices deliver endless zero-valued worklet frames. A single
  // fallback doesn't discard any audible signal or retain raw audio.
  if(worklet&&!heardSignal&&!switched&&!signal){zeroFrames+=pcm.length;if(zeroFrames>=SAMPLE_RATE*1.5){switched=true;try{attachScript();}catch{/* Keep microphone health state; stop reports it. */}}}
 }
 function attachScript(){const alternate=context.createScriptProcessor(2048,1,1);detach();worklet=false;node=alternate;node.onaudioprocess=e=>receive(normaliseAudio(e.inputBuffer));connect();}
 async function waitFrame(ms){
  return new Promise(resolve=>{const timer=setTimer(()=>{if(firstFrame===got)firstFrame=null;resolve(false);},ms);function got(){clearTimer(timer);resolve(true);}firstFrame=got;});
 }
 try{
  restart();
  if(context.audioWorklet&&typeof WorkletNode==='function'){
   try{
    const url=new URL('./speech/capture-worklet.js',import.meta.url);url.search=new URL(import.meta.url).search;
    await context.audioWorklet.addModule(url);
    node=new WorkletNode(context,'ringbound-speech-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
    worklet=true;node.port.onmessage=e=>{if(e.data?.pcm)receive(monoPCM(e.data.pcm,context.sampleRate));};
    const ready=waitFrame(firstFrameMs);connect();if(!await ready){switched=true;const fallbackReady=waitFrame(firstFrameMs*2);attachScript();if(!await fallbackReady)throw Object.assign(Error('No microphone audio frames'),{name:'MicrophoneCaptureError'});}
   }catch(error){if(error?.name==='MicrophoneCaptureError')throw error;switched=true;const ready=waitFrame(firstFrameMs*2);attachScript();if(!await ready)throw Object.assign(Error('No microphone audio frames'),{name:'MicrophoneCaptureError'});}
  }else{switched=true;const ready=waitFrame(firstFrameMs*2);attachScript();if(!await ready)throw Object.assign(Error('No microphone audio frames'),{name:'MicrophoneCaptureError'});}
 }catch(error){closed=true;detach();try{silent.disconnect();}catch{}throw error;}
 return {stop(){
  if(closed)return Promise.resolve();
  if(!worklet){closed=true;detach();try{silent.disconnect();}catch{}return Promise.resolve();}
  // Stop after the final worklet packet, including short utterances.
  return new Promise(resolve=>{
   let timer,finished=false;const finish=()=>{if(finished)return;finished=true;closed=true;clearTimer(timer);detach();try{silent.disconnect();}catch{}resolve();};
   node.port.onmessage=e=>{if(e.data?.pcm)onPCM(monoPCM(e.data.pcm,context.sampleRate));if(e.data?.flushed)finish();};
   timer=setTimer(finish,300);try{node.port.postMessage('flush');}catch{finish();}
  });
 }};
}
export function createLocalSpeechEngine({
 workerFactory=()=>{const url=new URL('./speech/runtime-worker.mjs',import.meta.url);url.search=new URL(import.meta.url).search;return new Worker(url,{type:'module'});},
 getStream=()=>navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false}),
 Context=globalThis.AudioContext||globalThis.webkitAudioContext,
 capture=capturePCM,setTimer=setTimeout,clearTimer=clearTimeout,
}={}){
 let worker=null,ready=null,next=0,pending=new Map(),idle=null,users=0,serial=Promise.resolve();
 const terminate=()=>{clearTimer(idle);idle=null;worker?.terminate();worker=null;ready=null;
  for(const {reject} of pending.values())reject(new Error('Speech worker stopped'));pending.clear();};
 const keepAlive=()=>{clearTimer(idle);idle=null;if(!users)idle=setTimer(terminate,10*60*1000);};
 const call=(type,pcm)=>{
  if(!worker){
   const w=workerFactory();worker=w;
   w.onmessage=event=>{if(worker!==w)return;const msg=event.data,p=pending.get(msg.id);if(!p)return;pending.delete(msg.id);msg.error?p.reject(new Error(msg.error)):p.resolve(msg.text);};
   w.onerror=()=>{if(worker===w)terminate();};
  }
  const id=++next;return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});try{worker.postMessage({id,type,pcm},pcm?[pcm.buffer]:[]);}catch(e){pending.delete(id);reject(e);}});
 };
 const prepare=()=>{clearTimer(idle);idle=null;if(!ready)ready=Promise.resolve().then(()=>call('prepare')).catch(e=>{ready=null;throw e;});return ready;};
 const transcribe=(pcm,active)=>{const run=serial.then(async()=>{if(!active())return '';await prepare();if(!active())return '';return call('transcribe',pcm);});serial=run.catch(()=>{});return run;};
 return class LocalRecognition{
  static warm(){return prepare().finally(keepAlive);}
  static releaseIdle(){if(!users)terminate();}
  local=true;streaming=true;phase='idle';epoch=0;results=[];jobs=Promise.resolve();queued=0;lastDrain=Promise.resolve();
  onstart=null;onend=null;onerror=null;onresult=null;onprepare=null;onprocessing=null;
  start(){
   if(this.phase!=='idle')throw Object.assign(new Error('Speech already running'),{name:'InvalidStateError'});
   this.cancelled=false;users++;this.owned=true;this.phase='starting';
   try{localStorage.setItem('ringbound-private-speech-used','1');}catch{}
   // Prepare weights without blocking microphone permission or capture.
   if(!ready)this.onprepare?.();void prepare().catch(e=>this.fail(e));
   this.begin();
  }
  resume(){
   if(this.cancelled||this.phase!=='finishing')return false;
   this.phase='starting';this.begin();return true;
  }
  begin(){
   const epoch=++this.epoch;
   // Preserve the gesture for microphone permission and AudioContext.resume,
   // including a rapid Stop -> Dictate while the previous tail is decoding.
   let context,streamPromise;
   try{context=new Context();this.context=context;const resumed=context.resume?.();resumed?.catch?.(()=>{});streamPromise=Promise.resolve(getStream());}
   catch(e){this.fail(e);return;}
   void (async()=>{
    let stream,cap;
    try{
     stream=await streamPromise;
     if(this.cancelled||this.epoch!==epoch){stream.getTracks().forEach(t=>t.stop());return;}
     this.stream=stream;for(const track of stream.getTracks())track.addEventListener?.('ended',()=>{if(!this.cancelled&&this.epoch===epoch&&this.phase==='recording')this.stop();},{once:true});await this.lastDrain;
     if(this.cancelled||this.epoch!==epoch){stream.getTracks().forEach(t=>t.stop());return;}
     const buffer=createPhraseBuffer(pcm=>this.enqueue(pcm));this.buffer=buffer;
     cap=await capture(context,stream,pcm=>{if(!this.cancelled&&this.buffer===buffer)buffer.push(pcm);});
     if(this.cancelled||this.epoch!==epoch){await cap.stop();return;}
     this.capture=cap;this.phase='recording';this.onstart?.();
     // Bounded memory and microphone lifetime, not a hidden one-minute cap.
     this.limit=setTimer(()=>this.stop(),15*60*1000);
    }catch(e){if(!this.cancelled&&this.epoch===epoch)this.fail(e);}
   })();
  }
  enqueue(pcm){
   if(this.cancelled)return;
   this.queued+=pcm.length;
   const duration=pcm.length;
   const run=this.jobs.then(async()=>{
    if(this.cancelled)return;
    let text;try{text=await transcribe(pcm,()=>!this.cancelled);}finally{this.queued-=duration;}
    if(this.cancelled||typeof text!=='string'||!text.trim())return;
    this.results.push(Object.assign([{transcript:text.trim()}],{isFinal:true}));
    this.onresult?.({resultIndex:this.results.length-1,results:this.results.slice()});
   });
   this.jobs=run.catch(e=>this.fail(e));
   // If a very slow/freezing device cannot keep up, finish the captured
   // phrases honestly, rather than accumulating unbounded raw audio.
   if(this.queued>90*SAMPLE_RATE&&this.phase==='recording'){this.onbacklog?.();this.stop();}
  }
  releaseMic(){this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;}
  teardown(){
   const context=this.context,cap=this.capture,buffer=cap?this.buffer:null,prior=this.lastDrain;
   this.context=this.capture=null;clearTimer(this.limit);this.releaseMic();
   const drained=(async()=>{try{await prior;await cap?.stop();if(!this.cancelled)buffer?.flush();}finally{if(this.buffer===buffer)this.buffer=null;try{await context?.close();}catch{}}})();
   this.lastDrain=drained.catch(()=>{});return this.lastDrain;
  }
  stop(){
   if(!['starting','recording'].includes(this.phase))return;
   const epoch=++this.epoch;if(!this.capture){this.buffer?.reset();this.buffer=null;}this.phase='finishing';this.onprocessing?.();
   // Stops capture immediately. Only the already-captured tail is decoded.
   const drain=this.teardown();
   void (async()=>{await drain;await this.jobs;if(!this.cancelled&&this.epoch===epoch&&this.phase==='finishing'){
    if(!this.results.length)this.onerror?.({error:'no-speech'});
    this.phase='finished';this.releaseOwner();this.onend?.();
   }})();
  }
  releaseOwner(){if(this.owned){this.owned=false;users--;keepAlive();}}
  fail(e){if(this.cancelled||this.phase==='finished')return;this.abort(false);this.onerror?.({error:e?.name==='NotAllowedError'?'not-allowed':'local-speech',message:'Device transcription could not finish. Your visible text is kept.'});}
  abort(notify=true){
   if(this.cancelled||this.phase==='finished')return;this.cancelled=true;this.epoch++;this.phase='finished';
   this.buffer?.reset();void this.teardown();this.releaseOwner();if(notify)this.onend?.();
  }
 };
}

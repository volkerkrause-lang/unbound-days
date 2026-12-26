import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalSpeechEngine,normaliseAudio,createPhraseBuffer} from '../local-speech.js';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const voice=(n=4000)=>new Float32Array(n).fill(.1),silence=(n=6000)=>new Float32Array(n);
function fixture(){
 let streams=[],workers=[],captures=[];
 class Worker{
  constructor(){workers.push(this);this.messages=[];}
  postMessage(msg){this.messages.push(msg);}
  terminate(){this.terminated=true;}
  reply(msg){this.onmessage({data:msg});}
 }
 class Context{resume(){return Promise.resolve();}close(){return Promise.resolve();}}
 const getStream=async()=>{const track={stopped:false,stop(){this.stopped=true;}},stream={track,getTracks:()=>[track]};streams.push(stream);return stream;};
 const capture=async(_context,_stream,push)=>{const c={push,stopped:false,stop(){this.stopped=true;return Promise.resolve();}};captures.push(c);return c;};
 const Recognition=createLocalSpeechEngine({workerFactory:()=>new Worker(),getStream,capture,Context,setTimer:()=>1,clearTimer:()=>{}});
 return {Recognition,streams,workers,captures,async say(){captures.at(-1).push(voice());captures.at(-1).push(silence());await tick();}};
}
test('microphone opens before model ready; first phrase is delivered while recording, then stop drains remaining audio',async()=>{
 const f=fixture(),a=new f.Recognition(),results=[];
 a.onresult=e=>results.push(e.results.map(r=>r[0].transcript).join(' '));a.start();
 assert.equal(f.streams.length,1,'microphone starts synchronously');await tick();
 assert.equal(a.phase,'recording','recognition can capture while model is downloading');
 const w=f.workers[0],prep=w.messages[0];await f.say();assert.equal(w.messages.length,1,'phrase queued in RAM pending model');
 w.reply({id:prep.id});await tick();const first=w.messages.at(-1);assert.equal(first.type,'transcribe');assert.ok(first.pcm instanceof Float32Array);
 w.reply({id:first.id,text:'first phrase'});await tick();assert.deepEqual(results,['first phrase']);assert.equal(a.phase,'recording');
 f.captures.at(-1).push(voice());a.stop();assert.ok(f.streams[0].track.stopped);assert.equal(a.phase,'finishing');await tick();
 const tail=w.messages.at(-1);assert.notEqual(tail.id,first.id);w.reply({id:tail.id,text:'last phrase'});await tick();assert.equal(a.phase,'finished');assert.deepEqual(results,['first phrase','first phrase last phrase']);
 const b=new f.Recognition();b.start();await tick();assert.equal(f.workers.length,1);assert.equal(f.streams.length,2);b.abort();assert.ok(f.streams[1].track.stopped);
});
test('rapid stop, resume and stop preserves both phrases and acquires a new mic immediately',async()=>{
 const f=fixture(),a=new f.Recognition();let final='';
 a.onresult=e=>final=e.results.map(r=>r[0].transcript).join(' ');a.start();await tick();const w=f.workers[0];w.reply({id:w.messages[0].id});await tick();
 f.captures.at(-1).push(voice());a.stop();assert.ok(f.streams[0].track.stopped);assert.equal(a.resume(),true);assert.equal(f.streams.length,2);await tick();assert.equal(a.phase,'recording');
 const first=w.messages.at(-1);w.reply({id:first.id,text:'one'});await tick();assert.equal(final,'one');assert.equal(a.phase,'recording');
 f.captures.at(-1).push(voice());a.stop();await tick();w.reply({id:w.messages.at(-1).id,text:'two'});await tick();assert.equal(final,'one two');assert.equal(a.phase,'finished');
 assert.ok(f.streams.every(s=>s.track.stopped));
});
test('cancellation during preparation or transcription rejects stale results and releases every microphone',async()=>{
 const f=fixture(),a=new f.Recognition();let results=0;a.onresult=()=>results++;
 a.start();a.abort();await tick();assert.ok(f.streams[0].track.stopped);assert.equal(results,0);
 const w=f.workers[0];w.reply({id:w.messages[0].id});await tick();
 const b=new f.Recognition();b.start();await tick();await f.say();const old=w.messages.at(-1);b.onresult=()=>results++;b.abort();
 const c=new f.Recognition();c.start();await tick();await f.say();w.reply({id:old.id,text:'stale'});await tick();const next=w.messages.at(-1);assert.notEqual(next.id,old.id);c.onresult=()=>results++;w.reply({id:next.id,text:'current'});await tick();assert.equal(results,1);c.abort();assert.ok(f.streams.every(s=>s.track.stopped));
});
test('warm-up never requests a microphone; silence does not trigger inference; long speech is bounded',async()=>{
 const f=fixture(),warm=f.Recognition.warm();await tick();assert.equal(f.streams.length,0);f.workers[0].reply({id:f.workers[0].messages[0].id});await warm;
 const chunks=[],buffer=createPhraseBuffer(pcm=>chunks.push(pcm));buffer.push(silence(20000));buffer.flush();assert.equal(chunks.length,0);
 for(let i=0;i<20;i++)buffer.push(voice());assert.equal(chunks.length,1);assert.ok(chunks[0].length<=76000);buffer.flush();assert.equal(chunks.length,2);
});
test('audio capture is downsampled to mono 16 kHz',()=>{
 const samples=normaliseAudio({sampleRate:32000,length:8,numberOfChannels:2,getChannelData:i=>new Float32Array(8).fill(i===0?.25:.75)});
 assert.deepEqual([...samples],[.5,.5,.5,.5]);
});

test('public compressed model weights fit Cloudflare Pages and are not installed with core app',async()=>{
 const {readFile,stat,mkdtemp,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {assemblePrivateSpeechModel}=await import('../scripts/assemble-private-speech-model.mjs');
 const dir=await mkdtemp(join(tmpdir(),'speech-test-'));
 try{
 await assemblePrivateSpeechModel(new URL('../speech-model/',import.meta.url).pathname,dir);
 const {createHash}=await import('node:crypto');
 const {gunzipSync}=await import('node:zlib');
 for(const [file,hash] of [
  ['encoder_model_quantized.onnx.gz','8cc3c6f8563d1b3fbd2c5af9f64c2bed8b020bc593c402d1ef53b9f08fbf1b90'],
  ['decoder_model_merged_quantized.onnx.gz','dbb2e063b7fbc41d9803b9698f93ecb035c50cbb3fb87b56cb131e4a5eb99059']
 ]){
  const url=join(dir,'onnx',file);
  assert.ok((await stat(url)).size<=25*1024*1024);
  assert.equal(createHash('sha256').update(gunzipSync(await readFile(url))).digest('hex'),hash,'matches pinned public model');
 }
 const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
 const core=sw.split('/* CORE_ASSET_LIST_BEGIN */')[1].split('/* CORE_ASSET_LIST_END */')[0];
 assert.doesNotMatch(core,/speech\/|onnx|\.wasm/);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('real capture waits for PCM and falls back if mobile worklet never emits',async()=>{
 const {capturePCM}=await import('../local-speech.js');const received=[];let resumes=0,script=null;
 class SilentWorklet{constructor(){this.port={};}connect(){}disconnect(){}}
 const gain={gain:{value:1},connect(){},disconnect(){}};
 const source={connect(node){if(node===script)queueMicrotask(()=>node.onaudioprocess?.({inputBuffer:{numberOfChannels:1,sampleRate:16000,length:8,getChannelData:()=>new Float32Array(8).fill(.03)}}));},disconnect(){}};
 const context={sampleRate:16000,destination:{},audioWorklet:{addModule:async()=>{}},resume(){resumes++;return Promise.resolve();},createMediaStreamSource:()=>source,createGain:()=>gain,createScriptProcessor(){script={connect(){},disconnect(){}};return script;}};
 const capture=await capturePCM(context,{},pcm=>received.push(pcm),{WorkletNode:SilentWorklet,firstFrameMs:5});
 assert.equal(received.length,1);assert.ok(received[0][0]>.02);assert.ok(resumes>=2);assert.equal(typeof script.onaudioprocess,'function');await capture.stop();assert.equal(script.onaudioprocess,null);
});
test('no microphone frames fail explicitly rather than falsely signalling Listening',async()=>{
 const {capturePCM}=await import('../local-speech.js');
 const context={sampleRate:48000,destination:{},resume:async()=>{},createMediaStreamSource:()=>({connect(){},disconnect(){}}),createGain:()=>({gain:{},connect(){},disconnect(){}}),createScriptProcessor:()=>({connect(){},disconnect(){}})};
 await assert.rejects(capturePCM(context,{},()=>{}, {WorkletNode:null,firstFrameMs:5}),{name:'MicrophoneCaptureError'});
});

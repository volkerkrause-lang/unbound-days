import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalSpeechEngine,normaliseAudio} from '../local-speech.js';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const buffer={numberOfChannels:1,sampleRate:16000,length:4000,getChannelData:()=>new Float32Array(4000).fill(.1)};
function fixture(){
 let streams=[],workers=[],recorder;
 class Worker{
  constructor(){workers.push(this);this.messages=[];}
  postMessage(msg){this.messages.push(msg);}
  terminate(){this.terminated=true;}
  reply(msg){this.onmessage({data:msg});}
 }
 class Recorder{
  constructor(stream){recorder=this;this.stream=stream;this.state='inactive';this.mimeType='audio/wav';}
  start(){this.state='recording';}
  stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(['fake audio'])});this.onstop?.();}
 }
 class Context{
  resume(){return Promise.resolve();}
  close(){return Promise.resolve();}
  decodeAudioData(){return Promise.resolve(buffer);}
 }
 const getStream=async()=>{const track={stopped:false,stop(){this.stopped=true;}},stream={track,getTracks:()=>[track]};streams.push(stream);return stream;};
 const Recognition=createLocalSpeechEngine({workerFactory:()=>new Worker(),getStream,Recorder,Context,setTimer:()=>1,clearTimer:()=>{}});
 return {Recognition,streams,workers,get recorder(){return recorder;}};
}
test('prepares before taking mic, stops tracks immediately, transcribes only memory and reuses cached model on next field',async()=>{
 const f=fixture(),a=new f.Recognition(),b=new f.Recognition(),messages=[];
 a.onresult=e=>messages.push(e.results[0][0].transcript);a.start();
 assert.equal(f.streams.length,0);
 const w=f.workers[0],prep=w.messages[0];assert.equal(prep.type,'prepare');w.reply({id:prep.id});
 await tick();assert.equal(a.phase,'recording');assert.equal(f.streams.length,1);
 a.stop();assert.equal(f.streams[0].track.stopped,true);
 await tick();const request=w.messages.at(-1);assert.equal(request.type,'transcribe');assert.ok(request.pcm instanceof Float32Array);
 w.reply({id:request.id,text:'first priority'});await tick();assert.deepEqual(messages,['first priority']);
 b.onresult=e=>messages.push(e.results[0][0].transcript);b.start();await tick();assert.equal(f.workers.length,1);assert.equal(f.streams.length,2);
 b.stop();await tick();assert.ok(f.streams[1].track.stopped);w.reply({id:w.messages.at(-1).id,text:'second priority'});await tick();assert.deepEqual(messages,['first priority','second priority']);
});
test('cancellation during preparation, recording or transcription never returns stale text or leaves mic on',async()=>{
 const f=fixture(),a=new f.Recognition();let results=0;a.onresult=()=>results++;
 a.start();const w=f.workers[0],p=w.messages[0];a.abort();assert.ok(w.terminated);w.reply({id:p.id});await tick();assert.equal(f.streams.length,0);
 const b=new f.Recognition();b.onresult=()=>results++;b.start();const w2=f.workers[1];w2.reply({id:w2.messages[0].id});await tick();b.abort();assert.ok(f.streams[0].track.stopped);assert.equal(results,0);
 const c=new f.Recognition();c.onresult=()=>results++;c.start();await tick();c.stop();await tick();const latest=w2.messages.at(-1);assert.equal(latest.type,'transcribe');c.abort();assert.ok(w2.terminated);w2.reply({id:latest.id,text:'stale'});await tick();assert.equal(results,0);assert.ok(f.streams[1].track.stopped);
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

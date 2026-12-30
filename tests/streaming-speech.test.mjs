import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreamingSpeechEngine,acceptRefinedTranscript,refinePrivateSpeech} from '../streaming-speech.js';
import {extractVoskWorker,voskDownloadArgs} from '../scripts/assemble-streaming-speech.mjs';
import {readFile} from 'node:fs/promises';
const tick=()=>new Promise(r=>setImmediate(r));
function fixture({refine}={}){
 const workers=[],streams=[],captures=[];
 class Worker{constructor(){this.messages=[];workers.push(this);}postMessage(m){this.messages.push(m);}terminate(){this.dead=true;}reply(data){this.onmessage({data});}}
 class Context{resume(){return Promise.resolve();}close(){return Promise.resolve();}}
 const getStream=async()=>{const track={stopped:false,stop(){this.stopped=true;}},s={track,getTracks:()=>[track]};streams.push(s);return s;};
 const capture=async(ctx,stream,push)=>{const c={push,stop:async()=>{c.stopped=true;}};captures.push(c);return c;};
 const R=createStreamingSpeechEngine({workerFactory:()=>new Worker(),getStream,Context,capture,refine,setTimer:()=>1,clearTimer:()=>{}});
 return {R,workers,streams,captures,speak(){captures.at(-1).push(new Float32Array(3200).fill(.1));}};
}
test('streaming engine opens microphone without waiting for public model and emits live interim words',async()=>{
 const f=fixture(),r=new f.R(),heard=[];r.onresult=e=>heard.push(e.results.map(i=>i[0].transcript).join(' '));
 r.start();assert.equal(f.streams.length,1);await tick();assert.equal(r.phase,'recording');
 f.speak();const worker=f.workers[0];assert.equal(worker.messages.some(m=>m.action==='audioChunk'),false);
 worker.reply({event:'load',result:true});await tick();const frame=worker.messages.at(-1);assert.equal(frame.action,'audioChunk');
 worker.reply({event:'partialresult',recognizerId:frame.recognizerId,result:{partial:'a live'}});assert.deepEqual(heard,['a live']);
 f.speak();worker.reply({event:'partialresult',recognizerId:frame.recognizerId,result:{partial:'a live sentence'}});assert.equal(heard.at(-1),'a live sentence');
 r.stop();await tick();assert.ok(f.streams[0].track.stopped);assert.equal(worker.messages.at(-1).action,'remove');
 worker.reply({event:'result',recognizerId:frame.recognizerId,terminal:true,result:{text:'a live sentence'}});assert.equal(r.phase,'finished');assert.equal(heard.at(-1),'a live sentence');
});
test('stop then resume immediately while final result pending preserves both recognisers in order',async()=>{
 const f=fixture(),r=new f.R();let written;r.onresult=e=>written=e.results.map(x=>x[0].transcript).join(' ');
 r.start();await tick();const w=f.workers[0];w.reply({event:'load',result:true});await tick();
 f.speak();const first=w.messages.at(-1).recognizerId;w.reply({event:'partialresult',recognizerId:first,result:{partial:'first'}});
 r.stop();r.resume();assert.equal(f.streams.length,2);assert.ok(f.streams[0].track.stopped);await tick();f.speak();const second=w.messages.at(-1).recognizerId;assert.notEqual(first,second);
 w.reply({event:'partialresult',recognizerId:second,result:{partial:'second'}});w.reply({event:'result',recognizerId:first,terminal:true,result:{text:'first final'}});assert.equal(written,'first final second');
 r.stop();await tick();w.reply({event:'result',recognizerId:second,terminal:true,result:{text:'second final'}});assert.equal(r.phase,'finished');assert.equal(written,'first final second final');assert.ok(f.streams.every(s=>s.track.stopped));
});
test('changing fields aborts microphone, ignores stale partials, reuses loaded public model',async()=>{
 const f=fixture(),a=new f.R(),b=new f.R();let wrong=0,right=0;a.onresult=()=>wrong++;b.onresult=()=>right++;
 a.start();await tick();const w=f.workers[0];w.reply({event:'load',result:true});await tick();f.speak();const old=w.messages.at(-1).recognizerId;a.abort();
 b.start();await tick();f.speak();const current=w.messages.at(-1).recognizerId;w.reply({event:'partialresult',recognizerId:old,result:{partial:'wrong'}});w.reply({event:'partialresult',recognizerId:current,result:{partial:'right'}});assert.equal(wrong,0);assert.equal(right,1);assert.equal(f.workers.length,1);b.abort();assert.ok(f.streams.every(s=>s.track.stopped));
});
test('Vosk pinned worker is patched for strict CSP and final acknowledgements',async()=>{
 const bundle=await readFile(new URL('../node_modules/vosk-browser/dist/vosk.js',import.meta.url),'utf8');const worker=extractVoskWorker(bundle);
 assert.doesNotMatch(worker,/new Function\(|new_\(Function/);assert.match(worker,/terminal: true/);
});
test('quiet PCM is amplified conservatively without changing silence or clipping',async()=>{
 const {conditionSpeechFrame}=await import('../streaming-speech.js');
 assert.ok(conditionSpeechFrame(new Float32Array(3200)).every(v=>v===0));
 const quiet=new Float32Array(3200).fill(.002),boosted=conditionSpeechFrame(quiet);
 assert.ok(boosted[0]>quiet[0]*32768*4);
 const loud=conditionSpeechFrame(Float32Array.from([.9,-.9,2,-2,NaN]));
 assert.ok(loud.every(v=>Number.isFinite(v)&&v>=-32768&&v<=32768));
});
test('no captured PCM produces an audio-capture error instead of no clear speech',async()=>{
 const f=fixture(),r=new f.R(),errors=[];r.onerror=e=>errors.push(e.error);r.start();await tick();const w=f.workers[0];w.reply({event:'load',result:true});await tick();
 r.stop();await tick();const id=w.messages.at(-1).recognizerId;w.reply({event:'result',recognizerId:id,terminal:true,result:{text:''}});assert.deepEqual(errors,['audio-capture']);
});

test('pinned speech model download tolerates slow hosted builds with bounded retries',()=>{
 const args=voskDownloadArgs('/tmp/synthetic-model.zip');
 assert.equal(args[args.indexOf('--max-time')+1],'300');
 assert.equal(args[args.indexOf('--connect-timeout')+1],'20');
 assert.equal(args[args.indexOf('--retry')+1],'2');
 assert.equal(args[args.indexOf('--retry-max-time')+1],'660');
 assert.ok(args.includes('--fail'));assert.ok(args.includes('--location'));
 assert.ok(args.includes('https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip'));
 assert.deepEqual(args.slice(-2),['-o','/tmp/synthetic-model.zip']);
});

test('long private pass accepts closely matching speech, rejects unrelated or truncated text',()=>{
 const draft='we visited london and we had a wonderful lunch before coming home';
 assert.equal(acceptRefinedTranscript(draft,'We visited London, and we had a wonderful lunch before coming home.'),true);
 assert.equal(acceptRefinedTranscript(draft,'We visited London.'),false);
 assert.equal(acceptRefinedTranscript(draft,'Please subscribe to my video channel for more interesting content tomorrow.'),false);
 assert.equal(acceptRefinedTranscript('','Unspoken words'),false);
});
test('long speech stays live then improves after stop using temporary PCM, short speech skips second pass',async()=>{
 let refineCalls=0;const f=fixture({refine:async pcm=>{refineCalls++;assert.equal(pcm.length,16000*13);return 'We had a wonderful day.';}}),r=new f.R(),events=[];
 r.enhanceLong=true;r.onresult=e=>events.push({text:e.results.map(x=>x[0].transcript).join(' '),refined:e.refined});r.start();await tick();const w=f.workers[0];w.reply({event:'load',result:true});await tick();
 const push=f.captures.at(-1).push;for(let i=0;i<65;i++)push(new Float32Array(3200).fill(.1));const id=w.messages.at(-1).recognizerId;
 for(let i=0;i<65;i++)w.reply({event:'partialresult',recognizerId:id,result:{partial:'we had a wonderful day'}});
 assert.equal(events.at(-1).text,'we had a wonderful day');assert.equal(refineCalls,0);
 r.stop();await tick();w.reply({event:'result',recognizerId:id,terminal:true,result:{text:'we had a wonderful day'}});await tick();
 assert.equal(refineCalls,1);assert.equal(events.at(-1).text,'We had a wonderful day.');assert.equal(events.at(-1).refined,true);assert.equal(r.phase,'finished');assert.equal(r.refineSamples,0);assert.ok(r.sequence.every(x=>x.refineParts.length===0));
 assert.ok(w.dead,'streaming model released before the second pass');const short=new f.R();short.enhanceLong=true;short.start();await tick();const nextWorker=f.workers.at(-1);nextWorker.reply({event:'load',result:true});await tick();f.speak();const shortId=nextWorker.messages.at(-1).recognizerId;nextWorker.reply({event:'partialresult',recognizerId:shortId,result:{partial:'short note'}});short.stop();await tick();nextWorker.reply({event:'result',recognizerId:shortId,terminal:true,result:{text:'short note'}});assert.equal(short.phase,'finished');assert.equal(refineCalls,1);
});
test('resuming or aborting invalidates delayed accuracy results and discards capture',async()=>{
 let resolve,signal;const f=fixture({refine:(_pcm,opts)=>{signal=opts.signal;return new Promise(r=>resolve=r);}}),r=new f.R(),events=[];
 r.enhanceLong=true;r.onresult=e=>events.push(e);r.start();await tick();const w=f.workers[0];w.reply({event:'load',result:true});await tick();
 for(let i=0;i<65;i++)f.captures.at(-1).push(new Float32Array(3200).fill(.1));const id=w.messages.at(-1).recognizerId;
 for(let i=0;i<65;i++)w.reply({event:'partialresult',recognizerId:id,result:{partial:'we had a good day'}});
 r.stop();await tick();w.reply({event:'result',recognizerId:id,terminal:true,result:{text:'we had a good day'}});await tick();assert.ok(signal);assert.equal(r.phase,'finishing');
 assert.ok(r.resume());assert.equal(signal.aborted,true);resolve('We had a good day.');await tick();assert.ok(!events.some(e=>e.refined));r.abort();assert.equal(r.refineSamples,0);assert.equal(r.phase,'finished');
});
test('second-pass worker receives only temporary PCM and always terminates on abort',async()=>{
 let w;class W{constructor(){w=this;}postMessage(m,transfer){this.message=m;this.transfer=transfer;}terminate(){this.dead=true;}}
 const ac=new AbortController();const result=refinePrivateSpeech(new Float32Array(16000),{signal:ac.signal,workerFactory:()=>new W()});assert.equal(w.message.type,'transcribe');assert.equal(w.transfer.length,1);ac.abort();await assert.rejects(result,/Cancelled/);assert.equal(w.dead,true);
});

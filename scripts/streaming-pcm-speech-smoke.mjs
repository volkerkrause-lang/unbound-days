// Real on-device Vosk decoding with simulated PCM capture. No microphone or cloud.
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const wav=process.env.RB_MIC_TEST_WAV;if(!wav)throw Error('Provide an original synthetic speech WAV');
const input=(await readFile(wav)).toString('base64'),version=JSON.parse(await readFile('package.json','utf8')).version;
const policy=(await readFile('_headers','utf8')).match(/Content-Security-Policy: (.*)/)[1];
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}}),page=await context.newPage(),external=[];
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===new URL(base).origin)return r.continue();external.push(u.hostname);return r.abort();});
 await page.route(base+'pcm-test',r=>r.fulfill({status:200,contentType:'text/html',headers:{'Content-Security-Policy':policy},body:'<!doctype html><title>Vosk synthetic PCM</title>'}));
 await page.goto(base+'pcm-test');
 const results=await page.evaluate(async({input,version})=>{
  const audio=new OfflineAudioContext(1,16000,16000);
  const decoded=await audio.decodeAudioData(Uint8Array.from(atob(input),c=>c.charCodeAt(0)).buffer);
  const context=new OfflineAudioContext(1,Math.ceil(decoded.duration*16000),16000),src=context.createBufferSource();src.buffer=decoded;src.connect(context.destination);src.start();
  const pcm=(await context.startRendering()).getChannelData(0);
  const {createStreamingSpeechEngine}=await import('./streaming-speech.js?v='+version);
  let send;
  const R=createStreamingSpeechEngine({getStream:async()=>({getTracks:()=>[]}),Context:class{async resume(){}async close(){}},capture:async(_ctx,_stream,callback)=>{send=callback;return {stop:async()=>{}};}});
  const one=()=>new Promise((resolve,reject)=>{
    const recog=new R();let text='',resultCount=0;const timer=setTimeout(()=>{recog.abort();reject(Error('Local Vosk timeout'));},90000);
    recog.onstart=()=>{for(let i=0;i<pcm.length;i+=1600)send(pcm.slice(i,i+1600));recog.stop();};
    recog.onresult=e=>{resultCount++;text=e.results.map(r=>r[0].transcript).join(' ');};
    recog.onerror=e=>{clearTimeout(timer);reject(Error(e.error));};
    recog.onend=()=>{clearTimeout(timer);resolve({text,resultCount});};recog.start();
  });
  try{return [await one(),await one()];}finally{R.releaseIdle();}
 },{input,version});
 for(const result of results){console.log(result);assert.match(result.text,/calendar|day view/i);assert.ok(result.resultCount>0);}
 assert.deepEqual(external,[]);console.log('Two sequential local Vosk sessions passed; no external requests.');
}finally{await browser.close();}

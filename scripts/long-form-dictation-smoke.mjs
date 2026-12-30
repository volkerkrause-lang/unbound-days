// Opt-in real browser benchmark: exact recorded 58-second synthetic speech,
// actual private Vosk + Whisper workers, fake microphone capture only.
// No user recording, personal account, remote ASR or payment.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {MEAL_GUIDE_TRANSCRIPT,OPEN_DAY_GUIDE_TRANSCRIPT} from '../feature-help.js';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',day='2026-12-30',key='unbound-days-v1';
const longer=process.env.RB_LONGFORM_TWO_MINUTES==='1',offline=process.env.RB_LONGFORM_OFFLINE==='1';
const transcript=longer?OPEN_DAY_GUIDE_TRANSCRIPT:MEAL_GUIDE_TRANSCRIPT;
const audioName=longer?'open-the-day-guide.mp3':'meal-planner-guide.mp3';
const mp3=(await readFile(new URL('../assets/narration/'+audioName,import.meta.url))).toString('base64');
const norm=s=>s.toLowerCase().replace(/[’']/g,'').match(/[a-z0-9]+/g)||[];
function errorRate(expected,actual){const a=norm(expected),b=norm(actual);let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(prev[j]+1,next[j-1]+1,prev[j-1]+Number(a[i-1]!==b[j-1]));prev=next;}return prev[b.length]/a.length;}
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height,diary] of [[390,844,false],[834,1194,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,timezoneId:'Europe/London',serviceWorkers:offline?'allow':'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date(day+'T12:00:00Z'));
  await page.addInitScript(({key,day})=>{
   localStorage.setItem(key+'-backup-onboarding','deferred');
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{['day:'+day+':notes']:'Original note.'},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[]}}));
   window.micTracks=[];window.browserSpeechStarts=0;
   window.SpeechRecognition=class{start(){window.browserSpeechStarts++;throw Error('Browser recogniser must not start for private prose');}};
   Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{const track={stopped:false,stop(){this.stopped=true;}};window.micTracks.push(track);return {getTracks:()=>[track]};}});
   class Context{
    constructor(){this.sampleRate=16000;this.destination={};}
    resume(){return Promise.resolve();}close(){return Promise.resolve();}
    createMediaStreamSource(){return{connect(node){queueMicrotask(()=>node.onaudioprocess?.({inputBuffer:{numberOfChannels:1,sampleRate:16000,length:128,getChannelData:()=>new Float32Array(128)}}));},disconnect(){}};}
    createGain(){return {gain:{value:1},connect(){},disconnect(){}};}
    createScriptProcessor(){const node={connect(){},disconnect(){}};window.micCapture=node;return node;}
   }
   window.AudioContext=Context;window.webkitAudioContext=Context;
  },{key,day});
  await page.goto(base);
  if(offline){
   await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   await page.evaluate(async()=>{
    const version=document.querySelector('script[src*="app.js"]')?.src?.split('v=')[1]||'0.4.488';
    const {createStreamingSpeechEngine}=await import('./streaming-speech.js?v='+version);const R=createStreamingSpeechEngine();await R.warm();R.releaseIdle();
    const w=new Worker('./speech/runtime-worker.mjs?v='+version,{type:'module'});
    try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Whisper warmup timed out')),45000);w.onmessage=e=>{clearTimeout(timer);e.data.error?reject(Error(e.data.error)):resolve();};w.onerror=e=>{clearTimeout(timer);reject(Error(e.message));};w.postMessage({id:1,type:'prepare'});});}finally{w.terminate();}
   });
   await page.context().setOffline(true);
  }
  await page.locator('[data-action=open]').first().click();await page.locator('.bookmark-today').click();
  let field=page.locator('textarea[data-entry="day:'+day+':notes"]');
  if(diary){await page.locator('.day-ink-section [data-action=copy-day-to-diary]').click();const book=page.locator('.rb-personal-diary');await book.getByRole('button',{name:'Copy selected sections'}).click();field=book.locator('textarea[name=text]');}
  const prefix='Existing words. ';await field.fill(prefix);await field.focus();await field.evaluate(el=>el.setSelectionRange(el.value.length,el.value.length));
  const toolbar=page.locator('.shared-write-tools:visible').first(),mic=toolbar.locator('[data-action=dictate]');
  await mic.click();await page.waitForFunction(()=>window.micCapture&&window.micTracks.some(t=>!t.stopped));
  // Decode the local, known nonprivate audio and push actual PCM through
  // the application's capture graph in order.
  await page.evaluate(async ({input,quiet})=>{
   const a=new OfflineAudioContext(1,16000,16000);const decoded=await a.decodeAudioData(Uint8Array.from(atob(input),c=>c.charCodeAt(0)).buffer);
   const c=new OfflineAudioContext(1,Math.ceil(decoded.duration*16000),16000),src=c.createBufferSource();src.buffer=decoded;src.connect(c.destination);src.start();const pcm=(await c.startRendering()).getChannelData(0);if(quiet)for(let i=0;i<pcm.length;i++)pcm[i]*=.045;
   for(let i=0;i<pcm.length;i+=3200){const chunk=pcm.slice(i,i+3200);window.micCapture.onaudioprocess?.({inputBuffer:{numberOfChannels:1,sampleRate:16000,length:chunk.length,getChannelData:()=>chunk}});if(i%80000===0&&pcm.length>16000*80)await new Promise(r=>setTimeout(r,500));}
  },{input:mp3,quiet:process.env.RB_LONGFORM_QUIET==='1'});
  await page.waitForFunction(({el,word})=>el.value.toLowerCase().includes(word),{el:await field.elementHandle(),word:longer?'calendar':'meal planner'});
  const started=Date.now();await mic.click();
  const undo=toolbar.getByRole('button',{name:'Undo improved transcription',exact:true});await undo.waitFor({timeout:65000});
  const refined=(await field.inputValue()).slice(prefix.length);assert.ok((await field.inputValue()).startsWith(prefix));
  assert.match(refined,/Ringbound/i);assert.match(refined,longer?/intention for the day/i:/or add another/i);assert.ok((refined.match(/[.,!?]/g)||[]).length>=15);
  assert.equal(await page.evaluate(()=>window.browserSpeechStarts),0);assert.ok(await page.evaluate(()=>window.micTracks.every(t=>t.stopped)));
  await undo.click();const raw=(await field.inputValue()).slice(prefix.length);
  const draftRate=errorRate(transcript.join(' '),raw),refinedRate=errorRate(transcript.join(' '),refined);
  assert.ok(refinedRate<draftRate,JSON.stringify({refinedRate,draftRate}));assert.equal(await toolbar.getByRole('button',{name:'Undo dictation',exact:true}).count(),1);
  await toolbar.getByRole('button',{name:'Undo dictation',exact:true}).click();assert.equal(await field.inputValue(),prefix);
  assert.deepEqual(errors,[]);console.log(width,height,diary?'diary':'notes','Vosk draft WER',draftRate.toFixed(3),'enhanced WER',refinedRate.toFixed(3),'finish ms',Date.now()-started,'both Undo actions verified');
  await page.close();
 }
}finally{await browser.close();}

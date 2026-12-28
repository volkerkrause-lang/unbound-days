// Manual opt-in diagnostic: tests the bundled public English model locally.
// No microphone, account access or real user recording. Use synthetic speech.
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4217/';
const policy=(await readFile('_headers','utf8')).match(/Content-Security-Policy: (.*)/)[1];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process']});
try{
 const page=await browser.newPage({serviceWorkers:'block'}),external=[];
 await page.context().route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===new URL(base).origin)return r.continue();external.push(u.hostname);return r.abort();});
 page.on('console',msg=>console.log('browser:',msg.text().slice(0,300)));
 page.on('request',r=>{if(r.url().includes('huggingface.co'))console.log('model:',new URL(r.url()).pathname);});
 page.on('requestfailed',r=>console.log('failed:',r.url(),r.failure()?.errorText));
 await page.route(base+'speech-test',route=>route.fulfill({status:200,contentType:'text/html',headers:{'Content-Security-Policy':policy},body:'<!doctype html><title>Speech test</title>'}));
 await page.route(base+'speech/runtime-worker.mjs',async route=>route.fulfill({body:await readFile('_site/speech/runtime-worker.mjs'),status:200,headers:{'Content-Security-Policy':policy,'Content-Type':'text/javascript'}}));
 await page.goto(base+'speech-test');console.log('Diagnostic page ready');
 const input=process.env.RB_SPEECH_TEST_SAMPLE?(await readFile(process.env.RB_SPEECH_TEST_SAMPLE)).toString('base64'):null;
 const result=await page.evaluate(async({base,input})=>{
   const worker=new Worker(base+'speech/runtime-worker.mjs',{type:'module'});
   const call=(type,pcm)=>new Promise((resolve,reject)=>{worker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data.text);worker.onerror=e=>reject(Error(e.message));worker.postMessage({id:1,type,pcm},pcm?[pcm.buffer]:[]);});
   try{
    await call('prepare');
    if(!input)return 'model ready';
    const audio=new OfflineAudioContext(1,16000,16000);
    const buffer=await audio.decodeAudioData(Uint8Array.from(atob(input),c=>c.charCodeAt(0)).buffer);
    const context=new OfflineAudioContext(1,Math.ceil(buffer.duration*16000),16000);
    const src=context.createBufferSource();src.buffer=buffer;src.connect(context.destination);src.start();const pcm=(await context.startRendering()).getChannelData(0);
    return await call('transcribe',pcm);
   }finally{worker.terminate();}
 },{base,input});
 console.log('Transcription:',result);
 if(input)assert.match(result,/fellow Americans|country/i);else assert.equal(result,'model ready');
 assert.deepEqual(external,[],'speech model must not contact external services');
}finally{await browser.close();}

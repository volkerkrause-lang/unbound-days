// Opt-in genuine local Vosk/AudioWorklet test from a synthetic microphone
// WAV. No cloud or private recording. Chrome Android viewport and permissions.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=process.env.RB_MIC_TEST_WAV;
if(!source)throw Error('Provide RB_MIC_TEST_WAV (a local, synthetic speech WAV).');
const origin=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const version=JSON.parse(await readFile('package.json','utf8')).version;
const policy=(await readFile('_headers','utf8')).match(/Content-Security-Policy: (.*)/)[1];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+source+'%noloop']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 Chrome/135.0 Mobile Safari/537.36',permissions:['microphone'],serviceWorkers:'block'});
 const page=await context.newPage();
 page.on('console',m=>{if(m.type()==='error')console.log('browser:',m.text().slice(0,300));});
 await page.route(origin+'mic-test',r=>r.fulfill({status:200,contentType:'text/html',headers:{'Content-Security-Policy':policy},body:'<!doctype html><button id="start">Start</button><button id="stop">Stop</button><p id="result"></p>'}));
 await page.goto(origin+'mic-test');
 await page.evaluate(async(version)=>{
   const {createStreamingSpeechEngine}=await import('./streaming-speech.js?v='+version);
   const R=createStreamingSpeechEngine();const recognition=new R();window.mic={status:'idle',errors:[],text:'',interim:0};
   recognition.onstart=()=>window.mic.status='listening';
   recognition.onresult=e=>{window.mic.text=e.results.map(r=>r[0].transcript).join(' ');window.mic.interim++;document.querySelector('#result').textContent=window.mic.text;};
   recognition.onerror=e=>window.mic.errors.push(e.error);
   recognition.onprocessing=()=>window.mic.status='processing';
   recognition.onend=()=>window.mic.status='finished';
   document.querySelector('#start').onclick=()=>recognition.start();
   document.querySelector('#stop').onclick=()=>recognition.stop();
 },version);
 await page.locator('#start').tap();await page.waitForFunction(()=>window.mic.status==='listening',null,{timeout:15000});console.log('Microphone produced real PCM frames.');
 await page.waitForTimeout(11500);await page.locator('#stop').tap();await page.waitForFunction(()=>window.mic.status==='finished'||window.mic.errors.length,null,{timeout:120000});
 const outcome=await page.evaluate(()=>window.mic);console.log(outcome);assert.deepEqual(outcome.errors,[]);assert.ok(outcome.text.trim().split(/\s+/).length>=3,'recognises quiet actual speech');assert.ok(outcome.interim>0);
}finally{await browser.close();}

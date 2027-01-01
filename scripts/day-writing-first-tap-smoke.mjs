// Real mouse/touch gestures on synthetic Day-page text fields, never cloud data.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4397/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,touch] of [['small-phone',320,720,true],['phone',390,844,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2027-01-01T12:00:00Z'));
  await page.addInitScript(()=>{
   window.micRequests=0;
   Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:()=>{window.micRequests++;return Promise.reject(new Error('Unexpected microphone capture'))}});
   window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){window.micRequests++}};
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{'day:2027-01-01:notes':'Synthetic notes'},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[]}}));
  });
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('[data-action="open"]').click();
  await page.locator('.bookmark-today').click();await page.locator('.day-spread').waitFor();
  const expand=async(selector)=>{const b=page.locator(selector);if(await b.getAttribute('aria-expanded')==='false')await b.click()};
  await expand('[data-action="toggle-day-priorities"]');
  await expand('[data-action="toggle-day-notes"]');
  const fields=[...await page.locator('#day-priority-list textarea:not([readonly])').all(),page.locator('#day-notes-content textarea')];
  assert.equal(fields.length,4);
  for(const field of [...fields,fields[0]]){
   await field.scrollIntoViewIfNeeded();
   if(touch)await field.tap();else await field.click();
   const toolbar=page.locator('.shared-write-tools:visible');
   await toolbar.waitFor();
   const result=await field.evaluate(el=>({focused:document.activeElement===el,inputmode:el.getAttribute('inputmode'),selection:el.selectionStart,visible:!!document.querySelector('.shared-write-tools:not([hidden])'),mic:window.micRequests}));
   console.log(name,await field.getAttribute('aria-label'),result);
   assert.equal(result.focused,true,'One gesture focuses intended field');
   assert.equal(typeof result.selection,'number','Real text caret');
   assert.equal(result.inputmode,'none','No automatic keyboard');
   assert.equal(result.mic,0,'No automatic microphone');
   for(const label of ['Pen','Dictate','Type'])assert.equal(await toolbar.getByRole('button',{name:label,exact:true}).isVisible(),true);
  }
  await page.locator('.shared-write-tools:visible').getByRole('button',{name:'Type',exact:true}).click();
  assert.equal(await fields[0].getAttribute('inputmode'),'text','Explicit Type still permits keyboard');
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close()}

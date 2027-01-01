// Synthetic fixture; no microphone permission or external network access.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height,mobile] of [[320,720,true],[390,844,true],[844,390,true],[834,1194,false],[1440,900,false]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,timezoneId:'Europe/London',serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
  await p.route('**/*',r=>{
   const target=new URL(r.request().url());
   if(target.origin!==new URL(url).origin)return r.abort();
   if(process.env.TEST_SOURCE_APP&&target.pathname==='/task-composer.css')return r.fulfill({contentType:'text/css',body:readFileSync(new URL('../task-composer.css',import.meta.url),'utf8')});
   if(process.env.TEST_SOURCE_APP&&target.pathname==='/writing-assistance.js')return r.fulfill({contentType:'application/javascript',body:readFileSync(new URL('../writing-assistance.js',import.meta.url),'utf8')});
   if(process.env.TEST_SOURCE_APP&&target.pathname==='/app.js')return r.fulfill({contentType:'application/javascript',body:readFileSync(new URL('../app.js',import.meta.url),'utf8')});
   return r.continue();
  });
  await p.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],habits:[],notes:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
   window.testMicCalls=0;
   for(const name of ['SpeechRecognition','webkitSpeechRecognition'])Object.defineProperty(window,name,{value:class{start(){window.testMicCalls++;}stop(){}abort(){}},configurable:true});
   if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:()=>{window.testMicCalls++;return Promise.reject(new Error('Synthetic test: permission not granted'));}});
  });
  await p.goto(url);await p.locator('[data-action=open]').click();await p.locator('.bookmark-today').click();
  for(const [opener,selector,title] of [['.day-task-heading>[data-action=add-task]','#task-form','Synthetic test task'],['.day-add-ritual','#ritual-form','Synthetic test habit']]){
   await p.locator(opener).click();const form=p.locator(selector);await form.waitFor();
   const field=form.locator('[name=title]'),tool=p.locator('#modal-content .shared-write-tools');
   if(mobile){
    await tool.waitFor({state:'visible'});
    assert.equal(await form.getAttribute('data-composer-stage'),'title');
    assert.equal(await form.locator('[type=submit]').isVisible(),false);
    assert.equal(await form.locator(selector==='#task-form'?'.unified-task-when':'.ritual-frequency').isVisible(),false);
    assert.ok(await p.locator('#modal').evaluate(e=>e.getBoundingClientRect().bottom>=innerHeight-30),'title stage docks low');
    assert.equal(await tool.locator('[data-action=dictate]').getAttribute('aria-pressed'),'true');
    assert.equal(await field.evaluate(e=>e===document.activeElement),true,'mobile title caret is focused');
    assert.equal(await field.getAttribute('inputmode'),'none','suppress the virtual keyboard before explicit Type');
    assert.equal(await p.evaluate(()=>window.testMicCalls),0,'opening composer never starts microphone');
    await tool.locator('[data-action=keyboard]').click();assert.equal(await field.evaluate(e=>e===document.activeElement),true,'explicit Type focuses field');assert.equal(await field.getAttribute('inputmode'),'text');
   }else assert.equal(await field.evaluate(e=>e===document.activeElement),true,'desktop retains autofocus');
   await field.fill(title);if(mobile){await form.locator('[type=submit]').waitFor({state:'visible'});assert.equal(await form.getAttribute('data-composer-stage'),null);}
   await form.locator('[type=submit]').click();await form.waitFor({state:'hidden'});
  }
  assert.equal(await p.evaluate(()=>window.testMicCalls),0);assert.deepEqual(errors,[]);
  console.log(width,height,'task and habit composer default input and explicit Type passed');await p.close();
 }
}finally{await b.close();}

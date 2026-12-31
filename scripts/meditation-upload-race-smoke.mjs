// Actual browser regression: file chooser must remain attached while an
// outstanding IndexedDB lookup reports that the lesson has no local video.
import {chromium} from 'playwright';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const p=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
 await p.addInitScript(()=>{
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'keep':'Synthetic writing'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  const d=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete');
  Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...d,set(callback){
   if(this.db.name==='ringbound-meditation-media-v1'&&this.mode==='readonly'&&window.__holdMediaRead){
    d.set.call(this,function(event){window.__releaseMediaRead=()=>callback.call(this,event);});
   }else d.set.call(this,callback);
  }});
 });
 await p.goto(origin);await p.locator('[data-action=open]:visible').first().click();await p.locator('.section-tabs [data-section=goals]').click();await p.locator('#planner-catalogue [data-library-open=meditation]').click();
 const root=p.locator('[data-meditation]');await root.locator('.md-hero').waitFor();
 await root.locator('.md-tabs [data-md-nav=learn]').click();
 await p.evaluate(()=>window.__holdMediaRead=true);
 await root.locator('[data-md-course-stage] [data-md-lesson=breath]').click();
 const input=await root.locator('[data-md-upload=video]').elementHandle();assert(input);
 await p.waitForFunction(()=>typeof window.__releaseMediaRead==='function');
 // Browser file pickers keep a reference to the original input while open.
 // Simulate a late empty lookup exactly while the chooser is outstanding.
 await p.evaluate(()=>{window.__holdMediaRead=false;window.__releaseMediaRead();});
 await p.waitForTimeout(100);
 assert.equal(await input.evaluate(el=>el.isConnected),true,'pending empty-media read detached the file chooser');
 await input.setInputFiles(fileURLToPath(new URL('../tests/fixtures/meditation-video.webm',import.meta.url)));
 await root.locator('video').waitFor({timeout:30000});
 // An existing local video can finish loading while the replacement
 // chooser is open. Keep that actual input until cancel or selection.
 await root.locator('[data-md-lessons]').click();
 await p.evaluate(()=>{window.__holdMediaRead=true;window.__releaseMediaRead=null;});
 await root.locator('.md-card[data-md-lesson=breath]').click();
 const replacement=await root.locator('[data-md-upload=video]').elementHandle();assert(replacement);
 await p.waitForFunction(()=>typeof window.__releaseMediaRead==='function');
 const opened=p.waitForEvent('filechooser');await replacement.evaluate(el=>el.click());const chooser=await opened;
 await p.evaluate(()=>{window.__holdMediaRead=false;window.__releaseMediaRead();});
 await p.waitForTimeout(100);
 assert.equal(await replacement.evaluate(el=>el.isConnected),true,'saved-video read detached open replacement chooser');
 await chooser.setFiles(fileURLToPath(new URL('../tests/fixtures/meditation-video.webm',import.meta.url)));
 await root.locator('video').waitFor({timeout:30000});
 // Cancelling a replacement displays the prior stored video without
 // replacing or deleting it.
 await root.locator('[data-md-lessons]').click();
 await p.evaluate(()=>{window.__holdMediaRead=true;window.__releaseMediaRead=null;});
 await root.locator('.md-card[data-md-lesson=breath]').click();
 const cancelInput=await root.locator('[data-md-upload=video]').elementHandle();
 await p.waitForFunction(()=>typeof window.__releaseMediaRead==='function');
 const choosing=p.waitForEvent('filechooser');await cancelInput.evaluate(el=>el.click());await choosing;
 await p.evaluate(()=>{window.__holdMediaRead=false;window.__releaseMediaRead();});
 await p.waitForTimeout(100);
 assert.equal(await cancelInput.evaluate(el=>el.isConnected),true);
 await cancelInput.dispatchEvent('cancel');await root.locator('video').waitFor({timeout:30000});
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.keep),'Synthetic writing');
 console.log('Meditation chooser survives delayed empty lookup; selected video is saved and shown.');
}finally{await browser.close();}

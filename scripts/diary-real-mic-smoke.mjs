// Opt-in local end-to-end microphone test on an Android-sized Diary.
// Only a synthetic WAV is fed through Chromium's mocked microphone hardware;
// the AudioWorklet and Vosk model run normally, with no speech API.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const audio=process.env.RB_MIC_TEST_WAV;if(!audio)throw Error('Provide a synthetic local speech WAV in RB_MIC_TEST_WAV.');
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+audio+'%noloop']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 Chrome/135.0 Mobile Safari/537.36',permissions:['microphone'],serviceWorkers:'block',timezoneId:'Europe/London',reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 await page.addInitScript(()=>{const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));});
 await page.goto(base);await page.locator('[data-action=open]').first().tap();
 await page.locator('.section-tabs [data-section=goals]').tap();
 await page.locator('[data-planner-choice=diary]').tap();
 const diary=page.locator('.rb-personal-diary');await diary.locator('[data-book=open]').waitFor();await diary.locator('[data-book=open]').tap();
 const field=diary.locator('textarea[name=text]');
 if(!await field.isVisible()){const newEntry=diary.locator('[data-book=new]:visible').first();if(await newEntry.count())await newEntry.tap();}
 await field.waitFor();const before=await field.inputValue();
 await field.tap();const bar=diary.locator('.rb-diary-controlbar');const row=diary.locator('[data-diary-writing-row]');await row.locator('.shared-write-tools').waitFor();
 const dictate=row.locator('[data-action=dictate]');await dictate.tap();
 const status=row.locator('[data-diary-control-status]');
 await page.waitForFunction(()=>document.querySelector('[data-diary-control-status]')?.textContent.includes('Listening'),null,{timeout:20000});
 console.log('The actual Diary reports Listening after real microphone frames.');
 // The header intentionally hides the controls but must not stop recognition.
 await bar.locator('summary.rb-control-summary').tap();assert.equal(await bar.evaluate(e=>e.open),true);
 await page.waitForTimeout(11500);
 await bar.locator('summary.rb-control-summary').tap();assert.equal(await bar.evaluate(e=>e.open),false);
 await dictate.tap();await page.waitForFunction(()=>document.querySelector('[data-diary-control-status]')?.hidden&&document.querySelector('[data-diary-writing-row] [data-action=dictate]')?.getAttribute('aria-label')==='Dictate',null,{timeout:120000});
 await page.waitForFunction(initial=>{const v=document.querySelector('.rb-personal-diary textarea[name=text]')?.value||'';return v.length>initial.length+15;},before,{timeout:120000});
 const text=await field.inputValue();console.log('Recognised diary text:',text.slice(before.length));assert.ok(text.length>before.length+15);assert.match(text,/calendar|day view/i);await diary.locator('[data-diary-status]').filter({hasText:/Saved (privately|on this device)/}).waitFor();
 assert.deepEqual(errors,[]);
}finally{await browser.close();}

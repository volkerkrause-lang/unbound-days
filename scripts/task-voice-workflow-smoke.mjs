// Synthetic local fixture, explicitly stub speech, no real microphone/network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
try {
 for(const [width,height,touch] of [[390,844,true],[834,1194,true],[1440,900,false]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:width===390,timezoneId:'Europe/London',locale:'en-GB',serviceWorkers:'block'});
  p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==new URL(origin).origin)return r.abort();const file=u.pathname.slice(1);if(process.env.TEST_SOURCE_APP&&['app.js','task-composer.css','task-voice-dialog.js','task-voice-parser.js'].includes(file))return r.fulfill({contentType:file.endsWith('.css')?'text/css':'application/javascript',body:readFileSync(new URL('../'+file,import.meta.url),'utf8')});return r.continue();});
  await p.clock.setFixedTime(new Date('2027-01-01T18:00:00Z'));
  await p.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],habits:[],notes:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
   window.micStarts=0;window.nextSpeech='Tomorrow at 3 pm';
   for(const name of ['SpeechRecognition','webkitSpeechRecognition'])Object.defineProperty(window,name,{value:class{start(){window.micStarts++;setTimeout(()=>{this.onstart?.();if(window.nextSpeech==='denied'){this.onerror?.({error:'not-allowed'});return;}this.onresult?.({resultIndex:0,results:[Object.assign([{transcript:window.nextSpeech}],{isFinal:true})]});this.onend?.();},20);}stop(){setTimeout(()=>this.onend?.(),0);}abort(){}},configurable:true});
   if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:()=>Promise.reject(new Error('Synthetic permission denied'))});
  });
  await p.goto(origin);await p.locator('[data-action=open]').click();await p.locator('.bookmark-today').click();
  await p.locator('.day-task-heading>[data-action=add-task]').click();const form=p.locator('#task-form');await form.waitFor();
  assert.equal(await form.getAttribute('data-composer-stage'),'title');assert.equal(await form.locator('[data-task-voice=when]').isVisible(),false);assert.equal(await p.evaluate(()=>window.micStarts),0);
  // Dictate the title only after the user presses the existing control.
  const title=form.locator('[name=title]'),titleMic=p.locator('#modal-content .shared-write-tools [data-action=dictate]');await p.evaluate(()=>window.nextSpeech='Synthetic dentist');await titleMic.click();
  await p.waitForFunction(()=>/synthetic dentist/i.test(document.querySelector('#task-form [name=title]')?.value||''));
  if(await titleMic.getAttribute('aria-pressed')==='true')await titleMic.click();
  await form.locator('[data-task-voice=when]').waitFor();
  const startsBefore=await p.evaluate(()=>{window.nextSpeech='Tomorrow at 3 pm';return window.micStarts;});
  const d=p.locator('.rb-task-voice'),phrase=d.locator('[data-voice-phrase]'),confirm=d.locator('[data-voice-confirm]');
  await form.locator('[data-task-voice=when]').click();await d.waitFor();assert.equal(await p.evaluate(()=>window.micStarts),startsBefore);assert.equal(await phrase.getAttribute('inputmode'),'none');
  await d.locator('[data-voice-mic]').click();await p.waitForFunction(()=>/tomorrow/i.test(document.querySelector('[data-voice-phrase]')?.value||'')).catch(async error=>{console.log('speech state',await d.innerText(),await phrase.inputValue(),await p.evaluate(()=>window.micStarts));throw error});
  await d.locator('[data-voice-mic]').click();await confirm.waitFor();await p.waitForFunction(()=>!document.querySelector('[data-voice-confirm]')?.disabled);assert.equal(await form.locator('[name=date]').inputValue(),'2027-01-01','preview does not mutate draft');await confirm.click();assert.equal(await form.locator('[name=date]').inputValue(),'2027-01-02');assert.equal(await form.locator('[name=time]').inputValue(),'15:00');
  await form.locator('[data-task-voice=when]').click();await d.locator('[data-voice-type]').click();await phrase.fill('Next Friday at 10');assert.equal(await confirm.isDisabled(),true);await d.locator('[data-voice-manual]').click();assert.equal(await form.locator('[name=time]').inputValue(),'15:00');
  // Manual date/time controls remain usable after an ambiguous phrase.
  await form.locator('[data-unified-calendar]').click();await p.locator('dialog.rb-task-calendar [data-calendar-day="2027-01-02"]').click();
  await form.locator('[data-unified-clock]').click();const clock=p.locator('dialog.rb-task-clock');await clock.getByRole('button',{name:'Enter time with keyboard'}).click();await clock.locator('[name=clock-hour]').fill('15');await clock.locator('[name=clock-minute]').fill('00');await clock.getByRole('button',{name:'Done',exact:true}).click();
  await form.locator('[data-task-voice=when]').click();await d.locator('[data-voice-type]').click();await phrase.fill('Monday');await confirm.click();assert.equal(await form.locator('[name=date]').inputValue(),'2027-01-04');assert.equal(await form.locator('[name=time]').inputValue(),'');
  await form.locator('[data-task-voice=when]').click();await d.locator('[data-voice-type]').click();await phrase.fill('Someday');assert.match(await d.locator('[data-voice-preview]').innerText(),/Someday/);await confirm.click();assert.equal(await form.locator('[name=date]').inputValue(),'');
  await form.locator('[data-task-voice=when]').click();await d.locator('[data-voice-type]').click();await phrase.fill('Tomorrow at 3 pm');await confirm.click();

  await form.locator('[data-task-voice=when]').click();await p.evaluate(()=>window.nextSpeech='denied');await d.locator('[data-voice-mic]').click();await p.waitForFunction(()=>document.querySelector('[data-voice-status]')?.textContent.match(/unavailable|allow/i));assert.equal(await confirm.isDisabled(),true);await d.locator('[data-voice-cancel]').last().click();
  await form.locator('[data-unified-reminder-toggle]').click();await form.locator('[data-task-voice=reminder]').click();await d.locator('[data-voice-type]').click();await phrase.fill('Remind me two days before');await confirm.click();assert.equal(await form.locator('[name=taskReminderCustom]').inputValue(),'2880');
  await form.locator('[data-task-repeat-toggle]').click();await form.locator('[data-task-voice=repeat]').click();await d.locator('[data-voice-type]').click();await phrase.fill('Repeat every three days');await confirm.click();assert.equal(JSON.parse(await form.locator('[name=taskRepeatRule]').inputValue()).interval,3);assert.match(await form.locator('[data-task-summary-repeat]').innerText(),/Every 3 days/);
  assert.equal(await form.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  // Parent integration also checks storage/recurrence engine; UI test uses real draft submission.
  await form.getByRole('button',{name:'Save task',exact:true}).click();await form.waitFor({state:'hidden'});
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.filter(t=>t.title==='Synthetic dentist'));assert.equal(saved.length,1);
  assert.equal(saved[0].date,'2027-01-02');assert.equal(saved[0].time,'15:00');assert.deepEqual(saved[0].taskReminder,{minutes:2880,zone:'Europe/London'});assert.deepEqual(saved[0].taskRepeat,{unit:'day',interval:3,zone:'Europe/London'});
  await p.evaluate(async()=>{const {openTaskVoiceDialog}=await import('./task-voice-dialog.js');openTaskVoiceDialog({title:'Speech not available',example:'Synthetic',parse:()=>({ok:false,error:'Clarify'}),describe:()=>'',dictation:null,onConfirm:()=>{throw Error('Must not confirm')}});});
  await d.locator('[data-voice-mic]').click();assert.match(await d.locator('[data-voice-status]').innerText(),/unavailable/i);assert.equal(await confirm.isDisabled(),true);await d.locator('[data-voice-manual]').click();assert.equal(await d.count(),0);
  assert.deepEqual(errors,[]);console.log(width,height,'staged task voice, preview, ambiguity, permission denial, reminder, repeat and save passed');await p.close();
 }
}finally{await browser.close();}

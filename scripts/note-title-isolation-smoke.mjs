// Synthetic notebook and recognition, no real accounts or mic.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height,touch] of [[390,844,true],[834,1194,true],[1440,1000,false]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await p.addInitScript(()=>{
   window.runs=[];window.SpeechRecognition=class {constructor(){window.runs.push(this)}start(){this.onstart?.()}stop(){this.onend?.()}abort(){this.onend?.()}emit(t){this.onresult?.({results:[Object.assign([{transcript:t}],{isFinal:true})]})}};
   const key='unbound-days-v1';localStorage.setItem(key+'-backup-onboarding','deferred');
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[{id:'task-fixture',title:'Task fixture only',done:false,listId:'local'}],notes:[{id:'note-fixture',title:'Existing private idea',idea:true,ideaStatus:'parked'}],habits:[],entries:{'note:note-fixture':'Original body'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const enter=async()=>{await p.locator('[data-action=open]').click();};
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  await p.goto(url);await enter();await p.locator('.section-tabs [data-section=tasks]').click();
  const task=p.locator('#task-quick [name=title]');await task.fill('Task draft only');assert.equal(await task.getAttribute('autocomplete'),'off');assert.equal(await task.getAttribute('id'),'ringbound-quick-task-title');
  await p.locator('.section-tabs [data-section=launchpad]').click();
  const existing=p.locator('[data-note-title=note-fixture]');assert.equal(await existing.inputValue(),'Existing private idea');
  await p.getByRole('button',{name:'New Idea',exact:true}).click();
  const title=p.locator('[data-note-title]');await title.waitFor();assert.equal(await title.inputValue(),'');assert.equal(await title.getAttribute('autocomplete'),'off');
  const id=await title.getAttribute('data-note-title');assert.notEqual(id,'note-fixture');assert.equal(await title.getAttribute('name'),'ringbound-note-title-'+id);
  // Mimic a late browser autofill/restore event after the title is no longer focused.
  await title.evaluate(el=>{el.blur();el.value='Task draft only';el.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal(await title.inputValue(),'');assert.equal((await state()).notes.find(n=>n.id===id).title,'');
  await title.fill('Deliberate title');assert.equal((await state()).notes.find(n=>n.id===id).title,'Deliberate title');
  // App dictation must still save the exact active title, not a past task.
  await title.fill('');await title.focus();const mic=p.locator('.shared-write-tools:visible [data-action=dictate]');await mic.waitFor();await mic.click();
  await p.waitForFunction(()=>window.runs.at(-1)?.onresult);
  await p.evaluate(()=>window.runs.at(-1).emit('A dictated note title'));
  await p.waitForFunction(()=>document.querySelector('[data-note-title]').value==='A dictated note title');
  assert.equal((await state()).notes.find(n=>n.id===id).title,'A dictated note title');
  await p.locator('.section-tabs [data-section=tasks]').click();
  assert.equal((await state()).tasks.find(t=>t.id==='task-fixture').title,'Task fixture only');
  await p.locator('.section-tabs [data-section=launchpad]').click();
  assert.equal(await p.locator('[data-note-title]').inputValue(),'A dictated note title');
  const saved=await state();assert.equal(saved.notes.find(n=>n.id==='note-fixture').title,'Existing private idea');assert.equal(saved.entries['note:note-fixture'],'Original body');
  await p.reload();await enter();await p.locator('.section-tabs [data-section=launchpad]').click();const again=await state();assert.equal(again.notes.find(n=>n.id===id).title,'A dictated note title');
  assert.deepEqual(errors,[]);console.log(width,height,'note/title isolation, background autofill rejection, typing, dictation and reload passed');await p.close();
 }
}finally{await browser.close()}

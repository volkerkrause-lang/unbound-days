import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const layouts=[['phone',390,844],['phone landscape',844,390],['iPad portrait',834,1194],['iPad landscape',1194,834],['desktop',1440,900]];
try{
 for(const [name,width,height] of layouts){
  if(process.env.MEDITATION_VIEWPORT&&name!==process.env.MEDITATION_VIEWPORT)continue;
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await p.addInitScript(()=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'keep':'Existing text'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));});
  const open=async()=>{await p.goto(origin);const cover=p.locator('[data-action=open]:visible').first();await cover.waitFor();await cover.click();await p.locator('.section-tabs [data-section=goals]').click();await p.locator('#planner-catalogue [data-library-open=meditation]').click();await p.locator('[data-meditation] .md-hero').waitFor();};
  const root=p.locator('[data-meditation]');await open();assert.equal(await root.locator('.md-card').count(),8);
  await root.locator('.md-tabs [data-md-nav=learn]').click();assert.equal(await root.locator('[data-md-course-stage] [data-md-lesson]').count(),10);
  await root.locator('[data-md-course-stage] [data-md-lesson=breath]').click();
  assert.equal(await root.locator('.md-guided-section').count(),2);assert.equal(await root.locator('[data-md-upload=video]').count(),1);
  assert.equal(await root.getByText('Presenter’s recording notes',{exact:true}).count(),0);
  assert.deepEqual(await root.locator('[data-md-guide-duration] option').evaluateAll(x=>x.map(o=>Number(o.value))),[30,60,90,120,150,180]);
  assert.equal(await root.locator('[data-md-guide-device]').isChecked(),false,'Device voice is opt-in while narrator is being chosen');
  await root.locator('[data-md-guide-duration]').selectOption('30');
  if(name==='desktop')await root.locator('[data-md-guide-sound]').selectOption('stream');
  await root.locator('[data-md-guide-start]').click();await root.locator('[data-md-pause]').waitFor();
  await p.waitForTimeout(1300);await root.locator('[data-md-pause]').click();const guidePaused=await root.locator('[data-md-clock]').innerText();await p.waitForTimeout(1000);assert.equal(await root.locator('[data-md-clock]').innerText(),guidePaused);
  await root.locator('[data-md-pause]').click();await p.waitForTimeout(1000);p.once('dialog',d=>d.accept());await root.locator('[data-md-discard]').click();
  await root.locator('[data-md-guide-duration]').waitFor();
  await root.locator('[data-md-lessons]').click();
  await root.locator('[data-md-course-stage=body] summary').click();
  await root.locator('[data-md-lesson=body]').click();
  assert.equal(await root.locator('[data-md-guide-duration] option').last().getAttribute('value'),'300');
  await root.locator('[data-md-lessons]').click();
  await root.locator('.md-card[data-md-lesson=breath]').click();
  if(name==='desktop'){
   await root.locator('[data-md-upload=video]').setInputFiles(fileURLToPath(new URL('../tests/fixtures/meditation-video.webm',import.meta.url)));
   await root.locator('video').waitFor({timeout:30000});await root.locator('video').evaluate(v=>{v.muted=true;return v.play()});await p.waitForFunction(()=>document.querySelector('[data-meditation] video')?.currentTime>0);
   assert.equal(await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('unbound-days-v1'))).includes('meditation-video.webm')),false);
  }
  await root.locator('.md-tabs [data-md-nav=schedule]').click();const form=root.locator('[data-md-schedule]');await form.locator('select[name=session]').selectOption('ground');await form.locator('input[name=minutes]').fill('3');await form.locator('input[name=time]').fill('15:15');await form.locator('select[name=repeat]').selectOption('daily');await form.locator('select[name=reminder]').selectOption('5');await form.locator('button[type=submit]').click();await root.getByText('Meditation added to your Ringbound calendar.').waitFor();
  const event=await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).events.find(e=>e.source==='meditation'));assert.equal(event.meditationSessionId,'ground');assert.equal(event.repeat,'daily');assert.equal(event.reminder,'5');
  await root.locator('[data-md-calendar]').first().click();const agenda=p.locator('[data-open-meditation-event="'+event.id+'"]').first();await agenda.waitFor();await agenda.click();
  await p.locator('[data-action=open-meditation][data-meditation-event="'+event.id+'"]').click();await root.locator('.md-session').waitFor();assert.match(await root.locator('.md-session h2').innerText(),/A moment to ground/);
  if(name==='desktop'){
   await root.getByText('Session settings',{exact:true}).click();
   const rate=8000,pcm=Buffer.alloc(rate*2*2),wav=Buffer.alloc(44+pcm.length);
   wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(pcm.length,40);
   await root.locator('[data-md-upload=audio]').setInputFiles({name:'test-narration.wav',mimeType:'audio/wav',buffer:wav});
   await p.waitForFunction(()=>document.querySelector('[data-meditation] .md-media audio')?.getAttribute('src')?.startsWith('blob:'));
   if(!await root.locator('.md-media audio').isVisible())await root.getByText('Session settings',{exact:true}).click();
   await root.locator('.md-media audio').evaluate(a=>{a.muted=true;return a.play()});await p.waitForFunction(()=>document.querySelector('[data-meditation] .md-media audio')?.currentTime>0.05);
   await root.locator('.md-media audio').evaluate(a=>a.pause());
   // Calendar duration stays the selected timer, but a recording can be chosen
   // explicitly and uses its measured native length, not the scheduled minutes.
   assert.equal(await root.locator('[data-md-mode=timer]').getAttribute('aria-pressed'),'true');
   await root.locator('[data-md-mode=recording]').click();
   assert.equal(await root.locator('[data-md-clock]').innerText(),'0:02');
   await root.locator('[data-md-mode=timer]').click();
   assert.equal(await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('unbound-days-v1'))).includes('test-narration.wav')),false);
  }
  await root.locator('[data-md-duration]').fill('1');await root.locator('[data-md-duration]').dispatchEvent('change');if(name==='desktop')await ctx.setOffline(true);await root.locator('[data-md-start]').click();await p.waitForTimeout(1350);await root.locator('[data-md-pause]').click();const paused=await root.locator('[data-md-clock]').innerText();await p.waitForTimeout(1000);assert.equal(await root.locator('[data-md-clock]').innerText(),paused);await root.locator('[data-md-pause]').click();await p.waitForTimeout(1100);await root.locator('[data-md-finish]').click();await root.locator('.md-chart').waitFor();await p.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem('unbound-days-v1')).entries).some(k=>k.startsWith('note:meditation:log:')));
  let logs=await p.evaluate(()=>Object.entries(JSON.parse(localStorage.getItem('unbound-days-v1')).entries).filter(([k])=>k.startsWith('note:meditation:log:')).map(([k,v])=>JSON.parse(v)));assert.equal(logs.length,1);assert.equal(logs[0].session,'ground');assert.ok(logs[0].seconds>=2&&logs[0].seconds<10);
  if(name==='desktop')await ctx.setOffline(false);await open();await root.locator('.md-tabs [data-md-nav=progress]').click();assert.match(await root.locator('.md-stats').innerText(),/1\s+Sessions/);
  if(name==='desktop'){
   await root.locator('.md-tabs [data-md-nav=home]').click();
   await root.locator('[data-md-choose=ground]').first().click();
   await p.waitForFunction(()=>document.querySelector('[data-md-mode=recording]')?.getAttribute('aria-pressed')==='true');
   assert.equal(await root.locator('[data-md-clock]').innerText(),'0:02');
   await root.locator('[data-md-start]').click();await root.locator('.md-chart').waitFor();
   await p.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem('unbound-days-v1')).entries).filter(k=>k.startsWith('note:meditation:log:')).length===2);
   assert.match(await root.locator('.md-stats').innerText(),/2\s+Sessions/);
   await root.locator('.md-tabs [data-md-nav=learn]').click();await root.locator('.md-card[data-md-lesson=breath]').click();await root.locator('video').waitFor({timeout:30000});
   await root.locator('[data-md-guide-sound]').selectOption('none');await root.locator('[data-md-guide-start]').click();await root.locator('[data-md-pause]').waitFor();
   await root.getByText(/Practice saved · 30 sec/).waitFor({timeout:40000});
   assert.match(await root.locator('.md-guided-section').last().innerText(),/Guided practice/);
   await p.waitForFunction(()=>Object.values(JSON.parse(localStorage.getItem('unbound-days-v1')).entries).some(v=>typeof v==='string'&&v.includes('"lessonId":"breath"')));
   await root.locator('[data-md-lessons]').click();assert.match(await root.locator('.md-card[data-md-lesson=breath]').innerText(),/Practised/);}
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.keep),'Existing text');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);
  console.log(name+': introduction, practice, calendar recurrence and launch, pause/resume, real elapsed log, reload'+(name==='desktop'?', local video and narration upload/playback/reload, offline practice':'')+' passed');await ctx.close();
 }
}finally{await browser.close();}

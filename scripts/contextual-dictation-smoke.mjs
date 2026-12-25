// Synthetic guest notebook and speech events; never contacts a real service.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
for(const [name,width,height,touch] of [['desktop',1440,1000,false],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['mobile',390,844,true],['mobile-landscape',844,390,true]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&process.env.UNBOUND_TEST_LAYOUT!==name)continue;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--disable-gpu-sandbox','--in-process-gpu']});
  try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-25T15:00:00Z'));
  await page.addInitScript(({name})=>{
   if(name.startsWith('ipad'))Object.defineProperty(navigator,'platform',{value:'MacIntel'});
   if(name.startsWith('ipad'))Object.defineProperty(navigator,'maxTouchPoints',{value:5});
   window.runs=[];
   class Recognition{
    constructor(){window.runs.push(this);}
    start(){if(name.startsWith('ipad')&&window.microphoneOwner)throw Object.assign(new Error('Busy microphone'),{name:'InvalidStateError'});window.microphoneOwner=this;this.onstart?.();}
    release(){if(name.startsWith('ipad'))setTimeout(()=>{if(window.microphoneOwner===this)window.microphoneOwner=null;this.onend?.();},120);else{window.microphoneOwner=null;this.onend?.();}}
    abort(){this.aborted=true;this.release();}
    stop(){this.stopped=true;this.release();}
    emit(phrase){this.onresult?.({results:[Object.assign([{transcript:phrase}],{isFinal:true})]});}
   }
   window.SpeechRecognition=Recognition;
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[]}}));
  },{name});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('[data-action="open"]').click();
  await page.locator('[data-action="open-day-ritual"]').click();
  const modal=page.locator('#modal');
  const inputs=['Priority 1','Priority 2','Priority 3','How would you like this day to feel?'].map(label=>modal.getByLabel(label,{exact:true}));
  const toolbar=modal.getByRole('toolbar',{name:'Writing controls'});
  const dict=toolbar.locator('[data-action=dictate]');
  const values=['One first priority','Two second priority','Three third priority','A calm intention'];
  async function checkGeometry(field){
   await toolbar.waitFor({state:'visible'});
   const g=await field.evaluate(el=>{
    const a=el.getBoundingClientRect(),b=document.querySelector('#modal-content .shared-write-tools:not([hidden])').getBoundingClientRect();
    const v=visualViewport;return {gap:a.top-b.bottom,onScreen:b.top>=v.offsetTop-1&&b.bottom<=v.offsetTop+v.height+1&&b.left>=v.offsetLeft-1&&b.right<=v.offsetLeft+v.width+1};
   });
   assert.ok(g.onScreen&&g.gap>=0&&g.gap<=20,JSON.stringify(g));
   assert.equal(await page.locator('.shared-write-tools:visible').count(),1);
  }
  for(let i=0;i<inputs.length;i++){
   const field=inputs[i];
   await field.scrollIntoViewIfNeeded();
   if(name.startsWith('ipad'))await field.dispatchEvent('pointerdown',{pointerType:'pen',pointerId:7,isPrimary:true,bubbles:true});
   await field.evaluate(el=>{el.focus();el.setSelectionRange(el.value.length,el.value.length);});
   if(touch){await field.evaluate(el=>el.blur());await toolbar.waitFor({state:'visible'});}
   await checkGeometry(field);
   await dict.click();
   await page.waitForFunction(()=>window.runs.at(-1)?.onresult&&window.microphoneOwner===window.runs.at(-1));
   assert.equal(await dict.getAttribute('aria-label'),'Stop dictation');
   if(i>0)await page.evaluate(()=>window.staleResult?.({results:[Object.assign([{transcript:'wrong field'}],{isFinal:true})]}));
   await page.evaluate(value=>window.runs.at(-1).emit(value),values[i]);
   assert.equal(await field.inputValue(),values[i]);
   // Do not tap Stop; selecting another field must automatically release the previous one.
   await page.evaluate(()=>{window.staleResult=window.runs.at(-1).onresult;});
   if(i>0)assert.equal(await inputs[i-1].inputValue(),values[i-1]);
   if(i===inputs.length-1){
    await toolbar.getByRole('button',{name:'Type',exact:true}).click();
    assert.equal(await toolbar.getByRole('button',{name:'Type',exact:true}).getAttribute('aria-pressed'),'true');
    await page.evaluate(()=>window.staleResult?.({results:[Object.assign([{transcript:'wrong field'}],{isFinal:true})]}));
    assert.equal(await field.inputValue(),values[i]);
   }
  }
  await inputs[0].focus();await dict.click();await page.waitForFunction(()=>window.runs.at(-1)?.onresult&&window.microphoneOwner===window.runs.at(-1));
  await page.evaluate(()=>{window.microphoneOwner=null;window.runs.at(-1).onend();});
  await page.waitForTimeout(520);
  await page.evaluate(()=>window.runs.at(-1).emit('another thought'));
  assert.equal(await inputs[0].inputValue(),values[0]+' another thought');
  await dict.click();
  // Keyboard simulation: shrink the visible viewport and allow the field's
  // normal focus scrolling. Controls must remain adjacent, not cover text.
  await page.setViewportSize({width,height:Math.max(340,height-220)});
  await inputs[3].scrollIntoViewIfNeeded();await inputs[3].focus();
  await checkGeometry(inputs[3]);
  await toolbar.getByRole('button',{name:'Pen',exact:true}).click();
  assert.equal(await inputs[3].inputValue(),values[3]);await toolbar.getByRole('button',{name:'Type',exact:true}).click();
  await page.setViewportSize({width,height});
  await modal.getByRole('button',{name:'Begin my day'}).click();await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('[data-action="open"]').click();await page.locator('[data-action="open-day-ritual"]').click();
  assert.equal(await inputs[0].inputValue(),values[0]+' another thought');
  for(let i=1;i<inputs.length;i++)assert.equal(await inputs[i].inputValue(),values[i]);
  await page.evaluate(()=>{window.testSpeechRecognition=window.SpeechRecognition;window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;});
  await inputs[2].focus();await dict.click();await page.getByText(/Speech dictation is unavailable/).waitFor();
  assert.equal(await inputs[2].inputValue(),values[2]);
  await modal.getByRole('button',{name:'Back to calendar'}).click();
  await page.locator('[data-action="close-day-ritual"]').click();
  const evening=modal.getByLabel('What went well? What will you take from today?',{exact:true});
  await evening.scrollIntoViewIfNeeded();await evening.focus();await checkGeometry(evening);
  await page.evaluate(()=>window.SpeechRecognition=window.testSpeechRecognition);
  await dict.click();await page.waitForFunction(()=>window.runs.at(-1)?.onresult&&window.microphoneOwner===window.runs.at(-1));await page.evaluate(()=>window.runs.at(-1).emit('a useful reflection'));
  assert.equal(await evening.inputValue(),'A useful reflection');await dict.click();
  await modal.getByRole('button',{name:'Finish my day'}).click();
  await page.locator('[data-action="close-day-ritual"]').click();
  assert.equal(await evening.inputValue(),'A useful reflection');
  await modal.getByRole('button',{name:'Back to calendar'}).click();
  console.log(name+': priorities, intention, restart, keyboard viewport and evening reflection passed');
  if(name==='desktop'||name==='mobile'){
   await page.locator('.section-tabs [data-section="launchpad"]').click();
   if(!await page.locator('[data-note-mode=text]').count())await page.getByRole('button',{name:'New idea',exact:true}).click();
   await page.locator('[data-note-mode=text]').click();
   const note=page.locator('.idea-converted-editor');await note.scrollIntoViewIfNeeded();await note.focus();
   const noteDict=page.locator('#app .shared-write-tools:visible [data-action=dictate]');
   await noteDict.waitFor({state:'visible'});
   const clickNoteDict=async()=>{const point=await noteDict.evaluate(el=>{const r=el.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y))};});assert.ok(point.hit,'Notes toolbar is unobstructed');await page.mouse.click(point.x,point.y);};
   await clickNoteDict();await page.evaluate(()=>window.runs.at(-1).emit('a useful idea'));
   assert.equal(await note.inputValue(),'A useful idea');await clickNoteDict();
  }
  assert.deepEqual(errors,[]);
  console.log(name+': all priorities, intention, stale callback guard, restart, keyboard viewport, pen/type preservation, reload and unavailable speech passed');
  await page.close();
  }finally{await browser.close();}
 }

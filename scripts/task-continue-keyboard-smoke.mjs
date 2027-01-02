// Real mouse/touch gestures, simulated keyboard geometry and synthetic voice only.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,720],[390,844],[834,1194]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<650,timezoneId:'Europe/London',serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await p.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],habits:[],notes:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
   window.micStarts=0;
   for(const name of ['SpeechRecognition','webkitSpeechRecognition'])Object.defineProperty(window,name,{value:class{start(){window.micStarts++;setTimeout(()=>{this.onstart?.();this.onresult?.({resultIndex:0,results:[Object.assign([{transcript:'Synthetic spoken title'}],{isFinal:true})]});},20);}stop(){this.onend?.();}abort(){this.onend?.();}},configurable:true});
   if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:()=>Promise.reject(Error('Synthetic microphone'))});
   const vv=window.visualViewport;let simulatedHeight=null,simulatedTop=0;
   const originalHeight=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(vv),'height').get.bind(vv);
   const originalTop=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(vv),'offsetTop').get.bind(vv);
   Object.defineProperty(vv,'height',{get:()=>simulatedHeight??originalHeight()});
   Object.defineProperty(vv,'offsetTop',{get:()=>simulatedHeight===null?originalTop():simulatedTop});
   window.testKeyboard=(height,top=0)=>{simulatedHeight=height;simulatedTop=top;vv.dispatchEvent(new Event('resize'));};
  });
  await p.goto(url);await p.locator('[data-action=open]').click();await p.locator('.bookmark-today').click();
  const form=p.locator('#task-form'),modal=p.locator('#modal'),field=form.locator('[name=title]'),toolbar=p.locator('#modal-content .shared-write-tools'),next=form.locator('[data-composer-continue]');
  const opener=p.locator('.day-task-heading>[data-action=add-task]');
  const open=async()=>{await opener.click();await next.waitFor();assert.equal(await field.getAttribute('inputmode'),'none');};
  const checkVisible=async()=>{await p.waitForFunction(()=>document.querySelector('#modal')?.classList.contains('composer-keyboard-open'));const g=await p.evaluate(()=>{const m=document.querySelector('#modal').getBoundingClientRect(),f=document.querySelector('#task-form [name=title]').getBoundingClientRect(),t=document.querySelector('#modal-content .shared-write-tools').getBoundingClientRect(),c=document.querySelector('[data-composer-continue]').getBoundingClientRect(),v=window.visualViewport;return {top:v.offsetTop,bottom:v.offsetTop+v.height,m:{top:m.top,bottom:m.bottom},f:{top:f.top,bottom:f.bottom},t:{top:t.top,bottom:t.bottom},c:{top:c.top,bottom:c.bottom}};});for(const key of ['m','f','t','c'])assert.ok(g[key].top>=g.top-2&&g[key].bottom<=g.bottom+2,key+' outside visible keyboard viewport '+JSON.stringify(g));};
  // Start with an active dictation; the pointerdown dismissal used to
  // synchronously expand/reposition the form before Continue's click.
  await open();await toolbar.locator('[data-action=dictate]').click();
  await p.waitForFunction(()=>document.querySelector('#task-form [name=title]')?.value.includes('Synthetic spoken title'));
  assert.equal(await next.isVisible(),true);
  const box=await next.boundingBox();const x=box.x+box.width/2,y=box.y+box.height/2;
  await p.mouse.move(x,y);await p.mouse.down();
  // Force the completion event in the exact pointerdown-to-click interval
  // rather than depending on speech engine timing on a particular runner.
  await field.evaluate(e=>e.dispatchEvent(new Event('ringbound:composer-dictation-complete')));
  assert.equal(await form.getAttribute('data-composer-stage'),'title','Continue must remain during the gesture');
  await p.mouse.up();
  await form.locator('[data-unified-calendar]').waitFor();assert.equal(await modal.evaluate(e=>e.open),true);assert.equal(await field.inputValue(),'Synthetic spoken title');
  await form.locator('[data-action=close-modal]').click();await form.waitFor({state:'hidden'});
  for(const mode of ['keyboard','pencil']){
   await open();await toolbar.locator('[data-action='+mode+']').click();assert.equal(await field.getAttribute('inputmode'),'text');
   await p.evaluate(({h,top})=>window.testKeyboard(h,top),{h:width===320?300:width===390?380:570,top:mode==='pencil'?24:0});
   await checkVisible();
   await field.fill('Synthetic '+mode+' title');await p.waitForTimeout(650);
   assert.equal(await form.getAttribute('data-composer-stage'),'title','do not jump while typing over the keyboard');
   await checkVisible();const r=await next.boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
   await form.locator('[data-unified-calendar]').waitFor();assert.equal(await modal.evaluate(e=>e.open),true);assert.equal(await field.inputValue(),'Synthetic '+mode+' title');
   await p.evaluate(()=>window.testKeyboard(null));
   await form.getByRole('button',{name:'Save task',exact:true}).click();await form.waitFor({state:'hidden'});
  }
  const tasks=await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.map(t=>t.title));assert.deepEqual(tasks.sort(),['Synthetic keyboard title','Synthetic pencil title']);
  assert.deepEqual(errors,[]);console.log(width,height,'Continue while dictating, Type/Pen above keyboard and draft preservation passed');await p.close();
 }
}finally{await browser.close();}

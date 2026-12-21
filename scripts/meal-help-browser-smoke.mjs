import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height,touch] of [[320,690,true],[390,844,true],[820,1180,true],[1180,820,true],[1366,900,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{keep:'test writing'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
   window.helpAudio={speaks:0,cancels:0};
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak(u){window.helpAudio.speaks++;window.helpAudio.last=u.text;u.onstart?.()},cancel(){window.helpAudio.cancels++},pause(){},resume(){}}});
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(t){this.text=t}}});
  });
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Open today',exact:true}).click();
  await page.getByRole('button',{name:'Plan a meal',exact:true}).click();
  async function check(root,id,copy){
   const icon=root.locator('[data-feature-help='+id+']'),details=icon.locator('xpath=ancestor::details[1]');
   assert.equal(await details.getAttribute('open'),null);
   const before=await page.evaluate(()=>window.helpAudio.speaks);
   if(!touch)await icon.hover();
   await icon.click();
   const panel=page.locator('.feature-help-panel');await panel.waitFor();
   assert.match(await panel.innerText(),copy);
   assert.equal(await details.getAttribute('open'),null);
   if(width>600)await panel.getByRole('button',{name:'Listen',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.helpAudio.speaks),before+1);
   await panel.getByRole('button',{name:'Close explanation'}).click();await panel.waitFor({state:'detached'});
   assert.equal(await details.getAttribute('open'),null);
   await details.locator(':scope > summary').click({position:{x:20,y:15}});assert.equal(await details.getAttribute('open'),'');
   await details.locator(':scope > summary').click({position:{x:20,y:15}});
  }
  const form=page.locator('#event-form');
  await check(form,'recipe-ai',/Copy recipe prompt & open AI/);await check(form,'recipe-web',/Paste link & import/);
  await form.getByRole('button',{name:'Cancel',exact:true}).click();
  await page.locator('.section-tabs [data-section=goals]').click();
  await page.locator('[data-planner-choice=forms]').click();
  await page.locator('[data-planner-category=cooking]').click();
  await page.locator('[data-planner-choice=meals]').click();
  const planner=page.locator('.meal-planner');
  await check(planner,'recipe-ai',/Copy recipe prompt & open AI/);await check(planner,'recipe-web',/Paste link & import/);
  assert.ok(await planner.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.keep),'test writing');
  assert.deepEqual(errors,[]);console.log(width+'px cookbook and calendar help, narration and independent disclosures passed');await page.close();
 }
}finally{await browser.close()}

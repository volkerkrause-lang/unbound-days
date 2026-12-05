import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/'),proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 const page=await browser.newPage({viewport:{width:820,height:1180},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy,userAgent:'Mozilla/5.0 (iPad; CPU OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1'});
 page.setDefaultTimeout(14000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 await page.clock.install();
 await page.addInitScript(()=>{
  window.SpeechRecognition=undefined;
  window.speechRuns=[];
  window.webkitSpeechRecognition=class{
   constructor(){window.speechRuns.push(this);}
   start(){} // Emulate a delayed first-run permission prompt.
   stop(){this.onend?.();}
   abort(){this.aborted=true;}
  };
  const key='unbound-days-v1';
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[]}}));
 });
 const action=name=>page.locator(`[data-qc-action="${name}"]`);
 const start=()=>page.evaluate(()=>window.speechRuns.at(-1).onstart?.());
 const emit=(segments,resultIndex=0)=>page.evaluate(({segments,resultIndex})=>window.speechRuns.at(-1).onresult?.({resultIndex,results:segments.map(([transcript,isFinal])=>Object.assign([{transcript}],{isFinal}))}),{segments,resultIndex});
 const field=page.locator('[data-qc-text]');
 await page.goto(new URL('?quickCapture=1',url).href);
 await action('dictate').click();
 await page.getByText('Allow the microphone if asked.').waitFor();
 await page.clock.fastForward(6500);
 assert.equal(await action('dictate').getAttribute('aria-pressed'),'true','allow time for a permission prompt');
 assert.equal(await page.evaluate(()=>window.speechRuns[0].continuous),true);
 await start();
 await emit([['milk eggs',true]]);
 assert.equal(await field.inputValue(),'Milk eggs');
 await emit([['milk eggs',true],['bread tomatoes',false]],1);
 assert.equal(await field.inputValue(),'Milk eggs bread tomatoes');
 await emit([['milk eggs',true],['bread tomatoes',true]],1);
 await page.evaluate(()=>window.speechRuns[0].onend?.());
 await page.getByText('Reconnecting. Your words are kept.').waitFor();
 await page.clock.fastForward(400);
 assert.equal(await page.evaluate(()=>window.speechRuns.length),2);
 await start();
 await emit([['chicken rice',false]]);
 assert.equal(await field.inputValue(),'Milk eggs bread tomatoes chicken rice');
 // A quiet engine never emits onend. The UI must recover while retaining text.
 await page.clock.fastForward(12500);
 await page.getByRole('button',{name:'Retry dictation'}).waitFor();
 assert.equal(await page.evaluate(()=>window.speechRuns[1].aborted===true),true);
 assert.equal(await field.inputValue(),'Milk eggs bread tomatoes chicken rice');
 await action('dictate').click();await start();
 assert.equal(await page.evaluate(()=>window.speechRuns.length),3,'retry starts a fresh recognizer without reloading');
 await action('dictate').click();
 assert.equal(await action('dictate').getAttribute('aria-pressed'),'false');
 await action('shopping').click();
 assert.deepEqual((await page.locator('[data-qc-items]').inputValue()).toLowerCase().split('\n'),['milk','eggs','bread','tomatoes','chicken','rice']);
 await action('confirm-save').click();
 await page.getByText('6 items added to Shopping List',{exact:true}).waitFor();
 await action('open-shopping').click();
 const checklist=page.locator('.shopping-to-buy');
 await checklist.getByRole('checkbox').first().waitFor();
 assert.deepEqual((await checklist.getByRole('checkbox').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')))).map(item=>item.toLowerCase()),['milk','eggs','bread','tomatoes','chicken','rice']);
 console.log('iPad-sized Quick Capture: slow permission, multiple result segments, early restart, stalled mic recovery and six separate shopping items');
}finally{await browser.close();}

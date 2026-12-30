import {createStreamingSpeechEngine,supportsLocalSpeech} from './streaming-speech.js?v=0.4.496';
const owners=new WeakMap();
export function pageDictation(){return owners.get(document);}
// WebKit bug 321436: repeated speech-recognition runs on iOS/iPadOS may
// start successfully but produce no results, even after a clean release.
// Native keyboard dictation is a separate OS service and does not depend on
// the broken browser capture session. A website cannot activate its mic
// programmatically; focus the intended field synchronously on the user's tap.
export function prefersKeyboardDictation(nav=globalThis.navigator){
 return !!nav&&(/iPad|iPhone|iPod/i.test(nav.userAgent||'')||(/Mac/i.test(nav.platform||'')&&nav.maxTouchPoints>1));
}
// Explicit spoken punctuation is opt-in through the phrase "insert ...".
 // Ordinary references to commas or full stops are never rewritten.
const spokenMarks=Object.freeze({comma:',','full stop':'.','question mark':'?','exclamation mark':'!',colon:':',semicolon:';'});
export function formatSpokenPunctuation(text){
 const original=String(text);let changed=false;
 const result=original.replace(/(?:^|[ \t]+)insert (comma|full stop|question mark|exclamation mark|colon|semicolon)(?:[.,!?])?(?=\s|$)/gi,(_,command)=>{changed=true;return spokenMarks[command.toLowerCase()];});
 return changed?result.replace(/([.!?]\s+)([a-z])/gi,(_,gap,letter)=>gap+letter.toLocaleUpperCase('en-GB')):original;
}
export const keyboardDictationHint='Tap the microphone on your device’s keyboard to dictate. Your words will appear here.';

// Native browser speech recognition stays optional; microphone permission alone
// does not guarantee that a recognition service is available.
export function createDictation({toast,identity,Recognition=()=>window.SpeechRecognition||window.webkitSpeechRecognition,LocalRecognition=()=>supportsLocalSpeech()?createStreamingSpeechEngine():null}){
 owners.get(document)?.destroy();
 const controller=new AbortController(),signal=controller.signal;
 let LocalEngine=null,warmed=false;
 let session=null,review=null,toolbar=null,writing=false,dictationRequested=false,requestId=0,restartTimer=null,emptyEnds=0,releasing=null;
 const valid=s=>s?.field.isConnected&&s.identity===identity()&&(s.isActive?.()??true);
 const tell=(op,message)=>(op?.onMessage||toast)(message);
 const getLocal=()=>LocalEngine??=(LocalRecognition()||null);
 async function warmIfPreviouslyUsed(){
  if(warmed||document.visibilityState==='hidden')return;
  let used=false;try{used=localStorage.getItem('ringbound-private-speech-used')==='1';}catch{}
  // Older releases cached the public model before recording; recognise that
  // existing cache without a network download on a first-time installation.
  if(!used&&typeof caches!=='undefined'){try{if((await caches.keys()).includes('ringbound-private-speech-v1')){const cache=await caches.open('ringbound-private-speech-v1');used=(await cache.keys()).some(r=>r.url.includes('/speech/models/'));}}catch{}}
  if(!used||warmed||document.visibilityState==='hidden'||signal.aborted)return;
  try{const engine=getLocal();if(engine?.warm){warmed=true;await engine.warm();}}catch{}finally{warmed=false;}
 }
 const state=(op,name)=>{if(!op)return;op.state=name;try{op.onStateChange?.(name);}catch{}};
 const sentenceStart=context=>!context.trim()||/[.!?][”’"')\]]*\s*$/u.test(context);
 function transcriptCase(text,context){const start=sentenceStart(context),token=text.match(/^[^\p{L}]*\p{L}+/u)?.[0]?.replace(/^[^\p{L}]+/u,'')||'';if(!start&&(token==='I'||/^\p{Lu}{2,}$/u.test(token)))return text;return text.replace(/^([^\p{L}]*)(\p{L})/u,(_,prefix,letter)=>prefix+letter[(start?'toLocaleUpperCase':'toLocaleLowerCase')]('en-GB'));}
 const icons={select:'<path d="M4 5h16v14H4zM8 9h8M8 12h6"/>',replace:'<path d="M4 7h16M7 4 4 7l3 3M17 14v6M14 17h6"/>',undo:'<path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12"/>'};
 function action(name,label){return `<button type="button" data-dictation="${name}" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg></button>`;}
 function ensureToolbar(){if(toolbar?.isConnected){const host=review?.toolbarHost||document.body;if(toolbar.parentElement!==host)host.append(toolbar);return;}toolbar=document.createElement('div');toolbar.className='dictation-tools';toolbar.setAttribute('role','toolbar');toolbar.setAttribute('aria-label','Dictation corrections');toolbar.innerHTML=action('select','Select dictated phrase')+action('replace','Replace selected words')+action('undo','Undo dictation');toolbar.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault();});toolbar.addEventListener('click',e=>{
  const name=e.target.closest('[data-dictation]')?.dataset.dictation,s=review;if(!name||!valid(s))return;
  if(name==='select'){stop();s.field.focus({preventScroll:true});s.field.setSelectionRange(s.start,s.insertEnd);update();return;}
  if(name==='replace'){const a=s.field.selectionStart,b=s.field.selectionEnd;if(a===b){tell(s,'Select words to replace first.');return;}stop();review={...s,before:s.field.value,start:a,end:b,lastValue:s.field.value,insertEnd:a};start(s.field,s.button,s);return;}
  if(name==='undo'){stop();if(s.field.value!==s.lastValue){tell(s,'Manual edits are kept.');return;}if(s.preRefinement){const prior=s.preRefinement;delete s.preRefinement;s.insertEnd=prior.insertEnd;commit(s,prior.value,s.insertEnd,s.insertEnd);update();tell(s,'Live dictation restored.');return;}commit(s,s.before,s.start,s.end);dismiss();s.field.focus({preventScroll:true});}
 });(review?.toolbarHost||document.body).append(toolbar);}
 function update(){if(!valid(review)){dismiss();return;}ensureToolbar();review.button?.setAttribute('aria-pressed',String(dictationRequested&&!['processing','refining'].includes(review.state)));toolbar.classList.toggle('is-recording',!!session?.started&&review.state==='listening');toolbar.querySelector('[data-dictation="select"]').disabled=review.insertEnd<=review.start;toolbar.querySelector('[data-dictation="replace"]').disabled=!!dictationRequested||review.field.selectionStart===review.field.selectionEnd;const undo=toolbar.querySelector('[data-dictation="undo"]');undo.disabled=review.field.value!==review.lastValue;const label=review.preRefinement?'Undo improved transcription':'Undo dictation';undo.setAttribute('aria-label',label);undo.setAttribute('title',label);}
 function clearRunTimers(s){clearTimeout(s.startTimer);clearTimeout(s.activityTimer);}
 // Safari can report stop() before the microphone is actually released.
 // Keep the old run's end handler only as a release acknowledgement, never
 // as an active recognition or source of text.
 function release(s,abort){
  const r=s.recognition;
  r.onresult=r.onerror=r.onstart=null;
  if(r.local){r.onend=null;r.abort();return;}
  if(s.op.awaitRelease){
   const item={r,timer:null,resume:null};
   releasing=item;
   const finished=()=>{
    if(releasing!==item)return;
    releasing=null;clearTimeout(item.timer);r.onend=null;
    item.resume?.();
   };
   r.onend=finished;
   item.timer=setTimeout(finished,1000);
  }else r.onend=null;
  try{if(abort&&r.abort)r.abort();else if(r.stop)r.stop();else r.abort?.();}catch{
   if(releasing?.r===r)r.onend?.();
  }
 }
 function stop(refresh=true){
  const op=review;state(op,'stopping');dictationRequested=false;requestId++;
  clearTimeout(restartTimer);restartTimer=null;
  if(releasing)releasing.resume=null;
  const s=session;session=null;
  if(s){
   clearRunTimers(s);
   if(s.recognition.local&&['recording','finishing'].includes(s.recognition.phase)&&s.recognition.queued>0)tell(op,'Recording ended. Your transcribed words are kept; wait for the last phrase to finish before moving fields.');
   release(s,!refresh&&(s.op.focusField||s.op.awaitRelease));
  }
  review?.button?.classList.remove('recording','reconnecting');state(op,'idle');if(refresh)update();
 }
 function dismiss(){stop(false);review=null;toolbar?.remove();toolbar=null;}
 function commit(s,value,start,end){writing=true;try{s.field.value=value;s.field.setSelectionRange(start,end);s.field.dispatchEvent(new Event('input',{bubbles:true}));s.lastValue=s.field.value;}finally{writing=false;}}
 function fail(message){dictationRequested=false;requestId++;clearTimeout(restartTimer);restartTimer=null;const s=session;session=null;if(s){clearRunTimers(s);release(s,true);}review?.button?.classList.remove('recording','reconnecting');state(review,'error');tell(review,message);update();}
 function finishRun(s){if(session!==s)return;session=null;clearRunTimers(s);s.button?.classList.remove('recording');s.recognition.onresult=s.recognition.onerror=s.recognition.onend=s.recognition.onstart=null;if(s.recognition.local){dictationRequested=false;s.button?.classList.remove('reconnecting');state(s.op,'idle');update();return;}if(s.stopping){const again=s.restartAfterFinish;dictationRequested=!!again;s.button?.classList.remove('reconnecting');state(s.op,again?'starting':'idle');update();if(again&&valid(s.op))launch(s.op,requestId,s.Constructor);return;}if(!dictationRequested){s.button?.classList.remove('reconnecting');state(s.op,'idle');update();return;}if(s.finalReceived)emptyEnds=0;else emptyEnds++;if(emptyEnds>=4){dictationRequested=false;s.button?.classList.remove('reconnecting');state(s.op,'error');tell(s.op,'Speech recognition paused without a transcript. Tap the microphone to try again.');update();return;}s.button?.classList.add('reconnecting');state(s.op,'reconnecting');update();const id=requestId;clearTimeout(restartTimer);restartTimer=setTimeout(()=>{restartTimer=null;if(dictationRequested&&id===requestId&&valid(s.op))launch(s.op,id,s.Constructor);},350);}
 function launch(op,id,Constructor,attempt=0){if(!dictationRequested||id!==requestId||!valid(op))return;const field=op.field,before=field.value,startAt=field.selectionStart??field.value.length,end=field.selectionEnd??startAt;let recognition;try{recognition=new Constructor();}catch{fail('Speech recognition could not start in this browser. Use the keyboard microphone.');return;}const s={op,field,button:op.button,before,start:startAt,end,lastValue:field.value,insertEnd:startAt,identity:op.identity,recognition,Constructor,started:false,finalReceived:false,startTimer:null,activityTimer:null};session=s;recognition.lang='en-GB';recognition.continuous=op.continuous&&!op.singleUtterance;recognition.interimResults=true;if(recognition.streaming)recognition.enhanceLong=op.enhanceLong;
  const armActivityTimeout=()=>{
   clearTimeout(s.activityTimer);
   s.activityTimer=setTimeout(()=>{if(session===s)fail('Dictation stopped responding. Your words are kept. Tap Dictate to retry or use the keyboard microphone.');},op.inactivityMs);
  };
  recognition.onstart=()=>{if(session!==s||!dictationRequested||s.stopping)return;s.started=true;clearRunTimers(s);if(!recognition.local)armActivityTimeout();s.button?.classList.remove('reconnecting');s.button?.classList.add('recording');state(op,'listening');update();};
  recognition.onprepare=()=>{if(session!==s)return;state(op,'preparing');tell(op,'Preparing private speech in the background. You can speak as soon as Listening appears.');};
  recognition.onprocessing=()=>{if(session!==s)return;clearRunTimers(s);s.button?.classList.remove('recording');s.button?.classList.add('reconnecting');state(op,'processing');s.activityTimer=setTimeout(()=>{if(session===s)fail('Device transcription took too long. Your previous writing is kept.');},120000);update();};
  recognition.onrefining=()=>{if(session!==s)return;clearRunTimers(s);state(op,'refining');tell(op,'Improving your transcription privately…');update();s.activityTimer=setTimeout(()=>{if(session===s)fail('Private accuracy pass timed out. Your live text is kept.');},50000);};
  recognition.onrefinement=outcome=>{if(session!==s)return;if(outcome==='improved')tell(op,'Improved privately. Undo restores the live transcription.');else if(outcome==='limit')tell(op,'Live text kept. For higher accuracy, dictate in sections under five minutes.');else if(outcome==='kept')tell(op,'Live transcription kept. Use Review to check uncertain words.');};
  recognition.onbacklog=()=>tell(op,'This device is catching up with your recording. Finishing the captured phrases now.');
  recognition.onresult=e=>{
   if(session!==s||!dictationRequested)return;
   if(!valid(op)){dismiss();return;}
   if(field.value!==s.lastValue){stop();return;}
   // A speech run can carry multiple final segments plus a changing
   // interim tail. Rebuild from the returned list; do not lock after
   // the first final segment or append the same earlier segments twice.
   const segments=Array.from(e.results||[],result=>({text:result[0]?.transcript?.trim()||'',final:result.isFinal}));
   const spoken=recognition.streaming?segments.map(result=>result.text).filter(Boolean).join(' '):op.continuous
    ? segments.reduce((out,result)=>{
      if(!result.text)return out;
      // Some engines repeat a growing phrase rather than returning
      // disjoint chunks. Keep its expanded wording only once.
      if(!out||result.text.toLowerCase().startsWith(out.toLowerCase()+' '))return result.text;
      return out+' '+result.text;
     },'')
    : (segments.findLast(result=>result.final&&result.text)?.text||segments.map(result=>result.text).filter(Boolean).join(' '));
   if(!spoken)return;
   // Repeated identical results are not evidence that a stalled engine
   // has recovered. In particular, don't keep a dead session alive.
   if(!recognition.local&&!s.stopping&&(spoken!==s.lastSpoken||segments.filter(result=>result.final).length!==s.finalCount))armActivityTimeout();
   s.lastSpoken=spoken;s.finalCount=segments.filter(result=>result.final).length;
   s.finalReceived||=segments.some(result=>result.final&&result.text);
   let text=formatSpokenPunctuation(transcriptCase(spoken,before.slice(0,startAt)));
   if(startAt===end&&startAt>0&&!/\s$/.test(before.slice(0,startAt))&&!/^[,.;:!?]/.test(text))text=' '+text;
   if(end<before.length&&!/^\s|^[,.;:!?]/.test(before.slice(end)))text+=' ';
   if(Number.isFinite(op.maxLength))text=text.slice(0,Math.max(0,op.maxLength-before.length+(end-startAt)));
   if(e.refined&&before.slice(0,startAt)+text+before.slice(end)!==field.value)op.preRefinement={value:field.value,insertEnd:op.insertEnd};
   s.insertEnd=startAt+text.length;op.insertEnd=s.insertEnd;
   const next=before.slice(0,startAt)+text+before.slice(end);
   if(next!==field.value)commit(s,next,s.insertEnd,s.insertEnd);
   op.lastValue=field.value;
   toolbar?.setAttribute('aria-label',segments.at(-1)?.final?'Dictation corrections':`Dictation in progress: ${spoken}`);
   update();
  };
  recognition.onerror=e=>{if(session!==s)return;
   if(s.stopping&&!recognition.local){finishRun(s);return;}
   if(recognition.local){if(e.error==='no-speech'){tell(op,'Microphone audio received, but no words were recognised. Tap Dictate to retry.');return;}if(e.error==='quiet-speech'){tell(op,'The microphone signal was very quiet. Speak closer to the microphone and tap Dictate again.');return;}if(e.error==='audio-capture'){fail('No microphone audio reached Ringbound. Check that the microphone is enabled and tap Dictate to retry.');return;}fail(e.error==='not-allowed'?'Allow microphone access to use Dictate.':'Private transcription could not finish. Your visible words are kept. Tap Dictate to retry or use the keyboard microphone.');return;}
   if(op.awaitRelease&&!s.finalReceived&&['aborted','audio-capture'].includes(e.error)&&attempt<2){
    session=null;clearRunTimers(s);release(s,true);
    op.button?.classList.add('reconnecting');state(op,'reconnecting');update();
    const again=()=>{if(!dictationRequested||requestId!==id||!valid(op))return;restartTimer=setTimeout(()=>{restartTimer=null;launch(op,id,Constructor,attempt+1);},100);};
    if(releasing)releasing.resume=again;else again();return;
   }
   const denied=e.error==='not-allowed'||e.error==='service-not-allowed',terminal=denied||['audio-capture','network','language-not-supported','bad-grammar'].includes(e.error);if(!terminal&&e.error!=='no-speech'){fail('Dictation was interrupted. Your words are kept. Tap Dictate to retry or use the keyboard microphone.');return;}if(terminal){const message=denied?'Allow microphone and speech recognition in browser settings, or use the keyboard microphone.':e.error==='audio-capture'?'The microphone is unavailable. Use the keyboard microphone or check microphone access.':e.error==='network'?'Speech recognition needs a working network connection.':'Speech recognition could not start in this browser. Use the keyboard microphone.';fail(message);}};
  recognition.onend=()=>finishRun(s);if(op.focusField)field.focus({preventScroll:true});ensureToolbar();update();
  // Arm before start: some engines dispatch onstart synchronously.
  s.startTimer=setTimeout(()=>{if(session!==s||s.started)return;fail('Dictation did not start. Tap Dictate to retry or use the keyboard microphone.');},op.startTimeoutMs);
  try{recognition.start();}catch(e){
   // A browser may still be releasing the previous microphone after a
   // field switch. Retry the same operation, never the preceding field.
   if(e.name==='InvalidStateError'&&attempt<3&&valid(op)&&id===requestId){
    clearRunTimers(s);session=null;recognition.onresult=recognition.onerror=recognition.onend=recognition.onstart=null;
    op.button?.classList.add('reconnecting');state(op,'reconnecting');update();
    restartTimer=setTimeout(()=>{restartTimer=null;launch(op,id,Constructor,attempt+1);},250*(attempt+1));return;
   }
   fail(e.name==='NotAllowedError'?'Allow microphone and speech recognition in browser settings.':'Speech recognition could not start. Use the keyboard microphone.');}
 }
 function start(field,button,{focusField=true,awaitRelease=false,preferNative=false,preferLocal=prefersKeyboardDictation(),requireLocal=prefersKeyboardDictation()||!!field?.closest?.('[data-diary]'),onStateChange=null,onMessage=null,toolbarHost=null,focusScope=null,isActive=null,maxLength=Infinity,continuous=false,singleUtterance=false,enhanceLong=false,startTimeoutMs=15000,inactivityMs=25000}={}){
 if(dictationRequested&&review?.field===field&&review.button===button){
  const s=session;
  if(s?.recognition.streaming){
   if(s.recognition.phase==='finishing'){clearRunTimers(s);state(s.op,'starting');s.startTimer=setTimeout(()=>{if(session===s&&s.recognition.phase==='starting')fail('The microphone did not restart. Tap Dictate to retry.');},s.op.startTimeoutMs);s.recognition.resume();update();}
   else s.recognition.stop();
   return;
  }
  if(s?.recognition.local){if(s.recognition.phase==='recording'){s.recognition.stop();return;}stop();return;}
  if(s){
   if(s.stopping){s.restartAfterFinish=!s.restartAfterFinish;state(s.op,s.restartAfterFinish?'reconnecting':'processing');update();return;}
   s.stopping=true;clearRunTimers(s);s.button?.classList.remove('recording');state(s.op,'processing');update();
   // Let the browser deliver its final words after stop(), without accepting
   // callbacks for another field. A quick third tap queues a fresh start.
   s.activityTimer=setTimeout(()=>{if(session===s){try{s.recognition.abort?.();}catch{}finishRun(s);}},1500);
   try{s.recognition.stop();}catch{finishRun(s);}return;
  }
  stop();return;
 }if(review&&review.field!==field)dismiss();else if(dictationRequested)stop();if(!field?.isConnected){toast('Tap a writing field first.');return;}
 if(preferNative){
  dismiss();field.setAttribute('inputmode','text');field.focus({preventScroll:true});
  button?.setAttribute('aria-pressed','false');state({onStateChange},'native');
  tell({onMessage},keyboardDictationHint);return 'native';
 }
 let Constructor;try{if(preferLocal||requireLocal)Constructor=getLocal();else Constructor=Recognition()||getLocal();}catch{}if(!Constructor){button?.setAttribute('aria-pressed','false');state({onStateChange},'error');tell({onMessage},requireLocal?'Private dictation is unavailable on this device. Choose Type and use your keyboard microphone if you wish.':'Speech dictation is unavailable in this browser. Use the keyboard microphone.');if(focusField)field.focus({preventScroll:true});return;}const startAt=field.selectionStart??field.value.length,end=field.selectionEnd??startAt;const op={field,button,focusField,awaitRelease,preferLocal,requireLocal,onStateChange,onMessage,toolbarHost,focusScope,isActive,maxLength:Number.isFinite(maxLength)?maxLength:(field.maxLength>=0?field.maxLength:Infinity),continuous,singleUtterance,enhanceLong,startTimeoutMs,inactivityMs,before:field.value,start:startAt,end,lastValue:field.value,insertEnd:startAt,identity:identity(),Constructor};review=op;dictationRequested=true;requestId++;emptyEnds=0;state(op,'starting');if(focusField)field.focus({preventScroll:true});
 const id=requestId;
 if(releasing){
  button?.classList.add('reconnecting');state(op,'reconnecting');update();
  releasing.resume=()=>{if(dictationRequested&&id===requestId&&valid(op))launch(op,id,Constructor);};
 }else launch(op,id,Constructor);
 }
 document.addEventListener('beforeinput',e=>{if(!writing&&session?.field===e.target)stop();},{capture:true,signal});document.addEventListener('input',e=>{if(!writing&&review?.field===e.target){stop();update();}},{capture:true,signal});document.addEventListener('selectionchange',()=>{if(review&&!session)update();},{signal});document.addEventListener('focusin',e=>{if(review&&e.target!==review.field&&!review.button?.contains(e.target)&&!review.toolbarHost?.contains?.(e.target)&&!review.focusScope?.contains?.(e.target)&&!toolbar?.contains(e.target))dismiss();},{signal});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')stop();},{signal});
 const api={start,stop,dismiss,warmIfPreviouslyUsed,isWritingField(field){return writing&&review?.field===field&&valid(review);},dismissField(field){if(review?.field===field)dismiss();},dismissWithin(root){if(review&&root.contains(review.field))dismiss();},destroy(){dismiss();if(releasing){clearTimeout(releasing.timer);releasing.r.onend=null;releasing=null;}controller.abort();LocalEngine?.releaseIdle?.();if(owners.get(document)===api)owners.delete(document);}};owners.set(document,api);return api;
}

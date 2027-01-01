// Explicit, reviewable speech entry for task fields. No recording on open.
export function repeatLabel(rule){
 if(!rule)return 'None';
 if(rule.weekday!==undefined)return 'Every '+(rule.interval===1?'':rule.interval+' weeks on ')+['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][rule.weekday];
 if(rule.dayOfMonth!==undefined)return 'Day '+rule.dayOfMonth+' of every '+(rule.interval===1?'month':rule.interval+' months');
 return 'Every '+(rule.interval===1?rule.unit:rule.interval+' '+rule.unit+'s');
}
export function reminderLabel(minutes){
 if(minutes===null)return 'None';
 if(minutes===0)return 'At the time';
 const n=minutes%1440===0?minutes/1440:minutes%60===0?minutes/60:minutes;
 const u=minutes%1440===0?'day':minutes%60===0?'hour':'minute';
 return n+' '+u+(n===1?'':'s')+' before';
}
export function openTaskVoiceDialog({title,example,parse,describe,dictation,onConfirm,onManual,isCurrent=()=>true}){
 const prior=document.activeElement,dialog=document.createElement('dialog');
 dialog.className='rb-task-voice';dialog.setAttribute('aria-label',title);
 dialog.innerHTML='<header><h2></h2><button type="button" aria-label="Cancel" data-voice-cancel>×</button></header><p data-voice-example></p><label>Recognised words<textarea rows="2" maxlength="200" inputmode="none" data-voice-phrase data-no-writing-tools></textarea></label><div class="rb-task-voice-actions"><button type="button" class="primary" data-voice-mic aria-pressed="false">🎙 Dictate</button><button type="button" data-voice-type>Type phrase</button></div><p role="status" data-voice-status></p><output aria-live="polite" data-voice-preview></output><footer><button type="button" data-voice-manual>Edit manually</button><button type="button" data-voice-cancel>Cancel</button><button type="button" class="primary" data-voice-confirm disabled>Confirm</button></footer>';
 const q=s=>dialog.querySelector(s),field=q('[data-voice-phrase]'),mic=q('[data-voice-mic]'),status=q('[data-voice-status]'),preview=q('[data-voice-preview]'),confirm=q('[data-voice-confirm]');
 q('h2').textContent=title;q('[data-voice-example]').textContent=example;
 let active=false,closed=false,result=null;
 const refresh=()=>{result=field.value.trim()?parse(field.value):null;preview.textContent=result?(result.ok?describe(result):result.error||'Please clarify the phrase.'):'Your interpretation will appear here.';preview.dataset.valid=String(!!result?.ok);confirm.disabled=active||!result?.ok;};
 const finish=(action)=>{if(closed)return;closed=true;dictation?.dismissField(field);dialog.close();dialog.remove();if(prior?.isConnected)prior.focus({preventScroll:true});if(isCurrent()){if(action==='confirm'&&result?.ok)onConfirm(result);if(action==='manual')onManual?.();}};
 field.addEventListener('input',refresh);
 mic.addEventListener('click',()=>{
  if(!dictation){status.textContent='Speech recognition is unavailable. Type the phrase or edit manually.';return;}
  if(!active){field.value='';field.setAttribute('inputmode','none');field.setSelectionRange(0,0);refresh();}
  dictation.start(field,mic,{focusField:false,singleUtterance:true,continuous:false,maxLength:200,toolbarHost:dialog,focusScope:dialog,isActive:()=>!closed&&dialog.open&&isCurrent(),
   onMessage:m=>{if(!closed)status.textContent=m;},
   onStateChange:s=>{if(closed)return;active=['starting','preparing','listening','reconnecting','processing','refining'].includes(s);mic.textContent=active?'■ Stop':'🎙 Dictate';mic.setAttribute('aria-pressed',String(active));status.textContent=active?(s==='listening'?'Listening… tap Stop when finished.':'Preparing or finishing speech…'):s==='error'?'Speech unavailable. Type the phrase or edit manually.':'';refresh();}
  });
 });
 q('[data-voice-type]').addEventListener('click',()=>{dictation?.dismissField(field);field.setAttribute('inputmode','text');field.blur();field.focus({preventScroll:true});});
 dialog.querySelectorAll('[data-voice-cancel]').forEach(b=>b.addEventListener('click',()=>finish('cancel')));
 q('[data-voice-manual]').addEventListener('click',()=>finish('manual'));
 confirm.addEventListener('click',()=>{if(!active&&result?.ok)finish('confirm');});
 dialog.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();finish('cancel');});
 dialog.addEventListener('close',()=>finish('cancel'),{once:true});
 refresh();document.body.append(dialog);dialog.showModal();mic.focus({preventScroll:true});
}

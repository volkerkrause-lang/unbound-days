// Contextual help is static copy only: no notebook data is spoken or sent.
export const calendarDayHelp = Object.freeze({
  date: {title:'Date and Today',text:'Use the arrows to move between days. Tap the Today bookmark to return to today. Choose Week, Month or Year to look further ahead.'},
  weather: {title:'Weather',text:'See the forecast for your chosen location. Tap the weather badge to change the location or see more detail.'},
  open: {title:'Open the Day',text:'Take a moment to look ahead. Review your schedule, choose three priorities and plan what matters today.'},
  close: {title:'Close the Day',text:'Celebrate completed tasks, carry unfinished work forward, and reflect on how your day went.'},
  priorities: {title:'Three priorities',text:'Focus on what matters most. Write a priority or pick a task in Open the Day. Tick it off when finished. Use the return arrow to move a linked task back to To-Do. Collapse this section whenever you like.'},
  writing: {title:'Writing tools',text:'Choose Pen to handwrite with a stylus, Dictate to speak, or Type to use the keyboard. Select the field you want to fill.'},
  rituals: {title:'Daily rituals',text:'Tick off recurring habits for this day and see your progress through the week. Tap a ritual to edit it or use the arrow to collapse this section.'},
  agenda: {title:'On the agenda',text:'View your appointments, reminders and birthdays. Tap an entry to open or edit it. Tap a location to open Google Maps. Add an appointment to plan something new.'},
  timeline: {title:'List or Timeline',text:'Choose List for a compact schedule or Timeline to see appointments in time order. Your chosen view is remembered.'},
  meal: {title:'Plan a meal',text:'Choose a saved recipe, create one with your preferred AI or find one online. Schedule it for this day. Use the shopping icon to open the ingredients for your planned meals.'},
  tasks: {title:'Things to do',text:'Add, edit or tick off tasks for this day. Tasks also appear in your To-Do list. Use the arrow to collapse this section without changing any tasks.'},
  sync: {title:'Task sync check',text:'Check whether the calendar tasks on this device match the cloud, and whether Google Tasks is connected. It is a diagnostic check, not a way to complete or delete tasks.'},
  notes: {title:'Notes',text:'Capture thoughts for this day. Type in the notes area or use the drawing icon to handwrite or sketch. Your notes stay with this date.'},
  highlight: {title:'Calendar highlighter',text:'Highlight parts of your calendar like a paper notebook. Pick a colour, draw, then tap Done. Undo, redo or erase highlights without changing your appointments.'},
  shopping: {title:'Shopping List',text:'Open the shopping checklist for this day. Use the date icon to reschedule it or the remove icon to take it off the calendar without deleting your list.'},
  shared: {title:'Shared notes',text:'Open a shared note pinned to this date. Changes made by you or collaborators appear in the shared note.'},
});
const escapeText = input => String(input).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function featureHelpIcon(id, extraClass='') {
  const item=calendarDayHelp[id];
  if(!item)return '';
  return `<button type="button" class="feature-help-trigger ${escapeText(extraClass)}" data-feature-help="${escapeText(id)}" aria-label="Help: ${escapeText(item.title)}" aria-haspopup="dialog" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01" stroke-linecap="round"/></svg></button>`;
}
// The UI depends only on this adapter; an audio-file adapter can replace it.
export function createHelpNarrator(host=globalThis,onState=()=>{}) {
  const engine=host.speechSynthesis, Speech=host.SpeechSynthesisUtterance;
  const supported=!!(engine&&Speech);
  let active=null, state='idle';
  const set=value=>{state=value;onState(value);};
  const stop=()=>{const was=active;active=null;if(was){try{engine.cancel();}catch{}}set('idle');};
  function play(text){
    stop();
    if(!supported){set('unavailable');return false;}
    try{
      const utterance=new Speech(text);active=utterance;utterance.lang='en-GB';utterance.rate=.94;
      utterance.onstart=()=>{if(active===utterance)set('playing');};
      utterance.onend=()=>{if(active===utterance){active=null;set('ended');}};
      utterance.onerror=()=>{if(active===utterance){active=null;set('unavailable');}};
      if(engine.paused)engine.resume();set('playing');engine.speak(utterance);return true;
    }catch{active=null;set('unavailable');return false;}
  }
  function pause(){if(!active||state!=='playing')return;try{engine.pause();set('paused');}catch{stop();}}
  function resume(){if(!active||state!=='paused')return;try{engine.resume();set('playing');}catch{stop();}}
  return {play,stop,pause,resume,get isPlaying(){return state==='playing';},get state(){return state;},isSupported:supported};
}
export function installFeatureHelp(doc=document,win=window) {
  let anchor=null,panel=null,overlay=null,pinned=false,closeTimer=0,ignoreFocus=false,mobile=false;
  const narrator=createHelpNarrator(win,updateAudio);
  const selector='[data-feature-help]';
  const within=(node,target)=>!!node&&!!target&&node.contains(target);
  const narrow=()=>win.matchMedia('(max-width: 600px)').matches;
  const hover=()=>win.matchMedia('(any-hover: hover)').matches;
  function updateAudio(state){
    if(!panel)return;
    const status=panel.querySelector('[data-help-status]'), listen=panel.querySelector('[data-help-listen]'), pause=panel.querySelector('[data-help-pause]'),stop=panel.querySelector('[data-help-stop]');
    const unavailable=state==='unavailable'||!narrator.isSupported;
    status.textContent=unavailable?'Audio is unavailable. You can still read the explanation.':state==='playing'?'Playing explanation':state==='paused'?'Paused':state==='ended'?'Finished. Listen again if you like.':'';
    listen.hidden=unavailable||state==='playing'||state==='paused';listen.textContent=state==='ended'?'Replay':'Listen';
    pause.hidden=unavailable||!['playing','paused'].includes(state);pause.textContent=state==='paused'?'Resume':'Pause';
    stop.hidden=unavailable||!['playing','paused'].includes(state);
  }
  function position(){
    if(!panel||!anchor||mobile)return;
    const r=anchor.getBoundingClientRect(),width=panel.offsetWidth,height=panel.offsetHeight;
    panel.style.left=Math.max(8,Math.min(win.innerWidth-width-8,r.left+r.width/2-width/2))+'px';
    const below=r.bottom+7;
    panel.style.top=Math.max(8,Math.min(win.innerHeight-height-8,below+height<=win.innerHeight-8?below:r.top-height-7))+'px';
  }
  function close(restore=false){
    win.clearTimeout(closeTimer);closeTimer=0;
    const old=anchor;anchor=null;narrator.stop();panel?.remove();overlay?.remove();panel=overlay=null;pinned=false;
    if(old){old.setAttribute('aria-expanded','false');old.removeAttribute('aria-controls');}
    if(restore&&old?.isConnected){ignoreFocus=true;old.focus({preventScroll:true});ignoreFocus=false;}
  }
  function show(button,{pin=false,auto=false}={}){
    const item=calendarDayHelp[button.dataset.featureHelp]; if(!item)return;
    win.clearTimeout(closeTimer);
    if(anchor===button&&panel){if(pin)pinned=true;return;}
    close();anchor=button;pinned=pin;mobile=narrow();
    panel=doc.createElement('section');panel.className='feature-help-panel'+(mobile?' feature-help-sheet':'');panel.id='feature-help-popover';panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','feature-help-title');panel.setAttribute('aria-describedby','feature-help-description');
    if(mobile){panel.setAttribute('aria-modal','true');overlay=doc.createElement('div');overlay.className='feature-help-scrim';overlay.addEventListener('click',()=>close(true));doc.body.append(overlay);}
    panel.innerHTML=`<div class="feature-help-head"><span class="feature-help-kicker">Your Unbound guide</span><button type="button" data-help-close aria-label="Close explanation">×</button></div><h2 id="feature-help-title">${escapeText(item.title)}</h2><p id="feature-help-description">${escapeText(item.text)}</p><div class="feature-help-audio"><button type="button" data-help-listen>Listen</button><button type="button" data-help-pause hidden>Pause</button><button type="button" data-help-stop hidden>Stop</button></div><div class="feature-help-status" data-help-status role="status" aria-live="polite"></div>`;
    doc.body.append(panel);anchor.setAttribute('aria-controls',panel.id);anchor.setAttribute('aria-expanded','true');
    panel.querySelector('[data-help-close]').addEventListener('click',()=>close(true));
    panel.querySelector('[data-help-listen]').addEventListener('click',()=>{pinned=true;narrator.play(item.text);});
    panel.querySelector('[data-help-pause]').addEventListener('click',()=>narrator.state==='paused'?narrator.resume():narrator.pause());
    panel.querySelector('[data-help-stop]').addEventListener('click',()=>narrator.stop());
    panel.addEventListener('pointerenter',()=>win.clearTimeout(closeTimer));
    panel.addEventListener('pointerleave',e=>{if(!within(anchor,e.relatedTarget))scheduleClose();});
    updateAudio(narrator.isSupported?'idle':'unavailable');position();
    if(auto)narrator.play(item.text);
    if(mobile)panel.querySelector('[data-help-close]').focus({preventScroll:true});
  }
  function scheduleClose(){win.clearTimeout(closeTimer);if(!pinned)closeTimer=win.setTimeout(()=>{if(!within(panel,doc.activeElement)&&doc.activeElement!==anchor)close();},260);}
  doc.addEventListener('pointerover',e=>{const button=e.target.closest?.(selector);if(button&&e.pointerType==='mouse'&&hover()&&!narrow()){win.clearTimeout(closeTimer);if(!within(button,e.relatedTarget))show(button);}});
  doc.addEventListener('pointerout',e=>{const button=e.target.closest?.(selector);if(button===anchor&&!within(button,e.relatedTarget)&&!within(panel,e.relatedTarget))scheduleClose();});
  doc.addEventListener('focusin',e=>{const button=e.target.closest?.(selector);if(button&&!ignoreFocus&&!narrow())show(button);else if(panel&&!within(panel,e.target)&&button!==anchor&&!pinned)close();});
  doc.addEventListener('click',e=>{
    const button=e.target.closest?.(selector);
    if(button){e.preventDefault();e.stopPropagation();if(anchor===button&&pinned){close();return;}show(button,{pin:true,auto:narrow()});if(!mobile)panel?.querySelector('[data-help-listen]:not([hidden]),[data-help-close]')?.focus({preventScroll:true});return;}
    if(panel&&!within(panel,e.target)&&!within(overlay,e.target))close();
  },true);
  doc.addEventListener('keydown',e=>{
    if(!panel)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);return;}
    if(e.key==='Tab'&&mobile){
      const buttons=[...panel.querySelectorAll('button:not([hidden])')],first=buttons[0],last=buttons.at(-1);
      if(e.shiftKey&&doc.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&doc.activeElement===last){e.preventDefault();first.focus();}
    }
  },true);
  win.addEventListener('resize',()=>{if(panel&&mobile!==narrow())close();else position();});
  win.addEventListener('scroll',position,true);
  win.addEventListener('pagehide',()=>close());
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)close();});
  const observer=new win.MutationObserver(()=>{if(anchor&&!anchor.isConnected)close();});
  observer.observe(doc.body,{childList:true,subtree:true});
  return {close};
}

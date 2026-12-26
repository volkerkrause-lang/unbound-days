// Contextual help is static copy only: no notebook data is spoken or sent.
export const CLOSE_DAY_AUDIO=new URL("./assets/narration/close-the-day.mp3?v=1a9d3cc2",import.meta.url).href;
export const OPEN_DAY_AUDIO=new URL("./assets/narration/open-the-day.mp3?v=580c3d04",import.meta.url).href;
export const OPEN_DAY_TRANSCRIPT=Object.freeze([
  "Let's start by having a look at how to use your calendar in Ringbound.",
  "When you tap on Today, your notebook opens on the day view. The idea here is to start your morning with a little routine that we call Open the Day.",
  "The first thing you might want to do is look ahead.",
  "If you've connected Ringbound to Google Calendar, or one of the other supported calendars, your appointments will automatically appear in your notebook.",
  "The Look Ahead feature allows you to see what's coming up over the next week, the next month, or any period of time you choose.",
  "If there's a particular event that's important to you, you can pin it to your day page. Ringbound will then display a countdown, showing you how much time you have until that event. I think this is a particularly nice way of keeping important upcoming events in focus.",
  "Next, we move on to What's on Today.",
  "Here, you can see your appointments in the calendar, the tasks you've set yourself for today, any reminders you've previously set, and your daily rituals.",
  "Daily rituals are things you'd like to turn into habits over time. This could be going to the gym three times a week, reading a few pages of a book, or simply taking some time for yourself.",
  "We then have a look at yesterday. Perhaps there were a few things you didn't quite manage to finish. You can review those tasks and decide which ones you'd like to carry forward into today.",
  "Next, it's time to make a plan.",
  "In Ringbound, we encourage you to choose three priorities for the day. These are the three things you'd particularly like to achieve. Of course, you may have many other things to do, but choosing just three helps you focus on what really matters.",
  "And finally, there's your intention for the day.",
  "This is a little opportunity to think about what you'd like your day to look like. It doesn't necessarily have to be something you want to achieve. It could simply be how you'd like to approach the day, how you'd like to feel, or something you'd like to be more mindful of.",
  "And that's it. You've opened your day.",
  "It only takes a few minutes, but the idea is to start your day with a little more clarity, a sense of direction, and, hopefully, a little less stress."
]);
export const calendarDayHelp = Object.freeze({
  date: {title:'Date and Today',text:'Use the arrows to move between days. Tap the Today bookmark to return to today. Choose Week, Month or Year to look further ahead.'},
  weather: {title:'Weather',text:'See the forecast for your chosen location. Tap the weather badge to change the location or see more detail.'},
  open: {title:'Open the Day',text:'Start your morning with Look Ahead, today’s appointments, tasks, reminders and Daily Rituals. Carry forward unfinished tasks, choose three priorities and set an intention for the day.',audio:OPEN_DAY_AUDIO,transcript:OPEN_DAY_TRANSCRIPT},
  close: {title:'Close the Day',text:'Take a few moments to bring your day to a thoughtful conclusion.',bullets:Object.freeze([
    "Look back: Review and appreciate what you've accomplished.",
    'Unfinished tasks: Carry them forward to tomorrow, move them to another day or simply let them go.',
    'Reflect: Write a little something about your day. A single line to remember.'
  ]),ending:'Finish your day with a clearer mind and a sense of perspective.',audio:CLOSE_DAY_AUDIO,compactAudio:true},
  priorities: {title:'Three priorities',text:'Focus on what matters most. Write a priority or pick a task in Open the Day. Tick it off when finished. Use the return arrow to move a linked task back to To-Do. Collapse this section whenever you like.'},
  writing: {title:'Writing tools',text:'Tap a writing field for Pen, Dictate and Type. On iPad or iPhone, tap Dictate and then the microphone on the system keyboard. On supported other browsers, Dictate starts the microphone.'},
  rituals: {title:'Daily rituals',text:'Tick off recurring habits for this day and see your progress through the week. For a habit you do several times a day, tick one box each time. Tap Progress to see weekly and monthly results, streaks and trends. Tap a ritual to edit it or use the arrow to collapse this section.'},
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
// Settings explanations never contain account fields, notebook entries or credentials.
export const settingsHelp=Object.freeze({
  'account-sync':{title:'Sync & backup',text:'See whether your notebook is safely synced. If changes need attention, review the versions before deciding which to keep. Sync check compares dated task counts and shows connection status without exposing task titles.'},
  'account-backup':{title:'Notebook copies',text:'Export a notebook file as a recovery copy. Import legacy notebook is for moving an older notebook into a new account; it is not needed for normal synchronisation.'},
  'account-profile':{title:'Personal details',text:'Update your email address or password here. Email changes may require confirmation. To change your password, enter your current password as well.'},
  'account-security':{title:'Account security',text:'Deleting your account permanently removes its live cloud notebook. Export a recovery copy first. Your separate Google Drive backups are not removed automatically.'},
  'settings-handwriting':{title:'Handwriting',text:'Switch finger drawing on to draw with your finger. Switch it off for Apple Pencil or S Pen palm rejection. This does not affect your saved writing.'},
  'settings-birthdays':{title:'Birthdays',text:'Import confirmed birth years or, with permission, read birth dates from Google Contacts to display ages on existing birthdays. No additional calendar events are created.'},
  'settings-ai':{title:'My AI',text:'Choose the AI assistant you already use. Ringbound prepares prompts and opens that service; it does not need you to buy another AI subscription.'},
  'settings-tasks':{title:'Tasks',text:'Choose the list that opens first. Sync Google Tasks sends and receives changes through your connected Google account. Task sync details shows connection information.'},
  'settings-google':{title:'Google connections',text:'Connect Google Calendar, Tasks and Drive. Choose visible calendars, the calendar for new appointments and automatic backup. Reconnect only if needed.'},
  'settings-notifications':{title:'Background notifications',text:'Reminders work while Ringbound is open. Notifications when the app is closed are not available yet; the options are shown disabled until setup is ready.'},
  'settings-backup':{title:'Backup & recovery',text:'Connect a backup provider, check other devices, export a recovery file or restore a previous copy. Always keep an export before restoring or clearing browser data.'},
  'settings-guide':{title:'Notebook guide',text:'Open How to Use for a short guide to writing, navigating the notebook, Google connections and installing Ringbound on your home screen.'},
});
export const plannerFeatureHelp=Object.freeze({
  'todo-task':{title:'Task',text:'Add something you want to get done. Choose today, tomorrow or another date to put it in the calendar, or leave the date blank to keep it only in this task list.'},
  'todo-reminder':{title:'Reminder',text:'Add something you need to remember, choose a date and time, and save it to your calendar. You can review it on the day it is due.'},
  'todo-ritual':{title:'Ritual',text:'Create a habit you want to repeat. Choose when it starts, how often it repeats (including every few days), and how many times per scheduled day. Tick each repetition in Daily Rituals on the calendar.'},
  'recipe-shopping-add':{title:'Add ingredients to Shopping List',text:'Add the ingredients you still need to your main Shopping List, alongside your other groceries. Items already in My kitchen or already on your list are not added again. This does not create a separate list.'},
  'recipe-shopping-share':{title:'Share meal shopping list',text:'Create a separate tickable list for this meal only, using the chosen portions. Share its photo and link via WhatsApp or email. Choose Can edit if others should tick or add items. Your main Shopping List stays unchanged.'},
  'recipe-ai':{title:'Create recipe with AI',text:'Tap Copy recipe prompt & open AI. Tell your AI what you would like to cook. Copy the recipe it creates, return to Ringbound and tap Paste recipe. Review it and save it to My cookbook.'},
  'recipe-web':{title:'Find recipes on the web',text:'Search for a recipe in your browser. When you find one you like, copy the recipe page link. Return to Ringbound and tap Paste link & import. Review the recipe and save it to My cookbook.'},
  'verdant-care':{title:'Plant by Plant',text:'Identify plants, create care routines and review today’s checks. Check the soil before watering. Still damp? Choose Later to postpone. Show care checks in your Ringbound calendar if you wish.',narration:'Plant by Plant helps you look after your plants and understand how they grow. Identify a new plant, discover its preferred growing conditions and create a personalised care routine. Check what needs attention today, plan upcoming care and keep a photographic journal of your plant’s progress. You can also bring plant care reminders into your Ringbound calendar, so you never have to remember everything yourself.'},
  'verdant-plan':{title:'Care plan',text:'Adjust or disable individual checks. A watering reminder means check the soil, not automatically water.',narration:'Your care plan helps you remember when to check your plant. Adjust watering, feeding and other care intervals to suit your plant and its surroundings. Remember that a watering reminder is an invitation to check the soil, not necessarily to water the plant.'},
  'verdant-journal':{title:'Plant journal',text:'Add a photo or observation and compare how your plant changes over time.',narration:'Use your plant journal to record changes over time. Add a photograph, note new growth or flowering, or record anything that concerns you. Looking back at earlier entries can help you understand how your plant responds to its environment and the care you give it.'},
  'verdant-ai':{title:'Analyse with your own AI',text:'Open your AI and take or attach the photo there. The instructions are copied for you. If you already took photos here, use Share photos + instructions when available. Copy the AI’s JSON reply, return to Ringbound and tap Paste result. Review before saving. Identity, health and toxicity are not guaranteed.'},
  'flashcards-ai':{title:'Create flashcards with AI',text:'Open your preferred AI with Ringbound’s ready-made prompt. Tell it what you want to learn and how many cards. Copy the flashcards it creates, return to Ringbound and tap Paste cards to create your new deck.'},
});
const helpContent={...calendarDayHelp,...settingsHelp,...plannerFeatureHelp};
const settingGlyphs={
  sync:'M3 10a9 9 0 0 1 15-5l2 3M20 3v5h-5M21 14a9 9 0 0 1-15 5l-2-3M4 21v-5h5',
  backup:'M4 8h16v12H4zM7 4h10l3 4M12 10v6m-3-3 3 3 3-3',
  profile:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8v-2a7 7 0 0 1 14 0v2',
  security:'M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6l-8-3Zm-3 9 2 2 4-4',
  pen:'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3',
  birthday:'M5 13h14v7H5zM7 10h10v3M12 5v5M12 2v1M5 16h14',
  ai:'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z',
  tasks:'M5 4h14v16H5zM8 9l1 1 2-2m2 1h3m-8 5 1 1 2-2m2 1h3',
  google:'M4 7h16v13H4zM4 11h16M8 3v6m8-6v6M8 15h2m4 0h2',
  bell:'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5ZM10 20h4',
  guide:'M4 4h7v16H4zM13 4h7v16h-7z',
};
export function settingsHeading(id,title,glyph){
 const path=settingGlyphs[glyph]||settingGlyphs.guide;
 return `<div class="hub-heading"><span class="hub-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></span><h3>${escapeText(title)}</h3>${featureHelpIcon(id)}</div>`;
}
const escapeText = input => String(input).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function featureHelpIcon(id, extraClass='', {inline=false,label=''}={}) {
  const item=helpContent[id];
  if(!item)return '';
  return `<button type="button" class="feature-help-trigger ${escapeText(extraClass)}" data-feature-help="${escapeText(id)}" aria-label="Help: ${escapeText(item.title)}" ${inline?'data-inline-feature-help':'aria-haspopup="dialog"'} aria-expanded="false">${label?`<span class="ritual-guide-label">${escapeText(label)}</span>`:''}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01" stroke-linecap="round"/></svg></button>`;
}
// Only an explicitly chosen recording creates an Audio instance. All other
// explanations retain the existing browser speech synthesis behaviour.
const activeNarrators=new WeakMap();
export function stopHelpNarration(host=globalThis){activeNarrators.get(host)?.();}
export function createHelpNarrator(host=globalThis,onState=()=>{}) {
  const engine=host.speechSynthesis, Speech=host.SpeechSynthesisUtterance;
  const supported=!!(engine&&Speech);
  let active=null, state='idle';
  const set=value=>{state=value;onState(value);};
  const supports=audio=>audio?typeof host.Audio==='function':supported;
  const relinquish=()=>{if(activeNarrators.get(host)===stop)activeNarrators.delete(host);};
  const stop=()=>{
    const was=active;active=null;relinquish();
    if(was){try{
      if(was.kind==='audio'){was.media.pause();was.media.removeAttribute('src');was.media.load();}
      else engine.cancel();
    }catch{}}
    set('idle');
  };
  function play(text,audio=null){
    stop();
    if(!supports(audio)){set('unavailable');return false;}
    activeNarrators.get(host)?.();activeNarrators.set(host,stop);
    if(typeof host.dispatchEvent==='function'&&typeof host.Event==='function')host.dispatchEvent(new host.Event('ringbound:help-playing'));
    try{
      if(audio){
        const media=new host.Audio(),record={kind:'audio',media};active=record;
        media.preload='none';media.src=audio;
        media.onplaying=()=>{if(active===record)set('playing');};
        media.onended=()=>{if(active===record){active=null;relinquish();set('ended');}};
        media.onerror=()=>{if(active===record){active=null;relinquish();set('unavailable');}};
        set('loading');
        const result=media.play();
        result?.then?.(()=>{if(active===record&&state==='loading')set('playing');}).catch(()=>{if(active===record){active=null;relinquish();set('unavailable');}});
        return true;
      }
      const utterance=new Speech(text),record={kind:'speech',media:utterance};active=record;utterance.lang='en-GB';utterance.rate=.94;
      utterance.onstart=()=>{if(active===record)set('playing');};
      utterance.onend=()=>{if(active===record){active=null;relinquish();set('ended');}};
      utterance.onerror=()=>{if(active===record){active=null;relinquish();set('unavailable');}};
      if(engine.paused)engine.resume();set('playing');engine.speak(utterance);return true;
    }catch{active=null;relinquish();set('unavailable');return false;}
  }
  function pause(){if(!active||state!=='playing')return;try{if(active.kind==='audio')active.media.pause();else engine.pause();set('paused');}catch{stop();}}
  function resume(){
    if(!active||state!=='paused')return;
    const record=active;
    try{
      if(record.kind==='audio'){set('loading');record.media.play()?.then?.(()=>{if(active===record)set('playing');}).catch(()=>{if(active===record){active=null;relinquish();set('unavailable');}});}
      else{engine.resume();set('playing');}
    }catch{stop();}
  }
  return {play,stop,pause,resume,supports,get isPlaying(){return state==='playing'||state==='loading';},get state(){return state;},get currentTime(){return active?.kind==='audio'?active.media.currentTime||0:0;},isSupported:supported};
}
export function helpCompactSummaryMarkup(item){
  return '<ul class="help-summary-points">'+(item.bullets||[]).map(text=>'<li>'+escapeText(text)+'</li>').join('')+'</ul><p class="help-summary-ending">'+escapeText(item.ending||'')+'</p>';
}
const narrationGlyph=playing=>playing
  ? '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg>'
  : '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6m2.5-8.5a8 8 0 0 1 0 11"/></svg>';
export function narrationToggleMarkup(attributes,title){
  const label='Listen: '+title;
  return '<button type="button" class="narration-icon-button" '+attributes+' aria-label="'+escapeText(label)+'" title="'+escapeText(label)+'" aria-pressed="false">'+narrationGlyph(false)+'</button>';
}
export function updateNarrationToggle(button,playing,title){
  const label=playing?'Stop narration':'Listen: '+title;
  button.setAttribute('aria-label',label);button.setAttribute('title',label);
  button.setAttribute('aria-pressed',String(playing));button.innerHTML=narrationGlyph(playing);
}
export function helpTranscriptMarkup(paragraphs){
  return '<details class="help-transcript"><summary>Read full transcript</summary><div>'+paragraphs.map(text=>'<p>'+escapeText(text)+'</p>').join('')+'</div></details>';
}
export const RITUAL_NARRATION_CUES=Object.freeze({
  open:Object.freeze([
    {at:0,target:'intro',label:'Open the Day'},
    {at:13.28,target:'lookahead',label:'Look Ahead'},
    {at:44.62,target:'today',label:"What's on Today"},
    {at:49.62,target:'tasks',label:"Today's tasks"},
    {at:56.12,target:'rituals',fallback:'today',label:'Daily Rituals'},
    {at:66.80,target:'yesterday',label:'From yesterday'},
    {at:76.37,target:'plan',label:'Make a plan'},
    {at:78.54,target:'priorities',label:'Your priorities'},
    {at:91.71,target:'intention',label:'Intention'},
    {at:107.26,target:'finish',label:'Begin my day'}
  ]),
  close:Object.freeze([
    {at:0,target:'intro',label:'Close the Day'},
    {at:4.80,target:'accomplished',label:'What you accomplished'},
    {at:15.07,target:'unfinished',label:'Anything unfinished?'},
    {at:25.68,target:'reflection',label:'A line to remember'},
    {at:42.53,target:'finish',label:'Finish my day'}
  ])
});
export function ritualNarrationCue(mode,seconds){
  return (RITUAL_NARRATION_CUES[mode]||[]).findLast(cue=>seconds>=cue.at)||null;
}
export function installFeatureHelp(doc=document,win=window) {
  let anchor=null,panel=null,overlay=null,pinned=false,closeTimer=0,ignoreFocus=false,mobile=false,inlineSlot=null,inlineSheet=null,inlineModal=null;
  const narrator=createHelpNarrator(win,updateAudio);
  let guideTimer=0,guideTarget=null,guideMarker=null,guideCue=null,manualScrollUntil=0,headerStop=null;
  const clearGuide=()=>{
    win.clearInterval(guideTimer);guideTimer=0;
    guideTarget?.classList.remove('ritual-guide-current');guideMarker?.remove();
    guideTarget=guideMarker=guideCue=null;
  };
  function updateHeaderStop(playing){
    if(!playing){headerStop?.remove();headerStop=null;return;}
    if(headerStop?.isConnected)return;
    const head=inlineModal?.querySelector('.modal-head'),close= head?.querySelector('[data-action="close-modal"]');
    if(!head||!close)return;
    headerStop=doc.createElement('button');headerStop.type='button';headerStop.className='ritual-header-stop';
    headerStop.setAttribute('aria-label','Stop narration');headerStop.title='Stop narration';
    headerStop.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg><span>Stop</span>';
    headerStop.addEventListener('click',()=>narrator.stop());
    close.before(headerStop);
  }
  function followGuide(){
    if(!inlineSheet||!inlineModal||narrator.state!=='playing')return;
    const cue=ritualNarrationCue(anchor?.dataset.featureHelp,narrator.currentTime);
    if(cue===guideCue&&(!cue||(guideTarget?.isConnected&&!guideTarget.closest('[hidden]'))))return;
    guideCue=cue;
    guideTarget?.classList.remove('ritual-guide-current');guideMarker?.remove();
    guideTarget=guideMarker=null;
    if(!cue)return;
    const locate=key=>inlineSheet.querySelector('[data-ritual-guide-target="'+key+'"]');
    const visible=node=>node&&!node.closest('[hidden]')&&node.getClientRects().length;
    let target=locate(cue.target);
    // Keep optional sections hidden if the user chose to hide them.
    if(!visible(target)&&cue.fallback)target=locate(cue.fallback);
    if(!visible(target))return;
    guideTarget=target;target.classList.add('ritual-guide-current');
    guideMarker=doc.createElement('div');guideMarker.className='ritual-guide-pointer';
    guideMarker.setAttribute('role','status');guideMarker.setAttribute('aria-live','polite');
    guideMarker.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v15m-6-6 6 6 6-6"/></svg><span>Now explaining: '+escapeText(cue.label)+'</span>';
    target.before(guideMarker);
    const editing=doc.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]');
    const recentScroll=win.performance.now()<manualScrollUntil;
    const modalRect=inlineModal.getBoundingClientRect(),header=inlineModal.querySelector('.modal-head')?.getBoundingClientRect();
    const top=Math.max(0,modalRect.top,header?.bottom||0)+8,bottom=Math.min(win.innerHeight,modalRect.bottom)-8;
    const markerRect=guideMarker.getBoundingClientRect();
    if(cue.target!=='intro'&&!editing&&!recentScroll&&(markerRect.top<top||markerRect.bottom+42>bottom)){
      const reduce=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
      inlineModal.scrollBy({top:markerRect.top-top-6,behavior:reduce?'instant':'smooth'});
    }
  }
  const userScroll=event=>{if(inlineModal?.contains(event.target))manualScrollUntil=win.performance.now()+3500;};
  doc.addEventListener('wheel',userScroll,{passive:true,capture:true});
  doc.addEventListener('touchmove',userScroll,{passive:true,capture:true});
  const selector='[data-feature-help]';
  const within=(node,target)=>!!node&&!!target&&node.contains(target);
  // A short touch landscape phone needs a bottom sheet as much as a
  // portrait phone. A desktop popover can cover its own tap target between
  // focus and the synthesized click, immediately dismissing the explanation.
  const narrow=()=>win.matchMedia('(max-width: 600px), (max-height: 500px) and (any-pointer: coarse)').matches;
  const hover=()=>win.matchMedia('(any-hover: hover)').matches;
  function updateAudio(state){
    if(!panel)return;
    const status=panel.querySelector('[data-help-status]'), listen=panel.querySelector('[data-help-listen]'), pause=panel.querySelector('[data-help-pause]'),stop=panel.querySelector('[data-help-stop]');
    const item=helpContent[anchor?.dataset.featureHelp],unavailable=state==='unavailable'||!narrator.supports(item?.audio);
    if(inlineSlot){
      const playing=['loading','playing'].includes(state);
      const focusWasListen=doc.activeElement===listen,focusWasStop=doc.activeElement===headerStop;
      updateHeaderStop(playing&&!unavailable);
      // Collapse the entire inline listening region once playback begins.
      // Its accessible text and Listen action return on Stop/end/error.
      // The sole active Stop remains reachable in the sticky title bar.
      inlineSlot.hidden=playing&&!unavailable;
      if(playing&&!unavailable)panel.querySelector('.ritual-inline-written').open=false;
      listen.hidden=unavailable||playing;listen.textContent='Listen';
      if(playing&&focusWasListen)headerStop?.focus({preventScroll:true});
      else if(!playing&&focusWasStop&&!unavailable)listen.focus({preventScroll:true});
      listen.setAttribute('aria-label','Listen');listen.setAttribute('aria-pressed','false');
      status.textContent=unavailable?'Audio unavailable. Read the explanation.':state==='loading'?'Loading narration…':state==='playing'?'Follow the arrow':state==='ended'?'Finished':'';
      if(state==='playing'){if(!guideTimer){followGuide();guideTimer=win.setInterval(followGuide,180);}}
      else clearGuide();
      return;
    }
    status.textContent=unavailable?'Audio is unavailable. You can still read the explanation.':state==='loading'?'Loading explanation…':state==='playing'?'Playing explanation':state==='paused'?'Paused':state==='ended'?'Finished. Listen again if you like.':'';
    if(listen.classList.contains('narration-icon-button')){listen.hidden=unavailable;updateNarrationToggle(listen,['loading','playing'].includes(state),item?.title||'Close the Day');return;}
    listen.hidden=unavailable||['loading','playing','paused'].includes(state);listen.textContent=state==='ended'?'Replay':'Listen';
    pause.hidden=unavailable||!['playing','paused'].includes(state);pause.textContent=state==='paused'?'Resume':'Pause';
    stop.hidden=unavailable||!['loading','playing','paused'].includes(state);
  }
  function position(){
    if(!panel||!anchor||mobile||inlineSlot)return;
    const r=anchor.getBoundingClientRect(),width=panel.offsetWidth,height=panel.offsetHeight;
    panel.style.left=Math.max(8,Math.min(win.innerWidth-width-8,r.left+r.width/2-width/2))+'px';
    const below=r.bottom+7;
    panel.style.top=Math.max(8,Math.min(win.innerHeight-height-8,below+height<=win.innerHeight-8?below:r.top-height-7))+'px';
  }
  function close(restore=false){
    win.clearTimeout(closeTimer);closeTimer=0;
    const old=anchor;anchor=null;clearGuide();manualScrollUntil=0;updateHeaderStop(false);narrator.stop();panel?.remove();overlay?.remove();panel=overlay=null;pinned=false;
    if(inlineSlot){inlineSlot.hidden=true;inlineSheet?.classList.remove('ritual-help-open');inlineModal?.classList.remove('ritual-help-open');}
    inlineSlot=inlineSheet=inlineModal=null;
    if(old){old.setAttribute('aria-expanded','false');old.removeAttribute('aria-controls');}
    if(restore&&old?.isConnected){ignoreFocus=true;old.focus({preventScroll:true});ignoreFocus=false;}
  }
  function show(button,{pin=false,auto=false}={}){
    const item=helpContent[button.dataset.featureHelp]; if(!item)return;
    win.clearTimeout(closeTimer);
    if(anchor===button&&panel){if(pin)pinned=true;return;}
    close();anchor=button;pinned=pin;
    // In an open daily ritual, help is part of the page, not a floating
    // popover. The independent panel can remain open while the user follows
    // the actual calendar controls and scrolls the notebook.
    if(button.hasAttribute('data-inline-feature-help')){
      inlineSheet=button.closest('[data-day-ritual-sheet]');
      inlineSlot=inlineSheet?.querySelector('[data-ritual-help-slot]')||null;
      inlineModal=inlineSlot?button.closest('dialog[open]'):null;
    }
    mobile=!inlineSlot&&narrow();
    panel=doc.createElement('section');panel.className='feature-help-panel'+(inlineSlot?' feature-help-inline':mobile?' feature-help-sheet':'');panel.id='feature-help-popover';panel.setAttribute('role',inlineSlot?'region':'dialog');panel.setAttribute('aria-labelledby','feature-help-title');panel.setAttribute('aria-describedby','feature-help-description');
    const container=inlineSlot||button.closest('dialog[open]')||doc.body;
    if(mobile){panel.setAttribute('aria-modal','true');overlay=doc.createElement('div');overlay.className='feature-help-scrim';overlay.addEventListener('click',()=>close(true));container.append(overlay);}
    if(inlineSlot){
      panel.innerHTML=`<span class="sr-only" id="feature-help-title">${escapeText(item.title)} narration</span><div class="ritual-inline-controls"><button type="button" data-help-listen aria-pressed="false">Listen</button><span data-help-status role="status" aria-live="polite"></span><button type="button" data-help-close aria-label="Close explanation">×</button></div><details class="ritual-inline-written"><summary>Read explanation</summary><div><p id="feature-help-description">${escapeText(item.text)}</p>${item.bullets?helpCompactSummaryMarkup(item):''}${item.transcript?helpTranscriptMarkup(item.transcript):''}</div></details>`;
    }else panel.innerHTML=`<div class="feature-help-head"><span class="feature-help-kicker">Your Ringbound guide</span><button type="button" data-help-close aria-label="Close explanation">×</button></div><h2 id="feature-help-title">${escapeText(item.title)}</h2><p id="feature-help-description">${escapeText(item.text)}</p>${item.bullets?helpCompactSummaryMarkup(item):''}<div class="feature-help-audio">${item.compactAudio?narrationToggleMarkup('data-help-listen',item.title):'<button type="button" data-help-listen>Listen</button><button type="button" data-help-pause hidden>Pause</button><button type="button" data-help-stop hidden>Stop</button>'}</div><div class="feature-help-status" data-help-status role="status" aria-live="polite"></div>${item.transcript?helpTranscriptMarkup(item.transcript):''}`;
    container.append(panel);
    if(inlineSlot){
      inlineSheet.classList.add('ritual-help-open');
      inlineModal?.classList.add('ritual-help-open');
      inlineSlot.hidden=false;
    }
    if(!inlineSlot&&container!==doc.body&&typeof panel.showPopover==='function'){
      panel.setAttribute('popover','manual');try{panel.showPopover();}catch{panel.removeAttribute('popover');}
    }
    anchor.setAttribute('aria-controls',panel.id);anchor.setAttribute('aria-expanded','true');
    panel.querySelector('[data-help-close]').addEventListener('click',()=>close(true));
    panel.querySelector('[data-help-listen]').addEventListener('click',()=>{pinned=true;if((inlineSlot||item.compactAudio)&&narrator.isPlaying)narrator.stop();else narrator.play(item.narration||item.text,item.audio);});
    panel.querySelector('[data-help-pause]')?.addEventListener('click',()=>narrator.state==='paused'?narrator.resume():narrator.pause());
    panel.querySelector('[data-help-stop]')?.addEventListener('click',()=>narrator.stop());
    panel.addEventListener('toggle',position,true);
    panel.addEventListener('pointerenter',()=>win.clearTimeout(closeTimer));
    panel.addEventListener('pointerleave',e=>{if(!within(anchor,e.relatedTarget))scheduleClose();});
    updateAudio(narrator.supports(item.audio)?'idle':'unavailable');position();
    if(auto&&!inlineSlot&&!item.audio)narrator.play(item.narration||item.text);
    if(mobile)panel.querySelector('[data-help-close]').focus({preventScroll:true});
  }
  function scheduleClose(){win.clearTimeout(closeTimer);if(!pinned)closeTimer=win.setTimeout(()=>{if(!within(panel,doc.activeElement)&&doc.activeElement!==anchor)close();},260);}
  doc.addEventListener('pointerover',e=>{const button=e.target.closest?.(selector);if(button&&!button.hasAttribute('data-inline-feature-help')&&e.pointerType==='mouse'&&hover()&&!narrow()){win.clearTimeout(closeTimer);if(!within(button,e.relatedTarget))show(button);}});
  doc.addEventListener('pointerout',e=>{const button=e.target.closest?.(selector);if(button===anchor&&!within(button,e.relatedTarget)&&!within(panel,e.relatedTarget))scheduleClose();});
  doc.addEventListener('focusin',e=>{const button=e.target.closest?.(selector);if(button&&!button.hasAttribute('data-inline-feature-help')&&!ignoreFocus&&!narrow())show(button);else if(panel&&!within(panel,e.target)&&button!==anchor&&!pinned)close();});
  doc.addEventListener('click',e=>{
    const button=e.target.closest?.(selector);
    if(button){e.preventDefault();e.stopPropagation();if(anchor===button&&pinned){close();return;}show(button,{pin:true,auto:narrow()});if(inlineSlot){
        const listen=panel?.querySelector('[data-help-listen]:not([hidden])')||panel?.querySelector('[data-help-close]');
        listen?.focus({preventScroll:true});
        // On compact screens the panel is in the document flow below the
        // artwork. Bring the controls into view rather than obscuring the
        // calendar with a second window.
        listen?.scrollIntoView({block:'nearest',inline:'nearest'});
      }else if(!mobile)panel?.querySelector('[data-help-listen]:not([hidden]),[data-help-close]')?.focus({preventScroll:true});return;}
    if(panel&&!inlineSlot&&!within(panel,e.target)&&!within(overlay,e.target))close();
  },true);
  doc.addEventListener('keydown',e=>{
    if(!panel)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);return;}
    if(e.key==='Tab'&&mobile){
      const buttons=[...panel.querySelectorAll('button:not([hidden]),summary')],first=buttons[0],last=buttons.at(-1);
      if(e.shiftKey&&doc.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&doc.activeElement===last){e.preventDefault();first.focus();}
    }
  },true);
  win.addEventListener('resize',()=>{if(inlineSlot)return;if(panel&&mobile!==narrow())close();else position();});
  win.addEventListener('scroll',position,true);
  win.addEventListener('pagehide',()=>close());
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)close();});
  const observer=new win.MutationObserver(()=>{if(anchor&&(!anchor.isConnected||anchor.closest('dialog:not([open])')))close();});
  observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  return {close,closePage(){if(!anchor?.closest('dialog[open]'))close();}};
}

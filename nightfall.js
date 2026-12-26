import {stopHelpNarration} from './feature-help.js?v=0.4.419';
import {nightfallStories,nightfallSounds} from './nightfall-catalogue.js?v=0.4.419';
import {createNightfallOffline} from './nightfall-offline.js?v=0.4.419';
import {createNightfallPlayer,readyMedia,TIMER_PRESETS,MAX_SOUND_LAYERS,DEFAULT_GAINS} from './nightfall-player.js?v=0.4.419';
import {nightfallPreferences,nightfallRecommendation,sharedNightfallPreferences} from './nightfall-preferences.js?v=0.4.419';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stories=nightfallStories||[],sounds=nightfallSounds||[],catalogue=[...stories,...sounds],byId=new Map(catalogue.map(a=>[a.id,a]));
const styleURL=new URL('./nightfall.css?v=0.4.419',import.meta.url).href;
const labels={tonight:'Tonight',stories:'Sleep Stories',sounds:'Sleep Sounds'};
const moodOptions=[['busy','My mind is too busy'],['stressful','I’ve had a stressful day'],['comfort','I need a little comfort'],['escape','I’d like to escape somewhere'],['sleepy','I’m ready to fall asleep']];
const formatTime=s=>Math.floor(Math.max(0,s)/60)+':'+String(Math.floor(Math.max(0,s)%60)).padStart(2,'0');
const galleryArt=(a,cls='')=>'<div class="nf-art '+cls+' nf-scene-'+esc(a.id)+'">'+(a.cover?'<img src="'+esc(a.cover)+'" alt="" loading="lazy" decoding="async">':'')+'<span class="nf-art-glow" aria-hidden="true"></span></div>';
const isStory=a=>stories.includes(a);
const formatSize=n=>Number.isFinite(n)&&n>0?(n/1048576).toFixed(n>=1048576?1:2)+' MB':'Size not yet confirmed';
const button=(action,label,extra='')=>'<button type="button" data-nf-action="'+action+'" '+extra+'>'+label+'</button>';
const pct=v=>Math.round(v*100);
export function createNightfall({openTool=()=>{},toast=()=>{},scope='unbound-days-v1',readRemote=()=>null,writeRemote=async()=>false,canSync=()=>false}={}){
 if(!document.querySelector('#nightfall-style')){const style=document.createElement('link');style.id='nightfall-style';style.rel='stylesheet';style.href=styleURL;document.head.append(style);}
 let owner=scope,allowed=true,root=null,visible=false,tab='tonight',filter='all',query='',mood='',message='',dark=false,back=false,expanded=false,viewSignature='',mediaSignature='',scrollAfterPlay=false;
 let prefs=read(),syncMeta=readMeta(),syncTimer=null,syncBusy=false,syncMessage='',syncConflict=false,downloads=new Set(),jobs=new Map(),statusScan=0,mini=null,overlay=null,channel=null;
 const client=globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2);
 const offline=createNightfallOffline({onChange:()=>void scanDownloads()});
 function read(){try{return nightfallPreferences(JSON.parse(localStorage.getItem(owner+'-nightfall-v1')||'null'));}catch{return nightfallPreferences();}}
 function readMeta(){try{return JSON.parse(localStorage.getItem(owner+'-nightfall-sync-v1')||'null')||{};}catch{return {};}}
 function writeMeta(){try{localStorage.setItem(owner+'-nightfall-sync-v1',JSON.stringify(syncMeta));}catch{}}
 function save({sync=true}={}){
  try{localStorage.setItem(owner+'-nightfall-v1',JSON.stringify(prefs));}catch{status('Preferences could not be saved on this device.');}
  if(sync&&prefs.syncEnabled){syncMeta.dirty=true;writeMeta();queueSync();}
 }
 function syncState(text,conflict=false){
  syncMessage=text;syncConflict=conflict;
  if(root?.isConnected){const el=root.querySelector('[data-nf-sync-status]');if(el)el.textContent=text;const controls=root.querySelector('[data-nf-sync-conflict]');if(controls)controls.hidden=!conflict;}
 }
 function queueSync(){
  if(!prefs.syncEnabled||syncTimer!==null||syncBusy)return;
  syncTimer=setTimeout(()=>{syncTimer=null;void syncPreferences();},900);
 }
 function adoptRemote(raw){
  try{const parsed=JSON.parse(raw);if(parsed?.version!==1)return false;const local={historyEnabled:prefs.historyEnabled,history:prefs.history,syncEnabled:prefs.syncEnabled};
   prefs=nightfallPreferences({...parsed,...local});save({sync:false});syncMeta={base:raw,dirty:false};writeMeta();if(!player.snapshot().active)configure();return true;
  }catch{return false;}
 }
 async function syncPreferences(){
  if(!prefs.syncEnabled||syncBusy)return;
  if(!canSync()){syncState('Sync waits for your connected notebook. Preferences are saved locally.');return;}
  const remote=readRemote()||null,base=syncMeta.base??null,local=JSON.stringify(sharedNightfallPreferences(prefs));
  if(remote!==base){
   if(remote===local){syncMeta={base:remote,dirty:false};writeMeta();}
   else if(!syncMeta.dirty&&remote){if(adoptRemote(remote)){syncState('Notebook preferences received.');if(visible&&!player.snapshot().active)render();return;}}
   else {syncState('Both this device and the notebook have different preferences. Choose which to keep; neither has been overwritten.',true);return;}
  }
  if(!syncMeta.dirty){syncState('Preferences sync is on.');return;}
  syncBusy=true;const scopeAt=owner;
  try{
   const ok=await writeRemote(local,remote);
   if(owner!==scopeAt||!prefs.syncEnabled)return;
   if(ok){syncMeta={base:local,dirty:JSON.stringify(sharedNightfallPreferences(prefs))!==local};writeMeta();syncState('Saved to notebook sync queue.');}
   else syncState('Notebook sync pending; local preferences are safe.');
  }catch{syncState('Notebook sync pending; local preferences are safe.');}
  finally{syncBusy=false;if(owner===scopeAt&&prefs.syncEnabled&&syncMeta.dirty&&!syncConflict){/* retry on the next edit or app resume */}}
 }
 function recordHistory(a){
  if(!prefs.historyEnabled||!a)return;
  const now=new Date(),day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  prefs.history=[{id:a.id,day},...prefs.history.filter(x=>x.id!==a.id||x.day!==day)].slice(0,30);save({sync:false});
 }
 function status(s){message=s;if(root?.isConnected){const el=root.querySelector('[data-nf-message]');if(el){el.textContent=s;el.hidden=!s;}}}
 try{channel=new BroadcastChannel('ringbound-nightfall-playback');channel.onmessage=e=>{if(e.data?.type==='start'&&e.data.client!==client)player.stop();};}catch{}
 const claim=()=>{stopHelpNarration();try{channel?.postMessage({type:'start',client});localStorage.setItem('ringbound-nightfall-playing-tab',client+':'+Date.now());}catch{}};
 window.addEventListener('storage',e=>{if(e.key==='ringbound-nightfall-playing-tab'&&e.newValue&&!e.newValue.startsWith(client+':'))player.stop();});
 const player=createNightfallPlayer({onChange:s=>updatePlayback(s),onError:status,onPlaying:recordHistory,claim});
 function configure(){player.setMaster(prefs.master);player.setStoryGain(prefs.storyGain);player.setTimer('story',prefs.timers.story);player.setTimer('sound',prefs.timers.sound);}
 function setContext(nextScope,isVisible,canPlay=true){
  const changed=owner!==nextScope;
  if(changed||!canPlay){player.stop();dark=false;back=false;expanded=false;hideBlack();}
  if(changed){
   for(const job of jobs.values())job.controller.abort();jobs.clear();
   if(syncTimer!==null){clearTimeout(syncTimer);syncTimer=null;}owner=nextScope;prefs=read();syncMeta=readMeta();syncConflict=false;syncMessage='';tab='tonight';filter='all';query='';mood='';message='';configure();
  }
  allowed=canPlay;visible=isVisible;updatePlayback(player.snapshot());if(visible&&prefs.syncEnabled)queueSync();
 }
 function mount(el){root=el;visible=true;viewSignature='';render();void scanDownloads();void updateOfflineSpace();if(prefs.syncEnabled)queueSync();}
 function downloadLabel(a){
  const j=jobs.get(a.id);
  if(j)return '<span class="nf-download-progress" aria-live="polite">'+pct(j.progress)+'% '+button('cancel-download','Cancel','data-id="'+esc(a.id)+'"')+'</span>';
  return downloads.has(a.id)?'<span class="nf-offline-label">✓ Downloaded</span>'+button('remove-download','Remove download','data-id="'+esc(a.id)+'" class="nf-text-btn"'):button('download','↓ Download · '+esc(formatSize(a.bytes)),'data-id="'+esc(a.id)+'" class="nf-text-btn"');
 }
 async function scanDownloads(){
  const token=++statusScan,results=await Promise.all(catalogue.filter(readyMedia).map(async a=>[a.id,await offline.isDownloaded(a).catch(()=>false)]));
  if(token!==statusScan)return;downloads=new Set(results.filter(([,v])=>v).map(([id])=>id));if(filter==='downloaded'&&root?.isConnected&&root.querySelector('[data-nf-grid]'))root.querySelector('[data-nf-grid]').innerHTML=grid();else updateDownloadButtons();void updateOfflineSpace();
 }
 async function updateOfflineSpace(){
  const list=await offline.list().catch(()=>[]),estimate=await offline.estimate().catch(()=>null);
  if(!root?.isConnected)return;const el=root.querySelector('[data-nf-storage]');if(el){const total=list.reduce((s,x)=>s+x.bytes,0);el.textContent=(total?formatSize(total):'0 MB')+' saved for Nightfall'+(estimate?.quota!=null&&estimate?.usage!=null?' · approximately '+formatSize(Math.max(0,estimate.quota-estimate.usage))+' browser space available':'');}
 }
 function updateDownloadButtons(){
  if(!root?.isConnected)return;
  for(const el of root.querySelectorAll('[data-nf-offline]')){
   const a=byId.get(el.dataset.nfOffline);if(a)el.innerHTML=downloadLabel(a);
  }
 }
 function card(a){
  const ready=readyMedia(a),story=isStory(a),fav=prefs.favourites.includes(a.id),saved=downloads.has(a.id);
  const subtitle=story?(ready&&a.duration?Math.round(a.duration/60)+' min · ':'')+(a.narrator||'Narration planned'):'Looping soundscape';
  const transcript=typeof a.transcript==='string'&&a.transcript.startsWith('./assets/nightfall/')?'<a class="nf-text-btn" href="'+esc(a.transcript)+'" target="_blank" rel="noopener">Read the story preview</a>':'';
  const behind=a.behindStory||a.context||a.behind||'An original Ringbound story crafted for a quiet evening.';
  return '<article class="nf-card" data-nf-card="'+esc(a.id)+'">'+galleryArt(a)+'<div class="nf-card-content"><div class="nf-card-heading"><h3>'+esc(a.title)+'</h3>'+button('favourite',fav?'♥':'♡','data-id="'+esc(a.id)+'" aria-label="'+(fav?'Remove ':'Save ')+esc(a.title)+' '+(fav?'from':'to')+' favourites" aria-pressed="'+fav+'" class="nf-heart"')+'</div><small>'+esc(subtitle)+' <span data-nf-card-state hidden></span></small><p>'+esc(a.description||a.theme||'')+'</p>'+(ready?'<div class="nf-card-actions">'+button('play','▶ '+(story?'Listen':'Play'),'class="nf-primary" data-id="'+esc(a.id)+'"')+(!story?button('layer','＋ Layer','data-id="'+esc(a.id)+'" title="Add to your sound mix"'):'')+'</div><div data-nf-offline="'+esc(a.id)+'" class="nf-offline-row">'+downloadLabel(a)+'</div>': '<p class="nf-pending">Recording in preparation · not yet available to listen</p>')+(story?'<details class="nf-behind"><summary>The story behind the story</summary><p>'+esc(behind)+'</p>'+transcript+'</details>':ready?button('back-sound',prefs.backToSleep===a.id?'✓ Night-time sound':'Use for Back to sleep','data-id="'+esc(a.id)+'" class="nf-text-btn"'):'')+'</div></article>';
 }
 function selectedCatalogue(){
  const list=tab==='stories'?stories:sounds;
  const q=query.trim().toLowerCase();
  return list.filter(a=>(filter!=='favourites'||prefs.favourites.includes(a.id))&&(filter!=='downloaded'||downloads.has(a.id))&&(!q||[a.title,a.theme,a.description,a.narrator].join(' ').toLowerCase().includes(q)));
 }
 function grid(){const results=selectedCatalogue();return results.length?results.map(card).join(''):'<p class="nf-empty">No matching choices yet. Try All or another search.</p>';}
 function catalogueMarkup(){
  return '<div class="nf-search"><label>Find '+(tab==='stories'?'a story':'a sound')+'<input type="search" data-nf-search data-no-writing-tools placeholder="Search the collection" value="'+esc(query)+'"></label><div class="nf-filters" aria-label="Filter collection">'+[['all','All'],['favourites','Favourites'],['downloaded','Downloaded']].map(([k,t])=>button('filter',t,'data-filter="'+k+'" aria-pressed="'+(filter===k)+'"')).join('')+'</div></div><div class="nf-grid" data-nf-grid>'+grid()+'</div>';
 }
 function tonight(){
  const rec=nightfallRecommendation(mood,prefs,new Date(),{stories,sounds}),story=byId.get(rec.story),sound=byId.get(rec.sound),favs=catalogue.filter(a=>prefs.favourites.includes(a.id));
  const routineReady=prefs.routine&&(readyMedia(byId.get(prefs.routine.story))||prefs.routine.layers.some(l=>readyMedia(byId.get(l.id))));
  return '<div class="nf-tonight"><section class="nf-welcome"><p class="nf-kicker">A quiet space, just for you</p><h2>Let the day go.<br>Let the night begin.</h2><p>Find a familiar voice, a peaceful sound or a still moment. There is nothing to finish tonight.</p><div class="nf-welcome-choices">'+button('tab','Sleep stories','data-tab="stories"')+button('tab','Sleep sounds','data-tab="sounds"')+'</div></section><section class="nf-one-touch"><div><h3>One-touch bedtime</h3><p>'+(routineReady?'Your saved story, sounds and timers, just as you left them.':'Save your preferred sounds, volume and timers as a bedtime routine while listening.')+'</p></div>'+button('routine-play','▶ Start bedtime','class="nf-primary" '+(!routineReady?'disabled':''))+'</section><section class="nf-one-touch"><div><h3>Back to sleep</h3><p>A very quiet screen and your chosen relaxing sound.</p></div>'+button('back-mode','Open','class="nf-primary"')+'</section><details class="nf-mood"><summary>How do you feel tonight? <small>Optional</small></summary><div class="nf-moods">'+moodOptions.map(([k,t])=>button('mood',esc(t),'data-mood="'+k+'" aria-pressed="'+(mood===k)+'"')).join('')+'</div></details><section class="nf-recommendation"><div class="nf-section-title"><h3>Selected for tonight</h3><small>'+esc(rec.why)+'</small></div><div class="nf-grid">'+[story,sound].filter(Boolean).map(card).join('')+'</div></section>'+(prefs.mixes.length?'<section><h3>My sound sanctuary</h3>'+mixesMarkup()+'</section>':'')+(favs.length?'<section><h3>My favourites</h3><div class="nf-grid">'+favs.map(card).join('')+'</div></section>':'')+'<details class="nf-settings"><summary>Nightfall settings & privacy</summary><p>Preferences are saved on this device unless you explicitly enable notebook sync. No sleep scores, tracking or microphone access. Downloaded audio stays in your browser and is not uploaded to the notebook cloud.</p><label>Preferred narrator<select data-nf-pref="preferredNarrator"><option value="">Any voice</option>'+[...new Set(stories.map(a=>a.narrator).filter(Boolean))].map(n=>'<option '+(n===prefs.preferredNarrator?'selected':'')+' value="'+esc(n)+'">'+esc(n)+'</option>').join('')+'</select></label><label>Back to sleep sound<select data-nf-pref="backToSleep">'+sounds.filter(readyMedia).map(a=>'<option value="'+esc(a.id)+'" '+(prefs.backToSleep===a.id?'selected':'')+'>'+esc(a.title)+'</option>').join('')+'</select></label><label class="nf-check"><input type="checkbox" data-nf-pref="historyEnabled" '+(prefs.historyEnabled?'checked':'')+'> Keep a small listening history on this device</label>'+(prefs.historyEnabled?'<p>'+prefs.history.map(x=>esc(byId.get(x.id)?.title||x.id)+' · '+esc(x.day)).join('<br>')+'</p>'+button('history-clear','Clear listening history'):'')+'<label class="nf-check"><input type="checkbox" data-nf-pref="syncEnabled" '+(prefs.syncEnabled?'checked':'')+'> Sync preferences through my connected Ringbound notebook</label><p data-nf-sync-status>'+esc(syncMessage||'Off by default. Sync only favourites, mixes, narrator and timer preferences; no mood, history or recordings.')+'</p><div data-nf-sync-conflict '+(!syncConflict?'hidden':'')+'>'+button('use-remote','Use notebook preferences')+button('keep-local','Keep this device')+'</div><p data-nf-storage>Checking downloaded media…</p>'+button('clear-downloads','Remove all offline downloads')+'<p>Timers use the clock even while paused. Browsers may suspend background timers or restrict audio. On iPhone/iPad, use your device volume buttons if volume sliders do not respond. The app never starts playback by itself.</p>'+button('reset','Reset Nightfall preferences')+'</details></div>';
 }
 function mixesMarkup(){
  return '<div class="nf-mixes">'+prefs.mixes.map(m=>'<article><strong>'+esc(m.name)+'</strong><small>'+m.layers.map(l=>esc(byId.get(l.id)?.title||l.id)).join(' · ')+'</small><div>'+button('mix-play','▶ Play','data-id="'+esc(m.id)+'"')+button('mix-delete','Remove','data-id="'+esc(m.id)+'"')+'</div></article>').join('')+'</div>';
 }
 function timerForm(kind,t){
  const value=t.mode==='minutes'?(TIMER_PRESETS.includes(t.minutes)?String(t.minutes):'custom'):t.mode;
  const opts=[...TIMER_PRESETS.map(n=>[String(n),n+' minutes']),['custom','Custom duration'],['clock','Stop at clock time'],...(kind==='story'?[['end','End of story']]:[]),['continuous',kind==='sound'?'Continuous / all night':'No timer (story ends naturally)']];
  return '<form data-nf-timer="'+kind+'" class="nf-timer"><h4>'+ (kind==='story'?'Narration timer':'Sound timer')+'</h4><p class="nf-deadline" data-nf-deadline="'+kind+'"></p><label>Stop after<select name="timerMode">'+opts.map(([k,n])=>'<option value="'+k+'" '+(value===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label data-nf-custom '+(value==='custom'?'':'hidden')+'>Minutes<input type="number" min="1" max="720" name="minutes" value="'+t.minutes+'"></label><label data-nf-clock '+(value==='clock'?'':'hidden')+'>Local stop time<input type="time" name="clock" value="'+t.clock+'"></label><label>Fade out<select name="fade">'+[0,30,60,90,120].map(n=>'<option '+(n===t.fade?'selected':'')+' value="'+n+'">'+(n?n+' seconds':'No fade')+'</option>').join('')+'</select></label><button type="submit" class="nf-primary">Apply timer</button></form>';
 }
 function compactPlayer(s){
  const a=s.story?.asset||s.sounds[0]?.asset;
  return '<section class="nf-inline-player" aria-label="Compact player"><div><small data-nf-inline-status>Nightfall · '+(s.playing?'Playing':'Paused')+'</small><strong>'+esc(a?.title||'')+'</strong></div>'+button('expand-player','Open player')+button('toggle-play','Pause','data-nf-play-toggle')+button('stop','Stop')+'</section>';
 }
 function playerMarkup(s){
  const a=s.story?.asset||s.sounds[0]?.asset;
  const layers=s.sounds.map(t=>'<div class="nf-layer"><strong>'+esc(t.asset.title)+'</strong><label>Volume<input type="range" min="0" max="100" value="'+pct(t.gain)+'" data-nf-gain="'+esc(t.asset.id)+'" aria-label="'+esc(t.asset.title)+' volume"></label><div>'+button('mute-layer',t.gain===0?'Unmute':'Mute','data-id="'+esc(t.asset.id)+'"')+button('remove-layer','Remove','data-id="'+esc(t.asset.id)+'"')+'</div></div>').join('');
  return '<section class="nf-player '+(!a?'nf-player-empty':'')+'" data-nf-player-section>'+(a?'<div class="nf-playing-scene nf-scene-'+esc(a.id)+'">'+galleryArt(a,'nf-playing-cover')+'<div class="nf-motion" aria-hidden="true"></div><div class="nf-playing-title"><small>Now listening</small><h2>'+esc(a.title)+'</h2><span data-nf-play-status></span></div></div>':'<h3>Your evening player</h3><p>Choose a story or sound to listen. You can set timers before starting.</p>')+(a?'<div class="nf-transport">'+button('toggle-play','Pause','data-nf-play-toggle class="nf-primary" aria-label="Pause playback"')+button('stop','Stop all')+button('dark','Dark screen')+button('collapse-player','Minimise')+(s.story?button('stop-story','Stop story'):'')+(s.sounds.length?button('stop-sounds','Stop sounds'):'')+'</div>':'')+(s.story?'<label class="nf-seek">Story position<input type="range" min="0" max="'+Math.max(1,s.story.duration)+'" value="'+s.story.position+'" data-nf-seek aria-label="Story position"><span><span data-nf-elapsed>0:00</span><span data-nf-remaining>−0:00</span></span></label>':'')+'<div class="nf-volume"><label>Overall volume <input type="range" min="0" max="100" value="'+pct(s.master)+'" data-nf-volume="master"></label>'+(s.story?'<label>Voice volume <input type="range" min="0" max="100" value="'+pct(s.storyGain)+'" data-nf-volume="story"></label>':'')+'</div>'+(!s.volumeSupported?'<p class="nf-timer-note">This browser controls volume through your device. Only one audio source can play, and timed fades are unavailable.</p>':'')+(s.sounds.length?'<details class="nf-mixer" open><summary>Sound layers '+s.sounds.length+' / '+MAX_SOUND_LAYERS+'</summary>'+layers+button('tab','＋ Add another sound','data-tab="sounds"')+'<form data-nf-save-mix><label>Name this mix<input name="name" maxlength="60" placeholder="My sound sanctuary" data-no-writing-tools required></label><button type="submit">Save mix</button></form></details>':'')+'<details class="nf-timer-details" '+(!a?'':'')+'><summary>Sleep timers <span data-nf-timer-summary></span></summary><p class="nf-timer-note">Story and sounds stop separately. Pausing does not reset a timer. If the browser is suspended, expiry is checked as soon as it resumes.</p><div class="nf-timers">'+timerForm('story',prefs.timers.story)+timerForm('sound',prefs.timers.sound)+'</div></details>'+(a?button('routine-save','Save as one-touch bedtime','class="nf-text-btn"'):'')+(prefs.mixes.length&&tab==='sounds'?mixesMarkup():'')+'</section>';
 }
 function backMarkup(){
  const a=byId.get(prefs.backToSleep)||sounds.find(readyMedia);
  return '<section class="nf-back-mode"><div aria-hidden="true">☾</div><h2>Back to sleep</h2><p>Take a quiet moment. There is no hurry.</p>'+button('back-play','▶ '+esc(a?.title||'Play a sound'),'class="nf-primary" '+(!readyMedia(a)?'disabled':''))+button('dark','Dark screen')+button('toggle-play','Pause / Resume')+button('stop','Stop audio')+button('back-close','Return to Nightfall')+'</section>';
 }
 function render(){
  if(!root?.isConnected)return;
  root.innerHTML='<header class="nf-header"><span class="nf-moon" aria-hidden="true">☾</span><div><h1>Nightfall</h1><p>Let the day go. Let the night begin.</p></div></header><p class="nf-message" data-nf-message role="status" '+(!message?'hidden':'')+'>'+esc(message)+'</p>'+(back?backMarkup():'<nav class="nf-nav" aria-label="Nightfall">'+Object.entries(labels).map(([id,label])=>button('tab',label,'data-tab="'+id+'" aria-pressed="'+(tab===id)+'"')).join('')+'</nav><div data-nf-content>'+(tab==='tonight'?tonight():catalogueMarkup())+'</div><div data-nf-player></div>');
  viewSignature='';updatePlayback(player.snapshot());
 }
 function updatePlayback(s){
  const container=root?.isConnected?root.querySelector('[data-nf-player]'):null;
  if(container){
   const sig=JSON.stringify([s.story?.asset.id,s.sounds.map(t=>t.asset.id),s.volumeSupported,expanded]);
   container.classList.toggle('nf-player-first',s.active);
   if(sig!==viewSignature){
    const wasOpen=container.querySelector('.nf-timer-details')?.open||false;
    container.innerHTML=s.active&&!expanded?compactPlayer(s):playerMarkup(s);viewSignature=sig;
    if(wasOpen&&container.querySelector('.nf-timer-details'))container.querySelector('.nf-timer-details').open=true;
    if(scrollAfterPlay&&s.active){scrollAfterPlay=false;container.scrollIntoView({behavior:'auto',block:'nearest'});}
   }
   container.querySelectorAll('[data-nf-play-toggle]').forEach(b=>{b.textContent=s.playing?'❚❚ Pause':'▶ Resume';b.setAttribute('aria-label',s.playing?'Pause playback':'Resume playback');});
   const inline=container.querySelector('[data-nf-inline-status]');if(inline)inline.textContent='Nightfall · '+(s.playing?'Playing':'Paused');
   const stat=container.querySelector('[data-nf-play-status]');if(stat)stat.textContent=[s.story,...s.sounds].some(t=>t?.loading)?'Preparing audio…':s.playing?'Playing':'Paused';
   container.classList.toggle('nf-playing',s.playing&&!dark&&!document.hidden);
   const seek=container.querySelector('[data-nf-seek]');if(seek&&s.story){seek.max=Math.max(1,s.story.duration);if(document.activeElement!==seek)seek.value=s.story.position;container.querySelector('[data-nf-elapsed]').textContent=formatTime(s.story.position);container.querySelector('[data-nf-remaining]').textContent='−'+formatTime(s.story.duration-s.story.position);}
   for(const kind of ['story','sound']){
    const value=s.deadlines[kind],el=container.querySelector('[data-nf-deadline="'+kind+'"]');
    if(el)el.textContent=value?'Stops at '+new Date(value).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' · '+Math.ceil(Math.max(0,value-Date.now())/60000)+' min left':s.timerSettings[kind].mode==='end'?'At the end of the story':s.timerSettings[kind].mode==='continuous'?'No timer':'Starts with playback';
   }
   const summary=container.querySelector('[data-nf-timer-summary]');if(summary){const d=Object.values(s.deadlines).filter(x=>x!=null);summary.textContent=d.length?'· next stop '+new Date(Math.min(...d)).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';}
   for(const t of s.sounds){const b=container.querySelector('[data-nf-action="mute-layer"][data-id="'+t.asset.id+'"]');if(b)b.textContent=t.gain===0?'Unmute':'Mute';}
  }
  if(root?.isConnected){
   for(const card of root.querySelectorAll('[data-nf-card]')){const item=[s.story,...s.sounds].find(t=>t?.asset.id===card.dataset.nfCard),el=card.querySelector('[data-nf-card-state]');if(el){el.hidden=!item;el.textContent=item?(item.paused?' · Paused':' · Playing'):'';}}
  }
  syncMini(s);syncMediaSession(s);
  if(!s.active&&dark)hideBlack();
 }
 function syncMini(s){
  if(!mini){mini=document.createElement('aside');mini.className='nf-mini';mini.hidden=true;mini.setAttribute('aria-label','Nightfall player');document.body.append(mini);mini.addEventListener('click',handleClick);}
  mini.hidden=!s.active||visible;
  if(!s.active)return;
  const a=s.story?.asset||s.sounds[0]?.asset;
  const sig=a.id+'|'+s.playing;
  if(mini.dataset.signature!==sig){mini.dataset.signature=sig;mini.innerHTML='<div><small>Nightfall</small><strong>'+esc(a.title)+'</strong></div>'+button('open-tool','Open')+button('toggle-play',s.playing?'Pause':'Resume')+button('stop','Stop');}
 }
 function syncMediaSession(s){
  if(!navigator.mediaSession)return;
  const a=s.story?.asset||s.sounds[0]?.asset;
  const sig=(a?.id||'')+'|'+s.playing;
  if(sig===mediaSignature)return;mediaSignature=sig;
  try{
   navigator.mediaSession.metadata=a&&typeof MediaMetadata!=='undefined'?new MediaMetadata({title:a.title,artist:a.narrator||'Ringbound Nightfall',album:'Nightfall',artwork:a.cover?[{src:new URL(a.cover,location.href).href}]:[]}):null;
   navigator.mediaSession.playbackState=!a?'none':s.playing?'playing':'paused';
  }catch{}
  for(const [action,fn] of Object.entries({play:()=>player.resume(),pause:()=>player.pause(),stop:()=>player.stop(),seekbackward:d=>player.seek((player.snapshot().story?.position||0)-(d.seekOffset||15)),seekforward:d=>player.seek((player.snapshot().story?.position||0)+(d.seekOffset||30)),seekto:d=>player.seek(d.seekTime)})){
   try{navigator.mediaSession.setActionHandler(action,a?fn:null);}catch{}
  }
 }
 function showBlack(){
  if(!player.snapshot().active){status('Choose a sound or story first.');return;}
  dark=true;
  if(!overlay){overlay=document.createElement('div');overlay.className='nf-black';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Dark screen, tap to reveal');overlay.innerHTML='<button type="button">Tap to reveal controls</button>';overlay.addEventListener('click',hideBlack);document.body.append(overlay);}
  overlay.hidden=false;overlay.querySelector('button').focus({preventScroll:true});updatePlayback(player.snapshot());
 }
 function hideBlack(){
  dark=false;if(overlay)overlay.hidden=true;
  if(root?.isConnected)root.querySelector('[data-nf-action="dark"]')?.focus({preventScroll:true});
  const c=root?.querySelector('[data-nf-player]');if(c)c.classList.toggle('nf-playing',player.snapshot().playing&&!document.hidden);
 }
 document.addEventListener('keydown',e=>{if(dark&&e.key==='Escape'){e.preventDefault();hideBlack();}if(dark&&e.key==='Tab'){e.preventDefault();overlay?.querySelector('button').focus();}});
 window.addEventListener('ringbound:help-playing',()=>player.stop());
 document.addEventListener('visibilitychange',()=>{player.reconcile();if(!document.hidden&&prefs.syncEnabled)queueSync();});
 window.addEventListener('online',()=>{if(prefs.syncEnabled)queueSync();});
 window.addEventListener('pageshow',()=>player.reconcile());
 window.addEventListener('pagehide',e=>{if(!e.persisted)player.stop();});
 function play(a,layer=false){
  if(!allowed||!readyMedia(a)){status('This recording is not ready yet.');return;}
  status('');scrollAfterPlay=!back;expanded=true;
  if(isStory(a))player.startStory(a);else player.addSound(a,prefs.soundGains[a.id]??DEFAULT_GAINS.sound,{replace:!layer});updatePlayback(player.snapshot());
 }
 function routinePlay(){
  if(!prefs.routine)return;
  const r=prefs.routine;expanded=true;scrollAfterPlay=true;player.stop();player.setMaster(r.master);player.setStoryGain(r.storyGain);
  for(const k of ['story','sound'])player.setTimer(k,r.timers[k]);
  // All play() requests are made synchronously in this explicit user gesture.
  if(readyMedia(byId.get(r.story)))player.startStory(byId.get(r.story));
  if(r.layers.length){if(player.snapshot().story&&!player.snapshot().volumeSupported)status('This device uses hardware volume; your story will play alone.');else player.startMix(r.layers.map(l=>({asset:byId.get(l.id),gain:l.gain})));}
  scrollAfterPlay=true;updatePlayback(player.snapshot());
 }
 async function download(a){
  if(!readyMedia(a)||jobs.has(a.id))return;
  const job={controller:new AbortController(),progress:0};jobs.set(a.id,job);updateDownloadButtons();
  try{await offline.download(a,{signal:job.controller.signal,onProgress:v=>{job.progress=Math.max(0,Math.min(1,v));updateDownloadButtons();}});downloads.add(a.id);status(a.title+' is available offline.');}
  catch(err){if(!job.controller.signal.aborted)status(err.message||'Download failed. Try again.');}
  finally{jobs.delete(a.id);updateDownloadButtons();void scanDownloads();}
 }
 function handleClick(e){
  const b=e.target.closest?.('[data-nf-action]');if(!b)return;e.preventDefault();e.stopPropagation();
  const {nfAction:action,id}=b.dataset,a=byId.get(id),s=player.snapshot();
  if(!allowed&&['play','layer','routine-play','mix-play','back-play','toggle-play'].includes(action))return;
  if(action==='tab'){tab=b.dataset.tab;query='';filter='all';back=false;expanded=false;render();}
  else if(action==='filter'){filter=b.dataset.filter;root.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.filter===filter)));root.querySelector('[data-nf-grid]').innerHTML=grid();}
  else if(action==='mood'){mood=b.dataset.mood;render();root.querySelector('.nf-mood').open=true;}
  else if(action==='play'||action==='layer')play(a,action==='layer');
  else if(action==='favourite'){prefs.favourites=prefs.favourites.includes(id)?prefs.favourites.filter(x=>x!==id):[...prefs.favourites,id];save();render();root.querySelector('[data-nf-action=favourite][data-id="'+id+'"]')?.focus({preventScroll:true});}
  else if(action==='expand-player'){expanded=true;scrollAfterPlay=true;updatePlayback(s);}
  else if(action==='collapse-player'){expanded=false;updatePlayback(s);}
  else if(action==='toggle-play'){if(s.playing)player.pause();else player.resume();}
  else if(action==='stop')player.stop();
  else if(action==='stop-story')player.stop('story');
  else if(action==='stop-sounds')player.stop('sound');
  else if(action==='remove-layer')player.removeSound(id);
  else if(action==='mute-layer'){const t=s.sounds.find(t=>t.asset.id===id);if(t){player.setSoundGain(id,t.gain===0?(prefs.soundGains[id]||DEFAULT_GAINS.sound):0);const el=root.querySelector('[data-nf-gain="'+id+'"]');if(el)el.value=pct(player.snapshot().sounds.find(t=>t.asset.id===id)?.gain||0);}}
  else if(action==='download')void download(a);
  else if(action==='cancel-download')jobs.get(id)?.controller.abort();
  else if(action==='remove-download')void offline.remove(a).then(()=>{downloads.delete(id);updateDownloadButtons();status('Offline download removed; your favourites are unchanged.');}).catch(()=>status('Download could not be removed.'));
  else if(action==='dark')showBlack();
  else if(action==='open-tool')openTool();
  else if(action==='back-mode'){back=true;render();}
  else if(action==='back-close'){back=false;tab='tonight';render();}
  else if(action==='back-sound'){prefs.backToSleep=id;save();render();status('Saved for Back to sleep.');}
  else if(action==='back-play'){const pick=byId.get(prefs.backToSleep)||sounds.find(readyMedia);if(readyMedia(pick)){player.stop();player.setTimer('sound',{mode:'minutes',minutes:30,fade:60});play(pick);}}
  else if(action==='routine-save'){prefs.routine={story:s.story?.asset.id||null,layers:s.sounds.map(t=>({id:t.asset.id,gain:t.gain})),timers:s.timerSettings,master:s.master,storyGain:s.storyGain};save();status('Your one-touch bedtime routine is saved.');}
  else if(action==='routine-play')routinePlay();
  else if(action==='mix-play'){const mix=prefs.mixes.find(m=>m.id===id);if(mix){expanded=true;scrollAfterPlay=true;player.startMix(mix.layers.map(l=>({asset:byId.get(l.id),gain:l.gain})));}}
  else if(action==='mix-delete'){if(window.confirm('Remove this saved mix?')){prefs.mixes=prefs.mixes.filter(m=>m.id!==id);save();render();}}
  else if(action==='history-clear'){prefs.history=[];save({sync:false});render();status('Listening history cleared.');}
  else if(action==='clear-downloads'){if(window.confirm('Remove all downloaded Nightfall recordings? Favourites and mixes will remain.')){void offline.clear().then(()=>{downloads.clear();updateDownloadButtons();void updateOfflineSpace();status('Offline downloads removed.');}).catch(err=>status(err.message));}}
  else if(action==='use-remote'){const raw=readRemote();if(raw&&adoptRemote(raw)){syncState('Notebook preferences received.');render();}}
  else if(action==='keep-local'){syncMeta={base:readRemote()||null,dirty:true};writeMeta();syncConflict=false;queueSync();}
  else if(action==='reset'){if(window.confirm('Reset Nightfall preferences? Your downloaded audio will stay available.')){player.stop();prefs=nightfallPreferences();syncMeta={};writeMeta();save({sync:false});configure();render();}}
 }
 function handleInput(e){
  const el=e.target;if(!el.closest?.('[data-nightfall]'))return;
  if(el.matches('[data-nf-search]')){if(e.type!=='input')return;query=el.value;root.querySelector('[data-nf-grid]').innerHTML=grid();}
  else if(el.matches('[data-nf-volume]')){const gain=Number(el.value)/100;if(el.dataset.nfVolume==='master'){prefs.master=gain;player.setMaster(gain);}else{prefs.storyGain=gain;player.setStoryGain(gain);}save();}
  else if(el.matches('[data-nf-gain]')){const gain=Number(el.value)/100;player.setSoundGain(el.dataset.nfGain,gain);prefs.soundGains[el.dataset.nfGain]=gain;save();}
  else if(el.matches('[data-nf-seek]'))player.seek(Number(el.value));
  else if(el.matches('[data-nf-pref]')){
   const key=el.dataset.nfPref;
   if(el.type==='checkbox'){
    if(e.type!=='change')return;
    prefs[key]=el.checked;if(key==='historyEnabled'&&!el.checked)prefs.history=[];
    if(key==='syncEnabled'){if(el.checked){syncMeta.dirty=true;writeMeta();queueSync();}else{if(syncTimer!==null)clearTimeout(syncTimer);syncTimer=null;syncState('Preference sync is off. Existing notebook copies are untouched.');}}
    save({sync:false});const open=root.querySelector('.nf-settings')?.open;render();if(open)root.querySelector('.nf-settings').open=true;
   }else if(e.type==='change'){prefs[key]=el.value;save();}
  }
  else if(el.name==='timerMode'){const f=el.closest('[data-nf-timer]');if(f){f.querySelector('[data-nf-custom]').hidden=el.value!=='custom';f.querySelector('[data-nf-clock]').hidden=el.value!=='clock';}}
 }
 function submit(e){
  const f=e.target;if(!f.closest?.('[data-nightfall]'))return;
  if(f.matches('[data-nf-timer]')){e.preventDefault();e.stopPropagation();const kind=f.dataset.nfTimer,data=new FormData(f),mode=data.get('timerMode'),timer={mode:/^\d+$/.test(mode)||mode==='custom'?'minutes':mode,minutes:mode==='custom'?Number(data.get('minutes')):Number(mode)||45,clock:data.get('clock'),fade:Number(data.get('fade'))};player.setTimer(kind,timer);prefs.timers[kind]=player.snapshot().timerSettings[kind];save();status('Timer set.');}
  else if(f.matches('[data-nf-save-mix]')){e.preventDefault();e.stopPropagation();const name=String(new FormData(f).get('name')||'').trim(),layers=player.snapshot().sounds.map(t=>({id:t.asset.id,gain:t.gain}));if(!name||!layers.length)return;if(prefs.mixes.length>=12){status('Keep up to 12 saved mixes. Remove one first.');return;}prefs.mixes.push({id:'mix-'+(globalThis.crypto?.randomUUID?.()||Date.now()).toString().toLowerCase(),name:name.slice(0,60),layers});save();status('Your sound mix is saved.');render();}
 }
 function bind(el){if(!el)return;mount(el);el.addEventListener('click',handleClick);el.addEventListener('input',handleInput);el.addEventListener('change',handleInput);el.addEventListener('submit',submit);}
 configure();
 return {bind,setContext};
}

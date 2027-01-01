import {stopHelpNarration} from './feature-help.js?v=0.4.525';
import {nightfallStories,nightfallSounds} from './nightfall-catalogue.js?v=0.4.525';
import {nightfallVideoScenes} from './nightfall-video-scenes.js?v=0.4.525';
import {createNightfallOffline} from './nightfall-offline.js?v=0.4.525';
import {createNightfallPlayer,readyMedia,TIMER_PRESETS,MAX_SOUND_LAYERS,DEFAULT_GAINS,normalizeTimer} from './nightfall-player.js?v=0.4.525';
import {nightfallPreferences,nightfallRecommendation,sharedNightfallPreferences} from './nightfall-preferences.js?v=0.4.525';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stories=nightfallStories||[],sounds=nightfallSounds||[],catalogue=[...stories,...sounds],byId=new Map(catalogue.map(a=>[a.id,a]));
const styleURL=new URL('./nightfall.css?v=0.4.525',import.meta.url).href;
const labels={tonight:'Tonight',stories:'Sleep Stories',sounds:'Sleep Sounds'};
const moodOptions=[['busy','My mind is too busy'],['stressful','I’ve had a stressful day'],['comfort','I need a little comfort'],['escape','I’d like to escape somewhere'],['sleepy','I’m ready to fall asleep']];
const formatTime=s=>Math.floor(Math.max(0,s)/60)+':'+String(Math.floor(Math.max(0,s)%60)).padStart(2,'0');
const galleryArt=(a,cls='')=>'<div class="nf-art '+cls+' nf-scene-'+esc(a.id)+'">'+(a.cover?'<img src="'+esc(a.cover)+'" alt="" loading="'+(cls?'eager':'lazy')+'" decoding="async">':'')+'<span class="nf-art-glow" aria-hidden="true"></span></div>';
// Native, silent loops are supplied for the original sleep stories and sounds.
const clipFor=a=>a&&Object.hasOwn(nightfallVideoScenes,a.id)?nightfallVideoScenes[a.id]:null;
const sceneLabel=a=>clipFor(a)?'Animated scene':'Full-screen picture';
const isStory=a=>stories.includes(a);
const formatSize=n=>Number.isFinite(n)&&n>0?(n/1048576).toFixed(n>=1048576?1:2)+' MB':'Size not yet confirmed';
const button=(action,label,extra='')=>'<button type="button" data-nf-action="'+action+'" '+extra+'>'+label+'</button>';
const pct=v=>Math.round(v*100);
export function createNightfall({openTool=()=>{},toast=()=>{},scope='unbound-days-v1',readRemote=()=>null,writeRemote=async()=>false,canSync=()=>false}={}){
 if(!document.querySelector('#nightfall-style')){const style=document.createElement('link');style.id='nightfall-style';style.rel='stylesheet';style.href=styleURL;document.head.append(style);}
 let owner=scope,allowed=true,root=null,visible=false,tab='tonight',filter='all',query='',mood='',message='',dark=false,expanded=false,viewSignature='',mediaSignature='',scrollAfterPlay=false;
 let prefs=read(),syncMeta=readMeta(),syncTimer=null,syncBusy=false,syncMessage='',syncConflict=false,downloads=new Set(),jobs=new Map(),statusScan=0,mini=null,overlay=null,channel=null,bedtimeRoot=null,bedtimeCallback=null,screenMode='dark',bedtimePlaying=null,bedtimeStarting=false,selectedScreen=null;
 let sceneVideo=null;
 let revealTimer=null;
 let immersiveTheme=null,immersiveActive=false;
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
 const claim=()=>{stopHelpNarration();window.dispatchEvent(new CustomEvent('ringbound:nightfall-playing'));try{channel?.postMessage({type:'start',client});localStorage.setItem('ringbound-nightfall-playing-tab',client+':'+Date.now());}catch{}};
 window.addEventListener('storage',e=>{if(e.key==='ringbound-nightfall-playing-tab'&&e.newValue&&!e.newValue.startsWith(client+':'))player.stop();});
 const player=createNightfallPlayer({onChange:s=>updatePlayback(s),onError:status,onPlaying:recordHistory,claim});
 function configure(){player.setMaster(prefs.master);player.setStoryGain(prefs.storyGain);player.setTimer('story',prefs.timers.story);player.setTimer('sound',prefs.timers.sound);}
 function setContext(nextScope,isVisible,canPlay=true){
  const changed=owner!==nextScope;
  if(changed||!canPlay){player.stop();dark=false;expanded=false;hideBlack();bedtimePlaying=null;}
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
  return '<article class="nf-card" data-nf-card="'+esc(a.id)+'">'+galleryArt(a)+'<div class="nf-card-content"><div class="nf-card-heading"><h3>'+esc(a.title)+'</h3>'+button('favourite',fav?'♥':'♡','data-id="'+esc(a.id)+'" aria-label="'+(fav?'Remove ':'Save ')+esc(a.title)+' '+(fav?'from':'to')+' favourites" aria-pressed="'+fav+'" class="nf-heart"')+'</div><small>'+esc(subtitle)+' <span data-nf-card-state hidden></span></small><p>'+esc(a.description||a.theme||'')+'</p>'+(ready?'<div class="nf-card-actions">'+button('play','▶ '+(story?'Listen':'Play'),'class="nf-primary" data-id="'+esc(a.id)+'"')+(!story?button('layer','＋ Layer','data-id="'+esc(a.id)+'" title="Add to your sound-only mix" '+(player.snapshot().sounds.length?'':'hidden')):'')+'</div>'+button('bedtime-pick',prefs.bedtime[story?'story':'sound'].id===a.id?'✓ Chosen for bedtime':'Use at bedtime','data-id="'+esc(a.id)+'" class="nf-text-btn"')+'<div data-nf-offline="'+esc(a.id)+'" class="nf-offline-row">'+downloadLabel(a)+'</div>': '<p class="nf-pending">Recording in preparation · not yet available to listen</p>')+(story?'<details class="nf-behind"><summary>The story behind the story</summary><p>'+esc(behind)+'</p>'+transcript+'</details>':ready?'':'')+'</div></article>';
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
 function bedtimeAsset(kind){
  const list=(kind==='story'?stories:sounds).filter(readyMedia),p=prefs.bedtime[kind];
  const rec=nightfallRecommendation('',prefs,new Date(),{stories,sounds});
  return list.find(a=>a.id===p.id)||list.find(a=>prefs.favourites.includes(a.id))||list.find(a=>a.id===rec[kind])||list[0];
 }
 function timerSummary(t,kind){
  const desc=t.mode==='clock'?'Until '+t.clock:t.mode==='minutes'?t.minutes+' min':t.mode==='seconds'?'30 sec':kind==='story'?'To the end':'All night';
  return desc+(t.fade&&['minutes','seconds','clock'].includes(t.mode)?' · '+t.fade+'s fade':'');
 }
 function bedtimeChoices(){
  return '<div class="nf-bedtime-choices">'+['story','sound'].map(kind=>{
   const a=bedtimeAsset(kind),p=prefs.bedtime[kind],label=kind==='story'?'Sleep story':'Sleep sound';
   return button('bedtime-start','<span class="nf-bedtime-choice-kind">'+(kind==='story'?'☾':'♫')+' '+label+'</span><strong>'+esc(a?.title||'Not available')+'</strong><small>'+esc(timerSummary(p.timer,kind))+' · '+(p.display==='dark'?'Dark screen':sceneLabel(a))+'</small>','data-kind="'+kind+'" class="nf-bedtime-choice" '+(!readyMedia(a)||!allowed?'disabled':''));
  }).join('')+'</div>';
 }
 function bedtimeSettings(){
  return '<details class="nf-bedtime-settings"><summary>Set up your bedtime choices</summary><p>Choose a favourite story and sound. Your Nightfall settings apply the next time you start bedtime.</p><div class="nf-bedtime-settings-grid">'+['story','sound'].map(kind=>{
   const p=prefs.bedtime[kind],a=bedtimeAsset(kind),list=(kind==='story'?stories:sounds).filter(readyMedia);
   return '<section class="nf-bedtime-preference"><h4>'+(kind==='story'?'Your sleep story':'Your sleep sound')+'</h4><label>Choose '+kind+'<select data-nf-bedtime-id="'+kind+'">'+list.slice().sort((x,y)=>Number(prefs.favourites.includes(y.id))-Number(prefs.favourites.includes(x.id))).map(x=>'<option value="'+esc(x.id)+'" '+(a?.id===x.id?'selected':'')+'>'+(prefs.favourites.includes(x.id)?'♥ ':'')+esc(x.title)+'</option>').join('')+'</select></label><label>Screen<select data-nf-bedtime-display="'+kind+'"><option value="scene" '+(p.display==='scene'?'selected':'')+'>'+sceneLabel(a)+'</option><option value="dark" '+(p.display==='dark'?'selected':'')+'>Dark screen</option></select></label><label>Volume<input type="range" min="0" max="100" value="'+pct(p.master)+'" data-nf-bedtime-master="'+kind+'"></label>'+timerForm(kind,p.timer,true)+'</section>';
  }).join('')+'</div></details>';
 }
 function refreshBedtimeChoices(){
  if(bedtimeRoot?.isConnected)bedtimeRoot.innerHTML=bedtimeChoices();
  const choices=root?.isConnected&&root.querySelector('[data-nf-bedtime-choices]');if(choices)choices.innerHTML=bedtimeChoices();
  if(root?.isConnected)for(const kind of ['story','sound']){
   const option=root.querySelector('[data-nf-bedtime-display="'+kind+'"] option[value=scene]');
   if(option)option.textContent=sceneLabel(bedtimeAsset(kind));
  }
 }
 function bindBedtime(el,onStarted){
  if(!el)return;bedtimeRoot=el;bedtimeCallback=onStarted;el.innerHTML=bedtimeChoices();
  el.addEventListener('click',e=>{const b=e.target.closest('[data-nf-action=bedtime-start]');if(!b||!el.contains(b))return;e.preventDefault();e.stopPropagation();void startBedtime(b.dataset.kind,bedtimeCallback,b);});
 }
 function tonight(){
  const rec=nightfallRecommendation(mood,prefs,new Date(),{stories,sounds}),story=byId.get(rec.story),sound=byId.get(rec.sound),favs=catalogue.filter(a=>prefs.favourites.includes(a.id));
  return '<div class="nf-tonight"><section class="nf-bedtime-panel"><h3>Start bedtime</h3><p>Choose one. Your saved timer, volume and screen are ready.</p><div data-nf-bedtime-choices>'+bedtimeChoices()+'</div>'+bedtimeSettings()+'</section><section class="nf-welcome"><p class="nf-kicker">A quiet space, just for you</p><h2>Let the day go.<br>Let the night begin.</h2><p>Find a familiar voice, a peaceful sound or a still moment. There is nothing to finish tonight.</p><div class="nf-welcome-choices">'+button('tab','Sleep stories','data-tab="stories"')+button('tab','Sleep sounds','data-tab="sounds"')+'</div></section><details class="nf-mood"><summary>How do you feel tonight? <small>Optional</small></summary><div class="nf-moods">'+moodOptions.map(([k,t])=>button('mood',esc(t),'data-mood="'+k+'" aria-pressed="'+(mood===k)+'"')).join('')+'</div></details><section class="nf-recommendation"><div class="nf-section-title"><h3>Selected for tonight</h3><small>'+esc(rec.why)+'</small></div><div class="nf-grid">'+[story,sound].filter(Boolean).map(card).join('')+'</div></section>'+(prefs.mixes.length?'<section><h3>My sound sanctuary</h3>'+mixesMarkup()+'</section>':'')+(favs.length?'<section><h3>My favourites</h3><div class="nf-grid">'+favs.map(card).join('')+'</div></section>':'')+'<details class="nf-settings"><summary>Nightfall settings & privacy</summary><p>Preferences are saved on this device unless you explicitly enable notebook sync. No sleep scores, tracking or microphone access. Downloaded audio stays in your browser and is not uploaded to the notebook cloud.</p><label>Preferred narrator<select data-nf-pref="preferredNarrator"><option value="">Any voice</option>'+[...new Set(stories.map(a=>a.narrator).filter(Boolean))].map(n=>'<option '+(n===prefs.preferredNarrator?'selected':'')+' value="'+esc(n)+'">'+esc(n)+'</option>').join('')+'</select></label><label class="nf-check"><input type="checkbox" data-nf-pref="historyEnabled" '+(prefs.historyEnabled?'checked':'')+'> Keep a small listening history on this device</label>'+(prefs.historyEnabled?'<p>'+prefs.history.map(x=>esc(byId.get(x.id)?.title||x.id)+' · '+esc(x.day)).join('<br>')+'</p>'+button('history-clear','Clear listening history'):'')+'<label class="nf-check"><input type="checkbox" data-nf-pref="syncEnabled" '+(prefs.syncEnabled?'checked':'')+'> Sync preferences through my connected Ringbound notebook</label><p data-nf-sync-status>'+esc(syncMessage||'Off by default. Sync only favourites, mixes, narrator, bedtime and timer preferences; no mood, history or recordings.')+'</p><div data-nf-sync-conflict '+(!syncConflict?'hidden':'')+'>'+button('use-remote','Use notebook preferences')+button('keep-local','Keep this device')+'</div><p data-nf-storage>Checking downloaded media…</p>'+button('clear-downloads','Remove all offline downloads')+'<p>Timers use the clock even while paused. Browsers may suspend background timers or restrict audio. On iPhone/iPad, use your device volume buttons if volume sliders do not respond. The app never starts playback by itself.</p>'+button('reset','Reset Nightfall preferences')+'</details></div>';
 }
 function mixesMarkup(){
  return '<div class="nf-mixes">'+prefs.mixes.map(m=>'<article><strong>'+esc(m.name)+'</strong><small>'+m.layers.map(l=>esc(byId.get(l.id)?.title||l.id)).join(' · ')+'</small><div>'+button('mix-play','▶ Play','data-id="'+esc(m.id)+'"')+button('mix-delete','Remove','data-id="'+esc(m.id)+'"')+'</div></article>').join('')+'</div>';
 }
 function timerForm(kind,t,bedtime=false){
  const value=t.mode==='minutes'?(TIMER_PRESETS.includes(t.minutes)?String(t.minutes):'custom'):t.mode;
  const opts=[['seconds','30 seconds'],...TIMER_PRESETS.map(n=>[String(n),n+' minutes']),['custom','Custom duration'],['clock','Stop at clock time'],...(kind==='story'?[['end','End of story']]:[]),['continuous',kind==='sound'?'Continuous / all night':'No timer (story ends naturally)']];
  return '<form '+(bedtime?'data-nf-bedtime-timer':'data-nf-timer')+'="'+kind+'" class="nf-timer">'+(bedtime?'':'<h4>'+ (kind==='story'?'Narration timer':'Sound timer')+'</h4><p class="nf-deadline" data-nf-deadline="'+kind+'"></p>')+'<label>Stop after<select name="timerMode">'+opts.map(([k,n])=>'<option value="'+k+'" '+(value===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label data-nf-custom '+(value==='custom'?'':'hidden')+'>Minutes<input type="number" min="1" max="720" name="minutes" value="'+t.minutes+'"></label><label data-nf-clock '+(value==='clock'?'':'hidden')+'>Local stop time<input type="time" name="clock" value="'+t.clock+'"></label><label data-nf-fade '+(['end','continuous'].includes(t.mode)?'hidden':'')+'>Fade out<select name="fade">'+[0,30,60,90,120].map(n=>'<option '+(n===t.fade?'selected':'')+' value="'+n+'">'+(n?n+' seconds':'No fade')+'</option>').join('')+'</select></label><button type="submit" class="nf-primary">'+(bedtime?'Save timer':'Apply timer')+'</button></form>';
 }
 function compactPlayer(s){
  const a=s.story?.asset||s.sounds[0]?.asset;
  return '<section class="nf-inline-player" aria-label="Compact player"><div><small data-nf-inline-status>Nightfall · '+(s.playing?'Playing':'Paused')+'</small><strong>'+esc(a?.title||'')+'</strong></div>'+button('expand-player','Open player')+button('toggle-play','Pause','data-nf-play-toggle')+button('stop','Stop')+'</section>';
 }
 function playerMarkup(s){
  const a=s.story?.asset||s.sounds[0]?.asset;
  const layers=s.sounds.map(t=>'<div class="nf-layer"><strong>'+esc(t.asset.title)+'</strong><label>Volume<input type="range" min="0" max="100" value="'+pct(t.gain)+'" data-nf-gain="'+esc(t.asset.id)+'" aria-label="'+esc(t.asset.title)+' volume"></label><div>'+button('mute-layer',t.gain===0?'Unmute':'Mute','data-id="'+esc(t.asset.id)+'"')+button('remove-layer','Remove','data-id="'+esc(t.asset.id)+'"')+'</div></div>').join('');
  return '<section class="nf-player '+(!a?'nf-player-empty':'')+'" data-nf-player-section>'+(a?'<div class="nf-playing-scene nf-scene-'+esc(a.id)+'">'+galleryArt(a,'nf-playing-cover')+'<div class="nf-playing-title"><small>Now listening</small><h2>'+esc(a.title)+'</h2><span data-nf-play-status></span></div></div>':'<h3>Your evening player</h3><p>Choose a story or sound to listen. You can set timers before starting.</p>')+(a?'<div class="nf-transport">'+button('toggle-play','Pause','data-nf-play-toggle class="nf-primary" aria-label="Pause playback"')+button('stop','Stop')+button('dark','Dark screen')+button('scene',sceneLabel(a))+button('collapse-player','Minimise')+'</div>':'')+(s.story?'<label class="nf-seek">Story position<input type="range" min="0" max="'+Math.max(1,s.story.duration)+'" value="'+s.story.position+'" data-nf-seek aria-label="Story position"><span><span data-nf-elapsed>0:00</span><span data-nf-remaining>−0:00</span></span></label>':'')+'<div class="nf-volume"><label>Overall volume <input type="range" min="0" max="100" value="'+pct(s.master)+'" data-nf-volume="master"></label>'+(s.story?'<label>Voice volume <input type="range" min="0" max="100" value="'+pct(s.storyGain)+'" data-nf-volume="story"></label>':'')+'</div>'+(!s.volumeSupported?'<p class="nf-timer-note">This browser controls volume through your device. Only one audio source can play, and timed fades are unavailable.</p>':'')+(s.sounds.length?'<details class="nf-mixer" '+(s.sounds.length>1?'open':'')+'><summary>Sound settings · '+s.sounds.length+' / '+MAX_SOUND_LAYERS+'</summary>'+layers+button('tab','＋ Add another sound','data-tab="sounds"')+'<form data-nf-save-mix><label>Name this mix<input name="name" maxlength="60" placeholder="My sound sanctuary" required></label><button type="submit">Save mix</button></form></details>':'')+'<details class="nf-timer-details" '+(!a?'':'')+'><summary>Sleep timers <span data-nf-timer-summary></span></summary><p class="nf-timer-note">Choose a story or sound; they never play together. Pausing does not reset a timer. If the browser is suspended, expiry is checked as soon as it resumes.</p><div class="nf-timers">'+(!a||s.story?timerForm('story',s.timerSettings.story):'')+(!a||s.sounds.length?timerForm('sound',s.timerSettings.sound):'')+'</div></details>'+(a&&s.sounds.length<=1?button('routine-save','Save these settings for bedtime','class="nf-text-btn"'):'')+(prefs.mixes.length&&tab==='sounds'?mixesMarkup():'')+'</section>';
 }
 function render(){
  if(!root?.isConnected)return;
  root.innerHTML='<header class="nf-header"><span class="nf-moon" aria-hidden="true">☾</span><div><h1>Nightfall</h1><p>Let the day go. Let the night begin.</p></div></header><p class="nf-message" data-nf-message role="status" '+(!message?'hidden':'')+'>'+esc(message)+'</p>'+'<nav class="nf-nav" aria-label="Nightfall">'+Object.entries(labels).map(([id,label])=>button('tab',label,'data-tab="'+id+'" aria-pressed="'+(tab===id)+'"')).join('')+'</nav><div data-nf-content>'+(tab==='tonight'?tonight():catalogueMarkup())+'</div><div data-nf-player></div>';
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
   const seek=container.querySelector('[data-nf-seek]');if(seek&&s.story){seek.max=Math.max(1,s.story.duration);if(document.activeElement!==seek)seek.value=s.story.position;container.querySelector('[data-nf-elapsed]').textContent=formatTime(s.story.position);container.querySelector('[data-nf-remaining]').textContent='−'+formatTime(s.story.duration-s.story.position);}
   for(const kind of ['story','sound']){
    const value=s.deadlines[kind],el=container.querySelector('[data-nf-deadline="'+kind+'"]');
    if(el)el.textContent=value?'Stops at '+new Date(value).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' · '+Math.ceil(Math.max(0,value-Date.now())/60000)+' min left':s.timerSettings[kind].mode==='end'?'At the end of the story':s.timerSettings[kind].mode==='continuous'?'No timer':'Starts with playback';
   }
   const summary=container.querySelector('[data-nf-timer-summary]');if(summary){const d=Object.values(s.deadlines).filter(x=>x!=null);summary.textContent=d.length?'· next stop '+new Date(Math.min(...d)).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';}
   for(const t of s.sounds){const b=container.querySelector('[data-nf-action="mute-layer"][data-id="'+t.asset.id+'"]');if(b)b.textContent=t.gain===0?'Unmute':'Mute';}
  }
  if(root?.isConnected){
   root.querySelectorAll('[data-nf-action=layer]').forEach(b=>b.hidden=!s.sounds.length||!!s.story);
   for(const card of root.querySelectorAll('[data-nf-card]')){const item=[s.story,...s.sounds].find(t=>t?.asset.id===card.dataset.nfCard),el=card.querySelector('[data-nf-card-state]');if(el){el.hidden=!item;el.textContent=item?(item.paused?' · Paused':' · Playing'):'';}}
  }
  syncMini(s);syncMediaSession(s);
  if(dark&&overlay){if(!s.active&&!overlay.querySelector('[data-nf-ended]')){clearRevealTimer();leaveImmersive();disposeSceneVideo();screenMode='dark';overlay.className='nf-black';overlay.innerHTML='<button type="button" data-nf-ended>Return to Ringbound</button>';}}
  syncSceneVideo(s);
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
 function disposeSceneVideo(){
  const v=sceneVideo;sceneVideo=null;if(!v)return;
  v.abort.abort();v.el.pause();v.el.removeAttribute('src');v.el.load();v.el.remove();
  if(v.objectURL)URL.revokeObjectURL(v.objectURL);
 }
 function syncSceneVideo(s=player.snapshot()){
  const v=sceneVideo;if(!v?.objectURL)return;
  const wanted=dark&&screenMode==='scene'&&!document.hidden&&s.active&&s.playing;
  if(!wanted){v.el.pause();return;}
  if(!v.el.paused||v.pending)return;
  v.pending=true;v.el.play().catch(e=>{if(sceneVideo===v&&e?.name!=='AbortError')disposeSceneVideo();}).finally(()=>{v.pending=false;});
 }
 async function createSceneVideo(art,clip){
  if(!art||!clip||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const el=document.createElement('video');el.className='nf-scene-video';el.muted=true;el.defaultMuted=true;el.loop=true;el.playsInline=true;el.preload='auto';
  el.setAttribute('muted','');el.setAttribute('playsinline','');el.setAttribute('aria-hidden','true');el.disablePictureInPicture=true;
  const v={el,abort:new AbortController(),objectURL:null,pending:false};sceneVideo=v;art.append(el);
  el.addEventListener('playing',()=>{if(sceneVideo===v)el.classList.add('nf-video-ready');});
  el.addEventListener('error',()=>{if(sceneVideo===v)disposeSceneVideo();});
  try{
   // Download the small complete clip before playing; no network buffering at loop seams.
   const response=await fetch(clip.url,{signal:v.abort.signal});
   if(!response.ok||response.status!==200)throw Error('Video unavailable');
   const blob=await response.blob();
   if(blob.size!==clip.bytes||!blob.type.startsWith('video/mp4'))throw Error('Invalid video');
   if(sceneVideo!==v)return;
   v.objectURL=URL.createObjectURL(blob);el.src=v.objectURL;syncSceneVideo();
  }catch{if(sceneVideo===v)disposeSceneVideo();}
 }
 function clearRevealTimer(){
  if(revealTimer!==null){clearTimeout(revealTimer);revealTimer=null;}
 }
 const fullscreenElement=()=>document.fullscreenElement||document.webkitFullscreenElement||null;
 function leaveImmersive(){
  immersiveActive=false;
  document.documentElement.classList.remove('nf-immersive');
  if(immersiveTheme){const {meta,content}=immersiveTheme;if(meta.getAttribute('content')==='#070c16'){if(content===null)meta.removeAttribute('content');else meta.setAttribute('content',content);}immersiveTheme=null;}
  // Do not exit another Ringbound feature's or browser's independent fullscreen session.
  if(fullscreenElement()===overlay&&overlay){
   try{const result=document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen?.();Promise.resolve(result).catch(()=>{});}catch{}
  }
 }
 function enterImmersive(el){
  document.documentElement.classList.add('nf-immersive');
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta&&!immersiveTheme){immersiveTheme={meta,content:meta.getAttribute('content')};meta.setAttribute('content','#070c16');}
  // A direct bedtime/scene tap supplies the activation. If the OS disallows
  // full-screen elements, retain the existing edge-to-edge page overlay.
  if(fullscreenElement()||navigator.userActivation?.isActive===false)return;
  try{
   let result;
   if(typeof el.requestFullscreen==='function'&&document.fullscreenEnabled!==false)result=el.requestFullscreen({navigationUI:'hide'});
   else if(typeof el.webkitRequestFullscreen==='function'&&document.webkitFullscreenEnabled!==false)result=el.webkitRequestFullscreen();
   else return;
   Promise.resolve(result).then(()=>{
    if(fullscreenElement()===el){if(!dark||!el.classList.contains('nf-immersive-scene'))leaveImmersive();else immersiveActive=true;}
   }).catch(()=>{});
  }catch{}
 }
 function onSceneFullscreenChange(){
  if(fullscreenElement()===overlay&&overlay){
   if(dark&&overlay.classList.contains('nf-immersive-scene'))immersiveActive=true;else leaveImmersive();
  }else if(immersiveActive){
   immersiveActive=false;
   if(dark&&overlay?.classList.contains('nf-immersive-scene'))hideBlack();
  }
 }
 document.addEventListener('fullscreenchange',onSceneFullscreenChange);
 document.addEventListener('webkitfullscreenchange',onSceneFullscreenChange);
 function showScreen(mode='dark'){
  const s=player.snapshot(),a=s.story?.asset||s.sounds[0]?.asset;
  if(!a){status('Choose a sound or story first.');return;}
  clearRevealTimer();leaveImmersive();disposeSceneVideo();dark=true;screenMode=mode;selectedScreen=mode;
  if(!overlay){overlay=document.createElement('div');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.addEventListener('click',hideBlack);document.body.append(overlay);}
  overlay.className='nf-black'+(mode==='scene'?' nf-full-scene nf-scene-'+esc(a.id):'');
  overlay.setAttribute('aria-label',(mode==='scene'?sceneLabel(a):'Dark screen')+', tap to reveal controls');
  const clip=mode==='scene'?clipFor(a):null,animated=!!clip;
  overlay.classList.toggle('nf-immersive-scene',animated);
  const reveal=animated?'<button type="button" class="nf-reveal-controls" aria-label="Reveal playback controls"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="#141b25"/><circle cx="15" cy="17" r="2" fill="#141b25"/></svg><span class="nf-reveal-label" aria-hidden="true">Tap to reveal controls</span></button>':'<button type="button">Tap to reveal controls</button>';
  overlay.innerHTML=(mode==='scene'?galleryArt(a,'nf-full-cover'):'')+reveal;
  overlay.hidden=false;
  const revealButton=overlay.querySelector('button');revealButton.focus({preventScroll:true});
  if(animated)enterImmersive(overlay);
  if(animated)revealTimer=setTimeout(()=>{revealTimer=null;if(dark&&revealButton.isConnected&&overlay.contains(revealButton))revealButton.classList.add('nf-reveal-quiet');},3200);
  if(animated)void createSceneVideo(overlay.querySelector('.nf-full-cover'),clip);
  updatePlayback(s);
 }
 function hideBlack(){
  clearRevealTimer();dark=false;leaveImmersive();disposeSceneVideo();if(overlay)overlay.hidden=true;
  if(root?.isConnected)root.querySelector('[data-nf-action="dark"]')?.focus({preventScroll:true});
 }
 document.addEventListener('keydown',e=>{if(dark&&e.key==='Escape'){e.preventDefault();hideBlack();}if(dark&&e.key==='Tab'){e.preventDefault();overlay?.querySelector('button').focus();}});
 window.addEventListener('ringbound:help-playing',()=>player.stop());
 window.addEventListener('ringbound:reading-playing',()=>player.stop());
 document.addEventListener('visibilitychange',()=>{player.reconcile();syncSceneVideo();if(!document.hidden&&prefs.syncEnabled)queueSync();});
 window.addEventListener('online',()=>{if(prefs.syncEnabled)queueSync();});
 window.addEventListener('pageshow',()=>player.reconcile());
 window.addEventListener('pagehide',e=>{if(!e.persisted)player.stop();});
 function play(a,layer=false){
  if(!allowed||!readyMedia(a)){status('This recording is not ready yet.');return;}
  status('');bedtimePlaying=null;selectedScreen=null;hideBlack();if(!layer||!player.snapshot().sounds.length)configure();scrollAfterPlay=true;expanded=true;
  if(isStory(a))player.startStory(a);else player.addSound(a,prefs.soundGains[a.id]??DEFAULT_GAINS.sound,{replace:!layer});updatePlayback(player.snapshot());
 }
 async function startBedtime(kind,onStarted=null,control=null){
  if(!['story','sound'].includes(kind)||!allowed||bedtimeStarting)return;
  const a=bedtimeAsset(kind),p=prefs.bedtime[kind];if(!readyMedia(a)){status('This bedtime choice is unavailable.');return;}
  // Save the resolved selection for the next night. No mix or simultaneous audio.
  p.id=a.id;save();player.stop();bedtimePlaying=kind;expanded=true;
  player.setMaster(p.master);player.setTimer(kind,p.timer);
  let started=false;
  if(kind==='story'){player.setStoryGain(p.gain);started=player.startStory(a);}
  else started=player.addSound(a,p.gain,{replace:true,resetTimer:true});
  if(!started)return;
  // Audio starts during the original tap. The calendar save may be asynchronous.
  if(onStarted){bedtimeStarting=true;if(control)control.disabled=true;let ok=false;try{ok=await onStarted(control);}catch{}finally{bedtimeStarting=false;}if(!ok){player.stop();bedtimePlaying=null;if(control?.isConnected)control.disabled=false;return;}}
  if(player.snapshot().active)showScreen(p.display);updatePlayback(player.snapshot());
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
  if(!allowed&&['play','layer','bedtime-start','mix-play','toggle-play'].includes(action))return;
  if(action==='tab'){tab=b.dataset.tab;query='';filter='all';expanded=false;render();}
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
  else if(action==='dark'||action==='scene'){const mode=action==='dark'?'dark':'scene';if(bedtimePlaying){prefs.bedtime[bedtimePlaying].display=mode;save();refreshBedtimeChoices();}showScreen(mode);}
  else if(action==='open-tool')openTool();
  else if(action==='bedtime-start')void startBedtime(b.dataset.kind);
  else if(action==='bedtime-pick'&&readyMedia(a)){const kind=isStory(a)?'story':'sound';prefs.bedtime[kind].id=id;if(kind==='sound')prefs.bedtime.sound.gain=prefs.soundGains[id]??DEFAULT_GAINS.sound;save();render();status(a.title+' is saved for bedtime.');refreshBedtimeChoices();}
  else if(action==='routine-save'){
   const a=s.story?.asset||s.sounds[0]?.asset;if(!a||s.sounds.length>1)return;
   const kind=s.story?'story':'sound',p=prefs.bedtime[kind];
   Object.assign(p,{id:a.id,timer:s.timerSettings[kind],master:s.master,gain:s.story?s.storyGain:s.sounds[0].gain,...(selectedScreen?{display:selectedScreen}:{})});
   save();status('Saved '+a.title+' and its settings for bedtime.');refreshBedtimeChoices();
  }
  else if(action==='mix-play'){const mix=prefs.mixes.find(m=>m.id===id);if(mix){bedtimePlaying=null;hideBlack();configure();expanded=true;scrollAfterPlay=true;player.startMix(mix.layers.map(l=>({asset:byId.get(l.id),gain:l.gain})));}}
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
  else if(el.matches('[data-nf-bedtime-id],[data-nf-bedtime-display]')&&e.type==='change'){
   const kind=el.dataset.nfBedtimeId||el.dataset.nfBedtimeDisplay,p=prefs.bedtime[kind];
   if(el.dataset.nfBedtimeId){const a=byId.get(el.value);if(readyMedia(a)&&isStory(a)===(kind==='story')){p.id=a.id;if(kind==='sound')p.gain=prefs.soundGains[a.id]??DEFAULT_GAINS.sound;}}else if(['dark','scene'].includes(el.value))p.display=el.value;
   save();refreshBedtimeChoices();status('Bedtime choice saved.');
  }else if(el.matches('[data-nf-bedtime-master]')){prefs.bedtime[el.dataset.nfBedtimeMaster].master=Number(el.value)/100;save();refreshBedtimeChoices();}
  else if(el.matches('[data-nf-volume]')){const gain=Number(el.value)/100;if(el.dataset.nfVolume==='master'){prefs.master=gain;player.setMaster(gain);if(bedtimePlaying)prefs.bedtime[bedtimePlaying].master=gain;}else{prefs.storyGain=gain;player.setStoryGain(gain);if(bedtimePlaying==='story')prefs.bedtime.story.gain=gain;}save();}
  else if(el.matches('[data-nf-gain]')){const gain=Number(el.value)/100;player.setSoundGain(el.dataset.nfGain,gain);prefs.soundGains[el.dataset.nfGain]=gain;if(bedtimePlaying==='sound')prefs.bedtime.sound.gain=gain;save();}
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
  else if(el.name==='timerMode'){const f=el.closest('[data-nf-timer],[data-nf-bedtime-timer]');if(f){f.querySelector('[data-nf-custom]').hidden=el.value!=='custom';f.querySelector('[data-nf-clock]').hidden=el.value!=='clock';f.querySelector('[data-nf-fade]').hidden=['end','continuous'].includes(el.value);}}
 }
 function submit(e){
  const f=e.target;if(!f.closest?.('[data-nightfall]'))return;
  if(f.matches('[data-nf-timer],[data-nf-bedtime-timer]')){e.preventDefault();e.stopPropagation();const kind=f.dataset.nfTimer||f.dataset.nfBedtimeTimer,data=new FormData(f),mode=data.get('timerMode'),timer={mode:/^\d+$/.test(mode)||mode==='custom'?'minutes':mode,minutes:mode==='custom'?Number(data.get('minutes')):Number(mode)||45,clock:data.get('clock'),fade:Number(data.get('fade'))};if(f.hasAttribute('data-nf-bedtime-timer')){prefs.bedtime[kind].timer=normalizeTimer(timer,kind);save();refreshBedtimeChoices();status('Bedtime timer saved.');}else{player.setTimer(kind,timer);prefs.timers[kind]=player.snapshot().timerSettings[kind];if(bedtimePlaying===kind)prefs.bedtime[kind].timer=prefs.timers[kind];save();refreshBedtimeChoices();status('Timer set.');}}
  else if(f.matches('[data-nf-save-mix]')){e.preventDefault();e.stopPropagation();const name=String(new FormData(f).get('name')||'').trim(),layers=player.snapshot().sounds.map(t=>({id:t.asset.id,gain:t.gain}));if(!name||!layers.length)return;if(prefs.mixes.length>=12){status('Keep up to 12 saved mixes. Remove one first.');return;}prefs.mixes.push({id:'mix-'+(globalThis.crypto?.randomUUID?.()||Date.now()).toString().toLowerCase(),name:name.slice(0,60),layers});save();status('Your sound mix is saved.');render();}
 }
 function bind(el){if(!el)return;mount(el);el.addEventListener('click',handleClick);el.addEventListener('input',handleInput);el.addEventListener('change',handleInput);el.addEventListener('submit',submit);}
 configure();
 return {bind,setContext,bindBedtime,openTonight(){tab='tonight';filter='all';query='';render();root?.querySelector('.nf-bedtime-settings')?.setAttribute('open','');}};
}

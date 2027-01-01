import {READING_PROVIDERS,RR_COLOURS,RR_PROVIDER_GUIDES,providerForLink,providerBookURL,readingDisplayTitle,sharedReadingDraft,pastedReadingURL,cleanBook,emptyReadingRoom,cleanReadingRoom,mergeReadingRoom,rebaseReadingRoom,progressPercent,progressLabel,clockLabel,searchReadingBooks,makeReadingEvent,readingUpcoming,readingStats,validReadingEvent,cleanReadingEvent,validReadingDay,readingLink} from './reading-room-data.js?v=0.4.525';
import {createReadingPlayer} from './reading-room-player.js?v=0.4.525';
import {privateReadingCache,openReadingDrive,syncReadingRoom,libraryRecords} from './reading-room-cloud.js?v=0.4.525';
import {sameNotebookValue as same} from './sync.js?v=0.4.525';
import {optimiseImage} from './image-optimisation.js?v=0.4.525';
import {dateKey,addDays} from './calendar.js?v=0.4.525';
import {stopHelpNarration} from './feature-help.js?v=0.4.525';
import {nightfallStories} from './nightfall-catalogue.js?v=0.4.525';
import {guidedRecordings} from './meditation-recordings.js?v=0.4.525';
const styleURL=new URL('./reading-room.css?v=0.4.525',import.meta.url).href;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const builtIns=[...nightfallStories.filter(x=>x.ready).map(x=>({id:'nightfall-'+x.id,title:x.title,narrator:x.narrator||'Ringbound',duration:x.duration,src:x.src,cover:x.cover})),
 ...Object.entries(guidedRecordings).filter(([,x])=>x.approved===true).map(([id,x])=>({id:'meditation-'+id,title:'Meditation · '+id,narrator:x.voice||'Ringbound',duration:x.duration,src:x.file}))];
const builtin=id=>builtIns.find(x=>x.id===id);
const keyFor=owner=>owner+'-reading-room-v1';
const linkFor=b=>readingLink(b.url,b.provider)||READING_PROVIDERS[b.provider]?.home||'';
const icon=kind=>kind==='read'?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6c-3-2-7-3-10-1v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-2-7-1-10 1Zm0 0v14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13v-1a8 8 0 0 1 16 0v1M4 12h2a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 1-2Zm16 0h-2a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-4a2 2 0 0 0-1-2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const btn=(action,label,extra='',cls='rr-secondary')=>'<button type="button" class="'+cls+'" data-rr="'+action+'" '+extra+'>'+label+'</button>';
const opt=(value,label,selected)=>'<option value="'+esc(value)+'" '+(value===selected?'selected':'')+'>'+esc(label)+'</option>';
const field=(label,body)=>'<label class="rr-field"><span>'+label+'</span>'+body+'</label>';
const dateLabel=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
export function readingMediaStore(scope){
 const open=()=>new Promise((resolve,reject)=>{const r=indexedDB.open('ringbound-reading-room-media-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 async function act(id,value,mode='get'){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('files',mode==='get'?'readonly':'readwrite'),s=tx.objectStore('files'),key=scope+':'+id,r=mode==='put'?s.put(value,key):mode==='delete'?s.delete(key):s.get(key);tx.oncomplete=()=>resolve(mode==='get'?r.result:true);tx.onabort=tx.onerror=()=>reject(tx.error||Error('File storage unavailable'));});}finally{db.close();}}
 return {get:id=>act(id),put:(id,file)=>act(id,file,'put'),delete:id=>act(id,null,'delete')};
}
export function launchReadingProvider(book,open=(url)=>window.open(url,'_blank','noopener,noreferrer')){
 const url=linkFor(book);if(!url)return false;open(url);return true;
}
export function createReadingRoom({scope:initialScope,events=()=>[],saveEvent=async()=>false,saveEvents=null,applyEvent=async()=>false,openCalendar=()=>{},openTool=()=>{},canEdit=()=>true,connectDrive,toast=()=>{}}){
 if(!document.querySelector('#reading-room-style')){const l=document.createElement('link');l.id='reading-room-style';l.rel='stylesheet';l.href=styleURL;document.head.append(l);}
 let scheduleSignature='',owner=initialScope,root=null,visible=false,editable=true,view='library',selected='',query='',filter='all',sort='recent',notice='',editor=null,scheduleDraft=null,logDraft=null,storageError=false,coverURLs=new Map(),coverGeneration=0,syncing=false,syncTimer=0,lastSync=0,syncWait=0,syncMessage='',mini=null,playerBook='',operation=0;
 const id=()=>crypto.randomUUID();
 let data=read(),media=readingMediaStore(owner);
 function read(){try{const raw=localStorage.getItem(keyFor(owner));if(!raw)return emptyReadingRoom();const clean=cleanReadingRoom(JSON.parse(raw));if(!clean){storageError=true;return emptyReadingRoom();}storageError=false;return clean;}catch{storageError=true;return emptyReadingRoom();}}
 function commit(next,{quiet=false}={}){if(!editable||!canEdit()||storageError)throw Error('Reading Room storage is not ready. Your saved data has not changed.');const cleaned=cleanReadingRoom(next);if(!cleaned)throw Error('Reading record is invalid.');let latestRaw,latest;try{latestRaw=localStorage.getItem(keyFor(owner));latest=latestRaw===null?emptyReadingRoom():cleanReadingRoom(JSON.parse(latestRaw));}catch{throw Error('The existing library could not be read. It has not been overwritten.');}if(!latest)throw Error('The existing library could not be read. It has not been overwritten.');const merged=rebaseReadingRoom(data,cleaned,latest);if(!merged)throw Error('This book or reading history changed in another tab. Your saved library is safe. Copy any draft text before reloading Ringbound.');try{if(localStorage.getItem(keyFor(owner))!==latestRaw)throw Error('changed');localStorage.setItem(keyFor(owner),JSON.stringify(merged));}catch{throw Error('Could not save your reading library. Another tab may have changed it, or device storage may be full.');}data=merged;if(!quiet)queueSync(true);return true;}
 const bookById=k=>data.books.find(x=>x.id===k&&!x.deleted);
 const allBooks=()=>data.books.filter(x=>!x.deleted);
 const activeSchedule=()=>events().filter(e=>e.source==='reading-room'&&!e.deleted);
 function putBook(value,quiet=false){const b=cleanBook({...value,updatedAt:Date.now()});if(!b)throw Error('Choose a title and source.');const next=structuredClone(data),i=next.books.findIndex(x=>x.id===b.id);if(i<0)next.books.push(b);else next.books[i]=b;commit(next,{quiet});return b;}
 function addLog(book,minutes,pages,day=dateKey(new Date())){if(!minutes&&!pages)return;const next=structuredClone(data);next.logs.push({id:id(),bookId:book.id,day,minutes:Math.max(0,Math.min(1440,minutes)),pages:Math.max(0,Math.min(10000,pages)),kind:book.kind,createdAt:Date.now(),deleted:false});commit(next);}
 function updateProgress(bookId,patch){if(!editable||!canEdit())return;const b=bookById(bookId);if(!b)return;try{putBook({...b,...patch},true);}catch(e){notice=e.message;player.pause();}}
 function updatePlayer(s){paintPlayer(s);if(!s.playing&&s.id)queueSync();if(!visible)paintMini(s);setMediaSession(s);}
 const client=id();let channel=null;
 try{channel=new BroadcastChannel('ringbound-nightfall-playback');channel.onmessage=e=>{if(e.data?.type==='start'&&e.data.client!==client)player.pause();};}catch{}
 const claim=()=>{stopHelpNarration();window.dispatchEvent(new CustomEvent('ringbound:reading-playing'));try{channel?.postMessage({type:'start',client});localStorage.setItem('ringbound-nightfall-playing-tab',client+':'+Date.now());}catch{}};
 const player=createReadingPlayer({onChange:updatePlayer,onProgress:updateProgress,onLog:(bookId,seconds)=>{if(!editable||!canEdit())return;const b=bookById(bookId);if(b)try{addLog(b,Math.round(seconds/60*100)/100,0);}catch{}},onError:message=>{notice=message;paintNotice();toast(message);},claim});
 window.addEventListener('ringbound:help-playing',()=>player.pause());
 window.addEventListener('ringbound:nightfall-playing',()=>player.close());
 window.addEventListener('storage',e=>{if(e.key==='ringbound-nightfall-playing-tab'&&e.newValue&&!e.newValue.startsWith(client+':'))player.pause();});
 window.addEventListener('pagehide',()=>player.pause());document.addEventListener('visibilitychange',()=>{player.checkTimer();if(!document.hidden)queueSync();});
 window.addEventListener('online',()=>queueSync(true));
 function setMediaSession(s){if(!navigator.mediaSession||!s.id)return;const b=bookById(s.id);try{
  if(b&&typeof MediaMetadata!=='undefined'&&playerBook!==s.id){playerBook=s.id;navigator.mediaSession.metadata=new MediaMetadata({title:b.title,artist:b.author||b.narrator||'Reading Room',album:'Ringbound'});}
  navigator.mediaSession.playbackState=s.playing?'playing':'paused';
  if(s.duration&&s.position<=s.duration)navigator.mediaSession.setPositionState({duration:s.duration,position:s.position,playbackRate:s.speed});
  for(const [action,fn] of Object.entries({play:()=>void player.play(),pause:()=>player.pause(),stop:()=>player.close(),seekbackward:d=>player.skip(-(d.seekOffset||15)),seekforward:d=>player.skip(d.seekOffset||30),seekto:d=>player.seek(d.seekTime)}))try{navigator.mediaSession.setActionHandler(action,fn);}catch{}
 }catch{}}
 function choice(){try{return JSON.parse(localStorage.getItem(owner+'-reading-room-drive-sync-v1')||'null');}catch{return null;}}
 function calendarChanged(){const signature=JSON.stringify(events().filter(validReadingEvent));if(signature!==scheduleSignature){scheduleSignature=signature;queueSync(true);}}
 function queueSync(changed=false){if(!choice()?.enabled||!editable||!canEdit()||!navigator.onLine||document.hidden||player.state().playing||syncing)return;if(changed&&syncTimer){clearTimeout(syncTimer);syncTimer=0;}if(syncTimer)return;syncTimer=setTimeout(()=>{syncTimer=0;void sync(false);},Math.max(changed?3000:5000,syncWait-Date.now(),120000-(Date.now()-lastSync)));}
 async function sync(manual=true){
  if(syncing||!editable||!canEdit())return;
  if(!navigator.onLine){syncMessage='Offline · library stays on this device.';paintSync();return;}
  if(!connectDrive){syncMessage='Connect personal Google Drive in Settings first.';paintSync();return;}
  const old=choice();
  if(manual&&!old?.enabled&&!confirm('Sync your Reading Room library and scheduled sessions using your private Google Drive? Audio files stay on this device.'))return;
  syncing=true;syncMessage='Checking your private Reading Room…';paintSync();const scope=owner;
  try{
   const active=()=>scope===owner&&editable&&canEdit()&&navigator.onLine;
   const session=await connectDrive(active),drive=await openReadingDrive(session,scope);
   if(!active())return;if(old?.namespace&&old.namespace!==drive.namespace)throw Error('Reconnect the Google account originally used for Reading Room sync.');
   localStorage.setItem(scope+'-reading-room-drive-sync-v1',JSON.stringify({enabled:true,namespace:drive.namespace}));
   const isActive=()=>active()&&session.active()&&choice()?.enabled&&choice()?.namespace===drive.namespace;
   const records=()=>libraryRecords(data,events());
   const result=await syncReadingRoom({drive,cache:privateReadingCache(scope),records,active:isActive,apply:async(key,expected,value)=>{
    if(!isActive()||!same(records().get(key)||null,expected))return false;
    if(value.type==='schedule')return applyEvent(value.data,expected?.data||null);
    const next=structuredClone(data);
    if(value.type==='settings')next.goal=value.data;
    else{const list=value.type==='book'?next.books:next.logs,i=list.findIndex(x=>x.id===value.id);if(i<0)list.push(value.data);else list[i]=value.data;}
    return commit(next,{quiet:true});
   }});
   if(!isActive())return;lastSync=Date.now();syncWait=0;
   syncMessage=result.conflicts?'Different versions retained safely · '+result.conflicts+' need review.':result.pending?'Some changes pending · local copies retained.':'Library synced privately with Google Drive.';
  }catch(e){if(scope===owner){syncWait=Date.now()+120000;syncMessage=e.message||'Sync pending · local copies retained.';}}
  finally{syncing=false;if(scope===owner){if(!editor&&!scheduleDraft&&!logDraft)paint();else paintSync();queueSync();}}
 }
 function paintSync(){const el=root?.querySelector('[data-rr-sync-status]');if(el)el.textContent=syncMessage||(choice()?.enabled?'Private Drive sync enabled':'Saved on this device');const button=root?.querySelector('[data-rr="sync"]');if(button)button.disabled=syncing;}
 function stopSync(){const c=choice();if(c)localStorage.setItem(owner+'-reading-room-drive-sync-v1',JSON.stringify({...c,enabled:false}));clearTimeout(syncTimer);syncTimer=0;syncMessage='Private sync paused. Your library stays here.';paint();}
 function paintNotice(){const e=root?.querySelector('[data-rr-notice]');if(e)e.textContent=notice;}
 function bookArt(b,extra=''){const asset=b.provider==='ringbound'?builtin(b.ringboundId):null;return '<span class="rr-cover rr-'+esc(b.colour)+' '+extra+'" '+(b.coverId?'data-rr-cover="'+esc(b.coverId)+'"':'')+'>'+(asset?.cover?'<img src="'+esc(asset.cover)+'" alt="" loading="lazy">':'<span class="rr-cover-foil">'+icon(b.kind)+'<span>'+esc(b.title)+'</span><small>'+esc(b.author||READING_PROVIDERS[b.provider]?.label||'Reading Room')+'</small></span>')+'</span>';}
 function progress(b){return '<div class="rr-progress"><div class="rr-track"><span style="width:'+progressPercent(b)+'%"></span></div><small>'+esc(progressLabel(b))+'</small></div>';}
 function card(b){return '<article class="rr-book">'+bookArt(b)+'<div class="rr-book-info"><span class="rr-provider">'+icon(b.kind)+esc(READING_PROVIDERS[b.provider].label)+'</span><h3>'+esc(b.title)+'</h3><p>'+esc(b.author||b.narrator||'')+'</p>'+progress(b)+'<div class="rr-card-actions">'+btn('continue',b.kind==='read'?'Read':'Listen','data-id="'+esc(b.id)+'"','rr-primary')+btn('detail','Details','data-id="'+esc(b.id)+'"')+btn('favourite',b.favourite?'★':'☆','data-id="'+esc(b.id)+'" aria-label="'+(b.favourite?'Remove favourite':'Favourite')+'" aria-pressed="'+b.favourite+'"','rr-icon')+'</div></div></article>';}
 function hero(){
  const recent=allBooks().filter(x=>!x.completed).sort((a,b)=>b.lastOpened-a.lastOpened||b.createdAt-a.createdAt)[0],stats=readingStats(data);
  return '<header class="rr-banner"><div><span class="rr-eyebrow">Your personal library</span><h2>The Reading Room</h2><p>Make time for the next chapter.</p></div><img src="assets/planner-art/reading-room.webp?art=20261230" alt="" decoding="async"></header><div class="rr-top-actions">'+btn('add','+ Add a book','','rr-primary')+btn('info','ⓘ','aria-label="About the Reading Room"','rr-icon')+'</div>'+
   (recent?'<section class="rr-continue" aria-label="Continue reading or listening">'+bookArt(recent)+'<div><small>Continue '+(recent.kind==='read'?'reading':'listening')+'</small><h3>'+esc(recent.title)+'</h3><p>'+esc(READING_PROVIDERS[recent.provider].label)+'</p>'+progress(recent)+btn('continue',recent.kind==='read'?'Continue reading':'Continue listening','data-id="'+esc(recent.id)+'"','rr-primary')+'</div></section>':'<section class="rr-empty"><span class="rr-empty-icon">'+icon('read')+'</span><h3>Your shelf is waiting</h3><p>Add a book you are reading, an audiobook link, or a personal file.</p></section>')+
   '<div class="rr-stats"><div><strong>'+Math.round(stats.minutes)+'</strong><span>Minutes this week</span></div><div><strong>'+stats.pages+'</strong><span>Pages this week</span></div><div><strong>'+allBooks().filter(b=>b.completed).length+'</strong><span>Books completed</span></div></div>';
 }
 function nav(){return '<nav class="rr-nav" aria-label="Reading Room views">'+[['library','Library'],['plan','Reading plan'],['progress','Progress']].map(([k,label])=>btn('nav',label,'data-view="'+k+'" aria-pressed="'+(view===k)+'"',view===k?'rr-selected':'rr-secondary')).join('')+'</nav>';}
 function library(){
  const upcoming=readingUpcoming(activeSchedule(),dateKey(new Date()),31),scheduled=new Set(upcoming.map(x=>x.event.readingBookId));const books=searchReadingBooks(data.books,{query,filter,sort,scheduled});
  return hero()+(upcoming[0]?'<section class="rr-next"><strong>Next session</strong><span>'+esc(dateLabel(upcoming[0].day))+' · '+esc(upcoming[0].event.time)+' · '+esc(upcoming[0].event.readingTitle)+'</span>'+btn('nav','View plan','data-view="plan"')+'</section>':'')+
  '<div class="rr-library-controls"><label class="rr-search"><span>Find a book</span><input type="search" data-rr-query placeholder="Search title, author, provider…" value="'+esc(query)+'" data-no-writing-tools></label><div class="rr-filters"><label>Filter <select data-rr-filter>'+[['all','All books'],['active','In progress'],['scheduled','Scheduled'],['completed','Completed'],['favourites','Favourites'],['read','E-books'],['listen','Audiobooks'],...Object.entries(READING_PROVIDERS).map(([k,p])=>[k,p.label])].map(([k,t])=>opt(k,t,filter)).join('')+'</select></label><label>Sort <select data-rr-sort>'+opt('recent','Recently opened',sort)+opt('title','Title A–Z',sort)+'</select></label></div></div><section class="rr-grid" data-rr-grid aria-label="My library">'+(books.length?books.map(card).join(''):'<p class="rr-empty">No matching books yet.</p>')+'</section>';
 }
 function plan(){const entries=readingUpcoming(activeSchedule(),dateKey(new Date()),31);return '<section class="rr-panel"><div class="rr-heading"><h2>Reading plan</h2>'+btn('add','+ Add a book')+'</div><p>Upcoming sessions for the next month. Tap a session to continue.</p>'+
  (entries.length?entries.map(({event:e,day})=>'<article class="rr-session"><span class="rr-session-date">'+esc(dateLabel(day))+'<strong>'+esc(e.time)+'</strong></span><div><strong>'+esc(e.readingTitle)+'</strong><small>'+esc(READING_PROVIDERS[e.readingProvider]?.label)+' · '+esc(e.readingMinutes||'')+' min</small></div><div class="rr-session-actions">'+btn('session','Open','data-id="'+esc(e.id)+'" data-day="'+esc(day)+'"','rr-primary')+btn('calendar','Calendar','data-day="'+esc(day)+'"')+btn('reschedule','Edit','data-id="'+esc(e.id)+'"')+btn('skip','Skip','data-id="'+esc(e.id)+'" data-day="'+esc(day)+'"')+'</div></article>').join(''):'<div class="rr-empty"><h3>A little time for a good book</h3><p>Choose a saved title to schedule your first session.</p>'+btn('nav','Your library','data-view="library"')+'</div>')+'</section>';}
 function history(){const weekly=readingStats(data),max=Math.max(1,...weekly.days.map(d=>d.minutes)),percent=Math.min(100,Math.round(weekly.minutes/data.goal*100));return '<section class="rr-panel rr-progress-panel"><h2>Your reading journey</h2><p>Actual time and pages you have recorded, not just appointments.</p><div class="rr-goal"><div class="rr-ring" style="--rr-progress:'+percent+'%"><b>'+percent+'%</b></div><div><h3>'+Math.round(weekly.minutes)+' of '+data.goal+' min</h3><p>Weekly goal</p><form data-rr-form="goal">'+field('Minutes / week','<input type="number" min="5" max="10080" name="goal" value="'+data.goal+'" required>')+'<button class="rr-primary">Save goal</button></form></div></div><div class="rr-bars" aria-label="Minutes by day">'+weekly.days.map(d=>'<div><small>'+Math.round(d.minutes)+'</small><span style="height:'+Math.max(3,d.minutes/max*90)+'%"></span><small>'+esc(new Date(d.day+'T12:00').toLocaleDateString('en-GB',{weekday:'short'}))+'</small></div>').join('')+'</div><h3>History</h3>'+(data.logs.filter(x=>!x.deleted).length?data.logs.filter(x=>!x.deleted).sort((a,b)=>b.day.localeCompare(a.day)||b.createdAt-a.createdAt).slice(0,100).map(l=>'<div class="rr-history-row"><span>'+esc(dateLabel(l.day))+'</span><strong>'+esc(bookById(l.bookId)?.title||data.books.find(x=>x.id===l.bookId)?.title||'Book')+'</strong><span>'+Math.round(l.minutes)+' min'+(l.pages?' · '+l.pages+' pages':'')+'</span>'+btn('delete-log','×','data-id="'+esc(l.id)+'" aria-label="Remove history entry"','rr-icon')+'</div>').join(''):'<p class="rr-empty">Your completed sessions will be kept here.</p>')+'</section>';}
 function detail(b){
  const internal=READING_PROVIDERS[b.provider].canPlayInsideRingbound;
  return '<section class="rr-panel"><div class="rr-detail">'+bookArt(b)+'<div><span class="rr-provider">'+icon(b.kind)+esc(READING_PROVIDERS[b.provider].label)+'</span><h2>'+esc(b.title)+'</h2><p>'+esc([b.author,b.narrator].filter(Boolean).join(' · '))+'</p>'+progress(b)+'<div class="rr-card-actions">'+btn('continue',internal?'Play inside Ringbound':b.kind==='read'?'Open book':'Open in '+esc(READING_PROVIDERS[b.provider].label),'data-id="'+esc(b.id)+'"','rr-primary')+btn('schedule','Schedule','data-id="'+esc(b.id)+'"','rr-primary')+'</div></div></div>'+
  (internal?'<section class="rr-player" data-rr-player></section>':'<p class="rr-hint">'+(b.provider==='localBook'?'Opens a supported local file in your device reader. Record the page manually.':b.provider==='other'&&!b.url?'Record your progress after reading your physical book.':'Your provider handles your account, downloads, actual playback and exact position. Ringbound opens your saved link; you may need to tap Play.')+'</p>')+
  '<details class="rr-more rr-book-options"><summary>Book options</summary><div class="rr-toolbar">'+btn('log','Log progress','data-id="'+esc(b.id)+'"')+btn('edit','Edit details','data-id="'+esc(b.id)+'"')+btn('favourite',b.favourite?'★ Favourite':'☆ Favourite','data-id="'+esc(b.id)+'"')+btn('complete',b.completed?'Mark as reading':'Mark completed','data-id="'+esc(b.id)+'"')+btn('delete','Remove book','data-id="'+esc(b.id)+'"','rr-danger')+'</div></details>'+
  (b.notes?'<h3>Notes</h3><p class="rr-notes">'+esc(b.notes)+'</p>':'')+'</section>';
 }
 function chooseProvider(){
  const groups=[['Choose your book service',['audible','spotify','libby','kindle','apple','google']],['Or bring your own',['localAudio','localBook','ringbound','other']]];
  return '<section class="rr-panel rr-choose"><div class="rr-heading"><h2>Add a book</h2>'+btn('cancel','Cancel')+'</div><p>Choose where your book is. Ringbound will open it when it is time to read or listen.</p>'+groups.map(([label,items])=>'<h3>'+label+'</h3><div class="rr-source-grid">'+items.map(key=>'<button type="button" class="rr-source rr-source-'+key+'" data-rr="choose-source" data-provider="'+key+'"><span class="rr-source-symbol">'+icon(READING_PROVIDERS[key].kind==='listen'?'listen':'read')+'</span><span><strong>'+esc(READING_PROVIDERS[key].label)+'</strong><small>'+esc(RR_PROVIDER_GUIDES[key].label)+'</small></span><span aria-hidden="true">›</span></button>').join('')+'</div>').join('')+'</section>';
 }
 function providerGuide(provider){
  const p=READING_PROVIDERS[provider],g=RR_PROVIDER_GUIDES[provider];
  if(!p?.home||!g?.steps)return '';
  return '<div class="rr-guide"><h3>1. Choose your book</h3><a class="rr-primary rr-open-provider" href="'+esc(p.home)+'" target="_blank" rel="noopener noreferrer">Open '+esc(p.label)+' ↗</a><p>'+esc(g.steps)+'</p><p class="rr-hint">Return here and paste the link. If your device offers Share to Ringbound, choose Add to Reading Room instead. Use your existing '+esc(p.label)+' account. Ringbound never asks for its password.</p>'+(g.help?'<a class="rr-guide-help" href="'+esc(g.help)+'" target="_blank" rel="noopener noreferrer">Help from '+esc(p.label)+' ↗</a>':'')+'</div>';
 }
 function editForm(b){
  if(!b?.provider)return chooseProvider();
  const editing=!!b.id,external=!!READING_PROVIDERS[b.provider]?.home,colour=b.colour||RR_COLOURS[allBooks().length%RR_COLOURS.length];
  return '<section class="rr-panel rr-quick-add"><div class="rr-heading"><h2>'+ (editing?'Edit book':'Add from '+esc(READING_PROVIDERS[b.provider].label))+'</h2>'+btn('cancel','Cancel')+'</div><form class="rr-form" data-rr-form="book" data-id="'+esc(b.id||'')+'">'+
   (editing?field('Source','<select name="provider" data-rr-provider>'+Object.entries(READING_PROVIDERS).map(([k,p])=>opt(k,p.label,b.provider)).join('')+'</select>'):'<input type="hidden" name="provider" value="'+esc(b.provider)+'">'+btn('change-source','‹ Change source'))+
   '<div data-rr-guide>'+providerGuide(b.provider)+'</div>'+
   '<div data-rr-link-field>'+field(external?'2. Paste your book link':'Book link (optional)','<span class="rr-paste-row"><input name="url" type="text" value="'+esc(b.url||'')+'" placeholder="Paste the shared book link" autocomplete="off" data-no-writing-tools>'+btn('paste-link','Paste','','rr-secondary')+'</span>')+'<p class="rr-hint" data-rr-link-hint>Only the link is saved. Your provider will remember your place.</p></div>'+
   '<div data-rr-built-in hidden>'+field('Choose a Ringbound recording','<select name="ringboundId" data-rr-builtin>'+opt('','Choose a recording',b.ringboundId)+builtIns.map(a=>opt(a.id,a.title,b.ringboundId)).join('')+'</select>')+'</div>'+
   '<div data-rr-file-field hidden>'+field('Choose your own file','<input name="media" type="file" accept=".mp3,.m4a,.m4b,.aac,.wav,.ogg,.opus,.flac,.pdf,.epub,audio/*,application/pdf,application/epub+zip">')+'<p class="rr-hint">Choose from your device or personal cloud files. No upload to Ringbound. '+esc(b.fileName||'')+'</p></div>'+
   field('Name on your reminder (optional for linked books)','<input name="title" maxlength="180" value="'+esc(b.title||'')+'" placeholder="Book title, if the link does not include it" autocomplete="off">')+
   '<div data-rr-kind-field>'+field('Format','<select name="kind">'+opt('listen','Audiobook',b.kind||'listen')+opt('read','E-book / physical book',b.kind)+'</select>')+'</div>'+
   '<details class="rr-more"><summary>More details (optional)</summary><div class="rr-more-body"><div class="rr-form-grid">'+field('Author','<input name="author" maxlength="150" value="'+esc(b.author||'')+'">')+field('Narrator','<input name="narrator" maxlength="150" value="'+esc(b.narrator||'')+'">')+
   field('Total pages (optional)','<input type="number" name="totalPages" min="0" max="100000" value="'+esc(b.totalPages||'')+'">')+field('Audio length in minutes (optional)','<input type="number" name="duration" min="0" max="16000" value="'+esc(b.duration?Math.round(b.duration/60):'')+'">')+'</div>'+
   field('Cover colour','<select name="colour">'+RR_COLOURS.map(c=>opt(c,c[0].toUpperCase()+c.slice(1),colour)).join('')+'</select>')+field('Personal cover image (optional)','<input name="cover" type="file" accept="image/jpeg,image/png,image/webp">')+
   field('Notes','<textarea rows="3" name="notes" maxlength="4000">'+esc(b.notes||'')+'</textarea>')+field('Tags (optional)','<input name="tags" maxlength="300" value="'+esc(b.tags||'')+'">')+'</div></details><div class="rr-form-actions">'+
   (editing?'<button type="submit" class="rr-primary">Save book</button>':'<button type="submit" name="next" value="schedule" class="rr-primary">Add &amp; schedule</button><button type="submit" name="next" value="shelf" class="rr-secondary">Save book</button>')+'</div></form></section>';
 }
 function scheduleForm(x){
  const b=bookById(x.bookId)||x.fallback;if(!b)return '<p>Book not available.</p>';const e=x.event||{};
  const next=new Date();next.setHours(18,0,0,0);if(next<=new Date())next.setDate(next.getDate()+1);
  return '<section class="rr-panel rr-quick-add"><div class="rr-heading"><h2>When shall we '+(b.kind==='read'?'read':'listen')+'?</h2>'+btn('cancel','Not now')+'</div><h3>'+esc(b.title)+'</h3><form class="rr-form" data-rr-form="schedule"><div class="rr-form-grid">'+
   field('Date','<input type="date" name="date" required value="'+esc(e.date||dateKey(next))+'">')+field('Start time','<input type="time" name="time" required value="'+esc(e.time||'18:00')+'">')+'</div>'+
   field('Repeat','<select name="repeat">'+[['none','One time'],['daily','Every day'],['weekly','Every week'],['monthly','Every month'],['yearly','Every year']].map(([v,l])=>opt(v,l,e.repeat||'none')).join('')+'</select>')+
   '<p class="rr-hint rr-remind-summary" data-rr-reminder-summary>Ringbound will remind you at the start of your session while the app is open.</p><details class="rr-more"><summary>More options</summary><div class="rr-more-body rr-form-grid">'+
   field('Duration (minutes)','<input type="number" name="minutes" required min="5" max="480" value="'+esc(e.readingMinutes||30)+'">')+
   field('Reminder','<select name="reminder">'+[['','No reminder'],['0','At start'],['5','5 minutes before'],['10','10 minutes before'],['15','15 minutes before'],['30','30 minutes before'],['60','1 hour before']].map(([v,l])=>opt(v,l,e.reminder??'0')).join('')+'</select>')+
   '<div data-rr-until '+((e.repeat&&e.repeat!=='none')?'':'hidden')+'>'+field('Repeat until (optional)','<input type="date" name="until" value="'+esc(e.until||'')+'">')+'</div></div></details>'+
   '<p class="rr-hint">Closed-app alerts require the separate background notification setup.</p><div class="rr-form-actions"><button type="submit" class="rr-primary">Save to Calendar</button></div></form></section>';
 }
 function logForm(x){const b=bookById(x.bookId);return b?'<section class="rr-panel"><div class="rr-heading"><h2>Log your progress</h2>'+btn('cancel','Cancel')+'</div><h3>'+esc(b.title)+'</h3><form class="rr-form" data-rr-form="log"><div class="rr-form-grid">'+field('Date','<input type="date" required name="day" value="'+esc(x.day||dateKey(new Date()))+'">')+field('Minutes spent','<input type="number" name="minutes" min="0" max="1440" value="'+esc(x.minutes||0)+'">')+
  (b.kind==='read'?field('Current page','<input type="number" name="page" min="0" max="'+(b.totalPages||100000)+'" value="'+b.page+'">')+field('Pages read this session','<input type="number" name="pages" min="0" max="10000" value="0">'):field('Last-known position (minutes)','<input type="number" name="position" min="0" max="16000" step=".1" value="'+(b.position?Math.round(b.position/6)/10:'')+'">'))+
  field('Chapter (optional)','<input name="chapter" maxlength="100" value="'+esc(b.chapter)+'">')+'</div><button class="rr-primary">Save progress</button></form></section>':'<p>Book not available.</p>';}
 function info(){return '<section class="rr-panel"><h2>Read and listen with Ringbound</h2><p>Schedule a book from your preferred service, then start it from your calendar. Local audio and approved Ringbound recordings play inside Ringbound with resume, speed and sleep timer controls. External services handle their own playback, accounts and downloads; Ringbound does not store passwords or bypass DRM.</p><p>Your book list and listening progress are saved locally. Optional private Google Drive sync copies small records; personal audio and book files stay on your device. Select those files from your own cloud when needed.</p>'+btn('cancel','Back to library')+'</section>';}
 function extras(){return '<details class="rr-extras"><summary>Library settings &amp; backup</summary><div class="rr-toolbar">'+btn('sync',choice()?.enabled?'Sync now':'Enable private Drive sync')+(choice()?.enabled?btn('pause-sync','Pause sync'):'')+btn('export','Export library')+btn('clear-history','Clear history','','rr-danger')+'<label class="rr-secondary rr-import">Import library<input type="file" data-rr-import accept="application/json,.json" hidden></label></div><p class="rr-hint" data-rr-sync-status></p><p class="rr-hint">Exports contain metadata and schedules, not large files. Keep your original personal book and audio files in your own storage.</p></details>';}
 function paint(){if(!root?.isConnected)return;for(const u of coverURLs.values())URL.revokeObjectURL(u);coverURLs.clear();++coverGeneration;
  root.innerHTML='<div class="rr-room">'+nav()+'<p role="status" class="rr-notice" data-rr-notice>'+esc(notice)+'</p>'+
   (storageError?'<p class="rr-warning">The existing library could not be read. It has not been overwritten.</p>':editor?editForm(editor):scheduleDraft?scheduleForm(scheduleDraft):logDraft?logForm(logDraft):view==='detail'&&bookById(selected)?detail(bookById(selected)):view==='plan'?plan():view==='progress'?history():view==='info'?info():library())+extras()+'</div>';
  editor&&updateEditor(root.querySelector('[data-rr-form="book"]'));scheduleDraft&&updateSchedule(root.querySelector('[data-rr-form="schedule"]'));paintSync();paintPlayer(player.state());void hydrateCovers();
 }
 async function hydrateCovers(){const gen=coverGeneration,scope=owner;for(const node of root?.querySelectorAll('[data-rr-cover]')||[]){const key=node.dataset.rrCover;try{let url=coverURLs.get(key);if(!url){const file=await media.get(key);if(gen!==coverGeneration||scope!==owner||!node.isConnected)return;if(!(file instanceof Blob))continue;url=URL.createObjectURL(file);coverURLs.set(key,url);}const img=document.createElement('img');img.src=url;img.alt='';img.loading='lazy';node.replaceChildren(img);}catch{}}}
 function updateEditor(form){if(!form)return;const p=form.elements.provider.value;form.querySelector('[data-rr-guide]').innerHTML=providerGuide(p);form.querySelector('[data-rr-link-field]').hidden=['localAudio','localBook','ringbound'].includes(p);form.querySelector('[data-rr-built-in]').hidden=p!=='ringbound';form.querySelector('[data-rr-file-field]').hidden=!['localAudio','localBook'].includes(p);const kind=READING_PROVIDERS[p].kind;form.querySelector('[data-rr-kind-field]').hidden=kind!=='both';if(kind!=='both')form.elements.kind.value=kind;}
 function ingestLink(form,raw){const provider=form.elements.provider.value,link=providerBookURL(provider,raw);if(!link)return false;const title=readingDisplayTitle(raw);form.elements.url.value=link;if(title&&!form.elements.title.value.trim())form.elements.title.value=title;return true;}
 function updateSchedule(form){if(!form)return;const until=form.querySelector('[data-rr-until]');until.hidden=form.elements.repeat.value==='none';const remind=form.elements.reminder.value;form.querySelector('[data-rr-reminder-summary]').textContent=remind===''?'No reminder selected.':remind==='0'?'Ringbound will remind you at the start of your session while the app is open.':'Ringbound will remind you '+remind+' minutes before the session while the app is open.';}
 function beginSharedBook(draft){if(!editable||!canEdit())return;const clean=sharedReadingDraft(draft.url,draft.title);if(!clean)return;const existing=allBooks().find(b=>b.provider===clean.provider&&b.url===clean.url);if(existing){selected=existing.id;editor=null;scheduleDraft={bookId:existing.id};}else{editor=clean;scheduleDraft=null;}logDraft=null;view='library';notice='';paint();}

 function paintPlayer(s){const panel=root?.querySelector('[data-rr-player]');if(!panel)return;const b=bookById(selected);if(!b)return;if(s.id!==b.id){panel.innerHTML='<p class="rr-hint">Start listening to use the Ringbound player. Your position is remembered on this device.</p>';return;}
  if(!panel.querySelector('[data-rr-position]'))panel.innerHTML='<div class="rr-player-top"><strong>Now listening</strong><span data-rr-time></span></div><input type="range" min="0" max="1" step=".1" value="0" data-rr-position aria-label="Listening position"><div class="rr-player-controls">'+btn('rewind','−15s')+btn('play','Play','','rr-primary')+btn('forward','+30s')+btn('stop','Stop')+'</div><div class="rr-player-options">'+field('Speed','<select data-rr-speed>'+[.75,1,1.25,1.5,1.75,2].map(x=>opt(String(x),x+'×',String(s.speed))).join('')+'</select>')+field('Sleep timer','<select data-rr-sleep>'+[['off','Off'],['15','15 minutes'],['30','30 minutes'],['45','45 minutes'],['60','60 minutes'],['chapter','End of chapter / book']].map(([x,l])=>opt(x,l,s.sleep)).join('')+'</select>')+'</div><div class="rr-toolbar"><select data-rr-chapter aria-label="Chapter markers"><option value="">Chapter markers</option>'+(b.chapters||[]).map(c=>opt(String(c.at),c.title+' · '+clockLabel(c.at),'')).join('')+'</select>'+btn('chapter','+ Marker')+'</div>';
  const range=panel.querySelector('[data-rr-position]');if(document.activeElement!==range){range.max=s.duration||1;range.value=s.position;}range.disabled=!s.ready;panel.querySelector('[data-rr-time]').textContent=clockLabel(s.position)+' / '+clockLabel(s.duration);panel.querySelector('[data-rr="play"]').textContent=s.playing?'Pause':'Play';if(s.id)panel.querySelector('[data-rr-speed]').value=String(s.speed);
 }
 function paintMini(s){if(!mini){mini=document.createElement('div');mini.className='rr-mini';mini.hidden=true;document.body.append(mini);mini.addEventListener('click',e=>{const a=e.target.closest('[data-rr]')?.dataset.rr;if(a==='mini-open'){selected=player.state().id;view='detail';openTool();}if(a==='play')void (player.state().playing?player.pause():player.play());if(a==='stop')player.close();});}
  mini.hidden=visible||!s.id;if(!mini.hidden)mini.innerHTML='<button type="button" data-rr="mini-open" aria-label="Open Reading Room player"><strong>'+esc(s.title)+'</strong><small>'+clockLabel(s.position)+'</small></button>'+btn('play',s.playing?'Pause':'Play')+btn('stop','Stop');
 }
 function setContext(scope,isVisible,isEditable){if(scope!==owner||!isEditable){operation++;clearTimeout(syncTimer);syncTimer=0;}if(!isEditable)editable=false;if(scope!==owner){player.close();clearTimeout(syncTimer);syncTimer=0;owner=scope;data=read();media=readingMediaStore(scope);view='library';editor=scheduleDraft=logDraft=null;selected='';lastSync=0;syncMessage='';}visible=isVisible;editable=isEditable;if(!editable)player.close();if(visible){calendarChanged();queueSync();}paintMini(player.state());}
 function bind(node){root=node;if(!node)return;node.addEventListener('click',click);node.addEventListener('submit',submit);node.addEventListener('change',change);node.addEventListener('input',input);paint();}
 async function startBook(b,{autoplay=true,externalAlreadyOpened=false}={}){
  if(!b||!editable||!canEdit())return;selected=b.id;view='detail';editor=scheduleDraft=logDraft=null;notice='';
  if(!READING_PROVIDERS[b.provider].canPlayInsideRingbound&&b.provider!=='localBook'){
    if(!externalAlreadyOpened&&linkFor(b))launchReadingProvider(b);
    if(linkFor(b))notice='Opened your saved provider link. Continue from your position in that app.';
    else notice='Record your reading progress when you return.';
    putBook({...b,lastOpened:Date.now()});paint();return;
  }
  if(b.provider==='localBook'){
   // Native reader fallback for EPUB/PDF; we never render untrusted EPUB HTML.
   if(!b.mediaId){notice='Choose a file in Edit details first.';paint();return;}
   const localScope=owner,current=++operation;const file=await media.get(b.mediaId);if(localScope!==owner||current!==operation||!editable||!canEdit())return;if(!(file instanceof Blob)){notice='File not on this device. Reattach it from your own storage.';paint();return;}
   const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=b.fileName||'Book';a.target='_blank';a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);putBook({...b,lastOpened:Date.now()});notice='Open the downloaded file in your reader. Record its page here.';paint();return;
  }
  try{
   if(player.state().id===b.id){putBook({...b,lastOpened:Date.now()});paint();if(autoplay)await player.play();return;}
   const current=++operation,scope=owner;let src,release;
   if(b.provider==='ringbound'){const asset=builtin(b.ringboundId);if(!asset)throw Error('This Ringbound recording is not available.');src=asset.src;}
   else{const file=await media.get(b.mediaId);if(!(file instanceof Blob))throw Error('Audio not on this device. Use Edit details to reattach it from your files.');src=URL.createObjectURL(file);release=()=>URL.revokeObjectURL(src);}
   if(scope!==owner||current!==operation||!editable||!canEdit()){release?.();return;}
   putBook({...b,lastOpened:Date.now()});paint();await player.load(b,src,{release,autoplay});
  }catch(e){notice=e.message;paint();}
 }
 function showBook(bookId,opts={}){const b=bookById(bookId);if(!b)return false;selected=b.id;view='detail';editor=scheduleDraft=logDraft=null;if(opts.play)void startBook(b,{autoplay:true,externalAlreadyOpened:opts.externalAlreadyOpened});else paint();return true;}
 function fromEvent(event,day,{externalAlreadyOpened=false,showOnly=false}={}){
  const b=bookById(event.readingBookId);if(b){showBook(b.id,{play:!showOnly,externalAlreadyOpened});return;}
  if(data.books.some(x=>x.id===event.readingBookId&&x.deleted)){notice='This book was removed from your shelf. Add it again if you wish to continue.';paint();return;}
  // A calendar appointment remains usable if this device has not yet synced
  // its library. Recover the minimal record from the stable event reference.
  const recovered=cleanBook({id:event.readingBookId,title:event.readingTitle||event.title,provider:event.readingProvider,kind:event.readingKind,url:event.readingURL,ringboundId:event.readingRingboundId,colour:'navy'});
  if(!recovered){notice='Book details are missing. Sync your library or add the book again.';paint();return;}
  try{putBook(recovered);if(showOnly)showBook(recovered.id);else void startBook(recovered,{externalAlreadyOpened});}catch(e){notice=e.message;paint();}
 }
 function editSchedule(event){const b=bookById(event.readingBookId)||cleanBook({id:event.readingBookId,title:event.readingTitle,provider:event.readingProvider,kind:event.readingKind,url:event.readingURL,ringboundId:event.readingRingboundId});if(!b)return;editor=logDraft=null;scheduleDraft={bookId:b.id,fallback:b,event};paint();}
 async function skipSession(event,day){if(!confirm('Skip this reading session on '+dateLabel(day)+'?'))return;const next=event.repeat&&event.repeat!=='none'?{...event,exdates:[...new Set([...(event.exdates||[]),day])]}:{...event,deleted:true};if(!await saveEvent(next,event))throw Error('Could not update your calendar');queueSync(true);notice='Session skipped.';paint();}
 async function click(e){const button=e.target.closest('[data-rr]');if(!button||!root.contains(button))return;e.stopPropagation();const a=button.dataset.rr,k=button.dataset.id,b=bookById(k);
  try{
   if(a==='nav'){view=button.dataset.view;editor=scheduleDraft=logDraft=null;notice='';paint();}
   else if(a==='add'||a==='edit'){editor=a==='edit'?structuredClone(b):{};scheduleDraft=logDraft=null;paint();}
   else if(a==='choose-source'){const provider=button.dataset.provider;if(!READING_PROVIDERS[provider])return;editor={provider,kind:READING_PROVIDERS[provider].kind==='both'?'read':READING_PROVIDERS[provider].kind};notice='';paint();}
   else if(a==='change-source'){editor={};notice='';paint();}
   else if(a==='paste-link'){const form=button.closest('form'),scope=owner;try{const raw=await navigator.clipboard.readText();if(scope!==owner||!form.isConnected||!editable||!canEdit())return;if(!ingestLink(form,raw))throw Error('Copy the selected book link from its service first.');form.elements.title.focus();}catch{if(form.isConnected){notice='Paste the book link into the field using your keyboard or long press.';paintNotice();form.elements.url.focus();}}}
   else if(a==='cancel'){editor=scheduleDraft=logDraft=null;view=selected&&bookById(selected)?'detail':'library';paint();}
   else if(a==='info'){view='info';selected='';editor=scheduleDraft=logDraft=null;paint();}
   else if(a==='detail'){selected=k;view='detail';paint();}
   else if(a==='continue'&&b){const external=!READING_PROVIDERS[b.provider].canPlayInsideRingbound&&b.provider!=='localBook'&&!!linkFor(b);if(external)launchReadingProvider(b);await startBook(b,{externalAlreadyOpened:external});}
   else if(a==='schedule'&&b){scheduleDraft={bookId:b.id};editor=logDraft=null;paint();}
   else if(a==='reschedule'){const event=activeSchedule().find(x=>x.id===k);if(event)editSchedule(event);}
   else if(a==='session'){const event=activeSchedule().find(x=>x.id===k);if(event){const fallback=bookById(event.readingBookId)||{provider:event.readingProvider,url:event.readingURL};const external=!!(fallback&&!READING_PROVIDERS[fallback.provider]?.canPlayInsideRingbound&&fallback.provider!=='localBook'&&linkFor(fallback));if(external)launchReadingProvider(fallback);fromEvent(event,button.dataset.day,{externalAlreadyOpened:external});}}
   else if(a==='skip'){const event=activeSchedule().find(x=>x.id===k);if(event)await skipSession(event,button.dataset.day);}
   else if(a==='calendar')openCalendar(button.dataset.day);
   else if(a==='log'&&b){logDraft={bookId:b.id};editor=scheduleDraft=null;paint();}
   else if(a==='favourite'&&b){putBook({...b,favourite:!b.favourite});paint();}
   else if(a==='complete'&&b){putBook({...b,completed:!b.completed});paint();}
   else if(a==='delete'&&b&&confirm('Remove '+b.title+' from your Reading Room? Calendar sessions for this title will also be cancelled. Your original file and reading history are not deleted.')){if(player.state().id===b.id)player.close();const linked=activeSchedule().filter(x=>x.readingBookId===b.id);if(linked.length){const changes=linked.map(ev=>({event:{...ev,deleted:true},expected:ev}));if(!saveEvents||!await saveEvents(changes))throw Error('Could not cancel sessions. The book is still kept.');}putBook({...b,deleted:true});if(b.mediaId)await media.delete(b.mediaId);if(b.coverId)await media.delete(b.coverId);selected='';view='library';paint();}
   else if(a==='clear-history'&&confirm('Clear reading history? Books, bookmarks and calendar plans remain.')){const next=structuredClone(data);for(const l of next.logs){l.deleted=true;l.createdAt=Date.now();}commit(next);notice='Reading history cleared.';paint();}
   else if(a==='delete-log'&&confirm('Remove this reading history entry?')){const next=structuredClone(data),l=next.logs.find(x=>x.id===k);if(l){l.deleted=true;l.createdAt=Date.now();commit(next);paint();}}
   else if(a==='play')player.state().playing?player.pause():await player.play();
   else if(a==='stop')player.close();
   else if(a==='rewind')player.skip(-15);
   else if(a==='forward')player.skip(30);
   else if(a==='chapter'){const active=bookById(player.state().id);if(active){const at=player.state().position;putBook({...active,chapters:[...(active.chapters||[]),{at,title:'Chapter '+((active.chapters?.length||0)+1)}]});player.updateChapters(bookById(active.id).chapters);paint();}}
   else if(a==='sync')await sync(true);
   else if(a==='pause-sync')stopSync();
   else if(a==='export'){const body=JSON.stringify({format:'ringbound-reading-room',...data,schedules:events().map(cleanReadingEvent).filter(Boolean)},null,2),url=URL.createObjectURL(new Blob([body],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='ringbound-reading-room.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  }catch(err){notice=err.message||'This action could not be completed.';paintNotice();toast(notice);}
 }
 async function submit(e){const form=e.target.closest('[data-rr-form]');if(!form||!root.contains(form))return;e.preventDefault();e.stopPropagation();if(!editable||!canEdit())return;const button=e.submitter||form.querySelector('[type="submit"],button:not([type])');if(button)button.disabled=true;const f=new FormData(form),formScope=owner,formMedia=media;
  try{
   if(form.dataset.rrForm==='book'){
    const old=bookById(form.dataset.id)||{},provider=String(f.get('provider')),ringboundId=String(f.get('ringboundId')||''),asset=provider==='ringbound'?builtin(ringboundId):null;
    if(provider==='ringbound'&&!asset)throw Error('Choose an available Ringbound recording.');
    const rawLink=String(f.get('url')||''),url=providerBookURL(provider,rawLink),selectedFile=f.get('media');
    if(!['localAudio','localBook','ringbound','other'].includes(provider)&&(!url||url!==old.url&&!sharedReadingDraft(url)))throw Error('Copy the individual book or audiobook’s share link from '+READING_PROVIDERS[provider].label+', not the library homepage, and paste it here.');
    const title=String(f.get('title')||'').trim()||asset?.title||readingDisplayTitle(rawLink)||(selectedFile?.size?selectedFile.name.replace(/\.[^.]+$/,''):'')||old.title||(url?READING_PROVIDERS[provider].label+' '+(f.get('kind')==='read'?'book':'audiobook'):'');if(!title)throw Error('Add a title.');
    const existing=!old.id&&url&&allBooks().find(b=>b.provider===provider&&b.url===url);
    if(existing){selected=existing.id;editor=null;view='detail';if(e.submitter?.value==='schedule')scheduleDraft={bookId:existing.id};notice='Already on your shelf.';paint();return;}

    if(provider==='other'&&String(f.get('url')||'').trim()&&!url)throw Error('Choose a valid HTTPS link.');
    let mediaId=old.mediaId||'',fileName=old.fileName||'',fileBytes=old.fileBytes||0,coverId=old.coverId||'',position=old.position||0;const file=f.get('media'),cover=f.get('cover');
    if(['localAudio','localBook'].includes(provider)){
     if(file?.size){if(file.size>300*1024*1024)throw Error('Choose a file under 300 MB.');const audio=/\.(mp3|m4a|m4b|aac|wav|ogg|opus|flac|webm)$/i.test(file.name)&&(!file.type||file.type.startsWith('audio/')||file.type==='application/octet-stream'),ebook=/\.(pdf|epub)$/i.test(file.name)&&(!file.type||['application/pdf','application/epub+zip','application/octet-stream'].includes(file.type));if(provider==='localAudio'&&!audio||provider==='localBook'&&!ebook)throw Error('Choose a supported, unprotected '+(provider==='localAudio'?'audio':'book')+' file.');
      if(mediaId&&(file.name!==fileName||file.size!==fileBytes)){if(!confirm('This is a different file. Reset the saved playback position for it?'))return;position=0;}
      mediaId=id();await formMedia.put(mediaId,file);if(owner!==formScope||!canEdit())throw Error('Notebook changed before the file could be linked.');fileName=file.name;fileBytes=file.size;
     }else if(!mediaId)throw Error('Choose your own file.');
    }else{mediaId='';fileName='';fileBytes=0;}
    if(cover?.size){const blob=await optimiseImage(cover,{dimension:600,bytes:160000,quality:.83,minimum:300,format:'image/jpeg'});coverId=id();await formMedia.put(coverId,blob);if(owner!==formScope||!canEdit())throw Error('Notebook changed before the cover could be linked.');}
    const value={...old,id:old.id||id(),title,provider,kind:String(f.get('kind')),url,ringboundId,author:String(f.get('author')||''),narrator:String(f.get('narrator')||asset?.narrator||''),duration:asset?.duration||Number(f.get('duration')||0)*60||old.duration||0,totalPages:Number(f.get('totalPages')||0),position,mediaId,fileName,fileBytes,coverId,colour:String(f.get('colour')),notes:String(f.get('notes')||''),tags:String(f.get('tags')||'')};
    const saved=putBook(value);if(old.mediaId&&old.mediaId!==mediaId)await formMedia.delete(old.mediaId).catch(()=>{});if(old.coverId&&old.coverId!==coverId)await formMedia.delete(old.coverId).catch(()=>{});if(owner!==formScope||!editable||!canEdit())return;
    selected=saved.id;editor=null;view='detail';if(e.submitter?.value==='schedule')scheduleDraft={bookId:saved.id};notice='Book saved.';paint();
   }else if(form.dataset.rrForm==='schedule'){const b=bookById(scheduleDraft.bookId)||scheduleDraft.fallback;const old=scheduleDraft.event||null,e=makeReadingEvent(b,{...Object.fromEntries(f),reminderTimeZone:old?.reminderTimeZone},old?.id||id());if(old?.exdates)e.exdates=old.exdates;if(!await saveEvent(e,old))throw Error('Calendar save could not be confirmed.');scheduleDraft=null;view='plan';notice='Session saved to Calendar.';queueSync(true);paint();}
   else if(form.dataset.rrForm==='log'){const b=bookById(logDraft.bookId),day=String(f.get('day')),minutes=Number(f.get('minutes')||0),pages=Number(f.get('pages')||0);if(!validReadingDay(day))throw Error('Choose a date.');putBook({...b,chapter:String(f.get('chapter')||''),page:b.kind==='read'?Number(f.get('page')||0):b.page,position:b.kind==='listen'&&String(f.get('position')||'')!==''?Number(f.get('position'))*60:b.position});addLog(b,minutes,pages,day);logDraft=null;view='detail';notice='Progress saved.';paint();}
   else if(form.dataset.rrForm==='goal'){commit({...data,goal:Number(f.get('goal'))});notice='Reading goal saved.';paint();}
  }catch(error){notice=error.message;paintNotice();toast(notice);}finally{if(button?.isConnected)button.disabled=false;}
 }
 function input(e){if(e.target.matches('[data-rr-query]')){query=e.target.value;const grid=root.querySelector('[data-rr-grid]'),scheduled=new Set(readingUpcoming(activeSchedule(),dateKey(new Date()),31).map(x=>x.event.readingBookId));if(grid){grid.innerHTML=searchReadingBooks(data.books,{query,filter,sort,scheduled}).map(card).join('')||'<p class="rr-empty">No matching books.</p>';void hydrateCovers();}}}
 async function change(e){const t=e.target;try{
  if(t.matches('[data-rr-provider]'))updateEditor(t.form);
  else if(t.matches('[data-rr-builtin]')){const a=builtin(t.value);if(a){t.form.elements.title.value=a.title;t.form.elements.narrator.value=a.narrator||'';}}
  else if(t.name==='url'&&t.form?.dataset.rrForm==='book'){ingestLink(t.form,t.value);}
  else if(t.form?.dataset.rrForm==='schedule'&&['repeat','reminder'].includes(t.name))updateSchedule(t.form);
  else if(t.matches('[data-rr-filter]')){filter=t.value;paint();}
  else if(t.matches('[data-rr-sort]')){sort=t.value;paint();}
  else if(t.matches('[data-rr-position]'))player.seek(t.value);
  else if(t.matches('[data-rr-speed]'))player.speed(t.value);
  else if(t.matches('[data-rr-sleep]'))player.setSleep(t.value);
  else if(t.matches('[data-rr-chapter]')&&t.value!=='')player.chapter(Number(t.value));
  else if(t.matches('[data-rr-import]')&&t.files?.[0]){const importScope=owner,file=t.files[0];if(file.size>10*1024*1024)throw Error('Choose a valid Reading Room export under 10 MB.');const raw=JSON.parse(await file.text()),incoming=cleanReadingRoom(raw);if(importScope!==owner||!editable||!canEdit())return;if(raw.format!=='ringbound-reading-room'||!incoming||!Array.isArray(raw.schedules)||raw.schedules.length>5000||!raw.schedules.every(validReadingEvent))throw Error('Invalid Reading Room archive. Nothing changed.');if(!confirm('Merge this library backup? Existing newer records and originals are kept.'))return;commit(mergeReadingRoom(data,incoming));for(const ev of raw.schedules){if(importScope!==owner||!editable||!canEdit())return;if(!events().some(x=>x.id===ev.id))await applyEvent(ev,null);}notice='Backup merged. Reattach personal files if needed.';paint();}
 }catch(err){notice=err.message;paintNotice();toast(notice);}}
 return {setContext,bind,showBook,fromEvent,editSchedule,skipSession,calendarChanged,beginSharedBook,logEvent(event,day){let b=bookById(event.readingBookId);if(!b){fromEvent(event,day,{showOnly:true});b=bookById(event.readingBookId);}if(b){selected=b.id;view='detail';logDraft={bookId:b.id,day,minutes:event.readingMinutes||0};paint();}},pause:()=>player.pause()};
}

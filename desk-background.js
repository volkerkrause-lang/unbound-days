import {imageProfiles,optimiseImage} from './image-optimisation.js?v=0.4.511';
import {aiPhotoButton,openAIPhotoSource} from './personal-ai-photo-source.js?v=0.4.511';
import {createDeskDrive,deskCloudNamespace,deskMeta,syncDeskGallery} from './desk-cloud.js?v=0.4.511';
import {DESK_PRESETS,DESK_PHOTO_SCENES,deskPhotoFits,landscapeBookFit,deskSceneItems,deskPreset,isDeskMode,landscapeDeskItems,isTabletDeskLandscape,isTabletDeskPortrait,tabletDeskSceneItems,tabletDeskItems,deskPhotoFor,dedicatedDeskPhoto,portraitDeskBounds} from './desk-presets.js?v=0.4.511';
// Decorative desk layer; independent of notebook layout and cover personalisation.
const quickCaptureQuery=new URLSearchParams(location.search);
if(quickCaptureQuery.has('quickCapture')||['url','text','title'].some(key=>quickCaptureQuery.has(key))){
 document.body.classList.add('quick-capture-launch');
}else{
const KEY='unbound-desk-background-v1';
// Old device-wide image records are retained, but cannot be assigned to a
// new account without verifying ownership. They are deliberately not opened.
let deskScope=null;
const scopedKey=base=>deskScope?base+':'+deskScope:null;
function readPref(base){const key=scopedKey(base);try{return key?localStorage.getItem(key):null;}catch{return null;}}
function writePref(base,value){const key=scopedKey(base);if(!key)throw Error('Open your notebook before saving desk preferences.');localStorage.setItem(key,value);}
const dbName='unbound-desk-images-v2:';
function openDB(owner=deskScope){return new Promise((resolve,reject)=>{if(!owner){reject(Error('Open your notebook before loading desk photographs.'));return;}const r=indexedDB.open(dbName+owner,1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
// Keep the original selected-photo key for backwards compatibility. The
// gallery is private browser storage; only the desk mode is synced as before.
const photoPrefix='photo:';
const requestResult=request=>new Promise((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
const transactionDone=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Photo storage was interrupted.'));tx.onerror=()=>reject(tx.error);});
async function photoID(blob){
 const bytes=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
 return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
async function storeImage(blob,name='Saved photograph',{select=true,owner=deskScope}={}){
 if(!owner||owner!==deskScope)throw Error('Notebook changed. Open your desk again.');
 // Archive a legacy selection before replacing it, even if the picker
 // has not finished loading or an old cloud snapshot supplies a photo.
 if(select){
  const previous=await readSelection(owner);
  if(previous.blob instanceof Blob&&!previous.id)await storeImage(previous.blob,'Previously saved photograph',{select:false,owner});
 }
 const id=await photoID(blob);if(owner!==deskScope)throw Error('Notebook changed. Open your desk again.');const db=await openDB(owner);
 try{
  const tx=db.transaction('images','readwrite'),done=transactionDone(tx),store=tx.objectStore('images');
  // Preserve the original name/date when choosing an already saved image.
  const req=store.get(photoPrefix+id);
  req.onsuccess=()=>{if(!req.result)store.put({id,name:String(name).slice(0,100)||'Saved photograph',createdAt:Date.now(),blob},photoPrefix+id);};
  if(select){store.put(blob,'selected');store.put(id,'selected-id');const choice=readDeskSyncChoice();if(choice)store.delete('desk-sync-tombstone:'+choice.namespace+':'+id);}
  await done;
  return id;
 }finally{db.close();}
}
async function readSelection(owner=deskScope){
 const db=await openDB(owner);
 try{
  const store=db.transaction('images','readonly').objectStore('images');
  const [blob,id]=await Promise.all([requestResult(store.get('selected')),requestResult(store.get('selected-id'))]);
  return {blob,id};
 }finally{db.close();}
}
async function readImage(){return (await readSelection()).blob;}
async function readGallery(){
 const owner=deskScope,db=await openDB(owner);
 let selected,selectedID,records;
 try{
  const store=db.transaction('images','readonly').objectStore('images');
  [selected,selectedID,records]=await Promise.all([
   requestResult(store.get('selected')),requestResult(store.get('selected-id')),
   requestResult(store.getAll(IDBKeyRange.bound(photoPrefix,photoPrefix+'\uffff')))
  ]);
 }finally{db.close();}
 if(selected instanceof Blob&&!records.some(r=>r.id===selectedID)){
  // A photograph from an earlier version remains available even if the
  // user switched to a built-in desk before this update.
  if(owner!==deskScope)throw Error('Notebook changed. Open your desk again.');selectedID=await storeImage(selected,'Previously saved photograph',{select:false,owner});
  if(!records.some(r=>r.id===selectedID))records.push({id:selectedID,name:'Previously saved photograph',createdAt:0,blob:selected});
 }
 return {selectedID,records:records.filter(r=>r.blob instanceof Blob).sort((a,b)=>b.createdAt-a.createdAt)};
}
// Modify only the requested local gallery record. Removing the selected
// photo also clears both compatibility keys atomically, so it cannot be
// restored inadvertently by the legacy migration on the next launch.
async function renamePhoto(id,name,description){
 const db=await openDB();let found=false;
 try{
  const tx=db.transaction('images','readwrite'),done=transactionDone(tx),store=tx.objectStore('images');
  const req=store.get(photoPrefix+id);
  req.onsuccess=()=>{if(req.result){found=true;store.put({...req.result,name,description},photoPrefix+id);}};
  await done;
  if(!found)throw Error('This photograph is no longer in your gallery.');
 }finally{db.close();}
}
async function deletePhoto(id){
 const previous=await readSelection();
 // Older installations did not store a selected-id; compare the exact
 // content digest rather than clearing an unrelated photograph.
 const legacyID=!previous.id&&previous.blob instanceof Blob?await photoID(previous.blob):null;
 const db=await openDB();
 try{
  const tx=db.transaction('images','readwrite'),done=transactionDone(tx),store=tx.objectStore('images');
  store.delete(photoPrefix+id);
  const choice=readDeskSyncChoice();if(choice)store.put({id,deleted:true},'desk-sync-tombstone:'+choice.namespace+':'+id);
  const req=store.get('selected-id');
  req.onsuccess=()=>{if(req.result===id||(!req.result&&legacyID===id)){store.delete('selected');store.delete('selected-id');}};
  await done;
 }finally{db.close();}
}
// Built-in photographs remain bundled and their stable mode IDs never
// change. Removing one hides it from this device's picker, not the app or
// another customer's gallery. The owner may restore hidden desks anytime.
const builtinKey='unbound-desk-customisations-v1';
const builtins=[{id:'wood',name:'Light wooden table',description:'Original sunlit desk',src:'./a_clean_warmly_lit_top_down_angled_overhead_stil.webp'},...DESK_PRESETS.map(p=>({...p,src:DESK_PHOTO_SCENES[p.id].src}))];
function readBuiltinPrefs(){
 try{const raw=JSON.parse(readPref(builtinKey)||'{}'),out={};
  for(const {id} of builtins){const v=raw?.[id];if(v&&typeof v==='object')out[id]={name:typeof v.name==='string'?v.name.slice(0,100):undefined,description:typeof v.description==='string'?v.description.slice(0,180):undefined,hidden:v.hidden===true};}
  return out;
 }catch{return {};}
}
let builtinPrefs=readBuiltinPrefs();
function builtinRecord(id){
 const item=builtins.find(p=>p.id===id);if(!item)return null;
 const pref=builtinPrefs[id]||{};
 return {...item,name:pref.name||item.name,description:pref.description??item.description,hidden:!!pref.hidden,builtin:true};
}
function updateBuiltin(id,changes){
 const next=readBuiltinPrefs();next[id]={...next[id],...changes};
 writePref(builtinKey,JSON.stringify(next));builtinPrefs=next;
}
function restoreBuiltins(){
 const next=readBuiltinPrefs();for(const id of Object.keys(next))next[id].hidden=false;
 writePref(builtinKey,JSON.stringify(next));builtinPrefs=next;
}
// Sync is explicitly enabled per browser and bound to the chosen Google
// identity. Existing personal photographs are never published or added to
// Supabase. A remote removal archives the bytes privately on this device.
const deskSyncKey='ringbound-desk-sync-choice-v1';
function readDeskSyncChoice(){try{const c=JSON.parse(readPref(deskSyncKey)||'null');return c&&/^[a-f0-9]{64}$/.test(c.namespace)&&typeof c.enabled==='boolean'?c:null;}catch{return null;}}
let deskSyncBusy=false,deskSyncTimer=0,deskSyncLast=0,deskSyncWait=0,deskSyncEpoch=0,deskSyncMessage='';
function deskSyncStatus(message){
 if(message!==undefined)deskSyncMessage=message;
 const choice=readDeskSyncChoice(),run=menu.querySelector('[data-desk-sync=run]'),pause=menu.querySelector('[data-desk-sync=pause]');
 menu.querySelector('[data-desk-sync=settings]').hidden=!deskSyncMessage.includes('Connect Google Drive in Settings');
 run.textContent=choice?.enabled?'Sync now':'Enable desk sync';run.disabled=deskSyncBusy;pause.hidden=!choice?.enabled;
 menu.querySelector('[data-desk-sync-status]').textContent=deskSyncMessage||(choice?.enabled?'Automatic sync enabled.':'Stored locally only.');
}
function deskSession(active){return new Promise((resolve,reject)=>{const detail={active,resolve,reject,handled:false};window.dispatchEvent(new CustomEvent('unbound:desk-drive-session',{detail}));if(!detail.handled)reject(Error('Open Ringbound before connecting Google Drive.'));});}
async function readDeskTombstones(namespace){const db=await openDB();try{const prefix='desk-sync-tombstone:'+namespace+':';return await requestResult(db.transaction('images','readonly').objectStore('images').getAll(IDBKeyRange.bound(prefix,prefix+'\uffff')));}finally{db.close();}}
async function readDeskBase(namespace){const db=await openDB();try{return await requestResult(db.transaction('images','readonly').objectStore('images').get('desk-sync-base:'+namespace))||{};}finally{db.close();}}
async function writeDeskBase(namespace,base,active){const db=await openDB();try{if(!active())throw Error('Desk sync paused.');const tx=db.transaction('images','readwrite'),done=transactionDone(tx);tx.objectStore('images').put(base,'desk-sync-base:'+namespace);await done;}finally{db.close();}}
const equalDeskMeta=(a,b)=>JSON.stringify(deskMeta(a))===JSON.stringify(deskMeta(b));
async function applyDeskRecord(namespace,id,previous,data,blob,active){
 const legacy=await readSelection(),legacyID=!legacy.id&&legacy.blob instanceof Blob?await photoID(legacy.blob):null;
 const db=await openDB();let applied=false,cleared=false;
 try{
  if(!active())return false;
  const tx=db.transaction('images','readwrite'),done=transactionDone(tx),store=tx.objectStore('images'),req=store.get(photoPrefix+id),key='desk-sync-tombstone:'+namespace+':'+id;
  req.onsuccess=()=>{
   const tomb=store.get(key);tomb.onsuccess=()=>{
    const current=req.result||tomb.result;
    if(!active()||!equalDeskMeta(current,previous)||!!current?.deleted!==!!previous?.deleted)return;
    if(data.deleted){
     if(req.result){store.put(req.result,'desk-sync-archive:'+namespace+':'+id);store.delete(photoPrefix+id);}
     store.put({id,deleted:true},key);
     const selected=store.get('selected-id');selected.onsuccess=()=>{if(selected.result===id||(!selected.result&&legacyID===id)){store.delete('selected');store.delete('selected-id');cleared=true;}};
    }else{store.put({...req.result,id,name:data.name,description:data.description,createdAt:req.result?.createdAt||Date.now(),blob},photoPrefix+id);store.delete(key);}
    applied=true;
   };
  };await done;
 }finally{db.close();}
 if(cleared&&activeMode==='custom'&&(!activePhotoID||activePhotoID===id)){++selectionVersion;activePhotoID='';apply(fallbackDesk());}
 return applied;
}
async function runDeskSync({enable=false,force=false}={}){
 if(deskSyncBusy||(!enable&&!readDeskSyncChoice()?.enabled))return;
 if(!navigator.onLine){deskSyncStatus('Offline · photographs saved on this device.');return;}
 if(!force&&Date.now()<deskSyncWait)return;
 if(!force&&Date.now()-deskSyncLast<120000)return;
 if(enable&&!confirm('Sync your saved desk photographs privately to the Google Drive account connected to Ringbound? They will be available on other devices where you enable desk sync with the same Google account.'))return;
 deskSyncBusy=true;const epoch=deskSyncEpoch;deskSyncStatus('Checking Google Drive…');
 try{
  const current=()=>deskSyncEpoch===epoch;
  const session=await deskSession(current),namespace=await deskCloudNamespace(session.identity),choice=readDeskSyncChoice();
  if(choice&&choice.namespace!==namespace)throw Error('This desk gallery is linked to another Google account. No photographs were transferred.');
  if(enable){writePref(deskSyncKey,JSON.stringify({namespace,enabled:true}));}
  const active=()=>current()&&session.active()&&readDeskSyncChoice()?.enabled===true&&readDeskSyncChoice()?.namespace===namespace;
  if(!active())return;
  const drive=createDeskDrive({session,namespace}),{records}=await readGallery(),base=await readDeskBase(namespace);
  const local=new Map(records.map(r=>[r.id,r]));for(const t of await readDeskTombstones(namespace))if(!local.has(t.id))local.set(t.id,t);
  const result=await syncDeskGallery({drive,local,base,active,apply:(id,previous,data,blob)=>applyDeskRecord(namespace,id,previous,data,blob,active)});
  await writeDeskBase(namespace,result.base,active);
  deskSyncLast=Date.now();deskSyncWait=0;
  deskSyncStatus(result.conflicts?'Synced other photographs · '+result.conflicts+' photograph(s) need review and were kept safely on this device.':'Desk photographs synced with Google Drive.');
  if(!menu.hidden)void renderGallery();
 }catch(error){
  deskSyncWait=Date.now()+300000;
  if(epoch===deskSyncEpoch)deskSyncStatus(error?.message?.includes('Connect Google')?'Connect Google Drive in Settings first. Your photographs are saved locally.':(error?.message||'Sync not confirmed. Local photographs are kept.'));
 }finally{deskSyncBusy=false;deskSyncStatus();}
}
function lockedDeskSync(options){return navigator.locks?navigator.locks.request('ringbound-desk-sync',()=>runDeskSync(options)):runDeskSync(options);}
function queueDeskSync(delay=180000,changed=false){if(!readDeskSyncChoice()?.enabled||document.hidden)return;clearTimeout(deskSyncTimer);deskSyncTimer=setTimeout(()=>void lockedDeskSync({force:changed&&Date.now()>=deskSyncWait}).catch(()=>{}),delay);}
window.addEventListener('online',()=>queueDeskSync(5000));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueDeskSync(5000);});
window.addEventListener('storage',e=>{if(e.key===scopedKey(deskSyncKey)){deskSyncEpoch++;deskSyncStatus();}});
setInterval(()=>queueDeskSync(1000),300000);
const fallbackDesk=()=>builtinPrefs.wood?.hidden?'none':'wood';
const shownDesk=mode=>builtinPrefs[mode]?.hidden?fallbackDesk():mode;
let imageURL,activeMode='wood',propsLayer,propsFrame=0,coverControls=null;
let galleryVersion=0,galleryURLs=[],galleryRecords=new Map(),activePhotoID='';
const readyDeskPhotos=new Map(),loadingDeskPhotos=new Set(),failedDeskPhotos=new Set();
let portraitWarmPending=false;
const warmArtwork=url=>navigator.serviceWorker?.ready.then(reg=>reg.active?.postMessage({type:'CACHE_ACTIVE_COVER',url})).catch(()=>{});
const style=document.createElement('style');
style.textContent=`
body.desk-enabled{background:#dfc49d!important;background-size:cover!important;background-position:var(--desk-position,50% 50%)!important;background-attachment:fixed!important}
body.desk-enabled:not(.desk-preset):not(.desk-custom){background-image:url('a_clean_warmly_lit_top_down_angled_overhead_stil.webp')!important}
body.desk-custom{background-image:var(--desk-image)!important;background-size:cover!important;background-position:var(--desk-position,50% 50%)!important}
@media (min-width:768px) and (max-width:1200px) and (min-height:900px){body.desk-enabled:not(.desk-custom){background-size:auto 100dvh!important;background-position:76% center!important}}
body.desk-enabled:before{content:'';position:fixed;inset:0;pointer-events:none;background:linear-gradient(115deg,#fff9e62b,transparent 48%,#63401a16);z-index:0}
body.desk-enabled #app{isolation:isolate}
body.desk-enabled .desk-button{touch-action:manipulation}
@media(prefers-reduced-motion:reduce){body.desk-enabled{background-attachment:scroll!important}}
.desk-button{position:fixed;right:12px;bottom:calc(76px + env(safe-area-inset-bottom, 0px));z-index:2147483000;background:#fffaf0eF;border:1px solid #9c866b;border-radius:24px;padding:8px 13px;box-shadow:0 3px 12px #34241733;font:13px system-ui;cursor:pointer}
.desk-menu{position:fixed;right:12px;bottom:calc(120px + env(safe-area-inset-bottom, 0px));z-index:2147483001;background:#fffaf2;padding:16px;border-radius:12px;box-shadow:0 5px 24px #34241755;max-width:min(300px,calc(100vw - 24px));font:15px/1.35 var(--serif)}
.desk-menu[hidden]{display:none!important}
.desk-menu label{display:block;margin:10px 0 4px}.desk-menu input[type=range]{width:100%}
.desk-menu button{display:block;padding:9px;margin:3px 0;width:100%;text-align:left;border-radius:6px;background:#eee4d6}
.desk-sync-panel{margin:10px 0;padding:9px;border:1px solid #c4d4bf;border-radius:8px;background:#eef4e9;color:#394d36}.desk-sync-panel summary{cursor:pointer;font-weight:600}.desk-sync-panel p{margin:6px 0;font-size:13px}.desk-sync-panel button{background:#dce9d7}.desk-sync-panel button[hidden]{display:none}.desk-sync-panel small{display:block;margin-top:5px}
@media(max-width:700px){.desk-button{right:8px;bottom:calc(76px + env(safe-area-inset-bottom, 0px));padding:5px 8px;font-size:11px}}
`;
document.head.append(style);
const button=document.createElement('button');button.className='desk-button';button.textContent='Desk background';button.setAttribute('aria-label','Choose desk background');
const menu=document.createElement('div');menu.className='desk-menu';menu.hidden=true;
menu.innerHTML=`<strong>Desk background</strong><button data-desk="upload">Choose your own photograph</button><details class="desk-sync-panel"><summary>Sync my desk photographs</summary><p>Enable on each device with the same Google account. Your photographs are combined via your own Google Drive and kept locally for offline use.</p><button type="button" data-desk-sync="run">Enable desk sync</button><button type="button" data-desk-sync="pause" hidden>Pause sync</button><button type="button" data-desk-sync="settings" hidden>Open Google settings</button><small role="status" data-desk-sync-status>Stored locally only.</small></details><section class="desk-personal" hidden><h3>My photographs</h3><div class="desk-personal-choices" role="group" aria-label="Saved desk photographs"></div><small>Saved on this device for reuse.</small></section><div class="desk-choices" role="group" aria-label="Built-in desk photographs"></div><button data-desk="restore" hidden>Restore removed desks</button>${aiPhotoButton('data-desk="ai"')}<button data-desk="none">No background</button><input type="file" accept="image/jpeg,image/png,image/webp" hidden><small>Kyoto and Traveller’s Desk use separate photographs for portrait and landscape.</small>`;
document.body.append(button,menu);
const photoDialog=document.createElement('dialog');photoDialog.className='desk-photo-dialog';
photoDialog.setAttribute('aria-labelledby','desk-photo-dialog-title');
document.body.append(photoDialog);
button.type='button';
button.className='quiet-button desk-button';
function mountDeskButton(){
 const scene=document.querySelector('#app > .cover-scene'),bar=document.querySelector('.app-bar .bar-actions');
 const fresh=scene?.querySelector(':scope > .cover-controls');
 if(!scene){coverControls?.remove();coverControls=null;return;}
 if(fresh&&fresh!==coverControls){coverControls?.remove();coverControls=fresh;}
 if(!coverControls)return;
 if(button.parentElement!==coverControls)coverControls.append(button);
 const landscape=innerWidth>innerHeight&&innerWidth>=600&&!!bar;
 coverControls.classList.toggle('desk-cover-actions',landscape);
 if(landscape){if(coverControls.parentElement!==bar)bar.insertBefore(coverControls,bar.querySelector('[data-action=search]')||null);}
 else if(coverControls.parentElement!==scene)scene.prepend(coverControls);
}

const coverObserver=new MutationObserver(()=>{mountDeskButton();scheduleProps();});
coverObserver.observe(document.querySelector('#app')||document.body,{childList:true,subtree:true});
mountDeskButton();
style.textContent+=`
.desk-button{position:static!important;right:auto!important;bottom:auto!important;z-index:auto!important;background:transparent!important;border:inherit;box-shadow:inherit;font:inherit;padding:inherit;white-space:nowrap}
.cover-controls{display:flex!important;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap}
.cover-controls .desk-button{background:#f3eee4!important;border:1px solid #d4c8b7!important;border-radius:24px!important;padding:8px 13px!important;box-shadow:0 2px 5px #34241718!important;font:inherit!important;color:#50483f!important}
.cover-controls .quiet-button[data-action="gallery"]{background:#f3eee4!important;border:1px solid #d4c8b7!important;border-radius:24px!important;padding:8px 13px!important;box-shadow:0 2px 5px #34241718!important;color:#50483f!important}
.desk-menu{top:unset;bottom:calc(76px + env(safe-area-inset-bottom,0px));max-height:min(75vh,540px);overflow:auto}
@media(max-width:700px){.cover-controls{gap:6px}.cover-controls .desk-button,.cover-controls .quiet-button[data-action="gallery"]{padding:7px 10px!important;font-size:12px!important}.desk-menu{top:90px;bottom:auto;right:8px}}
`;
const input=menu.querySelector('input[type=file]');
const x={value:'50'},y={value:'50'};
function setPosition(){document.body.style.setProperty('--desk-position','50% 50%');}
setPosition();
function apply(mode,blob){if(!isDeskMode(mode))mode='wood';mode=shownDesk(mode);if(mode!==activeMode){clearDeskPhoto();removeProps();readyDeskPhotos.clear();}activeMode=mode;const preset=deskPreset(mode);document.body.classList.toggle('desk-preset',!!preset);if(preset){document.body.dataset.deskPreset=preset.id;document.body.style.setProperty('--desk-surface',`url("${preset.surface}")`);document.body.style.setProperty('--desk-surface-colour',preset.colour);document.body.style.setProperty('--desk-surface-ink',preset.ink);}else{delete document.body.dataset.deskPreset;for(const name of ['--desk-surface','--desk-surface-colour','--desk-surface-ink'])document.body.style.removeProperty(name);}for(const el of menu.querySelectorAll('[data-desk]'))if(isDeskMode(el.dataset.desk))el.setAttribute('aria-pressed',String(el.dataset.desk===mode));scheduleProps();if(imageURL){URL.revokeObjectURL(imageURL);imageURL=null;}if(mode!=='custom'||!blob)document.body.style.removeProperty('--desk-image');document.body.classList.toggle('desk-enabled',mode!=='none');document.body.classList.toggle('desk-custom',mode==='custom'&&!!blob);if(blob){imageURL=URL.createObjectURL(blob);document.body.style.setProperty('--desk-image',`url("${imageURL}")`);}try{if(deskScope){writePref(KEY,mode);localStorage.setItem(KEY,mode==='custom'?'wood':mode);}}catch{}if(mode==='wood')warmArtwork('./a_clean_warmly_lit_top_down_angled_overhead_stil.webp');else if(preset)warmArtwork(preset.surface);}
let lastRemote='',selectionVersion=0;
function broadcast(mode){const detail={mode,x:Number(x.value),y:Number(y.value)};lastRemote=JSON.stringify(detail);window.dispatchEvent(new CustomEvent('unbound:desk-change',{detail}));}
function clearGallery(){
 galleryVersion++;for(const url of galleryURLs)URL.revokeObjectURL(url);
 galleryURLs=[];galleryRecords.clear();
 menu.querySelector('.desk-personal-choices').replaceChildren();
}
// Every selectable desk gets the same thumbnail, title, short description
// and one accessible edit icon. Text is inserted as text, never HTML.
function deskCard(record,src){
 const row=document.createElement('div');row.className='desk-photo-row';
 const item=document.createElement('button');item.type='button';item.className='desk-choice';
 if(record.builtin)item.dataset.desk=record.id;else item.dataset.photoId=record.id;
 item.setAttribute('aria-pressed',String(record.builtin?activeMode===record.id:activeMode==='custom'&&record.id===activePhotoID));
 item.setAttribute('aria-label',record.name);
 const description=record.description??(record.name==='AI desk photograph'?'AI-created desk photograph':'Personal desk photograph');
 item.setAttribute('aria-description',description);
 const thumb=document.createElement('span');thumb.className='desk-thumb';thumb.setAttribute('aria-hidden','true');
 const img=document.createElement('img');img.alt='';img.loading='lazy';img.src=src;thumb.append(img);
 const label=document.createElement('span'),name=document.createElement('b'),note=document.createElement('small');
 name.textContent=record.name;note.textContent=description;label.append(name,note);item.append(thumb,label);row.append(item);
 const control=document.createElement('button');control.type='button';control.className='desk-photo-action';control.dataset.photoAction='edit';control.dataset.managePhoto=record.id;control.dataset.builtin=String(!!record.builtin);
 const title='Edit '+record.name;control.setAttribute('aria-label',title);control.title=title;
 control.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m4 17-1 4 4-1L20 7l-3-3zM14 7l3 3"/></svg>';
 row.append(control);return row;
}
function renderBuiltins(){
 builtinPrefs=readBuiltinPrefs();
 const choices=menu.querySelector('.desk-choices');choices.replaceChildren();
 for(const {id} of builtins){const record=builtinRecord(id);if(!record.hidden)choices.append(deskCard(record,record.src));}
 menu.querySelector('[data-desk=restore]').hidden=!builtins.some(p=>builtinPrefs[p.id]?.hidden);
}
async function renderGallery(){
 clearGallery();const current=galleryVersion,section=menu.querySelector('.desk-personal');
 section.hidden=true;
 try{
  const {records,selectedID}=await readGallery();
  if(menu.hidden||current!==galleryVersion)return;
  activePhotoID=selectedID||'';
  const choices=section.querySelector('.desk-personal-choices');
  for(const record of records){
   galleryRecords.set(record.id,record);
   const url=URL.createObjectURL(record.blob);galleryURLs.push(url);
   choices.append(deskCard(record,url));
  }
  section.hidden=!records.length;
 }catch(error){console.warn('Saved desk photographs could not be loaded',error);if(current===galleryVersion&&!menu.hidden){section.hidden=false;section.querySelector('.desk-personal-choices').textContent='Saved photos could not be read. Reopen this menu to try again.';}}
}
function managePhoto(record,removing=false){
 const wasOpen=photoDialog.open;
 photoDialog.innerHTML=`<form><h2 id="desk-photo-dialog-title">${removing?'Delete background?':'Edit background'}</h2>
  <p class="desk-photo-message"></p>
  ${removing?'':'<label>Title<input name="photoName" maxlength="100" required autocomplete="off"></label><label>Description<input name="description" maxlength="180" autocomplete="off"></label>'}
  <p class="desk-photo-error" role="alert" hidden></p>
  <div class="desk-photo-dialog-actions">${removing?'':'<button type="button" class="desk-remove-link" data-remove>Delete</button>'}<button type="button" class="quiet-button" data-cancel>Cancel</button><button type="submit" class="${removing?'desk-photo-danger':'primary-button'}">${removing?'Delete':'Save'}</button></div></form>`;
 const form=photoDialog.querySelector('form'),cancel=form.querySelector('[data-cancel]'),submit=form.querySelector('[type=submit]'),field=form.elements.photoName,descriptionField=form.elements.description,error=form.querySelector('.desk-photo-error');
 const description=record.description??(record.name==='AI desk photograph'?'AI-created desk photograph':'Personal desk photograph');
 form.querySelector('.desk-photo-message').textContent=removing?(record.builtin?`Remove “${record.name}” from your desk gallery? You can restore removed built-in desks later.`:`Remove “${record.name}” from your desk gallery? Your original photo is not changed.`):'Choose a title and short description.';
 if(field){field.value=record.name;descriptionField.value=description;}
 const remove=form.querySelector('[data-remove]');
 if(remove)remove.onclick=()=>managePhoto(record,true);
 cancel.onclick=()=>photoDialog.close();
 form.onsubmit=async e=>{
  e.preventDefault();if(submit.disabled)return;
  const name=field?.value.trim(),nextDescription=descriptionField?.value.trim();
  if(!removing&&!name){error.hidden=false;error.textContent='Enter a title.';field.focus();return;}
  submit.disabled=true;cancel.disabled=true;if(remove)remove.disabled=true;error.hidden=true;
  try{
   if(removing){
    if(record.builtin)updateBuiltin(record.id,{hidden:true});else await deletePhoto(record.id);
    if((record.builtin&&activeMode===record.id)||(!record.builtin&&activeMode==='custom'&&activePhotoID===record.id)){
     ++selectionVersion;activePhotoID='';const fallback=fallbackDesk();apply(fallback);broadcast(fallback);
    }
   }else if(record.builtin)updateBuiltin(record.id,{name,description:nextDescription});
   else await renamePhoto(record.id,name,nextDescription);
   photoDialog.close();
   queueDeskSync(15000,true);
   if(!menu.hidden){
    renderBuiltins();await renderGallery();
    (removing?menu.querySelector('[data-desk=upload]'):menu.querySelector(`[data-photo-action=edit][data-manage-photo="${record.id}"]`))?.focus();
   }
  }catch(err){error.hidden=false;error.textContent=err?.message||'Could not save the change. Please try again.';}
  finally{submit.disabled=false;cancel.disabled=false;if(remove)remove.disabled=false;}
 };
 photoDialog.oncancel=e=>{if(submit.disabled)e.preventDefault();};
 if(!wasOpen)photoDialog.showModal();
 if(removing)cancel.focus();else{field.focus();field.select();}
}
function closeMenu(){menu.hidden=true;button.setAttribute('aria-expanded','false');clearGallery();}
function toggleMenu(){if(!deskScope)return;if(!menu.hidden){closeMenu();return;}menu.hidden=false;button.setAttribute('aria-expanded','true');renderBuiltins();void renderGallery();deskSyncStatus();queueDeskSync(1000);}
async function selectPhoto(blob,name,version){
 // Commit the gallery record and current selection together before claiming
 // success. Existing photos are never removed when a new one is chosen.
 try{activePhotoID=await storeImage(blob,name);}
 catch(error){console.warn('Desk photo storage unavailable',error);alert('Could not save this photograph. Your previously saved photos are unchanged. Please free some browser storage and try again.');return false;}
 if(version!==selectionVersion)return false;
 apply('custom',blob);broadcast('custom');queueDeskSync(15000,true);closeMenu();return true;
}
window.addEventListener('unbound:desk-state',async e=>{
 const d=e.detail;if(!deskScope||!d||!isDeskMode(d.mode))return;
 const signature=JSON.stringify(d);if(signature===lastRemote)return;
 lastRemote=signature;const version=++selectionVersion;setPosition();
 if(d.mode==='custom'&&typeof d.data==='string'&&d.data.startsWith('data:image/jpeg;base64,')&&d.data.length<2200000){
  try{const blob=await(await fetch(d.data)).blob();if(version!==selectionVersion)return;await storeImage(blob);if(version===selectionVersion)apply('custom',blob);}catch{}
 }else if(d.mode==='custom'){
  try{const local=await readImage();if(version===selectionVersion)apply(local?'custom':'wood',local);}catch{if(version===selectionVersion)apply('wood');}
 }else apply(d.mode);
 if(!menu.hidden)void renderGallery();
});
button.onclick=toggleMenu;
menu.onclick=async e=>{
 const sync=e.target.closest('[data-desk-sync]')?.dataset.deskSync;
 if(sync==='run'){void lockedDeskSync({enable:!readDeskSyncChoice()?.enabled,force:true}).catch(()=>{});return;}
 if(sync==='settings'){closeMenu();window.dispatchEvent(new Event('unbound:desk-google-settings'));return;}
 if(sync==='pause'){const choice=readDeskSyncChoice();if(choice){deskSyncEpoch++;clearTimeout(deskSyncTimer);writePref(deskSyncKey,JSON.stringify({...choice,enabled:false}));deskSyncStatus('Paused · photographs remain on this device and in Drive.');}return;}
 const manage=e.target.closest('[data-photo-action]');
 if(manage){const record=manage.dataset.builtin==='true'?builtinRecord(manage.dataset.managePhoto):galleryRecords.get(manage.dataset.managePhoto);if(record)managePhoto(record);return;}
 const saved=e.target.closest('[data-photo-id]')?.dataset.photoId;
 if(saved){const record=galleryRecords.get(saved);if(record)await selectPhoto(record.blob,record.name,++selectionVersion);return;}
 const action=e.target.closest('[data-desk]')?.dataset.desk;if(!action)return;
 if(action==='upload'){input.click();return;}
 if(action==='restore'){try{restoreBuiltins();renderBuiltins();menu.querySelector('[data-desk=wood]')?.focus();}catch{alert('Could not restore the desk backgrounds. Please try again.');}return;}
 if(action==='ai'){
  const prior=lastRemote;
  openAIPhotoSource({title:'Create a desk background',isActive:()=>!menu.hidden&&lastRemote===prior,
   onPhoto:async({file})=>{
    if(menu.hidden||lastRemote!==prior)return false;
    return selectPhoto(file,'AI desk photograph',++selectionVersion);
   }});
  return;
 }
 if(!isDeskMode(action))return;++selectionVersion;apply(action);broadcast(action);closeMenu();
};
input.onchange=async()=>{
 const file=input.files?.[0];input.value='';if(!file)return;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){alert('Choose a JPG, PNG or WebP image smaller than 12 MB.');return;}
 const version=++selectionVersion;
 try{
  const blob=await optimiseImage(file,imageProfiles.desk);
  if(version===selectionVersion)await selectPhoto(blob,file.name.replace(/\.[^.]+$/,''),version);
 }catch(error){console.error('Desk photograph upload failed',error);alert('Could not save this photograph: '+(error?.message||String(error)));}
};
document.addEventListener('click',e=>{if(!menu.hidden&&!e.composedPath().includes(menu)&&e.target!==button&&!e.composedPath().includes(photoDialog)&&!e.target.closest?.('.personal-ai-dialog'))closeMenu();});
window.addEventListener('unbound:desk-scope',async e=>{
 const candidate=e.detail, next=typeof candidate==='string'&&/^unbound-days-v1(?:-account-[a-zA-Z0-9_-]{1,100})?$/.test(candidate)?candidate:null;
 if(next===deskScope)return;
 ++selectionVersion;deskSyncEpoch++;clearTimeout(deskSyncTimer);deskSyncLast=0;deskSyncWait=0;deskSyncMessage='';lastRemote='';activePhotoID='';
 if(photoDialog.open)photoDialog.close();closeMenu();deskScope=next;builtinPrefs=readBuiltinPrefs();
 // Revoke the previous account's object URLs immediately, before reading the
 // new account's gallery. Never display old device-wide custom images.
 const version=selectionVersion;const mode=readPref(KEY)||(next&&activeMode!=='custom'?activeMode:'wood');
 if(!next){apply('wood');return;}
 if(activeMode==='custom')apply('wood');
 if(mode==='custom'){try{const blob=await readImage();if(version===selectionVersion&&deskScope===next)apply(blob?'custom':'wood',blob);}catch{}}
 else if(version===selectionVersion&&deskScope===next)apply(mode);
 deskSyncStatus();queueDeskSync(15000);
});
let cachedDesk='wood';try{const cached=localStorage.getItem(KEY);if(isDeskMode(cached)&&cached!=='custom')cachedDesk=cached;}catch{}
apply(cachedDesk);window.dispatchEvent(new Event('unbound:desk-request'));deskSyncStatus();
style.textContent+=`
.cover-controls .desk-button,.cover-controls .quiet-button[data-action="gallery"]{background:rgba(244,238,228,.72)!important;border:1px solid rgba(110,91,72,.22)!important;color:#544a40!important;box-shadow:0 1px 3px #34241712!important;font-size:12px!important;font-weight:400!important;padding:6px 10px!important}
.cover-controls .desk-button:hover,.cover-controls .quiet-button[data-action="gallery"]:hover{background:rgba(244,238,228,.92)!important}
`;
style.textContent+=`
html,body{max-width:100%;overflow-x:clip}
body.desk-enabled{background-repeat:no-repeat!important}
.cover-controls{max-width:100%;box-sizing:border-box;min-width:0}
@media(max-width:700px){.cover-controls{width:100%;justify-content:flex-end!important;padding-inline:8px;gap:6px!important}.cover-controls .desk-button,.cover-controls .quiet-button[data-action="gallery"]{max-width:calc(50vw - 14px);font-size:clamp(10px,2.7vw,12px)!important;padding:6px 8px!important;white-space:normal;line-height:1.25}.desk-menu{max-width:calc(100vw - 16px);box-sizing:border-box}}
`;
style.textContent+=`
@media(max-width:700px){body.desk-enabled:not(.desk-custom){background-position:85% 50%!important}}
`;
style.textContent+=`
body.desk-enabled:not(.desk-custom) .cover-scene{isolation:isolate;background:transparent!important}
body.desk-enabled:not(.desk-custom) .cover-scene::before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background-image:none;background-repeat:no-repeat;background-size:cover;background-position:center center}
@media(max-width:700px){body.desk-enabled:not(.desk-custom) .cover-scene::before{background-position:85% center}}
`;
style.textContent+=`
body.desk-enabled:not(.desk-custom) .cover-scene>.cover-book,body.desk-enabled:not(.desk-custom) .cover-scene>.cover-controls{position:relative;z-index:1}
body.desk-enabled:not(.desk-custom) .cover-scene>.cover-controls{position:absolute;z-index:5}
`;
style.textContent+=`
body.desk-enabled .cover-scene{background:transparent!important;background-size:cover!important;background-position:var(--desk-position,50% 50%)!important;background-repeat:no-repeat!important}
body.desk-enabled.desk-custom .cover-scene{background:transparent!important}
body.desk-enabled .cover-scene::before{content:none!important;display:none!important}
@media(max-width:700px){body.desk-enabled:not(.desk-custom) .cover-scene{background-position:85% center!important}}
`;

// Only request the additional photo pairs when chosen or when browsing
// the picker. A selected scene is warmed in the existing artwork cache.
function scheduleProps(){
 if(propsFrame)return;
 propsFrame=requestAnimationFrame(()=>{propsFrame=0;renderProps();});
}
function clearDeskPhoto(){document.body.classList.remove('desk-photo-ready');document.body.style.removeProperty('--desk-scene-photo');delete document.body.dataset.deskPhoto;}
function removeProps(){propsLayer?.remove();propsLayer=undefined;}
// Decode the selected scene ahead of rotation. Retain only its Image
// object; other designs stay on demand and cannot crowd out the current one.
function prepareDeskPhoto(preset,priority='low',portrait=false){
 const photo=deskPhotoFor(preset.id,portrait),key=photo.src;
 if(readyDeskPhotos.has(key)||loadingDeskPhotos.has(key)||failedDeskPhotos.has(key))return;
 loadingDeskPhotos.add(key);
 const probe=new Image();probe.fetchPriority=priority;probe.decoding='async';
 const finish=ok=>{
  loadingDeskPhotos.delete(key);
  if(ok&&activeMode===photo.id){if(!dedicatedDeskPhoto(photo.id))readyDeskPhotos.clear();readyDeskPhotos.set(key,probe);}
  else if(!ok)failedDeskPhotos.add(key);
  if(activeMode===photo.id)scheduleProps();
 };
 probe.onload=async()=>{
  if(probe.naturalWidth!==photo.width||probe.naturalHeight!==photo.height){finish(false);return;}
  try{await probe.decode?.();}catch{/* A successful network image can still be painted. */}
  finish(true);
 };
 probe.onerror=()=>finish(false);probe.src=photo.src;
 warmArtwork(photo.src);
}
function warmPortraitDesk(){
 if(portraitWarmPending)return;
 portraitWarmPending=true;
 const run=()=>{
  portraitWarmPending=false;
  const current=deskPreset(activeMode);
  if(current&&innerWidth<=innerHeight&&document.querySelector('#app > .cover-scene'))prepareDeskPhoto(current);
 };
 if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:1200});
 else setTimeout(run,300);
}
function renderDeskPhoto(preset,book,obstacles){
 const portrait=innerWidth<=innerHeight,photo=deskPhotoFor(preset.id,portrait),key=photo.src;
 if((!dedicatedDeskPhoto(preset.id)&&!deskPhotoFits(photo,innerWidth,innerHeight,book,obstacles))||failedDeskPhotos.has(key)){clearDeskPhoto();return false;}
 if(readyDeskPhotos.has(key)){
  removeProps();
  document.body.style.setProperty('--desk-scene-photo',`url("${photo.src}")`);
  document.body.classList.add('desk-photo-ready');document.body.dataset.deskPhoto=photo.id;
  return true;
 }
 clearDeskPhoto();removeProps();prepareDeskPhoto(preset,'high',portrait);
 // Keep only the plain tabletop while the chosen scene is downloading.
 return true;
}
function coverObstacles(scene){
 return [...scene.querySelectorAll('.cover-tab,.ribbon,.cover-bookmarks,.binding-rear,.page-block')].map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0);
}
function enlargeLandscapeCover(scene,preset){
 const element=scene.querySelector(':scope > .cover-book');if(!element)return;
 // Measure the original layout synchronously, then update only the scale and
 // translation before painting. CSS media queries leave portrait untouched.
 const style=element.style;
 style.setProperty('--landscape-cover-scale','1');
 style.setProperty('--landscape-cover-x','0px');style.setProperty('--landscape-cover-y','0px');
 const book=element.getBoundingClientRect(),obstacles=coverObstacles(scene);
 const header=document.querySelector('.app-bar')?.getBoundingClientRect();
 const controls=scene.querySelector(':scope > .cover-controls')?.getBoundingClientRect();
 const top=Math.max(header?.bottom||0,controls?.bottom||0)+3;
 const balanced=preset&&isTabletDeskLandscape(innerWidth,innerHeight,navigator.maxTouchPoints);
 const photo=preset?DESK_PHOTO_SCENES[balanced?'marble':preset.id]:null;
 const fit=landscapeBookFit(book,obstacles,{left:7,right:innerWidth-7,top,bottom:innerHeight-4},{photo,width:innerWidth,height:innerHeight,fitPhoto:!!preset});
 style.setProperty('--landscape-cover-scale',String(fit.scale));
 style.setProperty('--landscape-cover-x',fit.x+'px');style.setProperty('--landscape-cover-y',fit.y+'px');
}
function fitPortraitDeskCover(scene,preset,enabled){
 const element=scene.querySelector(':scope > .cover-book');if(!element)return;
 const style=element.style;
 style.removeProperty('--portrait-desk-scale');style.removeProperty('--portrait-desk-x');style.removeProperty('--portrait-desk-y');
 if(!enabled)return;
 const header=document.querySelector('.app-bar')?.getBoundingClientRect(),controls=scene.querySelector(':scope > .cover-controls')?.getBoundingClientRect();
 const bounds=portraitDeskBounds(preset.id,innerWidth,innerHeight,Math.max(header?.bottom||0,controls?.bottom||0));
 if(!bounds)return;
 const fit=landscapeBookFit(element.getBoundingClientRect(),coverObstacles(scene),bounds,{preferred:1});
 style.setProperty('--portrait-desk-scale',String(fit.scale));
 style.setProperty('--portrait-desk-x',fit.x+'px');style.setProperty('--portrait-desk-y',fit.y+'px');
}
function renderProps(){
 const scene=document.querySelector('#app > .cover-scene'),preset=deskPreset(activeMode);
 const portrait=preset&&isTabletDeskPortrait(innerWidth,innerHeight,navigator.maxTouchPoints);
 const dedicated=preset&&dedicatedDeskPhoto(preset.id);
 if(scene)fitPortraitDeskCover(scene,preset,!!(portrait&&dedicated));
 if(!scene||(innerWidth<=innerHeight&&!portrait&&!dedicated)){clearDeskPhoto();removeProps();if(scene&&preset)warmPortraitDesk();return;}
 if(innerWidth>innerHeight)enlargeLandscapeCover(scene,preset);
 if(!preset){clearDeskPhoto();removeProps();return;}
 const sceneRect=scene.getBoundingClientRect(),book=scene.querySelector(':scope > .cover-book')?.getBoundingClientRect();
 if(!book)return;
 const header=document.querySelector('.app-bar')?.getBoundingClientRect();
 const controls=scene.querySelector(':scope > .cover-controls')?.getBoundingClientRect();
 const bounds={left:0,right:innerWidth,top:Math.max(sceneRect.top,header?.bottom||0,portrait?(controls?.bottom||0):0),bottom:innerHeight};
 const obstacles=coverObstacles(scene);
 const balanced=isTabletDeskLandscape(innerWidth,innerHeight,navigator.maxTouchPoints),tablet=balanced||portrait;
 if((dedicated||(!portrait&&(!balanced||preset.id==='marble')))&&renderDeskPhoto(preset,book,obstacles)){removeProps();return;}
 clearDeskPhoto();
 // Offline or unusual screen proportions: use existing individually measured
 // accessories instead, preserving the full cover and all tabs.
 const items=tablet?tabletDeskSceneItems(preset.id,portrait):deskSceneItems(preset.id),layout=portrait?'portrait-tablet':tablet?'landscape-tablet':'normal';
 if(!propsLayer||propsLayer.parentNode!==scene||propsLayer.dataset.preset!==preset.id||propsLayer.dataset.layout!==layout){
  removeProps();propsLayer=document.createElement('div');propsLayer.className='desk-scene-items';propsLayer.dataset.preset=preset.id;propsLayer.dataset.layout=layout;propsLayer.setAttribute('aria-hidden','true');
  for(const item of items){const img=document.createElement('img');img.className='desk-scene-item';img.dataset.deskItem=item.id;img.alt='';img.hidden=true;img.src=item.src;propsLayer.append(img);img.addEventListener('error',()=>{img.hidden=true;});}
  scene.append(propsLayer);for(const url of [preset.surface,...items.map(x=>x.src)])navigator.serviceWorker?.ready.then(reg=>reg.active?.postMessage({type:'CACHE_ACTIVE_COVER',url})).catch(()=>{});
 }
 if(tablet){propsLayer.style.left=-(sceneRect.left+scene.clientLeft)+'px';propsLayer.style.top=-(sceneRect.top+scene.clientTop)+'px';propsLayer.style.right='auto';propsLayer.style.bottom='auto';propsLayer.style.width=innerWidth+'px';propsLayer.style.height=innerHeight+'px';propsLayer.style.clipPath=`inset(${bounds.top}px 0 0 0)`;}
 const placements=tablet?tabletDeskItems(bounds,book,obstacles,{presetId:preset.id,portrait}):landscapeDeskItems(bounds,book,obstacles,{gap:innerHeight<=520?10:18,presetId:preset.id});
 for(const img of propsLayer.children){const p=placements.find(x=>x.id===img.dataset.deskItem);if(!p){img.hidden=true;continue;}
  img.style.left=`${tablet?p.left:p.left-sceneRect.left-scene.clientLeft}px`;img.style.top=`${tablet?p.top:p.top-sceneRect.top-scene.clientTop}px`;
  img.style.width=`${p.width}px`;img.style.height=`${p.height}px`;img.hidden=false;
 }
}
window.addEventListener('online',()=>{failedDeskPhotos.clear();scheduleProps();});
window.addEventListener('resize',()=>{mountDeskButton();scheduleProps();},{passive:true});
window.visualViewport?.addEventListener('resize',()=>{mountDeskButton();scheduleProps();},{passive:true});
document.addEventListener('visibilitychange',scheduleProps);
const resizeProps=new ResizeObserver(scheduleProps);
resizeProps.observe(document.body);
navigator.serviceWorker?.addEventListener('controllerchange',scheduleProps);

const deskAsset='./a_clean_warmly_lit_top_down_angled_overhead_stil.webp';
let deskAssetStatus='pending';
const deskNotice=document.createElement('small');
deskNotice.setAttribute('role','status');
deskNotice.style.cssText='display:block;margin-top:7px;color:#805126;overflow-wrap:anywhere';
menu.append(deskNotice);
const deskProbe=new Image();
deskProbe.onload=()=>{deskAssetStatus='ready';deskNotice.textContent='';};
deskProbe.onerror=()=>{deskAssetStatus='missing';deskNotice.textContent='The built-in desk photograph could not be loaded. The image file may be missing from the published site.';};
// The desk is already requested by the visible page. Check its availability
// only when the user opens the background menu, using the cached canonical URL.
button.addEventListener('click',()=>{if(!deskProbe.hasAttribute('src'))deskProbe.src=deskAsset;});
const oldMenuClick=menu.onclick;
menu.onclick=e=>{oldMenuClick(e);if(e.target.closest('[data-desk="wood"]')&&deskAssetStatus==='missing'){menu.hidden=false;deskNotice.textContent='The built-in desk photograph is not available at '+deskAsset;}};
style.textContent+=`
@media(max-width:700px){
 body.desk-enabled:not(.desk-custom){background-size:auto 180%!important;background-position:left center!important}
 body.desk-enabled:not(.desk-custom) .cover-scene{
  background-size:auto 180%!important;
  background-position:left center!important;
 }
}
`;
style.textContent+=`
@media (orientation:landscape) and (min-width:768px) and (min-height:521px){
 body.desk-enabled .cover-scene>.cover-book{
  left:clamp(-220px,-14vw,-90px);
 }
}
`;

/* Keep one continuous desk photo behind the cover in landscape. */
style.textContent+=`
@media (max-width:767px) and (orientation:portrait){
 body.desk-enabled:not(.desk-custom){background-size:auto 100dvh!important;background-position:40% center!important;background-repeat:no-repeat!important;background-attachment:scroll!important}
 body.desk-enabled:not(.desk-custom) .cover-scene{background-size:auto 100%!important;background-position:40% center!important;background-repeat:no-repeat!important}
}
@media (orientation:landscape) and (min-height:521px) and (max-height:1000px){
 body.desk-enabled:not(.desk-custom){background-size:auto 340dvh!important;background-position:28% center!important;background-repeat:no-repeat!important;background-attachment:scroll!important}
 body.desk-enabled:not(.desk-custom) .cover-scene{background:transparent!important}
 .cover-scene{overflow:visible!important}
 .cover-tab{right:-60px;width:63px;height:82px;font-size:14px}
 .cover-tab[data-section="calendar"]{top:28px}.cover-tab[data-section="goals"]{top:125px}.cover-tab[data-section="launchpad"]{top:222px}
 .cover-controls{top:8px;right:10px;gap:6px}.cover-controls .quiet-button{padding:6px 10px;font-size:11px}
 .ribbon{bottom:-32px;height:52px}
}
@media (orientation:landscape) and (min-height:521px) and (max-height:1000px) and (max-width:767px){
 .cover-scene{height:calc(100dvh - 115px)!important;min-height:0!important}
 .cover-scene>.cover-book{height:min(72dvh,calc(100dvh - 150px))!important}
}
@media (orientation:landscape) and (min-height:521px) and (max-height:1000px) and (min-width:768px){
 .cover-scene{height:100%!important;min-height:0!important}
 .cover-scene>.cover-book{height:min(72dvh,100%)!important}
}
`;

/* Restore the full desk composition on tablet and desktop. */
style.textContent+=`@media (min-width:768px) and (orientation:landscape) and (min-height:521px){body.desk-enabled:not(.desk-custom){background-size:cover!important;background-position:50% 50%!important;background-attachment:fixed!important}body.desk-enabled:not(.desk-custom) .cover-scene{background:transparent!important;background-size:cover!important;background-position:50% 50%!important;background-repeat:no-repeat!important}.cover-scene{overflow:visible!important}.cover-scene>.cover-book{height:min(72dvh,100%)!important}}@media (min-height:900px) and (min-width:768px) and (max-width:1100px){body.desk-enabled:not(.desk-custom){background-size:auto 100dvh!important;background-position:73% center!important;background-repeat:no-repeat!important;background-attachment:scroll!important}body.desk-enabled:not(.desk-custom) .cover-scene{background:transparent!important;background-size:auto 100%!important;background-position:73% center!important;background-repeat:no-repeat!important}}`;

/* Use one full-screen photograph on tablet and desktop, without a second crop inside the cover scene. */
style.textContent+=`@media (min-width:768px){body.desk-enabled:not(.desk-custom){background-size:cover!important;background-position:center center!important;background-repeat:no-repeat!important}body.desk-enabled:not(.desk-custom) .cover-scene{background:transparent!important}}@media (min-height:900px) and (min-width:768px) and (max-width:1100px){body.desk-enabled:not(.desk-custom){background-size:auto 100dvh!important;background-position:73% center!important;background-repeat:no-repeat!important;background-attachment:scroll!important}}`;
// Preset layers use one seamless full-screen surface; the original photo and
// custom upload CSS above are deliberately preserved.
style.textContent+=`
body.desk-enabled.desk-preset:not(.desk-custom){
 background-color:var(--desk-surface-colour)!important;
 background-image:var(--desk-surface)!important;
 background-size:cover!important;
 background-position:center center!important;
 background-repeat:no-repeat!important;
}
body.desk-enabled.desk-preset:not(.desk-custom) .cover-scene{
 background:transparent!important;
 isolation:isolate;overflow:visible!important;
}
body.desk-enabled.desk-preset:before{background:none}
@media(orientation:landscape){
 body.desk-enabled.desk-preset.desk-photo-ready:has(#app > .cover-scene){background-image:none!important}
 body.desk-enabled.desk-preset.desk-photo-ready:has(#app > .cover-scene)::before{
  background-image:var(--desk-scene-photo)!important;background-repeat:no-repeat!important;
  background-position:center center!important;background-size:cover!important;
 }
 body.desk-enabled.desk-preset.desk-photo-ready:has(#app > .cover-scene) .app-bar{position:relative!important;z-index:3!important}
}
@media(orientation:portrait){
 body.desk-enabled.desk-preset:is([data-desk-preset='kyoto'],[data-desk-preset='traveller']) #app > .cover-scene > .cover-book{
  scale:var(--portrait-desk-scale,1);translate:var(--portrait-desk-x,0px) var(--portrait-desk-y,0px);transform-origin:center center;
 }
 body.desk-enabled.desk-preset.desk-photo-ready:is([data-desk-preset='kyoto'],[data-desk-preset='traveller']):has(#app > .cover-scene){background-image:none!important}
 body.desk-enabled.desk-preset.desk-photo-ready:is([data-desk-preset='kyoto'],[data-desk-preset='traveller']):has(#app > .cover-scene)::before{
  background-image:var(--desk-scene-photo)!important;background-repeat:no-repeat!important;background-position:center center!important;background-size:cover!important;
 }
 body.desk-enabled.desk-preset.desk-photo-ready:is([data-desk-preset='kyoto'],[data-desk-preset='traveller']):has(#app > .cover-scene) .app-bar{position:relative!important;z-index:3!important}
}
body.desk-enabled.desk-preset .desk-scene-items{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:visible}
body.desk-enabled.desk-preset .desk-scene-item{position:absolute;display:block;max-width:none;max-height:none;object-fit:contain;pointer-events:none;filter:drop-shadow(3px 6px 7px #21170f38)}
.desk-scene-item[hidden]{display:none!important}
body.desk-enabled.desk-preset .desk-scene-items:is([data-layout='landscape-tablet'],[data-layout='portrait-tablet']){position:absolute;overflow:hidden}
@media(orientation:portrait){.desk-scene-items:not([data-layout='portrait-tablet']){display:none!important}}
@media(orientation:landscape){
 body.desk-enabled.desk-preset:not(.desk-custom) .cover-scene{
  justify-content:center!important;align-items:center!important;padding:0 clamp(34px,5vw,74px) 28px 0!important;overflow:visible!important;
 }
 body.desk-enabled.desk-preset:not(.desk-custom) .cover-scene>.cover-book{
  left:0!important;right:auto!important;top:auto!important;margin:0!important;transform:none!important;transition:none!important;flex:none!important;
  /* The original desktop desk has a landscape-format notebook.
     Keep that shape on every photographic preset, then fit the whole
     book (including its tabs and bookmark) into the empty central band. */
  width:min(48vw,92dvh,870px)!important;height:auto!important;min-height:0!important;aspect-ratio:1.28/1!important;max-width:none!important;
 }
 @media(max-height:520px){body.desk-enabled.desk-preset:not(.desk-custom) .cover-scene>.cover-book{transform:translateY(5px)!important}body.desk-enabled.desk-preset .cover-scene .ribbon{bottom:-41px!important;height:52px!important}}
}
@media(orientation:landscape) and (min-width:600px){
 .app-bar:has(.desk-cover-actions){display:flex!important;flex-wrap:nowrap!important;gap:6px!important;padding-inline:clamp(8px,2vw,24px)!important;justify-content:space-between!important}
 .app-bar:has(.desk-cover-actions) .brand-stack{flex:none!important;flex-direction:row!important;align-items:center!important;gap:5px!important;white-space:nowrap}
 .app-bar:has(.desk-cover-actions) .bar-actions{display:flex!important;flex:1 1 auto!important;justify-content:flex-end!important;flex-wrap:nowrap!important;gap:5px!important;min-width:0!important}
 .app-bar .desk-cover-actions{position:static!important;display:flex!important;align-items:center!important;flex:0 0 auto!important;width:auto!important;max-width:none!important;gap:5px!important;flex-wrap:nowrap!important;padding:0!important;margin:0!important;z-index:auto!important}
 .app-bar:has(.desk-cover-actions) .bar-actions>[data-action=gallery]{display:none!important}
 .app-bar:has(.desk-cover-actions) .desk-cover-actions>[data-action=gallery]{display:inline-flex!important;align-items:center!important}
 .app-bar:has(.desk-cover-actions) .account-buttons{display:flex!important;flex-wrap:nowrap!important;gap:4px!important;align-items:center!important;flex:none!important}
 .app-bar .desk-cover-actions button:not([hidden]){min-height:34px!important;white-space:nowrap!important;max-width:none!important;padding:5px 9px!important;font-size:12px!important;line-height:1.15!important}
 .app-bar .desk-cover-actions button[hidden]{display:none!important}
 .app-bar:has(.desk-cover-actions) .bar-actions>.text-action:not([hidden]),.app-bar:has(.desk-cover-actions) .account-buttons .text-action:not([hidden]){white-space:nowrap!important;font-size:12px!important;padding:5px 7px!important}
 .app-bar:has(.desk-cover-actions) #save-status{max-width:96px!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-right:0!important}
 .app-bar:has(.desk-cover-actions) .bar-actions .icon-button{flex:0 0 34px!important;width:34px!important;height:34px!important;min-width:34px!important;padding:0!important}
 .app-bar:has(.desk-cover-actions) .beta{display:none!important}
 @media(max-width:850px){
  .app-bar:has(.desk-cover-actions) .brand{font-size:clamp(14px,2.4vw,20px)!important;gap:4px!important}
  .app-bar:has(.desk-cover-actions) .brand-symbol{font-size:25px!important}
  .app-bar:has(.desk-cover-actions) .home-button{font-size:10px!important;padding:4px!important;margin:0!important}
  .app-bar .desk-cover-actions button:not([hidden]){font-size:11px!important;padding:5px 7px!important}
  .app-bar:has(.desk-cover-actions) .bar-actions>.text-action:not([hidden]),.app-bar:has(.desk-cover-actions) .account-buttons .text-action:not([hidden]){font-size:11px!important;padding:5px 6px!important}
  .app-bar:has(.desk-cover-actions) #save-status{max-width:66px!important;font-size:10px!important}
 }
}
body.desk-enabled.desk-preset:has(#app > .cover-scene) .app-bar :is(.brand,.brand-symbol,.beta,.text-action,#save-status,.icon-button){color:var(--desk-surface-ink)!important;text-shadow:none}
@media (orientation:portrait) and (max-width:767px){
 body.desk-enabled.desk-preset:has(#app > .cover-scene) .app-bar :is(.brand,.brand-symbol,.beta,.text-action,#save-status,.icon-button){color:#fff7e4!important}
}
@media (orientation:landscape) and (max-height:520px) and (max-width:1100px){
 body.desk-enabled.desk-preset:has(#app > .cover-scene) .app-bar :is(.brand,.brand-symbol,.beta,.text-action,#save-status,.icon-button){color:#36291f!important}
}
@media(orientation:landscape) and (min-width:600px){.desk-menu{top:50px!important;bottom:auto!important;right:12px!important}}
.desk-menu{width:min(340px,calc(100vw - 16px));max-width:min(340px,calc(100vw - 16px));box-sizing:border-box}
.desk-menu .desk-choice{display:grid;grid-template-columns:78px minmax(0,1fr);align-items:center;gap:11px;padding:6px;border:1px solid #d8c9b5;background:#faf4e9;min-height:64px}
.desk-menu .desk-choice[aria-pressed=true]{border:2px solid #946b3f;background:#f2e0c8;padding:5px}
.desk-choice b{display:block;font-size:13px;color:#433126}
.desk-choice small{display:block;font-size:11px;color:#745d49;margin-top:4px;line-height:1.3}
.desk-thumb{display:flex;align-items:center;justify-content:flex-end;height:52px;border-radius:4px;background-size:cover;background-position:center;overflow:hidden}
.desk-default-thumb{background-image:url("./a_clean_warmly_lit_top_down_angled_overhead_stil.webp");background-position:right center}
.desk-thumb img{max-height:48px;max-width:64px;object-fit:contain;padding:2px}
.desk-thumb img:not([src]){display:none}
.desk-personal{margin:8px 0 12px;padding-bottom:8px;border-bottom:1px solid #d8c9b5}
.desk-personal[hidden]{display:none!important}
.desk-personal h3{font:400 17px var(--serif);color:#52634b;margin:0 0 5px}
.desk-personal>small{font-size:11px;color:#745d49}
.desk-personal .desk-choice b{overflow-wrap:anywhere}
.desk-personal .desk-thumb{background-color:#dfd7c7}
.desk-menu{font-family:var(--serif)!important;color:#433126}
.desk-menu>strong{display:block;font:400 21px/1.2 var(--serif);margin-bottom:8px}
.desk-menu button{font-family:var(--serif)!important}
.desk-choice b{font:400 15px/1.25 var(--serif)}
.desk-choice small,.desk-personal>small{font:12px/1.3 var(--serif)}
.desk-photo-row{display:grid;grid-template-columns:minmax(0,1fr) 34px;gap:2px;align-items:center}
.desk-menu .desk-photo-row .desk-choice{grid-template-columns:78px minmax(0,1fr);gap:10px;min-width:0}
.desk-photo-row .desk-thumb{height:56px;background:#dfd7c7}.desk-photo-row .desk-thumb img{width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;padding:0}.desk-photo-row .desk-choice b,.desk-photo-row .desk-choice small{overflow-wrap:anywhere}
.desk-menu .desk-photo-action{display:grid;place-items:center;background:none;border:0;padding:6px;width:34px;height:38px;min-width:0;color:#657861;border-radius:6px}
.desk-menu [data-desk=restore]{background:none;color:#657861;text-decoration:underline;font-size:13px}.desk-menu [data-desk=restore][hidden]{display:none!important}
.desk-menu .desk-photo-action:hover,.desk-menu .desk-photo-action:focus-visible{background:#ece3d3}
.desk-photo-action svg{width:18px;height:18px}
.desk-photo-dialog{font:15px/1.45 var(--serif);color:var(--ink);background:var(--paper);width:min(380px,calc(100vw - 32px));padding:20px;border:1px solid var(--line);border-radius:14px;max-height:calc(100dvh - 40px);box-shadow:0 12px 45px #34241744}
.desk-photo-dialog h2{font:400 23px/1.2 var(--serif);margin:0 0 10px}
.desk-photo-dialog label{display:grid;gap:5px;margin-bottom:9px}
.desk-photo-dialog input{width:100%;min-width:0;padding:10px;border:1px solid var(--line);border-radius:7px;background:#fff;font:16px var(--serif)}
.desk-photo-dialog-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
.desk-photo-dialog-actions button{min-height:42px;padding:9px 14px;border-radius:20px;font:15px var(--serif);border:1px solid var(--line)}
.desk-photo-dialog-actions .primary-button{background:var(--accent);color:#fff}
.desk-photo-danger{background:#96594f;color:white}.desk-photo-dialog-actions .desk-remove-link{margin-right:auto;color:#96594f;background:none;border-color:transparent;text-decoration:underline}
.desk-photo-error{color:#9b4e42;margin:8px 0 0}
.desk-photo-error[hidden]{display:none}
@media(max-width:360px){.desk-menu .desk-photo-row .desk-choice{grid-template-columns:48px minmax(0,1fr);gap:5px}.desk-photo-row{grid-template-columns:minmax(0,1fr) 32px}}

/* The desk is a single page-wide surface. The cover scene is inset from
   the viewport, so painting the photo there again duplicates its border
   and creates visible seams. Keep the existing cover, tabs and spacing. */
body.desk-enabled #app > .cover-scene{
 background:transparent!important;
}
@media(orientation:portrait){
 body.desk-enabled #app > .cover-scene{background:transparent!important}
 body.desk-enabled.desk-custom{background-attachment:scroll!important}
}

/* Landscape phones use the same wide closed-cover shape with the original
   desk and saved custom photographs as with the measured built-in presets.
   Leave the tablet/desktop and portrait rules, and the open book, unchanged.
   Fit the entire silhouette with enlargeLandscapeCover after layout. */
@media(orientation:landscape) and (max-height:520px) and (max-width:1100px){
 body.desk-enabled:not(.desk-preset) #app > .cover-scene{
  justify-content:center!important;align-items:center!important;padding:0 clamp(34px,5vw,74px) 28px 0!important;overflow:visible!important;
 }
 body.desk-enabled:not(.desk-preset) #app > .cover-scene > .cover-book{
  left:0!important;right:auto!important;top:auto!important;margin:0!important;transform:translateY(5px)!important;transition:none!important;flex:none!important;
  width:min(48vw,92dvh,870px)!important;height:auto!important;min-height:0!important;aspect-ratio:1.28/1!important;max-width:none!important;
 }
}
@media(orientation:landscape){
 #app > .cover-scene > .cover-book{
  scale:var(--landscape-cover-scale,1);
  translate:var(--landscape-cover-x,0px) var(--landscape-cover-y,0px);
 }
}
/* In short landscapes the ribbon starts at the bottom of the front
   board, not on top of its artwork. Keep the 44px-wide touch target
   and the fabric long enough for its label and notched tip. */
@media(orientation:landscape) and (max-height:900px){
 #app > .cover-scene > .cover-book > button.ribbon[data-action="today"]{
  width:44px!important;height:48px!important;bottom:-48px!important;
  z-index:6!important;padding:3px 0 8px!important;
  font-size:12px!important;
 }
 #app > .cover-scene > .cover-book > button.ribbon[data-action="today"]::before{
  inset:0 10px;
 }
}
`;
}

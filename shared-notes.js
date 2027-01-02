import {groupShoppingItems,shoppingAisles} from './tasks.js?v=0.4.546';
import {inPantry,isShoppingListTitle,shoppingVoiceCandidates} from './shopping-lists.js?v=0.4.546';
import {matchShoppingRecognition,configureShoppingRecognition} from './shopping-voice.js?v=0.4.546';
import {bindSharedPhotoPreviews,clearSharedPhotoCache} from './shared-note-gallery.js?v=0.4.546';
import {reverseSharedChange,checklistState,checklistReset,applyChecklistBatch,checklistBatchMessage,checklistItems,checklistRemoval,applyChecklistRemovalBatch,checklistRemovalMessage,historyRecord,historyButtons,paintHistory,historyScope,liveHistory,checklistHistoryScope} from './shared-note-undo.js?v=0.4.546';
import {sharedPhotoInputs,sharedPhotoSources,photoFile,photoWebUrl,photoJpeg,sharedPhotoAI,selectSharedPhoto,photoStatus,sharedPhotoSearch} from './shared-note-file-controls.js?v=0.4.546';
import {compactSharedPhoto,compactSharedWebPhoto,coverDisplayMarkup,checklistCoverJpeg,defaultShoppingCoverURL} from './shared-page-photos.js?v=0.4.546';
export const pinsForDate=(notes, day)=>notes.filter(n=>n.mode==='daily'||n.mode==='date'&&n.day===day);
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const backToNotes=()=>`<button type="button" class="notebook-back" data-shared-open="">Back to Notes</button>`;
const trash='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>';
const shareIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
const cameraIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const gift='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16v11H4zM3 6h18v4H3zM12 6v15M12 6H8a2.5 2.5 0 1 1 0-5c2 0 4 5 4 5Zm0 0h4a2.5 2.5 0 1 0 0-5c-2 0-4 5-4 5Z"/></svg>';
const inviteKey='unbound-wish-invite';
const inviteCode=value=>String(value||'').trim().match(/^(?:https?:\/\/[^#]+#wish-invite=)?([a-f0-9]{64})$/i)?.[1]?.toLowerCase()||'';
let invite='';
try{
 const incoming=inviteCode(location.hash.slice('#wish-invite='.length));
 if(location.hash.startsWith('#wish-invite=')&&incoming){sessionStorage.setItem(inviteKey,incoming);history.replaceState(null,'',location.pathname+location.search);}
 invite=inviteCode(sessionStorage.getItem(inviteKey));
}catch{}
export const hasSharedInvite=()=>Boolean(invite);
export const sharedNotesLauncher=(art="")=>art?`<button type="button" class="shared-notes-launch planner-landing-card planner-landing-shared" data-shared-open=""><span class="planner-landing-copy"><strong>Shared Notes</strong><span>Make lists, share photos and plan together.</span><span class="planner-landing-action">Open shared notes <span aria-hidden="true">→</span></span></span>${art}</button>`:`<button type="button" class="shared-notes-launch" data-shared-open=""> <span class="shared-notes-icon">${gift}</span><span><strong>Shared Notes</strong><small>Photos, notes and checklists on one shared page.</small></span><span aria-hidden="true">›</span></button>`;
// Generated shopping shares keep a clear suffix even when the owner edits
// the invitation title. Old ordinary shared notes are never relabelled.
export const isShoppingPin=n=>isShoppingListTitle(n?.title);
export function shoppingShareTitle(title){
 const clean=String(title||'Shopping List').trim()||'Shopping List';
 return isShoppingPin({title:clean})?clean.slice(0,120):clean.slice(0,103)+' · shopping list';
}
export function recipeShareParts(recipes){
 const source=(Array.isArray(recipes)?recipes:[]).filter(r=>r&&typeof r.title==='string').slice(0,8);
 const items=[...new Set(source.flatMap(r=>(Array.isArray(r.ingredients)?r.ingredients:[]).map(x=>String(x).trim()).filter(Boolean)))];
 const bodies=[];
 for(const r of source){
  const steps=(Array.isArray(r.instructions)?r.instructions:[]).map(x=>String(x).trim()).filter(Boolean);
  const lines=[`Recipe: ${r.title.slice(0,160)}${r.portions?' · '+r.portions+' portions':''}`,...['Ingredients:',...(Array.isArray(r.ingredients)?r.ingredients:[]).map(String)],'Method:',...steps.map((step,i)=>`${i+1}. ${step}`)];
  let body='';
  for(const line of lines){for(let pos=0;pos<line.length;pos+=1700){const piece=line.slice(pos,pos+1700);if(body.length+piece.length+2>1900){bodies.push(body);body='';}body+=(body?'\n':'')+piece;}}
  if(body)bodies.push(body);
 }
 return {items,bodies};
}
export const sharedNotesDay=(day)=>`<div data-shared-day="${esc(day)}" hidden></div>`;
// Make an explicitly selected shopping checklist into a separate Shared Note.
// No guest link is generated until the owner chooses to share it.
export function sharedChecklistDraft(title,items){
 const cleanTitle=String(title||'Shopping List').trim().slice(0,120)||'Shopping List';
 const rows=[...new Set((Array.isArray(items)?items:[]).map(i=>String(i??'').trim()).filter(Boolean))];
 if(!rows.length)throw Error('There are no items to share.');
 if(rows.length>500||rows.some(i=>i.length>2000))throw Error('Choose a shorter checklist (up to 500 items).');
 return {title:cleanTitle,items:rows};
}
export async function fillSharedChecklist(id,items,read,add,active=()=>true,onProgress=()=>{}){
 if(!active())return false;
 const note=await read(id);
 if(!active())return false;
 const existing=new Set((note.entries||[]).filter(e=>e.kind==='check').map(e=>e.body));
 let completed=0;
 for(const body of items){
  if(!active())return false;
  if(!existing.has(body)){
   await add({id,kind:'check',body});existing.add(body);
  }
  onProgress(++completed,items.length);
 }
 return active();
}
// The shared-note transport has its own pause: failures never imply that a
// note or personal pin was removed, and no mutation is automatically replayed.
export function sharedCloudFailure(error,status){
 const http=Number(status??error?.status),message=String(error?.message||error||'');
 if(http===402||http===429||/quota|rate.?limit|payment required|resource.?exhausted|usage limit|too many requests|bandwidth limit/i.test(message))return 'quota';
 if(http===0||http===408||http>=500||['AbortError','TimeoutError'].includes(error?.name)||/failed to fetch|fetch failed|network|load failed|timed? ?out|service unavailable|bad gateway|gateway timeout|connection interrupted/i.test(message))return 'network';
 return null;
}
export function createSharedCloudGate(now=Date.now){
 let until=0,kind=null,attempts=0,probe=false,failedAt=-1;
 const error=(unsent=false)=>Object.assign(new Error(kind==='quota'?'Shared Notes cloud usage limit. Automatic checks are paused; please try again later.':'Shared Notes cloud unavailable. Automatic checks are paused; please try again later.'),{sharedPaused:true,unsent,retryAt:until});
 const fail=(reason,source)=>{
  const at=now();if(kind!==reason)attempts=0;
  // Concurrent read requests can fail in the same poll. They constitute one
  // outage attempt, not a reason to multiply the delay four times.
  if(kind!==reason||at>=until||failedAt<0)attempts++;
  kind=reason;failedAt=at;
  let seconds=Number(source?.retryAfter);if(!Number.isFinite(seconds)&&typeof source?.retryAfter==='string')seconds=(Date.parse(source.retryAfter)-at)/1000;
  const delay=Math.min(86400000,Math.max(Number.isFinite(seconds)?seconds*1000:0,Math.min(reason==='quota'?7200000:1800000,(reason==='quota'?300000:24000)*2**Math.min(16,Math.max(0,attempts-1)))));
  until=Math.max(until,at+delay);
 };
 return {get paused(){return now()<until||probe;},get needsProbe(){return !!kind;},message:()=>error().message,
  async run(request){
   if(now()<until||probe)throw error(true);
   const probing=!!kind,started=now();if(probing)probe=true;
   try{
    const query=request();const result=await (typeof query?.retry==='function'?query.retry(false):query);
    const reason=result?.error&&sharedCloudFailure(result.error,result.status);
    if(reason){fail(reason,{...result.error,retryAfter:result.error.retryAfter??result.headers?.get?.('Retry-After')});throw error();}
    // Another in-flight request can have discovered an outage after this one
    // began. An older successful response must not clear that newer pause.
    if(probing&&started>=failedAt){until=0;kind=null;attempts=0;failedAt=-1;}
    return result;
   }catch(err){if(err?.sharedPaused)throw err;const reason=sharedCloudFailure(err);if(!reason)throw err;fail(reason,err);throw error();}
   finally{if(probing)probe=false;}
  }
 };
}
export function createSharedNotes({openModal,modal,accounts:Accounts,now=Date.now,getPantry=()=>[],getFavourites=()=>[],getShoppingPreference=()=>({}),saveShoppingPreference=()=>true}) {
 let mode="text",panel="",seenInviteFor=null,shoppingOnly=false,sharedMic=null;
 let owner=null,cache=[],current=null,screen=null,request=0,last=0,busy=false,loading=null,cacheEpoch=0;
 const shoppingViews=new Map(),shoppingExpanded=new Set(),shoppingLoads=new Set(),shoppingWrites=new Set(),shoppingEpochs=new Map();
 let cloudGate=createSharedCloudGate(now);
 const guestLinks=new Map();
 const historyByNote=new Map();
 const invitationFiles=new WeakMap();
 let coverArt=null,historyTimer;
 const pendingCovers=new WeakMap();
 const coverInput=()=>`<div class="shared-cover-sources">
  ${sharedPhotoSources({cover:true})}
  <small class="shared-photo-selection" data-shared-file-status aria-live="polite"></small>
  <img class="shared-note-cover shared-cover-draft" data-cover-draft alt="Selected cover" hidden>
  <button class="shared-quiet shared-cover-discard" type="button" data-s-note="discardCover" hidden>Clear selection</button>
 </div>`;
 const coverSrc=jpeg=>typeof jpeg==='string'&&jpeg.startsWith('/9j/')?'data:image/jpeg;base64,'+jpeg:'';

 const root=()=>modal.querySelector('[data-shared-root]');
 const pageActions=new Set(['photo','settings','heading','attach']);
 const api=async (a,p={})=>{
  const uid=scope();
  if(!uid||!Accounts.client)throw Error('Sign in to your Ringbound account to use Shared Notes.');
  const res=await cloudGate.run(()=>a==='deleteNote'?Accounts.client.rpc('unbound_shared_delete_note',{note_id:p.id}):Accounts.client.rpc(a.startsWith('cover:')?'unbound_shared_cover':a.startsWith('guest:')?'unbound_shared_guest_link':['details','add_child','delete_entry','restore_entry'].includes(a)?'unbound_shared_page_items':pageActions.has(a)?'unbound_shared_page':'unbound_shared_note',{a:a.startsWith('guest:')||a.startsWith('cover:')?a.slice(6):a,p}));
  if(Accounts.user?.id!==uid)throw Error('Account changed. Open Shared Notes again.');
  if(res.error){
   if(res.error.code==='PGRST202'||res.error.code==='42883')throw Error('Shared Notes is not enabled on this server yet.');
   if(['40001','42501','P0001'].includes(res.error.code))throw Error(res.error.message);
   throw Error('Could not sync Shared Notes. Check your connection and try again.');
  }
  return res.data;
 };
 function scope(){
  const id=Accounts.user?.id??null;
  if(id!==owner){stopSharedMic();if(root()&&modal.open)modal.close();owner=id;cloudGate=createSharedCloudGate(now);guestLinks.clear();historyByNote.clear();shoppingViews.clear();shoppingExpanded.clear();shoppingLoads.clear();shoppingWrites.clear();shoppingEpochs.clear();clearSharedPhotoCache();coverArt=null;cache=[];current=null;screen=null;last=0;loading=null;request++;}
  return id;
 }
 function paintPins(){
  document.querySelectorAll('[data-shared-day]').forEach(el=>{
   const day=el.dataset.sharedDay;
   const hasHub=[...document.querySelectorAll('[data-shared-shopping-day]')].some(x=>x.dataset.sharedShoppingDay===day);
   const pins=pinsForDate(cache,day).filter(n=>!hasHub||!isShoppingPin(n));
   el.hidden=!pins.length;
   el.innerHTML=pins.length?`<section class="shared-calendar"><strong>${gift} Shared Notes</strong>${cloudGate.paused?'<small role="status">Shared updates paused · showing last checked pins</small>':''}${pins.map(n=>`<div class="shared-calendar-pin"><button type="button" data-shared-open="${esc(n.id)}">${esc(n.title)} <span aria-hidden="true">›</span></button><button type="button" class="shared-unpin" data-shared-unpin="${esc(n.id)}" aria-label="Remove ${esc(n.title)} from calendar" title="Remove from calendar">×</button></div>`).join('')}</section>`:'';
  });
  document.querySelectorAll('[data-shared-shopping-day]').forEach(el=>{
   const pins=pinsForDate(cache,el.dataset.sharedShoppingDay).filter(isShoppingPin);
   el.hidden=!pins.length;
   const hub=el.closest('[data-shopping-day-hub]');
   if(hub)hub.hidden=!pins.length&&hub.dataset.localShopping!=='true';
   const signature=JSON.stringify(pins.map(n=>[n.id,n.title]));
   if(el.dataset.shoppingSignature===signature)return;
   el.dataset.shoppingSignature=signature;
   el.innerHTML=pins.length?`<div class="daily-shared-shopping"><h4>Shared meal &amp; shopping lists</h4>${pins.map(n=>`<details class="daily-shared-shopping-card" data-shopping-pin-details="${esc(n.id)}" ${shoppingExpanded.has(n.id)?'open':''}><summary>${esc(n.title)}</summary><div class="daily-shared-shopping-body" data-shopping-pin-body="${esc(n.id)}">${shoppingViewMarkup(n.id)}</div></details>`).join('')}</div>`:'';
   for(const n of pins)if(shoppingExpanded.has(n.id))void loadShoppingPin(n.id);
  });
 }
 function shoppingViewMarkup(id){
  const view=shoppingViews.get(id);
  const actions=`<div class="daily-shared-shopping-actions"><button type="button" data-shared-open="${esc(id)}">Open shared list</button><button type="button" class="shared-unpin" data-shared-unpin="${esc(id)}" aria-label="Remove this shopping list from calendar">Remove pin</button></div>`;
  if(!view)return `<p class="mp-muted">Loading checklist…</p>${actions}`;
  const checks=(view.note.entries||[]).filter(e=>e.kind==='check'),notes=(view.note.entries||[]).filter(e=>e.kind==='text');
  return `${view.cover||notes.length?`<details class="daily-shared-recipe"><summary>Recipe &amp; photo</summary>${view.cover?`<img class="daily-shopping-recipe-photo" src="${esc(view.cover)}" alt="Shared recipe or shopping photo">`:''}${notes.map(e=>`<p>${esc(e.body)}</p>`).join('')}</details>`:''}
    <div class="daily-shared-checks">${groupShoppingItems(checks.map(e=>({...e,title:e.body,shoppingAisle:sharedPrefs(view.note).aisles?.[e.id]}))).map(g=>`<section class="shared-shopping-aisle"><h3>${esc(g.label)}</h3>${g.items.filter(e=>!sharedPrefs(view.note).hideDone||!e.done).map(e=>`<label><input type="checkbox" data-shared-shopping-tick data-note-id="${esc(id)}" data-entry-id="${esc(e.id)}" data-version="${esc(e.version)}" ${e.done?'checked':''}><span>${esc(e.body)}${inPantry(e.body,getPantry())?' <small class="shopping-pantry-tag">In Pantry</small>':''}</span></label>`).join('')}</section>`).join('')||'<p>No checklist items yet.</p>'}</div>
    <p role="status" data-shopping-pin-status="${esc(id)}">${esc(view.error||'')}</p>${actions}`;
 }
 function repaintShoppingPin(id){
  document.querySelectorAll('[data-shopping-pin-body]').forEach(el=>{
   if(el.dataset.shoppingPinBody!==id)return;
   const recipeOpen=el.querySelector('.daily-shared-recipe')?.open;
   el.innerHTML=shoppingViewMarkup(id);
   if(recipeOpen&&el.querySelector('.daily-shared-recipe'))el.querySelector('.daily-shared-recipe').open=true;
  });
 }
 async function loadShoppingPin(id){
  if(shoppingLoads.has(id)||shoppingWrites.has(id)||!scope()||cloudGate.paused)return;
  const uid=owner,epoch=shoppingEpochs.get(id)||0;shoppingLoads.add(id);
  try{
   const note=await readPage(id);
   if(owner!==uid||Accounts.user?.id!==uid||(shoppingEpochs.get(id)||0)!==epoch)return;
   let cover=shoppingViews.get(id)?.cover;
   if(cover===undefined){
    try{const result=await api('cover:read',{id});cover=result?.jpeg?'data:image/jpeg;base64,'+result.jpeg:'';}catch(error){if(!error?.sharedPaused)cover='';}
   }
   if(owner!==uid||Accounts.user?.id!==uid||(shoppingEpochs.get(id)||0)!==epoch)return;
   if(shoppingViews.size>=12&&!shoppingViews.has(id))shoppingViews.delete(shoppingViews.keys().next().value);
   const previous=shoppingViews.get(id);
   shoppingViews.set(id,{note,cover});
   if(!previous||JSON.stringify(previous.note)!==JSON.stringify(note)||previous.cover!==cover||previous.error)repaintShoppingPin(id);
  }catch(e){if(owner===uid&&Accounts.user?.id===uid){const old=shoppingViews.get(id);if(old){old.error=e.message;repaintShoppingPin(id);}else document.querySelectorAll('[data-shopping-pin-body]').forEach(el=>{if(el.dataset.shoppingPinBody===id)el.innerHTML='<p>Could not load this checklist.</p><button type="button" data-shared-open="'+esc(id)+'">Open shared list</button>';});}}
  finally{shoppingLoads.delete(id);}
 }
 document.addEventListener('toggle',e=>{
  if(!e.target.matches?.('[data-shopping-pin-details]'))return;
  const id=e.target.dataset.shoppingPinDetails;
  if(e.target.open){shoppingExpanded.add(id);void loadShoppingPin(id);}else{shoppingExpanded.delete(id);}
 },true);
 document.addEventListener('change',async e=>{
  const box=e.target;if(!box.matches?.('[data-shared-shopping-tick]'))return;
  e.stopImmediatePropagation();
  const id=box.dataset.noteId,uid=scope(),value=box.checked;
  if(!uid||shoppingWrites.has(id)){box.checked=!value;return;}
  shoppingWrites.add(id);shoppingEpochs.set(id,(shoppingEpochs.get(id)||0)+1);box.disabled=true;
  try{
   await api('tick',{id,entry:box.dataset.entryId,version:Number(box.dataset.version),done:value});
   if(owner===uid&&Accounts.user?.id===uid){const note=await readPage(id);if(owner===uid&&Accounts.user?.id===uid){const old=shoppingViews.get(id)||{};shoppingViews.set(id,{...old,note,error:''});repaintShoppingPin(id);}}
  }catch(err){if(owner===uid&&Accounts.user?.id===uid){box.checked=!value;const row=shoppingViews.get(id);if(row){row.error=err.message;repaintShoppingPin(id);}}}
  finally{shoppingWrites.delete(id);if(box.isConnected)box.disabled=false;if(owner===uid&&Accounts.user?.id===uid)void loadShoppingPin(id);}
 });
 async function refreshPins(force=false){
  if(!scope()){paintPins();return;}
  if(loading){paintPins();return loading;}
  if(cloudGate.paused){paintPins();return;}
  if(!force&&now()-last<30000){paintPins();return;}
  const uid=owner,epoch=cacheEpoch;
  const p=api('list').then(next=>{if(scope()===uid&&epoch===cacheEpoch){cache=next;last=now();paintPins();}}).catch(error=>{if(scope()===uid&&epoch===cacheEpoch){if(!error?.sharedPaused)cache=[];last=now();paintPins();}}).finally(()=>{if(loading===p)loading=null;});
  loading=p;return p;
 }
 async function readPage(id){
  // After a pause let one read probe the service first; only load details
  // when that succeeds. Normal connected reads still execute in parallel.
  const [note,extra]=cloudGate.needsProbe?[await api('read',{id}),await api('details',{id})]:await Promise.all([api('read',{id}),api('details',{id})]);
  return {...note,...extra,pinMode:note.mode};
 }
 const controls=(e,editable=true)=>`<details class="shared-item-menu"><summary aria-label="Entry options" title="Entry options">⋯</summary><div>${editable?`<button type="button" data-s-note="edit" data-entry-id="${esc(e.id)}">Edit</button>`:''}<button type="button" data-s-note="delete_entry" data-entry-id="${esc(e.id)}">Remove</button></div></details>`;
 const row=e=>`<div class="shared-entry-main" data-entry-main>${e.kind==='check'?`<button type="button" class="shared-tick" data-s-note="tick" data-entry-id="${esc(e.id)}" data-version="${esc(e.version)}" data-done="${String(!e.done)}" aria-pressed="${String(e.done)}" aria-label="Tick ${esc(e.body)}">${e.done?'✓':''}</button>`:'<span class="shared-entry-dot" aria-hidden="true">✦</span>'}<p>${esc(e.body)}</p>${controls(e)}</div>`;
 const bindPhotos=()=>{const r=root();if(r&&current){const id=current.id;bindSharedPhotoPreviews(r,entry=>api('photo',{id,entry}));}};
 const photo=e=>`<li class="shared-block-photo"><figure><button type="button" class="shared-photo-load" data-shared-photo="${esc(e.id)}" data-caption="${esc(e.body)}" aria-label="Open photo: ${esc(e.body)}">Load photo</button><figcaption>${esc(e.body)}</figcaption></figure>${controls(e,false)}</li>`;
 const childRows=(n,id)=>n.entries.filter(e=>n.parents?.[e.id]===id).map(e=>n.blocks?.[e.id]==='photo'?photo(e):`<li class="shared-entry shared-check-card ${e.done?'is-done':''}">${row(e)}</li>`).join('');
 const nested=(n,e)=>`${checklistTools(n,e.id,e.body)}<ul class="shared-children" data-shared-children="${esc(e.id)}" aria-label="Photos and checklist for this note">${childRows(n,e.id)}</ul>
   <details class="shared-nested-tools"><summary>Add photo or tick list</summary>
   <div class="shared-nested-actions"><button class="shared-quiet" type="button" data-s-note="nestedMode" data-parent="${esc(e.id)}" data-kind="check" aria-pressed="true">Tick list</button><button class="shared-quiet" type="button" data-s-note="nestedMode" data-parent="${esc(e.id)}" data-kind="photo" aria-pressed="false">▧ Photo</button></div>
   <div data-nested-composer>${childComposer(e.id,'check')}</div></details>`;
 const normalRow=(n,e)=>n.blocks?.[e.id]==='heading'
  ?'<li class="shared-block-heading"><h3>'+esc(e.body)+'</h3>'+controls(e,false)+'</li>'
  :n.blocks?.[e.id]==='photo'?photo(e)
  :'<li class="shared-entry '+(e.kind==='check'?'shared-check-card':'shared-text-card')+(e.done?' is-done':'')+'">'+row(e)+(e.kind==='text'?nested(n,e):'')+'</li>';
 const sharedPrefs=n=>getShoppingPreference(n.id)||{};
 const sharedPantryRows=n=>checklistItems(n,'').filter(e=>inPantry(e.body,getPantry()));
 const shoppingRows=n=>{
   const prefs=sharedPrefs(n),checks=checklistItems(n,''),other=n.entries.filter(e=>!n.parents?.[e.id]&&!checks.includes(e));
   const groups=groupShoppingItems(checks.filter(e=>!prefs.hideDone||!e.done).map(e=>({...e,title:e.body,shoppingAisle:prefs.aisles?.[e.id]})));
   return groups.map(g=>'<li class="shared-shopping-aisle" data-aisle="'+esc(g.key)+'"><h3>'+esc(g.label)+'</h3><ul>'+g.items.map(e=>'<li class="shared-entry shared-check-card '+(e.done?'is-done':'')+'">'+row(e)+(inPantry(e.body,getPantry())?'<small class="shopping-pantry-tag">In Pantry</small>':'')+'<details class="shared-shopping-category"><summary>Category</summary><label>Category<select data-shared-shopping-category="'+esc(e.id)+'"><option value="">Suggest automatically</option>'+Object.entries(shoppingAisles).map(([key,label])=>'<option value="'+esc(key)+'" '+(prefs.aisles?.[e.id]===key?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label></details></li>').join('')+'</ul></li>').join('')+other.map(e=>normalRow(n,e)).join('');
 };
 const rows=n=>isShoppingPin(n)?shoppingRows(n):n.entries.filter(e=>!n.parents?.[e.id]).map(e=>normalRow(n,e)).join('')||'<li class="shared-empty">Add a note, checklist item or photo to begin.</li>';
 function sharedShoppingTools(n){
   if(!isShoppingPin(n))return '';
   const prefs=sharedPrefs(n),pantryCount=sharedPantryRows(n).length,favourites=getFavourites();
   return '<div class="shared-shopping-tools"><label><input type="checkbox" data-shared-hide-done '+(prefs.hideDone?'checked':'')+'> Hide completed items</label><button type="button" data-s-note="shoppingVoice">Voice tick-off</button>'+'<button type="button" data-s-note="removePantry" '+(pantryCount?'':'hidden')+'>Remove Pantry items ('+pantryCount+')</button>'+'<small>Pantry and category preferences are private to you.</small>'+(favourites.length?'<details><summary>Shop from favourites</summary><form data-shared-shopping-favourites><label>Favourite list<select name="favourite">'+favourites.map(f=>'<option value="'+esc(f.id)+'">'+esc(f.name)+'</option>').join('')+'</select></label><button type="submit">Review items</button></form><div data-shared-favourite-selection></div></details>':'')+'</div>';
 }
 function stopSharedMic(){const mic=sharedMic;sharedMic=null;if(mic)try{mic.abort();}catch{}const b=root()?.querySelector('[data-s-note=shoppingVoice]');if(b)b.textContent='Voice tick-off';}
 function sharedVoice(button){
   if(sharedMic){stopSharedMic();return;}
   const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!Recognition){notice('Voice tick-off is unavailable here. Use the checkboxes instead.');return;}
   const id=current?.id,uid=scope(),turn=request,active=()=>uid===Accounts.user?.id&&turn===request&&current?.id===id&&modal.open&&!!root();
   const mic=new Recognition();sharedMic=mic;configureShoppingRecognition(mic,shoppingVoiceCandidates(checklistItems(current,'').filter(x=>!x.done)),navigator.language||'en-GB');const seen=new Set();
   button.textContent='Stop listening';
   mic.onresult=e=>{if(!active()||sharedMic!==mic){stopSharedMic();return;}if(busy)return;for(let i=e.resultIndex||0;i<e.results.length;i++){
     if(!e.results[i].isFinal||seen.has(i))continue;seen.add(i);
     const phrase=e.results[i][0]?.transcript||'';if(/^(?:please\s+)?stop listening[.!]?$/iu.test(phrase.trim())){stopSharedMic();return;}
     const pending=checklistItems(current,'').filter(x=>!x.done),match=matchShoppingRecognition(e.results[i],shoppingVoiceCandidates(pending));
     if(!match.ids.length){notice('No exact match. Try again.');continue;}
     const wanted=new Set(match.ids),changes=pending.filter(x=>wanted.has(x.id)).map(x=>({entry:x.id,version:x.version,done:true}));
     void mutate('tick_batch',{id,parent:'',changes},null).then(()=>{if(active())notice('Check the updated list.');});break;
   }};
   mic.onerror=()=>{if(active())notice('Microphone unavailable. Use the checkboxes or try again.');stopSharedMic();};
   mic.onend=()=>{if(sharedMic===mic)stopSharedMic();};
   try{mic.start();}catch{stopSharedMic();notice('Microphone could not start.');}
 }
 function childComposer(id,kind){
  return `<form data-shared-form="add_child" data-parent="${esc(id)}" class="shared-form shared-nested-form"><input type="hidden" name="kind" value="${kind}">
   ${kind==='photo'?sharedPhotoInputs()+'<button type="submit">Attach photo</button>':'<label>Checklist item<input name="body" maxlength="2000" placeholder="Something to tick off…" required></label><button type="submit">Add item</button>'}</form>`;
 }
 function checklistTools(n,parent='',title=''){
  const {checked,label}=checklistState(n,parent);
  return `<div class="shared-checklist-tools" data-checklist-parent="${esc(parent)}">
   <span class="shared-check-progress" ${parent?'':'data-shared-count'} role="status">${label}</span>
   <button class="shared-quiet shared-check-add" type="button" data-s-note="listAdd" data-parent="${esc(parent)}" aria-label="${title?'Add item to '+esc(title):'Add item'}" title="Add item"></button>
   <button class="shared-quiet shared-check-reset" type="button" data-s-note="resetTicks" data-parent="${esc(parent)}" aria-label="${title?'Clear tick marks in '+esc(title):'Clear tick marks'}" title="Untick all items in this list" ${checked.length?'':'disabled'}></button>
   <button class="shared-quiet shared-check-clear" type="button" data-s-note="clearList" data-parent="${esc(parent)}" aria-label="${title?'Clear list in '+esc(title):'Clear list'}" title="Delete all items in this list"></button>
   ${historyButtons('data-s-note',esc(title))}
  </div>`;
 }
 function paintChecklists(n){
  const pantryButton=root()?.querySelector('[data-s-note=removePantry]');if(pantryButton){const count=sharedPantryRows(n).length;pantryButton.hidden=!count;pantryButton.textContent='Remove Pantry items ('+count+')';}

  const all=root()?.querySelector('[data-s-note=clearAllLists]');if(all)all.hidden=!checklistItems(n).length;
  for(const controls of root()?.querySelectorAll('[data-checklist-parent]')||[]){
   const {checked,label}=checklistState(n,controls.dataset.checklistParent);
   controls.querySelector('.shared-check-progress').textContent=label;
   controls.querySelector('.shared-check-reset').disabled=!checked.length;
   controls.querySelector('.shared-check-clear').disabled=!label;
  }
 }
 function refreshHistory(){
  clearTimeout(historyTimer);
  const record=current&&historyByNote.get(current.id);
  const headerHistory=root()?.querySelector('.shared-compact-top .shared-history');
  if(headerHistory)headerHistory.hidden=!liveHistory(record)||record.listScope!==null;
  paintHistory(root(),record,busy);
  if(record?.expires>Date.now()&&Number.isFinite(record.expires))historyTimer=setTimeout(()=>refreshHistory(),record.expires-Date.now()+1);
 }
 function recordHistory(id,inverse,replay,listScope){
  const record=historyRecord(inverse,replay,listScope);
  if(record)historyByNote.set(id,record);else historyByNote.delete(id);
 }
 function notice(message='',quiet=false){
  const n=root()?.querySelector('[data-shared-status]');if(n){n.toggleAttribute('data-history-status',quiet);n.textContent=message;}
  refreshHistory();
 }
 function wrapper(body){return `<div class="shared-workspace" data-shared-root><div class="shared-feedback" data-shared-status role="status"></div>${body}</div>`;}
 function listView(){
  openModal(shoppingOnly?'Shared shopping lists':'Shared Notes',wrapper(`<div class="shared-hero"><span class="shared-hero-icon">${gift}</span><div><strong>Better together</strong><p>Plan a trip, collect ideas or make a list together.</p></div></div>
    <form data-shared-form="create" class="shared-form shared-new"><label>Start a shared note<input name="title" maxlength="120" placeholder="e.g. A weekend away" autocomplete="off" required></label><details class="shared-create-cover"><summary>${cameraIcon}<span>Add cover photo <small>(optional)</small></span></summary>${coverInput()}</details><button type="submit">Create note</button></form>
    <div class="shared-list-head"><h3>Your shared notes</h3><button type="button" class="shared-quiet" data-s-note="joinScreen">Join a note</button></div>
    <ul class="shared-cards">${cache.filter(n=>!shoppingOnly||isShoppingPin(n)).map(n=>`<li class="shared-card-row"><button type="button" data-shared-open="${esc(n.id)}"><span class="shared-card-icon">${gift}</span><span><strong>${esc(n.title)}</strong><small>${n.owner?'Your list':'Shared with you'}${n.mode?' · Calendar pinned':''}</small></span><span aria-hidden="true">›</span></button>${n.owner?`<button type="button" class="shared-note-delete" data-s-note="deleteNote" data-note-id="${esc(n.id)}" aria-label="Delete ${esc(n.title)}" title="Delete note">${trash}</button>`:''}</li>`).join('')||'<li class="shared-empty">Lists you create or join will appear here.</li>'}</ul>`));
 }
 function joinView(code=''){
  if(!scope()){
   openModal('Join a shared note',wrapper(`<p>Sign in to Ringbound to join this wish list. Your invitation will stay here while you sign in.</p><button type="button" data-s-note="signIn">Sign in to Ringbound</button>`));
   return;
  }
  openModal('Join a shared note',wrapper(`${backToNotes()}<form data-shared-form="join" class="shared-form shared-join">${code?`<input type="hidden" name="code" value="${esc(code)}">`:`<label>Invite link or code<input name="code" autocomplete="off" required></label>`}<label>Your name for this list<input name="label" maxlength="60" autocomplete="nickname" required></label><button type="submit">Join note</button></form>`));
 }
 function composer(){
  if(mode==='photo')return `<form data-shared-form="attach" class="shared-form shared-composer shared-photo-form">${sharedPhotoInputs()}<button type="submit">Attach photo</button></form>`;
  if(mode==='heading')return `<form data-shared-form="heading" class="shared-form shared-composer"><label>Add a heading<input name="title" maxlength="240" required autocomplete="off"></label><button type="submit">Add heading</button></form>`;
  const text=mode==='text';
  return `<form data-shared-form="add" class="shared-form shared-composer"><input type="hidden" name="kind" value="${mode}"><label>${text?'Write a note':'Add a checklist item'}${text?`<textarea name="body" maxlength="2000" rows="3" placeholder="Anything the group should know…" required></textarea>`:`<input name="body" maxlength="2000" placeholder="Something to tick off…" autocomplete="off" enterkeyhint="done" required>`}</label><button type="submit">${text?'Add note':'+ Add item'}</button></form>`;
 }
 function detailView(n,code=''){
  const link=new URL('./',location.href);if(code)link.hash='wish-invite='+code;
  openModal(esc(n.title),wrapper(`<div class="shared-top shared-compact-top">${backToNotes()}<div>${n.owner?`<button type="button" class="shared-quiet shared-cover-action" data-s-note="coverPanel" aria-expanded="false">${cameraIcon}<span>${coverArt?.id===n.id&&coverArt.src?'Change cover photo':'Add cover photo'}</span></button><button type="button" class="shared-quiet shared-share-action" data-s-note="sharePanel">${shareIcon}<span>Share</span></button>`:''}<button type="button" class="shared-quiet shared-icon-action" data-s-note="optionsPanel" aria-label="Note options" title="Note options">⋯</button>${historyButtons('data-s-note')}</div></div>
   ${n.owner?`<section class="shared-inline-cover" data-shared-cover-panel aria-label="Cover photo" hidden><form data-shared-form="cover:set" class="shared-form">${coverInput()}<button type="submit" data-cover-retry hidden>Save cover</button></form><button type="button" class="shared-quiet" data-s-note="cover:remove" ${coverArt?.id===n.id&&coverArt.src?'':'hidden'}>Remove cover</button></section>`:''}
   ${coverDisplayMarkup(`<img class="shared-note-cover" data-owner-cover alt="Cover photo for this shared note" ${coverArt?.id===n.id&&coverArt.src?`src="${esc(coverArt.src)}"`:'hidden'}>`)}
   ${n.subtitle?`<p class="shared-note-subtitle">${esc(n.subtitle)}</p>`:''}
   ${sharedShoppingTools(n)}${checklistTools(n)}<ul class="shared-entries ${n.mode==='wish'?'shared-wish-grid':''}" data-shared-rows>${rows(n)}</ul>
   <details class="shared-add-drawer" ${n.entries.length?'':'open'}><summary>＋ Add to note</summary>
   <div class="shared-add-tabs" aria-label="Add to your page">${[['text','Note'],['check','Tick list'],['photo','Photo'],['heading','Heading']].map(([key,label])=>`<button type="button" data-s-note="kind" data-kind="${key}" aria-pressed="${mode===key}">${label}</button>`).join('')}</div>
   ${composer()}</details>
   <details class="shared-options shared-more" data-shared-panel="options"><summary>Note options</summary>
   <button type="button" class="shared-quiet" data-s-note="clearAllLists" ${checklistItems(n).length?'':'hidden'}>Clear all lists</button>
   ${n.owner?`<details class="shared-options"><summary>Page style</summary><form data-shared-form="settings" class="shared-form"><label>View<select name="mode" aria-label="Page view"><option value="note" ${n.mode==='note'?'selected':''}>Shared note</option><option value="wish" ${n.mode==='wish'?'selected':''}>Wish list gallery</option></select></label><label>Subtitle (optional)<input name="subtitle" maxlength="240" value="${esc(n.subtitle||'')}"></label><button type="submit">Save style</button></form></details>`:''}
   <details class="shared-options" data-shared-panel="pin" ${panel==='pin'?'open':''}><summary>Calendar pin</summary><p>Your pin is private. It opens this same list.</p><form data-shared-form="pin" class="shared-form"><label>Show on<select name="mode"><option value="none" ${!n.pinMode?'selected':''}>No days</option><option value="daily" ${n.pinMode==='daily'?'selected':''}>Every day</option><option value="date" ${n.pinMode==='date'?'selected':''}>One date</option></select></label><label data-pin-date ${n.pinMode!=='date'?'hidden':''}>Choose date<input type="date" name="day" value="${esc(n.day||'')}"></label><button type="submit">Save pin</button></form></details>
   </details>
   ${n.owner?`<details class="shared-options shared-more" data-shared-panel="share" ${panel==='share'||code?'open':''}><summary>Sharing and access</summary>
   <section data-guest-controls>${guestControls(n.id)}</section>
   <details class="shared-options" ${code?'open':''}><summary>Invite a Ringbound account</summary><p>Each invite link is for one person with a Ringbound account, and expires in seven days. Create a separate link for each person. Earlier invitations stay valid.</p>
   ${code?`<div class="shared-form"><label>Invite link<input readonly value="${esc(link.href)}" data-shared-code></label><button type="button" data-s-note="copy">Copy invite link</button>${typeof navigator.share==='function'?'<button type="button" class="shared-quiet" data-s-note="shareNative">Share link…</button>':''}<button type="button" class="shared-quiet" data-s-note="invite">Create another invite</button></div>`:`<button type="button" data-s-note="invite">Create invite link</button>`} <button type="button" class="shared-quiet" data-s-note="cancelInvite">Cancel all unused links</button>
   <ul class="shared-people">${n.members.map(m=>`<li>${esc(m.label)} <button type="button" class="shared-quiet" data-s-note="removeMember" data-member="${esc(m.id)}">Remove access</button></li>`).join('')||'<li>No contributors yet.</li>'}</ul></details></details>`:''}
   `));
  notice();bindPhotos();
 }
 function guestControls(id){
  const g=guestLinks.get(id);
  const url=new URL('./shared-note',location.href);
  const title=current?.title||'Shared note';
  const image=new URL('/api/shared-note-card',url.origin);
  if(g?.token){url.searchParams.set('title',title);url.searchParams.set('card','2');url.hash=g.token;image.searchParams.set('title',title);image.searchParams.set('v','2');}
  const whatsapp='https://wa.me/?text='+encodeURIComponent(url.href);
  const email='mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(url.href);
  const picture=coverArt?.id===id&&coverArt.invite?coverArt.invite:image.href;
  const active=g?.access==='edit'||g?.access==='view';
  return `<h3>Guest link</h3><p>No account needed. Send this same link to as many people as you like. It lasts 30 days.</p>
   ${active?`<p>Active: <strong>${g.access==='edit'?'Can edit':'Can view'}</strong> · Expires ${esc(new Date(g.expires).toLocaleDateString('en-GB'))}</p>`:''}
   ${g?.token?`<section class="shared-invitation" aria-label="Guest invitation">
     <figure><img src="${esc(picture)}" data-invitation-picture width="800" height="420" alt="${esc(title)} · Ringbound Shared Notes" referrerpolicy="no-referrer"></figure>
     <div class="shared-native-invitation" data-native-invitation ${typeof navigator.share==='function'&&typeof navigator.canShare==='function'?'':'hidden'}>
      <button type="button" data-s-note="guestPictureShare" disabled>Share photo + link</button>
      <small data-invitation-status role="status">Preparing photo…</small>
     </div>
     <section class="shared-invitation-fallback" data-native-share-fallback ${typeof navigator.share==='function'&&typeof navigator.canShare==='function'?'hidden':''}>
      <p class="shared-invite-help">This browser can't attach a photo and link to a share sheet. ${navigator.clipboard?.write&&typeof ClipboardItem!=='undefined'?'Copy the invitation into an email, or save the photo for WhatsApp.':'Save the photo and attach it with the link.'}</p>
      <div class="shared-invite-actions">${navigator.clipboard?.write&&typeof ClipboardItem!=='undefined'?'<button type="button" data-s-note="guestEmailCard">Copy photo + link for email</button>':''}<a href="${esc(picture)}" download="unbound-invitation.png">Save photo</a></div>
     </section>
     <details class="shared-invite-extras"><summary>Other sharing options</summary>
      <label class="shared-invite-url">Guest link<input data-guest-url readonly value="${esc(url.href)}"></label>
      <div class="shared-invite-actions"><button type="button" data-s-note="guestCopy">Copy link</button><a href="${esc(whatsapp)}" target="_blank" rel="noopener noreferrer">WhatsApp · link only</a><a href="${esc(email)}">Email · link only</a><a href="${esc(picture)}" download="unbound-invitation.png">Save picture</a>${navigator.clipboard?.write&&typeof ClipboardItem!=='undefined'?'<button type="button" data-s-note="guestEmailCard">Copy photo + link for email</button>':''}</div>
     </details>
   </section>`:''}
   <form data-shared-form="guest:create" class="shared-form"><label>Anyone with the link<select name="access"><option value="edit">Can edit</option><option value="view">Can view</option></select></label><button type="submit">${active?'Replace link':'Create guest link'}</button></form>
   ${active?'<button type="button" class="shared-quiet" data-s-note="guest:revoke">Turn off guest link</button>':''}`;
 }
 function paintGuest(id){
  const section=root()?.querySelector('[data-guest-controls]');
  if(!section||current?.id!==id)return;
  section.innerHTML=guestControls(id);
  const share=section.querySelector('[data-s-note=guestPictureShare]');
  const picture=section.querySelector('[data-invitation-picture]');
  const url=section.querySelector('[data-guest-url]')?.value;
  const native=section.querySelector('[data-native-invitation]'),fallback=section.querySelector('[data-native-share-fallback]');
  const status=section.querySelector('[data-invitation-status]');
  const unavailable=()=>{if(!section.isConnected)return;if(native)native.hidden=true;if(fallback)fallback.hidden=false;};
  if(!share||!picture||!url||native?.hidden){unavailable();return;}
  // Prepare the file before the click, preserving the OS share gesture.
  void picture.decode().then(()=>{
   const canvas=document.createElement('canvas');
   canvas.width=picture.naturalWidth;canvas.height=picture.naturalHeight;
   canvas.getContext('2d').drawImage(picture,0,0);
   canvas.toBlob(blob=>{
    if(!share.isConnected)return;
    if(!blob){unavailable();return;}
    const file=new File([blob],'unbound-invitation.png',{type:'image/png'});
    try{if(!navigator.canShare({files:[file],text:url})){unavailable();return;}}catch{unavailable();return;}
    invitationFiles.set(share,file);share.disabled=false;
    if(status)status.textContent='Choose WhatsApp, Mail or another app.';
   },'image/png');
  }).catch(unavailable);

 }
 async function loadGuest(id){
  try{
   const before=guestLinks.get(id), turn=request;
   const saved=await api('guest:status',{id});
   if(current?.id!==id||turn!==request||before!==guestLinks.get(id))return;
   if(!saved.access||saved.expires!==guestLinks.get(id)?.expires)guestLinks.set(id,saved);
   paintGuest(id);
  }catch(err){if(current?.id===id)notice(err.message);}
 }
 async function coverInvitation(src,title){
  const img=new Image();img.src=src;await img.decode();
  const art=document.createElement('canvas');art.width=800;art.height=420;
  const d=art.getContext('2d',{alpha:false});if(!d)return null;
  d.fillStyle='#244436';d.fillRect(0,0,800,420);
  const x=24,y=24,w=752,h=260;
  const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight);
  const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
  d.fillStyle='#f7f0df';d.fillRect(x,y,w,h);
  d.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
  d.fillStyle='#f7f0df';d.fillRect(24,284,752,112);
  d.fillStyle='#755738';d.textAlign='center';d.font='600 12px system-ui';d.fillText('RINGBOUND   /   SHARED NOTES',400,310);
  d.fillStyle='#234536';d.font='bold 44px Georgia, serif';
  let label=title,chars=Array.from(title);while(chars.length>1&&d.measureText(label).width>698){chars.pop();label=chars.join('').trimEnd()+'…';}
  d.fillText(label,400,363);
  return art.toDataURL('image/png');
 }
 async function loadCover(id,turn){
  try{
   const data=await api('cover:read',{id});
   if(turn!==request||current?.id!==id||!modal.open)return;
   const src=coverSrc(data?.jpeg);
   const cover=root()?.querySelector('[data-owner-cover]');
   if(cover){if(src){cover.src=src;cover.hidden=false;}else{cover.removeAttribute('src');cover.hidden=true;}}
   const remove=root()?.querySelector('[data-s-note="cover:remove"]');if(remove)remove.hidden=!src;
   const label=root()?.querySelector('.shared-cover-action span');if(label)label.textContent=src?'Change cover photo':'Add cover photo';
   coverArt={id,src,invite:null};
   if(src){
    const invite=await coverInvitation(src,current.title);
    if(turn!==request||current?.id!==id||!modal.open)return;
    coverArt={id,src,invite};
    if(guestLinks.get(id)?.token)paintGuest(id);
   }
  }catch{}
 }
 async function open(id){
  stopSharedMic();const signedIn=scope();const turn=++request;
  screen=id||'list';current=null;
  if(!signedIn){openModal('Shared Notes',wrapper('<p>Sign in to keep a note and share it with others.</p><button type="button" data-s-note="signIn">Sign in to Ringbound</button>'));return;}
  openModal('Shared Notes',wrapper('<p class="shared-intro">Opening shared notes…</p>'));
  try {
   const data=id?await readPage(id):await api('list');
   if(turn!==request||!root()||!modal.open)return;
   if(id){current=data;if(isShoppingPin(data))mode='check';detailView(data);void loadCover(id,turn);}else{cache=data;last=now();listView();paintPins();}
  }catch(e){if(turn===request&&root()&&modal.open){if(!id&&e?.sharedPaused&&cache.length)listView();notice(e.message);}}
 }
 function openChecklist(title,items,{coverPhoto='',day='',recipe=null,recipes=[],onCreated=()=>{}}={}){
  const pinDay=/^\d{4}-\d{2}-\d{2}$/u.test(day)&&Number.isFinite(Date.parse(day))?day:'';
  const signedIn=scope(),turn=++request;
  current=null;screen='checklist-copy';panel='';mode='check';
  if(!signedIn){openModal('Share shopping list',wrapper('<p>Sign in to Ringbound first to create a shared checklist.</p><button type="button" data-s-note="signIn">Sign in to Ringbound</button>'));return;}
  let draft,coverSource=coverPhoto||defaultShoppingCoverURL;
  const recipeParts=recipeShareParts(recipe?[recipe]:recipes);
  try{draft=sharedChecklistDraft(title,items);}catch(e){openModal('Share shopping list',wrapper('<p>'+esc(e.message)+'</p>'));return;}
  openModal('Share shopping list',wrapper(`<div class="shared-shopping-header"><p>Share a tickable list. Your original shopping list stays private and unchanged.</p></div>
   <img class="shared-checklist-cover-preview" data-shared-checklist-preview src="${esc(coverSource)}" alt="Shopping list cover" referrerpolicy="no-referrer">
   <details class="shared-cover-options"><summary>Cover options</summary><label class="shared-include-cover"><input type="checkbox" data-shared-include-cover checked> Include cover photo</label><div class="shared-invite-actions"><label class="shared-checklist-file">Change photo<input type="file" aria-label="Choose shopping list cover photo" accept="image/*" data-shared-checklist-photo></label><button type="button" data-shared-checklist-default>Use default illustration</button></div></details>
   ${pinDay?`<p class="shared-intro">Also appears in your calendar on ${esc(new Date(pinDay+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}))}.</p>`:''}
   <label>Shopping list title<input data-shared-checklist-title maxlength="120" value="${esc(draft.title)}"></label>
   ${recipeParts.bodies.length?`<label class="shared-include-recipe"><input type="checkbox" data-shared-include-recipe> Include full recipe, ingredients and cooking method</label>`: ''}
   <button type="button" class="shared-quiet" data-shared-copy-remove-pantry ${draft.items.some(i=>inPantry(i,getPantry()))?'':'hidden'}>Remove Pantry items</button><ul class="shared-copy-preview">${draft.items.map(i=>`<li>${esc(i)}${inPantry(i,getPantry())?'<small class="shopping-pantry-tag">In Pantry</small>':''}</li>`).join('')}</ul>
   <div class="shared-invite-actions"><button type="button" data-shared-checklist-create>Create shared checklist</button><button type="button" data-s-note="done" class="shared-quiet">Cancel</button><button type="button" data-shared-checklist-open class="shared-quiet" hidden>Open saved note</button></div>`));
  let noteId=null,creating=false,creationAttempted=false,photoPending=false;
  const button=root().querySelector('[data-shared-checklist-create]'),openButton=root().querySelector('[data-shared-checklist-open]'),titleField=root().querySelector('[data-shared-checklist-title]');
  const active=()=>turn===request&&Accounts.user?.id===signedIn&&modal.open&&root()?.contains(button);
  const recipeChoice=root().querySelector('[data-shared-include-recipe]');
  const chosenItems=()=>draft.items;
  const removePantry=root().querySelector('[data-shared-copy-remove-pantry]');
  if(removePantry)removePantry.onclick=()=>{
   if(!active()||creating||noteId)return;
   const matches=draft.items.filter(x=>inPantry(x,getPantry()));
   if(!matches.length||!confirm('Remove '+matches.length+' items already in your Pantry?'))return;
   draft.items=draft.items.filter(x=>!inPantry(x,getPantry()));
   root().querySelector('.shared-copy-preview').innerHTML=draft.items.map(i=>'<li>'+esc(i)+'</li>').join('');
   removePantry.hidden=true;button.disabled=!draft.items.length;
  };
  const photoInput=root().querySelector('[data-shared-checklist-photo]'),preview=root().querySelector('[data-shared-checklist-preview]'),useDefault=root().querySelector('[data-shared-checklist-default]');
  useDefault.onclick=()=>{if(!active()||creating||photoPending||noteId)return;coverSource=defaultShoppingCoverURL;preview.src=coverSource;root().querySelector('[data-shared-include-cover]').checked=true;notice('Default shopping illustration selected.');};
  photoInput.onchange=async()=>{const file=photoInput.files?.[0];photoInput.value='';if(!file||!active()||creating||photoPending||noteId)return;photoPending=true;button.disabled=true;
   try{const jpeg=await compactSharedPhoto(file);if(active()){coverSource='data:image/jpeg;base64,'+jpeg;preview.src=coverSource;root().querySelector('[data-shared-include-cover]').checked=true;notice('Cover photo selected.');}}
   catch(e){if(active())notice(e.message||'Could not use this photo.');}
   finally{photoPending=false;if(active())button.disabled=false;}
  };
  openButton.onclick=()=>{if(noteId&&active()){panel='share';void open(noteId);}};
  button.onclick=async()=>{
   if(busy||creating||photoPending||!active())return;
   if(!titleField.value.trim()){notice('Enter a note title.');return;}
   busy=true;creating=true;button.disabled=true;openButton.disabled=true;
   try{
    if(!noteId){
     let jpeg='';
     if(coverSource&&root()?.querySelector('[data-shared-include-cover]')?.checked){
      notice('Preparing the shopping list photo…');
      try{jpeg=await checklistCoverJpeg(coverSource);}catch(err){if(active()){notice('Could not use this cover. Choose the default illustration or another photo under Cover options.');root().querySelector('.shared-cover-options').open=true;button.disabled=false;}return;}
      if(!active())return;
     }
     notice('Creating the shared note…');creationAttempted=true;
     noteId=(await api(jpeg?'cover:create':'create',{title:shoppingShareTitle(titleField.value),...(jpeg?{jpeg}:{})}))?.id;
     if(!noteId)throw Error('The server did not confirm creation.');
     if(!active())return;
     onCreated(noteId);
     if(jpeg){
      const src='data:image/jpeg;base64,'+jpeg;
      let invite=null;try{invite=await coverInvitation(src,shoppingShareTitle(titleField.value));}catch{}
      if(!active())return;
      coverArt={id:noteId,src,invite};
     }
     titleField.disabled=true;photoInput.disabled=true;useDefault.disabled=true;if(recipeChoice)recipeChoice.disabled=true;openButton.hidden=false;
    }
    const finished=await fillSharedChecklist(noteId,chosenItems(),readPage,p=>api('add',p),active,(done,total)=>notice(`Adding items… ${done} of ${total}`));
    if(!finished||!active())return;
    if(recipeChoice?.checked){
     const existing=new Set((await readPage(noteId)).entries.filter(e=>e.kind==='text').map(e=>e.body));
     for(const body of recipeParts.bodies){if(!active())return;if(!existing.has(body)){await api('add',{id:noteId,kind:'text',body});existing.add(body);}}
    }
    if(pinDay){notice('Adding calendar pin…');await api('pin',{id:noteId,mode:'date',day:pinDay});if(!active())return;cacheEpoch++;last=0;await loading;if(!active())return;}
    panel='share';mode='check';await open(noteId);void refreshPins(true);
   }catch(e){
    if(active()){
     if(noteId){notice('The note was created, but not all items or the calendar pin could be confirmed. Retry to finish, or open the saved note.');button.textContent='Retry setup';}
     else if(e?.unsent){creationAttempted=false;notice(e.message);}
     else notice('Creation could not be confirmed. Check Shared Notes before trying again, to avoid creating a duplicate.');
    }
   }finally{busy=false;creating=false;if(active()){button.disabled=creationAttempted&&!noteId;openButton.disabled=false;}void refreshPins(true);}
  };
 }
 async function poll(){
  if(!modal.open||!root()||!current||busy||document.hidden)return;
  if(!scope()||cloudGate.paused)return;
  const id=current.id,turn=request;
  try{
   const changed=await readPage(id);
   if(turn!==request||busy||!root()||!modal.open)return;
   if(root().querySelector('[data-shared-status]')?.textContent?.startsWith('Shared Notes cloud'))notice('Shared Notes connection restored.');
   const lists=[...root().querySelectorAll('[data-shared-rows]')];
   if(lists.every(list=>!list.contains(document.activeElement)&&!list.querySelector('form[data-shared-form=edit],details.shared-nested-tools[open]'))&&JSON.stringify(current.entries)!==JSON.stringify(changed.entries)){
    current.entries=changed.entries;current.blocks=changed.blocks;current.parents=changed.parents;for(const list of lists)list.innerHTML=rows(changed);bindPhotos();
    paintChecklists(changed);
   }
  }catch(e){
   if(turn===request&&modal.open&&root()){
    if(e.message==='Shared note not available'){current=null;request++;openModal('Shared Notes',wrapper(backToNotes()));refreshPins(true);}
    notice(e.message);
   }
  }
 }
 async function mutate(a,p,button,replay=''){
  if(busy)return;
  const turn=request,uid=owner;
  busy=true;if(button)button.disabled=true;refreshHistory();
  const before=current?.entries?.find(x=>x.id===p.entry);
  const listScope=replay?historyByNote.get(p.id)?.listScope??null:checklistHistoryScope(current,a,p,before);
  try{
   if(a==='tick_batch'||a==='remove_check_batch'){
    const active=()=>turn===request&&uid===Accounts.user?.id&&modal.open;
    const removed=a==='remove_check_batch';
    const result=removed?await applyChecklistRemovalBatch(p.changes,(action,params)=>api(action,{...params,id:p.id}),active):await applyChecklistBatch(p.changes,change=>api('tick',{...change,id:p.id}),active);
    if(!active()||!root())return;
    if(result.restore.length)recordHistory(p.id,[a,{changes:result.restore,parent:p.parent}],replay,listScope);
    const changed=await readPage(p.id);
    if(!active()||!root())return;
    current=changed;
    const group=p.parent&&root().querySelector('[data-shared-children="'+CSS.escape(p.parent)+'"]');
    if(group)group.innerHTML=childRows(changed,p.parent);
    else root().querySelector('[data-shared-rows]').innerHTML=rows(changed);
    paintChecklists(changed);bindPhotos();notice(removed?checklistRemovalMessage(result,replay):checklistBatchMessage(result,replay),Boolean(replay)&&!result.failed);
    return;
   }
   const result=await api(a,p);
   if(a==='deleteNote'&&result?.deleted){
    if(owner!==uid||Accounts.user?.id!==uid)return;
    cacheEpoch++;loading=null;guestLinks.delete(p.id);
    cache=cache.filter(n=>n.id!==p.id);paintPins();
    if(turn===request&&screen==='list'&&modal.open&&root()){
     listView();notice('Shared note deleted.');
     root()?.querySelector('.shared-cards [data-shared-open], [data-shared-form=create] input')?.focus({preventScroll:true});
    }
    return;
   }
   if(turn!==request||!root()||!modal.open||uid!==owner)return;
   if(a.startsWith('guest:')){guestLinks.set(p.id,result);paintGuest(p.id);notice(a==='guest:revoke'?'Guest access turned off.':'Guest link ready to share.');root()?.querySelector('[data-s-note=guestPictureShare]:not([disabled])')?.focus();return;}
   if(a==='invite'){panel='share';detailView(current,result.code);root()?.querySelector('[data-shared-code]')?.focus();return;}
   if(a==='join'){invite='';try{sessionStorage.removeItem(inviteKey);}catch{}}
   if(['add','tick','edit','heading','attach','add_child','delete_entry','restore_entry'].includes(a)){
    recordHistory(p.id,reverseSharedChange(a,p,before,result),replay,listScope);
    notice(replay==='undo'?'Change undone.':replay==='redo'?'Change redone.':a==='delete_entry'?'Entry removed.':'Saved.',Boolean(replay));
    const changed=await readPage(p.id);
    if(turn!==request||!root()||!modal.open)return;
    const childOf=p.parent||changed.parents?.[p.entry];
    current=changed;
    const group=childOf&&root().querySelector('[data-shared-children="'+CSS.escape(childOf)+'"]');
    if(group){
     group.innerHTML=childRows(changed,childOf);
     if(a==='add_child'&&button?.form){button.form.reset();photoStatus(button.form);button.form.elements.body?.focus({preventScroll:true});}
    }else root().querySelectorAll('[data-shared-rows]').forEach(list=>list.innerHTML=rows(changed));
    paintChecklists(changed);bindPhotos();
    if(['add','heading','attach'].includes(a)){const form=root().querySelector('[data-shared-form='+a+']');form?.reset();if(a==='attach'&&form)photoStatus(form);(form?.elements.body||form?.elements.title)?.focus({preventScroll:true});}
    if(a==='tick')root().querySelector(`[data-s-note=tick][data-entry-id="${CSS.escape(p.entry)}"]`)?.focus({preventScroll:true});
    return;
   }
   if(a==='cover:set'||a==='cover:remove'){
    await loadCover(p.id,turn);
    if(turn===request){if(a==='cover:remove'&&guestLinks.get(p.id)?.token)paintGuest(p.id);const f=root()?.querySelector('[data-shared-form="cover:set"]');if(f)clearCoverSelection(f);notice(a==='cover:set'?'Cover photo saved.':'Cover photo removed.');}
    return;
   }
   await open(result.id??p.id??'');if(a==='pin'||a==='create'||a==='cover:create'||a==='join')refreshPins(true);
  }catch(e){if(turn===request&&root()&&modal.open){notice(e.message);if(a==='cover:set'){const status=button?.form?.querySelector('[data-shared-file-status]');if(status)status.textContent=e.message;}}}
  finally{busy=false;if(button?.isConnected){button.disabled=false;if(a==='tick_batch'&&current)paintChecklists(current);}refreshHistory();}
 }
 function click(e){
  const unpin=e.target.closest('[data-shared-unpin]');
  if(unpin){
   e.preventDefault();e.stopImmediatePropagation();
   const id=unpin.dataset.sharedUnpin,signedIn=scope(),note=cache.find(n=>n.id===id);
   if(!signedIn||!note||unpin.disabled)return;
   if(note.mode==='daily'&&!confirm('Remove this daily calendar pin? The shared note itself will stay saved.'))return;
   unpin.disabled=true;
   void api('pin',{id,mode:'none',day:null}).then(()=>{
    if(scope()!==signedIn)return;
    cacheEpoch++;last=0;cache=cache.filter(n=>n.id!==id);paintPins();
    void Promise.resolve(loading).then(()=>refreshPins(true));
   }).catch(()=>{if(unpin.isConnected){unpin.disabled=false;unpin.title='Could not remove the pin. Check your connection.';}});
   return;
  }
  const shoppingLaunch=e.target.closest('[data-shared-shopping-directory]');
  if(shoppingLaunch){e.preventDefault();e.stopImmediatePropagation();shoppingOnly=true;void open('');return;}
  const launch=e.target.closest('[data-shared-open]');
  if(launch){e.preventDefault();e.stopImmediatePropagation();mode='text';panel='';shoppingOnly=false;void open(launch.dataset.sharedOpen);return;}
  const b=e.target.closest('[data-s-note]');
  if(!b||!root()?.contains(b))return;
  e.preventDefault();e.stopImmediatePropagation();
  const a=b.dataset.sNote;
  if(a==="done"){modal.close();return;}
  if(a==="joinScreen"){joinView();return;}
  if(a==='signIn'){modal.close();document.querySelector('#account-open')?.click();return;}
  if(a==='deleteNote'){
   const n=cache.find(x=>x.id===b.dataset.noteId&&x.owner);
   if(n&&!busy&&confirm('Delete “'+n.title+'”? This permanently removes the note, its photos, and everyone’s access.'))void mutate(a,{id:n.id},b);
   return;
  }
  if(a==='discardCover'){if(!busy)clearCoverSelection(b.form);return;}
  if(!current)return;
  const id=current.id;
  if(a==='shoppingVoice'){sharedVoice(b);return;}
  if(a==='removePantry'){
    const matches=new Set(sharedPantryRows(current).map(x=>x.id)),changes=checklistRemoval(current,'').filter(([,p])=>matches.has(p.entry));
    if(changes.length&&confirm('Remove '+changes.length+' items already in your Pantry from this shared list? Everyone with access will see the change.'))void mutate('remove_check_batch',{id,parent:'',changes},b);
    return;
  }

  if(a==='nestedMode'){
   const section=b.closest('.shared-nested-tools'), kind=b.dataset.kind;
   if(!section||b.getAttribute('aria-pressed')==='true')return;
   section.querySelector('[data-nested-composer]').innerHTML=childComposer(b.dataset.parent,kind);
   section.querySelectorAll('[data-s-note=nestedMode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
   section.querySelector('[name=body]')?.focus();return;
  }
  if(a==='kind'){
   if(mode===b.dataset.kind)return;
   const old=root().querySelector('.shared-composer');
   const draft=old.elements.body?.value;
   mode=b.dataset.kind;
   old.outerHTML=composer();
   const input=root().querySelector('.shared-composer [name=body],.shared-composer [name=title]');
   if(draft&&input?.name==='body')input.value=draft;input?.focus();
   root().querySelectorAll('[data-s-note=kind]').forEach(k=>k.setAttribute('aria-pressed',String(k.dataset.kind===mode)));return;
  }
  if(a==='coverPanel'){
   const cover=root().querySelector('[data-shared-cover-panel]');
   if(cover){cover.hidden=!cover.hidden;b.setAttribute('aria-expanded',String(!cover.hidden));}
   return;
  }
  if(a==='optionsPanel'||a==='sharePanel'){
   panel=a==='optionsPanel'?'options':'share';
   const section=root().querySelector(`[data-shared-panel="${panel}"]`);
   section.open=true;section.scrollIntoView({block:'nearest'});section.querySelector('summary').focus({preventScroll:true});return;
  }
  if(a==='listAdd'){
   const parent=b.dataset.parent;
   const drawer=parent?b.closest('.shared-text-card')?.querySelector('.shared-nested-tools'):root().querySelector('.shared-add-drawer');
   if(!drawer)return;
   drawer.open=true;
   drawer.querySelector('[data-kind=check]')?.click();
   drawer.querySelector('[name=body]')?.focus();
   return;
  }
  if(a==='clearList'||a==='clearAllLists'){
   const parent=a==='clearAllLists'?null:b.dataset.parent||'',changes=checklistRemoval(current,parent);
   if(!changes.length)return;
   const limit=changes.length>8?' Undo can restore up to the last 8 items removed.':'';
   if(!confirm(`${isShoppingPin(current)?'Clear the whole shopping list? Everyone with access will see the change. ':''}Remove ${changes.length} checklist ${changes.length===1?'item':'items'}? Notes, headings and photos stay.${limit}`))return;
   if(isShoppingPin(current))stopSharedMic();
   void mutate('remove_check_batch',{id,parent,changes},b);
   return;
  }
  if(a==='resetTicks'){
   const parent=b.dataset.parent||'',changes=checklistReset(current,parent);
   if(changes.length)void mutate('tick_batch',{id,parent,changes},b);
   return;
  }
  if(a==='undo'||a==='redo'){
   const record=historyByNote.get(id);
   if(!record||record.direction!==a||record.listScope!==historyScope(b)||record.expires<=Date.now()){refreshHistory();return;}
   const [key,params]=record.action;void mutate(key,{...params,id},b,a);return;
  }
  if(a==='delete_entry'){
   const x=current.entries.find(x=>x.id===b.dataset.entryId);if(!x)return;
   const withChildren=Object.values(current.parents||{}).includes(x.id);
   if(withChildren&&!confirm('Remove this entry and its photos and checklist items?'))return;
   void mutate(a,{id,entry:x.id,version:x.version,parent:current.parents?.[x.id],withChildren},b);return;
  }
  if(a==='edit'){
   const x=current.entries.find(x=>x.id===b.dataset.entryId);
   if(!x)return;
   const editor=b.closest('[data-entry-main]');
   editor.innerHTML=`<form data-shared-form="edit" data-entry-id="${esc(x.id)}" data-version="${esc(x.version)}" class="shared-form"><label>Edit entry<textarea name="body" maxlength="2000" rows="2" required>${esc(x.body)}</textarea></label><button type="submit">Save edit</button><button type="button" data-s-note="cancelEdit" class="shared-quiet">Cancel</button></form>`;
   editor.querySelector('textarea')?.focus();return;
  }
  if(a==='cancelEdit'){void open(id);return;}
  if(a==='guestPictureShare'){
   const url=root().querySelector('[data-guest-url]')?.value,file=invitationFiles.get(b);
   if(!url||!file)return;
   void navigator.share({files:[file],text:url}).catch(err=>{
    if(err.name!=='AbortError'){const fallback=root()?.querySelector('[data-native-share-fallback]');if(fallback)fallback.hidden=false;notice('Your share sheet could not attach the photo. Save the photo or copy the invitation for email instead.');}
   });
   return;
  }
  if(a==='guestEmailCard'){
   const url=root().querySelector('[data-guest-url]')?.value;
   const picture=root().querySelector('[data-invitation-picture]')?.src;
   if(!url||!picture)return;
   const title=current.title;
   const html=(async()=>{
    const result=await fetch(picture,{referrerPolicy:'no-referrer'});
    if(!result.ok||!result.headers.get('content-type')?.startsWith('image/png'))throw new Error('Card could not load');
    const bytes=new Uint8Array(await result.arrayBuffer());
    const png=btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''));
    return new Blob([`<p><img src="data:image/png;base64,${png}" width="520" alt="${esc(title)}" style="width:100%;max-width:520px;height:auto"></p><p><a href="${esc(url)}">Open ${esc(title)}</a></p>`],{type:'text/html'});
   })();
   try{navigator.clipboard.write([new ClipboardItem({'text/html':html,'text/plain':new Blob([title+'\n\n'+url],{type:'text/plain'})})]).then(()=>notice('Invitation copied. Paste it into your email draft.')).catch(()=>notice('Could not copy the card. Download the picture and attach it to your draft.'));}
   catch{void html.catch(()=>{});notice('Download the picture and attach it to your draft.');}
   return;
  }
  if(a==='guestCopy'||a==='guestShare'){
   const input=root().querySelector('[data-guest-url]');
   if(!input)return;
   if(a==='guestShare'&&typeof navigator.share==='function'){
    void navigator.share({title:current.title,url:input.value}).catch(err=>{if(err.name!=='AbortError')notice('Use Copy link to share it.');});
   }else if(navigator.clipboard)navigator.clipboard.writeText(input.value).then(()=>notice('Link copied. Paste it into WhatsApp, email or a text.')).catch(()=>input.select());
   else input.select();
   return;
  }
  if(a==='cover:remove'&&!confirm('Remove the cover photo from this note?'))return;
  if(a==='guest:revoke'&&!confirm('Turn off this guest link? Anyone using it will lose access.'))return;
  if(a==='shareNative'){
   const input=root().querySelector('[data-shared-code]');
   if(input&&typeof navigator.share==='function')void navigator.share({title:current.title,url:input.value}).catch(err=>{if(err.name!=='AbortError')notice('Use Copy invite link to share it.');});return;
  }
  if(a==='copy'){const input=root().querySelector('[data-shared-code]');if(navigator.clipboard)navigator.clipboard.writeText(input.value).then(()=>notice('Link copied. Paste it into your message.')).catch(()=>input.select());else input.select();return;}
  if(a==='cancelInvite'&&!confirm('Cancel all unused account invitations?'))return;
  if(a==='removeMember'&&!confirm('Remove this contributor’s access to the note?'))return;
  const p={id};
  if(a==='tick'){p.entry=b.dataset.entryId;p.version=Number(b.dataset.version);p.done=b.dataset.done==='true';}
  if(a==='removeMember')p.member=b.dataset.member;
  void mutate(a,p,b);
 }
 async function submit(e){
  const form=e.target;let a=form.dataset.sharedForm;if(!a||!root()?.contains(form))return;
  e.preventDefault();e.stopImmediatePropagation();
  const p=Object.fromEntries(new FormData(form));
  if(a==='join'){p.code=inviteCode(p.code);if(!p.code){notice('Paste the full invite link or its code.');return;}}
  if(current)p.id=current.id;
  if(a==='guest:create'&&guestLinks.get(p.id)?.access&&!confirm('Replace the guest link? The old link will stop working.'))return;
  if(a==='edit'){p.entry=form.dataset.entryId;p.version=Number(form.dataset.version);}
  if(a==='add_child')p.parent=form.dataset.parent;
  if(a==='pin'){if(p.mode==='date'&&!p.day){notice('Choose the date to pin this note.');return;}p.day=p.mode==='date'?p.day:null;}
  const coverForm=a==='create'||a==='cover:set';
  if(coverForm){
   const cover=pendingCovers.get(form);
   if(cover?.loading||busy)return;
   delete p.camera;delete p.gallery;
   if(a==='cover:set'&&!cover?.jpeg){notice('Choose a cover photo first.');return;}
   if(cover?.jpeg){p.jpeg=cover.jpeg;if(a==='create')a='cover:create';}
  }else if(a==='attach'||a==='add_child'&&p.kind==='photo'){
   if(busy)return;
   const t=request,button=e.submitter;busy=true;if(button)button.disabled=true;
   try{p.jpeg=photoJpeg(form)||(photoWebUrl(form)?await compactSharedWebPhoto(photoWebUrl(form)):await compactSharedPhoto(photoFile(form)));delete p.camera;delete p.gallery;}
   catch(err){if(t===request){notice(err.message);const status=form.querySelector('[data-shared-file-status]');if(status)status.textContent=err.message;}return;}
   finally{busy=false;if(button?.isConnected){button.disabled=false;if(a==='tick_batch'&&current)paintChecklists(current);}}
   if(t!==request||!form.isConnected||!modal.open)return;
  }
  void mutate(a,p,e.submitter);
 }
 document.addEventListener('toggle',e=>{if(current?.owner&&e.target.open&&e.target.matches('[data-shared-panel=share]')&&root()?.contains(e.target))void loadGuest(current.id);},true);
 function clearCoverSelection(form){
  pendingCovers.delete(form);
  form.elements.camera.value=form.elements.gallery.value='';
  form.querySelector('[data-shared-file-status]').textContent='';
  const img=form.querySelector('[data-cover-draft]');img.hidden=true;img.removeAttribute('src');
  form.querySelector('[data-s-note=discardCover]').hidden=true;
  const submit=form.querySelector('button[type=submit]');
  if(submit){submit.disabled=false;if(submit.matches('[data-cover-retry]'))submit.hidden=true;}
 }
 async function pickCover(form,source,isWeb=false,prepared=false){
  if(!form?.querySelector('[data-cover-draft]')||busy){if(prepared)throw new Error('Please wait until the note finishes saving.');return;}
  clearCoverSelection(form);
  const pending={loading:true},turn=request;
  pendingCovers.set(form,pending);
  const status=form.querySelector('[data-shared-file-status]'),submit=form.querySelector('button[type=submit]');
  status.textContent='Preparing cover photo…';if(submit)submit.disabled=true;
  const stillHere=()=>turn===request&&form.isConnected&&modal.open&&pendingCovers.get(form)===pending;
  try{
   const jpeg=prepared?source:isWeb?await compactSharedWebPhoto(source):await compactSharedPhoto(source);
   if(!stillHere())return;
   pending.jpeg=jpeg;pending.loading=false;
   if(submit)submit.disabled=false;
   if(form.dataset.sharedForm==='cover:set'){
    status.textContent='Saving cover photo…';submit.hidden=false;
    form.requestSubmit(submit);
   }else{
    const img=form.querySelector('[data-cover-draft]');img.src=coverSrc(jpeg);img.hidden=false;
    status.textContent='Cover ready. It will be added when you create the note.';
   }
   if(pendingCovers.get(form)===pending)form.querySelector('[data-s-note=discardCover]').hidden=false;
   return true;
  }catch(err){
   if(!stillHere())return;
   clearCoverSelection(form);status.textContent=err.message;
  }
 }
 document.addEventListener('change',e=>{
  if(root()?.contains(e.target)){
   selectSharedPhoto(e.target);
   const f=e.target.form;
   if(f?.querySelector('[data-cover-draft]')&&['camera','gallery'].includes(e.target.name)&&e.target.files?.[0])void pickCover(f,e.target.files[0]);
   if(e.target.matches('[data-shared-form=pin] [name=mode]'))f.querySelector('[data-pin-date]').hidden=e.target.value!=='date';
  }
 });
 modal.addEventListener?.('close',stopSharedMic);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSharedMic();});
 document.addEventListener('change',e=>{
  if(!root()?.contains(e.target)||!current||!isShoppingPin(current))return;
  const prefs=sharedPrefs(current);
  if(e.target.matches('[data-shared-hide-done]')){prefs.hideDone=e.target.checked;if(saveShoppingPreference(current.id,prefs)!==false)root().querySelector('[data-shared-rows]').innerHTML=rows(current);}
  if(e.target.matches('[data-shared-shopping-category]')){const id=e.target.dataset.sharedShoppingCategory;if(!checklistItems(current,'').some(x=>x.id===id))return;prefs.aisles={...prefs.aisles,[id]:e.target.value};if(saveShoppingPreference(current.id,prefs)!==false)root().querySelector('[data-shared-rows]').innerHTML=rows(current);}
 });
 document.addEventListener('submit',async e=>{
  const form=e.target;if(!root()?.contains(form)||!current||!isShoppingPin(current))return;
  if(!form.matches('[data-shared-shopping-favourites],[data-shared-add-favourite]'))return;
  e.preventDefault();e.stopImmediatePropagation();const f=getFavourites().find(x=>x.id===form.elements.favourite?.value);if(!f)return;
  if(form.matches('[data-shared-shopping-favourites]')){
   root().querySelector('[data-shared-favourite-selection]').innerHTML='<form data-shared-add-favourite><input type="hidden" name="favourite" value="'+esc(f.id)+'">'+f.items.map((x,i)=>'<label><input type="checkbox" name="item-'+i+'" checked> '+esc(x.title)+'</label>').join('')+'<button type="submit">Add selected to shared list</button></form>';return;
  }
  const bodies=f.items.filter((x,i)=>form.elements['item-'+i]?.checked).map(x=>x.title+(x.shoppingQuantity?' · '+x.shoppingQuantity:''));
  if(!bodies.length||busy||!confirm('Add '+bodies.length+' selected items to the shared shopping list?'))return;
  const id=current.id,uid=scope(),turn=request,active=()=>uid===Accounts.user?.id&&turn===request&&modal.open&&current?.id===id;
  busy=true;try{if(await fillSharedChecklist(id,bodies,readPage,p=>api('add',p),active)&&active()){current=await readPage(id);if(active())detailView(current);}}catch(e){if(active())notice(e.message);}finally{busy=false;}
 },true);
 document.addEventListener('click',click,true);
 document.addEventListener('click',e=>{
  if(!root()?.contains(e.target))return;
  sharedPhotoSearch(e,(form,url)=>void pickCover(form,url,true));
  const turn=request,uid=owner;
  sharedPhotoAI(e,{canUse:form=>scope()===uid&&turn===request&&root()?.contains(form)&&modal.open,
   async onCoverSelected(form,file,active){
    const jpeg=await compactSharedPhoto(file);
    if(!active())throw new Error('Return to the note and reopen its cover photo tools.');
    return pickCover(form,jpeg,false,true);
   }});
 });
 document.addEventListener('submit',submit,true);
 // Refresh only in the open app; there is no background job or message.
 setInterval(()=>{if(document.hidden)return;if(document.querySelector('[data-shared-day]'))void refreshPins();document.querySelectorAll('[data-shopping-pin-details][open]').forEach(el=>void loadShoppingPin(el.dataset.shoppingPinDetails));void poll();},12000);
 function maybeInvite(){const identity=scope()||'guest';if(invite&&identity!==seenInviteFor){seenInviteFor=identity;queueMicrotask(()=>joinView(invite));}}
 return {openChecklist,openShoppingDirectory(){shoppingOnly=true;void open('');},openShoppingShare(id){panel='share';mode='check';void open(id);},openInvite:maybeInvite,afterRender(){scope();maybeInvite();paintPins();if(document.querySelector('[data-shared-day]'))void refreshPins();}};
}

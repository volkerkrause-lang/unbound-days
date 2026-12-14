import * as Accounts from './accounts.js';
export const pinsForDate=(notes, day)=>notes.filter(n=>n.mode==='daily'||n.mode==='date'&&n.day===day);
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const icon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h11l3 3v15H5zM15 3v4h4M8 11h8m-8 4h8"/><path d="m10 19 2 1m-2-1 5-3"/></svg>';
export const sharedNotesLauncher=()=>`<button type="button" class="shared-notes-launch" data-shared-open=""> <span class="shared-notes-icon">${icon}</span><span><strong>Shared Notes</strong><small>Wish lists and plans everyone can update.</small></span><span aria-hidden="true">›</span></button>`;
export const sharedNotesDay=(day)=>`<div data-shared-day="${esc(day)}" hidden></div>`;
export function createSharedNotes({openModal,modal}) {
 let owner=null,cache=[],current=null,screen=null,request=0,last=0,busy=false,loading=null;
 const root=()=>modal.querySelector('[data-shared-root]');
 const api=async (a,p={})=>{
  const uid=Accounts.user?.id;
  if(!uid||!Accounts.client)throw Error('Sign in to your Unbound account to use Shared Notes.');
  const res=await Accounts.client.rpc('unbound_shared_note',{a,p});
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
  if(id!==owner){if(root()&&modal.open)modal.close();owner=id;cache=[];current=null;screen=null;last=0;loading=null;request++;}
  return id;
 }
 function paintPins(){
  document.querySelectorAll('[data-shared-day]').forEach(el=>{
   const pins=pinsForDate(cache,el.dataset.sharedDay);
   el.hidden=!pins.length;
   el.innerHTML=pins.length?`<section class="shared-calendar"><strong>${icon} Shared Notes</strong>${pins.map(n=>`<button type="button" data-shared-open="${esc(n.id)}">${esc(n.title)} <span aria-hidden="true">›</span></button>`).join('')}</section>`:'';
  });
 }
 async function refreshPins(force=false){
  if(!scope()){paintPins();return;}
  if(loading){paintPins();return loading;}
  if(!force&&Date.now()-last<30000){paintPins();return;}
  const uid=owner;
  const p=api('list').then(next=>{if(scope()===uid){cache=next;last=Date.now();paintPins();}}).catch(()=>{if(scope()===uid){cache=[];last=Date.now();paintPins();}}).finally(()=>{if(loading===p)loading=null;});
  loading=p;return p;
 }
 const row=e=>`<li class="shared-entry ${e.done?'is-done':''}">${e.kind==='check'?`<button type="button" class="shared-tick" data-s-note="tick" data-entry-id="${esc(e.id)}" data-version="${esc(e.version)}" data-done="${String(!e.done)}" aria-pressed="${String(e.done)}" aria-label="Tick ${esc(e.body)}">${e.done?'✓':''}</button>`:'<span class="shared-entry-dot" aria-hidden="true">✦</span>'}<p>${esc(e.body)}</p><button type="button" data-s-note="edit" data-entry-id="${esc(e.id)}" class="shared-quiet">Edit</button></li>`;
 const rows=n=>n.entries.map(row).join('')||'<li class="shared-empty">Start with an idea or something to tick off.</li>';
 function notice(message=''){const n=root()?.querySelector('[data-shared-status]');if(n)n.textContent=message;}
 function wrapper(body){return `<div class="shared-workspace" data-shared-root><div class="shared-eyebrow">${icon} Unbound together</div><p data-shared-status role="status"></p>${body}</div>`;}
 function listView(){
  openModal('Shared Notes',wrapper(`<p class="shared-intro">Plan a weekend, share a wish list, or keep ideas on the same page.</p>
    <form data-shared-form="create" class="shared-form"><label>New note<input name="title" maxlength="120" placeholder="e.g. Weekend away" autocomplete="off" required></label><button type="submit">Create note</button></form>
    <details class="shared-options"><summary>Join a shared note</summary><form data-shared-form="join" class="shared-form"><label>Invitation code<input name="code" autocomplete="off" required></label><label>Your name for this note<input name="label" maxlength="60" required></label><button type="submit">Join note</button></form></details>
    <ul class="shared-cards">${cache.map(n=>`<li><button type="button" data-shared-open="${esc(n.id)}"><strong>${esc(n.title)}</strong><small>${n.owner?'Your note':'Shared with you'}${n.mode?' · Calendar pinned':''}</small></button></li>`).join('')||'<li class="shared-empty">No shared notes yet.</li>'}</ul>`));
 }
 function detailView(n,code=''){
  openModal(esc(n.title),wrapper(`<div class="shared-bar"><button type="button" class="shared-quiet" data-shared-open="">‹ All shared notes</button><span>Updates while this note is open</span></div>
   <ul class="shared-entries" data-shared-rows>${rows(n)}</ul><form data-shared-form="add" class="shared-form"><label>Add to this note<textarea name="body" maxlength="2000" rows="2" required></textarea></label><label>Entry type<select name="kind"><option value="check">Checklist item</option><option value="text">Note</option></select></label><button type="submit">Add</button></form>
   <details class="shared-options"><summary>Pin to my calendar</summary><p>Only you see this pin. It opens the same shared note.</p><form data-shared-form="pin" class="shared-form"><label>Show on<select name="mode"><option value="none" ${!n.mode?'selected':''}>No days</option><option value="daily" ${n.mode==='daily'?'selected':''}>Every day</option><option value="date" ${n.mode==='date'?'selected':''}>One date</option></select></label><label>Date (for one date)<input type="date" name="day" value="${esc(n.day||'')}"></label><button type="submit">Save pin</button></form></details>
   ${n.owner?`<details class="shared-options" ${code?'open':''}><summary>Invite and manage contributors</summary><p>Send the one-use code yourself. The recipient needs an Unbound account; the code expires in seven days.</p><div class="shared-bar"><button type="button" data-s-note="invite">Create invitation</button><button type="button" class="shared-quiet" data-s-note="cancelInvite">Cancel unused code</button></div>
   ${code?`<label>Invitation code<input readonly value="${esc(code)}" data-shared-code></label><button type="button" class="shared-quiet" data-s-note="copy">Copy code</button>`:''}
   <ul class="shared-people">${n.members.map(m=>`<li>${esc(m.label)} <button type="button" class="shared-quiet" data-s-note="removeMember" data-member="${esc(m.id)}">Remove access</button></li>`).join('')||'<li>No contributors yet.</li>'}</ul></details>`:''}`));
 }
 async function open(id){
  scope();const turn=++request;
  screen=id||'list';current=null;
  openModal('Shared Notes',wrapper('<p class="shared-intro">Opening shared notes…</p>'));
  try {
   const data=await api(id?'read':'list',id?{id}:{});
   if(turn!==request||!root()||!modal.open)return;
   if(id){current=data;detailView(data);}else{cache=data;last=Date.now();listView();paintPins();}
  }catch(e){if(turn===request&&root()&&modal.open)notice(e.message);}
 }
 async function poll(){
  if(!modal.open||!root()||!current||busy||document.hidden)return;
  if(!scope())return;
  const id=current.id,turn=request;
  try{
   const changed=await api('read',{id});
   if(turn!==request||busy||!root()||!modal.open)return;
   const list=root().querySelector('[data-shared-rows]');
   if(list&&!list.contains(document.activeElement)&&!list.querySelector('form')&&JSON.stringify(current.entries)!==JSON.stringify(changed.entries)){current.entries=changed.entries;list.innerHTML=rows(changed);}
  }catch(e){
   if(turn===request&&modal.open&&root()){
    if(e.message==='Shared note not available'){current=null;request++;openModal('Shared Notes',wrapper('<button type="button" class="shared-quiet" data-shared-open="">‹ All shared notes</button>'));refreshPins(true);}
    notice(e.message);
   }
  }
 }
 async function mutate(a,p,button){
  if(busy)return;
  const turn=request,uid=owner;
  busy=true;if(button)button.disabled=true;
  try{
   const result=await api(a,p);
   if(turn!==request||!root()||!modal.open||uid!==owner)return;
   if(a==='invite'){detailView(current,result.code);return;}
   await open(result.id??p.id??'');if(a==='pin'||a==='create'||a==='join')refreshPins(true);
  }catch(e){if(turn===request&&root()&&modal.open)notice(e.message);}
  finally{busy=false;if(button?.isConnected)button.disabled=false;}
 }
 function click(e){
  const launch=e.target.closest('[data-shared-open]');
  if(launch){e.preventDefault();e.stopImmediatePropagation();void open(launch.dataset.sharedOpen);return;}
  const b=e.target.closest('[data-s-note]');
  if(!b||!root()?.contains(b)||!current)return;
  e.preventDefault();e.stopImmediatePropagation();
  const a=b.dataset.sNote,id=current.id;
  if(a==='edit'){
   const x=current.entries.find(x=>x.id===b.dataset.entryId);
   if(!x)return;
   b.closest('li').innerHTML=`<form data-shared-form="edit" data-entry-id="${esc(x.id)}" data-version="${esc(x.version)}" class="shared-form"><label>Edit entry<textarea name="body" maxlength="2000" rows="2" required>${esc(x.body)}</textarea></label><button type="submit">Save edit</button><button type="button" data-s-note="cancelEdit" class="shared-quiet">Cancel</button></form>`;
   root().querySelector('form[data-shared-form=edit] textarea')?.focus();return;
  }
  if(a==='cancelEdit'){void open(id);return;}
  if(a==='copy'){const input=root().querySelector('[data-shared-code]');navigator.clipboard?.writeText(input.value).then(()=>notice('Code copied. Nothing was sent.')).catch(()=>{input.select();notice('Select and copy this code.');});return;}
  if(a==='removeMember'&&!confirm('Remove this contributor’s access to the note?'))return;
  const p={id};
  if(a==='tick'){p.entry=b.dataset.entryId;p.version=Number(b.dataset.version);p.done=b.dataset.done==='true';}
  if(a==='removeMember')p.member=b.dataset.member;
  void mutate(a,p,b);
 }
 function submit(e){
  const form=e.target,a=form.dataset.sharedForm;if(!a||!root()?.contains(form))return;
  e.preventDefault();e.stopImmediatePropagation();
  const p=Object.fromEntries(new FormData(form));
  if(a==='join')p.code=p.code.trim().toLowerCase();
  if(current)p.id=current.id;
  if(a==='edit'){p.entry=form.dataset.entryId;p.version=Number(form.dataset.version);}
  if(a==='pin'){if(p.mode==='date'&&!p.day){notice('Choose the date to pin this note.');return;}p.day=p.mode==='date'?p.day:null;}
  void mutate(a,p,e.submitter);
 }
 document.addEventListener('click',click,true);
 document.addEventListener('submit',submit,true);
 // Refresh only in the open app; there is no background job or message.
 setInterval(()=>{if(document.hidden)return;if(document.querySelector('[data-shared-day]'))void refreshPins();void poll();},12000);
 return {afterRender(){scope();paintPins();if(document.querySelector('[data-shared-day]'))void refreshPins();}};
}

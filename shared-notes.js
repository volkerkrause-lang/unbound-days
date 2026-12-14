export const pinsForDate=(notes, day)=>notes.filter(n=>n.mode==='daily'||n.mode==='date'&&n.day===day);
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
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
export const sharedNotesLauncher=()=>`<button type="button" class="shared-notes-launch" data-shared-open=""> <span class="shared-notes-icon">${gift}</span><span><strong>Shared Wish Lists</strong><small>Gifts, ideas and checklists you can share.</small></span><span aria-hidden="true">›</span></button>`;
export const sharedNotesDay=(day)=>`<div data-shared-day="${esc(day)}" hidden></div>`;
export function createSharedNotes({openModal,modal,accounts:Accounts}) {
 let mode="check",panel="",seenInviteFor=null;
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
   el.innerHTML=pins.length?`<section class="shared-calendar"><strong>${gift} Shared Wish Lists</strong>${pins.map(n=>`<button type="button" data-shared-open="${esc(n.id)}">${esc(n.title)} <span aria-hidden="true">›</span></button>`).join('')}</section>`:'';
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
 const row=e=>`<li class="shared-entry ${e.done?'is-done':''}">${e.kind==='check'?`<button type="button" class="shared-tick" data-s-note="tick" data-entry-id="${esc(e.id)}" data-version="${esc(e.version)}" data-done="${String(!e.done)}" aria-pressed="${String(e.done)}" aria-label="Tick ${esc(e.body)}">${e.done?'✓':''}</button>`:'<span class="shared-entry-dot" aria-hidden="true">✦</span>'}<p>${esc(e.body)}</p><button type="button" data-s-note="edit" data-entry-id="${esc(e.id)}" class="shared-edit" aria-label="Edit entry" title="Edit">✎</button></li>`;
 const rows=(n,kind)=>n.entries.filter(e=>e.kind===kind).map(row).join('')||(kind==='check'?'<li class="shared-empty">Add the first wish to get started.</li>':'<li class="shared-empty">Add a note for details everyone should see.</li>');
 const count=n=>{const items=n.entries.filter(e=>e.kind==='check');return items.length?items.filter(x=>x.done).length+' of '+items.length+' ticked':'No wishes yet';};
 function notice(message=''){const n=root()?.querySelector('[data-shared-status]');if(n)n.textContent=message;}
 function wrapper(body){return `<div class="shared-workspace" data-shared-root><p data-shared-status role="status"></p>${body}</div>`;}
 function listView(){
  openModal('Shared Wish Lists',wrapper(`<div class="shared-hero"><span class="shared-hero-icon">${gift}</span><div><strong>Better together</strong><p>Keep ideas, gifts and plans on one page.</p></div></div>
    <form data-shared-form="create" class="shared-form shared-new"><label>Start a wish list<input name="title" maxlength="120" placeholder="e.g. Christmas wishes" autocomplete="off" required></label><button type="submit">Create list</button></form>
    <div class="shared-list-head"><h3>Your wish lists</h3><button type="button" class="shared-quiet" data-s-note="joinScreen">Join a list</button></div>
    <ul class="shared-cards">${cache.map(n=>`<li><button type="button" data-shared-open="${esc(n.id)}"><span class="shared-card-icon">${gift}</span><span><strong>${esc(n.title)}</strong><small>${n.owner?'Your list':'Shared with you'}${n.mode?' · Calendar pinned':''}</small></span><span aria-hidden="true">›</span></button></li>`).join('')||'<li class="shared-empty">Lists you create or join will appear here.</li>'}</ul>`));
 }
 function joinView(code=''){
  if(!scope()){
   openModal('Join a wish list',wrapper(`<p>Sign in to Unbound to join this wish list. Your invitation will stay here while you sign in.</p><button type="button" data-s-note="signIn">Sign in to Unbound</button>`));
   return;
  }
  openModal('Join a wish list',wrapper(`<button type="button" class="shared-quiet" data-shared-open="">‹ Your wish lists</button><form data-shared-form="join" class="shared-form shared-join">${code?`<input type="hidden" name="code" value="${esc(code)}">`:`<label>Invite link or code<input name="code" autocomplete="off" required></label>`}<label>Your name for this list<input name="label" maxlength="60" autocomplete="nickname" required></label><button type="submit">Join list</button></form>`));
 }
 function composer(){
  const text=mode==='text';
  return `<form data-shared-form="add" class="shared-form shared-composer"><input type="hidden" name="kind" value="${mode}"><label>${text?'Write a note':'Add a wish'}${text?`<textarea name="body" maxlength="2000" rows="3" placeholder="Anything the group should know…" required></textarea>`:`<input name="body" maxlength="2000" placeholder="Something you’d like…" autocomplete="off" enterkeyhint="done" required>`}</label><button type="submit">${text?'Save note':'+ Add wish'}</button></form>`;
 }
 function detailView(n,code=''){
  const link=new URL('./',location.href);if(code)link.hash='wish-invite='+code;
  openModal(esc(n.title),wrapper(`<div class="shared-top"><button type="button" class="shared-quiet" data-shared-open="">‹ Your wish lists</button><div><button type="button" class="shared-quiet" data-s-note="pinPanel">${n.mode?'Pinned':'Pin to calendar'}</button> ${n.owner?'<button type="button" data-s-note="sharePanel">Share list</button>':''}</div></div>
   <section class="shared-hero shared-list-hero"><span class="shared-hero-icon">${gift}</span><div><span class="shared-eyebrow">${n.owner?(n.members.length?'Shared wish list':'Your wish list'):'Shared with you'}</span><strong data-shared-count>${count(n)}</strong></div></section>
   <div class="shared-add-tabs" aria-label="Add to your list"><button type="button" data-s-note="kind" data-kind="check" aria-pressed="${mode==='check'}">☑ Checklist item</button><button type="button" data-s-note="kind" data-kind="text" aria-pressed="${mode==='text'}">✎ Note</button></div>
   ${composer()}
   <div class="shared-list-head"><h3>Wishes</h3><span>Updates while open</span></div><ul class="shared-entries" data-shared-rows="check">${rows(n,'check')}</ul>
   <div class="shared-list-head"><h3>Notes</h3></div><ul class="shared-entries shared-notes-body" data-shared-rows="text">${rows(n,'text')}</ul>
   <details class="shared-options" data-shared-panel="pin" ${panel==='pin'?'open':''}><summary>Calendar pin</summary><p>Your pin is private. It opens this same list.</p><form data-shared-form="pin" class="shared-form"><label>Show on<select name="mode"><option value="none" ${!n.mode?'selected':''}>No days</option><option value="daily" ${n.mode==='daily'?'selected':''}>Every day</option><option value="date" ${n.mode==='date'?'selected':''}>One date</option></select></label><label data-pin-date ${n.mode!=='date'?'hidden':''}>Choose date<input type="date" name="day" value="${esc(n.day||'')}"></label><button type="submit">Save pin</button></form></details>
   ${n.owner?`<details class="shared-options" data-shared-panel="share" ${panel==='share'||code?'open':''}><summary>Sharing and access</summary><p>Each invite link is for one person with an Unbound account, and expires in seven days. Making a new link cancels the previous unused one.</p>
   ${code?`<div class="shared-form"><label>Invite link<input readonly value="${esc(link.href)}" data-shared-code></label><button type="button" data-s-note="copy">Copy invite link</button></div>`:`<button type="button" data-s-note="invite">Create invite link</button>`} <button type="button" class="shared-quiet" data-s-note="cancelInvite">Cancel unused link</button>
   <ul class="shared-people">${n.members.map(m=>`<li>${esc(m.label)} <button type="button" class="shared-quiet" data-s-note="removeMember" data-member="${esc(m.id)}">Remove access</button></li>`).join('')||'<li>No contributors yet.</li>'}</ul></details>`:''}
   <div class="shared-return"><button type="button" class="shared-quiet" data-s-note="done">Done</button></div>`));
 }
 async function open(id){
  const signedIn=scope();const turn=++request;
  screen=id||'list';current=null;
  if(!signedIn){openModal('Shared Wish Lists',wrapper('<p>Sign in to keep a list and share it with others.</p><button type="button" data-s-note="signIn">Sign in to Unbound</button>'));return;}
  openModal('Shared Wish Lists',wrapper('<p class="shared-intro">Opening wish lists…</p>'));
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
   const lists=[...root().querySelectorAll('[data-shared-rows]')];
   if(lists.every(list=>!list.contains(document.activeElement)&&!list.querySelector('form'))&&JSON.stringify(current.entries)!==JSON.stringify(changed.entries)){
    current.entries=changed.entries;for(const list of lists)list.innerHTML=rows(changed,list.dataset.sharedRows);
    const progress=root().querySelector('[data-shared-count]');if(progress)progress.textContent=count(changed);
   }
  }catch(e){
   if(turn===request&&modal.open&&root()){
    if(e.message==='Shared note not available'){current=null;request++;openModal('Shared Wish Lists',wrapper('<button type="button" class="shared-quiet" data-shared-open="">‹ Your wish lists</button>'));refreshPins(true);}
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
   if(a==='invite'){panel='share';detailView(current,result.code);root()?.querySelector('[data-shared-code]')?.focus();return;}
   if(a==='join'){invite='';try{sessionStorage.removeItem(inviteKey);}catch{}}
   if(a==='add'||a==='tick'||a==='edit'){
    const changed=await api('read',{id:p.id});
    if(turn!==request||!root()||!modal.open)return;
    current=changed; root().querySelectorAll('[data-shared-rows]').forEach(list=>list.innerHTML=rows(changed,list.dataset.sharedRows));
    root().querySelector('[data-shared-count]').textContent=count(changed);
    if(a==='add'){const form=root().querySelector('[data-shared-form=add]');form.reset();form.elements.body.focus({preventScroll:true});}
    if(a==='tick')root().querySelector(`[data-s-note=tick][data-entry-id="${CSS.escape(p.entry)}"]`)?.focus({preventScroll:true});
    notice(a==='add'?'Added to your list.':'Saved.');return;
   }
   await open(result.id??p.id??'');if(a==='pin'||a==='create'||a==='join')refreshPins(true);
  }catch(e){if(turn===request&&root()&&modal.open)notice(e.message);}
  finally{busy=false;if(button?.isConnected)button.disabled=false;}
 }
 function click(e){
  const launch=e.target.closest('[data-shared-open]');
  if(launch){e.preventDefault();e.stopImmediatePropagation();mode='check';panel='';void open(launch.dataset.sharedOpen);return;}
  const b=e.target.closest('[data-s-note]');
  if(!b||!root()?.contains(b))return;
  e.preventDefault();e.stopImmediatePropagation();
  const a=b.dataset.sNote;
  if(a==="done"){modal.close();return;}
  if(a==="joinScreen"){joinView();return;}
  if(a==='signIn'){modal.close();document.querySelector('#account-open')?.click();return;}
  if(!current)return;
  const id=current.id;
  if(a==='kind'){
   if(mode===b.dataset.kind)return;
   const draft=root().querySelector('[data-shared-form=add] [name=body]').value;
   mode=b.dataset.kind;
   root().querySelector('[data-shared-form=add]').outerHTML=composer();
   const input=root().querySelector('[data-shared-form=add] [name=body]');input.value=draft;input.focus();
   root().querySelectorAll('[data-s-note=kind]').forEach(k=>k.setAttribute('aria-pressed',String(k.dataset.kind===mode)));return;
  }
  if(a==='pinPanel'||a==='sharePanel'){
   panel=a==='pinPanel'?'pin':'share';
   const section=root().querySelector(`[data-shared-panel="${panel}"]`);
   section.open=true;section.scrollIntoView({block:'nearest'});section.querySelector('summary').focus({preventScroll:true});return;
  }
  if(a==='edit'){
   const x=current.entries.find(x=>x.id===b.dataset.entryId);
   if(!x)return;
   b.closest('li').innerHTML=`<form data-shared-form="edit" data-entry-id="${esc(x.id)}" data-version="${esc(x.version)}" class="shared-form"><label>Edit entry<textarea name="body" maxlength="2000" rows="2" required>${esc(x.body)}</textarea></label><button type="submit">Save edit</button><button type="button" data-s-note="cancelEdit" class="shared-quiet">Cancel</button></form>`;
   root().querySelector('form[data-shared-form=edit] textarea')?.focus();return;
  }
  if(a==='cancelEdit'){void open(id);return;}
  if(a==='copy'){const input=root().querySelector('[data-shared-code]');if(navigator.clipboard)navigator.clipboard.writeText(input.value).then(()=>notice('Link copied. Paste it into your message.')).catch(()=>input.select());else input.select();return;}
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
  if(a==='join'){p.code=inviteCode(p.code);if(!p.code){notice('Paste the full invite link or its code.');return;}}
  if(current)p.id=current.id;
  if(a==='edit'){p.entry=form.dataset.entryId;p.version=Number(form.dataset.version);}
  if(a==='pin'){if(p.mode==='date'&&!p.day){notice('Choose the date to pin this note.');return;}p.day=p.mode==='date'?p.day:null;}
  void mutate(a,p,e.submitter);
 }
 document.addEventListener('change',e=>{if(e.target.matches('[data-shared-form=pin] [name=mode]'))e.target.form.querySelector('[data-pin-date]').hidden=e.target.value!=='date';});
 document.addEventListener('click',click,true);
 document.addEventListener('submit',submit,true);
 // Refresh only in the open app; there is no background job or message.
 setInterval(()=>{if(document.hidden)return;if(document.querySelector('[data-shared-day]'))void refreshPins();void poll();},12000);
 function maybeInvite(){const identity=scope()||'guest';if(invite&&identity!==seenInviteFor){seenInviteFor=identity;queueMicrotask(()=>joinView(invite));}}
 return {openInvite:maybeInvite,afterRender(){scope();maybeInvite();paintPins();if(document.querySelector('[data-shared-day]'))void refreshPins();}};
}

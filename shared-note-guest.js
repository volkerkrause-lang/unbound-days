import {groupShoppingItems,shoppingAisles} from './tasks.js?v=0.4.547';
import {isShoppingListTitle,shoppingVoiceCandidates} from './shopping-lists.js?v=0.4.547';
import {matchShoppingRecognition,configureShoppingRecognition} from './shopping-voice.js?v=0.4.547';
import {bindSharedPhotoPreviews,clearSharedPhotoCache} from './shared-note-gallery.js?v=0.4.547';
import {reverseSharedChange,checklistState,checklistReset,applyChecklistBatch,checklistBatchMessage,checklistRemoval,applyChecklistRemovalBatch,checklistRemovalMessage,historyRecord,historyButtons,paintHistory,historyScope,liveHistory,checklistHistoryScope} from './shared-note-undo.js?v=0.4.547';
import {sharedPhotoInputs,photoFile,photoWebUrl,photoJpeg,sharedPhotoAI,selectSharedPhoto,photoStatus,sharedPhotoSearch} from './shared-note-file-controls.js?v=0.4.547';
import {accountConfig} from './account-config.js?v=0.4.547';
import {compactSharedPhoto,compactSharedWebPhoto,coverDisplayMarkup} from './shared-page-photos.js?v=0.4.547';

const token=location.hash.slice(1);
const by=id=>document.getElementById(id);
const page=by('guest-page'), status=by('guest-status'), list=by('guest-entries'), form=by('guest-compose');
by('guest-photo-label').innerHTML=sharedPhotoInputs();
const el=(tag,value,css)=>{const e=document.createElement(tag);if(value!=null)e.textContent=value;if(css)e.className=css;return e;};
const button=(value,action,cls)=>{const e=el('button',value,cls);e.type='button';e.addEventListener('click',action);return e;};
let signature='', busy=false, loading=false, halted=false, coverRevision=null, lastCover=0;
// Keep the guest cover and its local display option identical to the owner's.
const originalCover=by('guest-cover');
originalCover.outerHTML=coverDisplayMarkup(originalCover.outerHTML);
const cover=by('guest-cover');
let current=null,history=null,historyTimer,guestHideDone=false,guestAisles={},guestMic=null;
const historyHost=by('guest-history');historyHost.innerHTML=historyButtons('data-guest-history');
function refreshHistory(){
 clearTimeout(historyTimer);
 historyHost.hidden=halted||current?.access!=='edit'||!liveHistory(history)||history.listScope!==null;
 paintHistory(page,history,busy);
 if(history?.expires>Date.now()&&Number.isFinite(history.expires))historyTimer=setTimeout(refreshHistory,history.expires-Date.now()+1);
}
page.addEventListener('click',e=>{
 const b=e.target.closest('[data-guest-history]'),direction=b?.dataset.guestHistory;
 if(!b||history?.direction!==direction||history.listScope!==historyScope(b)||history.expires<=Date.now()){refreshHistory();return;}
 void write(...history.action,b,null,direction);
});
const msg=(value,quiet=false)=>{status.toggleAttribute('data-history-status',quiet);status.textContent=value;refreshHistory();};
const denied=()=>{stopGuestMic();halted=true;clearSharedPhotoCache();page.hidden=true;cover.hidden=true;cover.removeAttribute('src');list.replaceChildren();form.reset();by('guest-title').textContent='';by('guest-subtitle').textContent='';msg('This link is no longer available. Ask the person who shared the note for a new link.');};
async function api(a,p={}){
 const isCover=a==='cover';
 const r=await fetch(new URL('/rest/v1/rpc/'+(isCover?'unbound_shared_cover':'unbound_shared_guest_items'),accountConfig.supabaseUrl), {
  method:'POST',headers:{'Content-Type':'application/json',apikey:accountConfig.supabasePublishableKey},
  body:JSON.stringify({a:isCover?'guest':a,p:{...p,token}}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000)
 });
 const data=await r.json();
 if(!r.ok){
  const error=new Error(['40001','P0001','42501'].includes(data.code)?data.message:'Could not sync this note. Check your connection and try again.');
  error.closed=a==='read'&&data.code==='42501';throw error;
 }
 return data;
}
function makeNestedTools(item){
 const details=el('details',null,'shared-nested-tools');
 details.append(el('summary','Add photo or tick list'));
 const editor=el('form',null,'shared-form shared-nested-form');
 editor.innerHTML='<label>Add to this note<select name="kind"><option value="check">Tick list item</option><option value="photo">Photo</option></select></label><label data-nested-check>Checklist item<input name="body" maxlength="2000" required></label><div data-nested-photo hidden>'+sharedPhotoInputs()+'</div><button type="submit">Add item</button>';
 function update(){
  const photo=editor.elements.kind.value==='photo';
  editor.elements.body.required=!photo;
  editor.querySelector('[data-nested-check]').hidden=photo;
  editor.querySelector('[data-nested-photo]').hidden=!photo;
  editor.querySelector('[type=submit]').textContent=photo?'Attach photo':'Add item';
 }
 editor.elements.kind.addEventListener('change',update);
 editor.addEventListener('submit',e=>{
  e.preventDefault();
  const kind=editor.elements.kind.value,body=editor.elements.body.value.trim(),file=photoFile(editor),webPhoto=photoWebUrl(editor),jpeg=photoJpeg(editor);
  if(kind==='check'&&!body)return;
  if(kind==='photo'&&!file&&!webPhoto&&!jpeg){msg('Take or choose a photo first.');return;}
  const p={parent:item.id,kind,body,title:editor.elements.title.value};
  if(kind==='photo')Object.assign(p,{file,webPhoto,jpeg});
  void write('add_child',p,e.submitter,()=>{editor.reset();editor.elements.kind.value=kind;photoStatus(editor);update();});
 });
 details.append(editor);return details;
}
function makeChecklistTools(n,parent='',title=''){
 const {checked,label}=checklistState(n,parent);
 const tools=el('div',null,'shared-checklist-tools');tools.dataset.checklistParent=parent;
 const chip=el('span',label,'shared-check-progress');
 chip.setAttribute('role','status');tools.append(chip);
 if(n.access==='edit'){
  const add=button('',e=>{
   const drawer=parent?e.currentTarget.closest('.shared-text-card')?.querySelector('.shared-nested-tools'):by('guest-add');
   if(!drawer)return;
   const editor=drawer.querySelector('form');
   drawer.open=true;editor.elements.kind.value='check';
   editor.elements.kind.dispatchEvent(new Event('change'));
   editor.elements.body.focus();
  },'shared-quiet shared-check-add');
  add.setAttribute('aria-label',title?'Add item to '+title:'Add item');
  add.title='Add item';tools.append(add);
  const reset=button('',e=>{
   const changes=checklistReset(current,parent);
   if(changes.length)void write('tick_batch',{changes,parent},e.currentTarget);
  },'shared-quiet shared-check-reset');
  reset.disabled=!checked.length;reset.title='Untick all items in this list';
  reset.setAttribute('aria-label',title?'Clear tick marks in '+title:'Clear tick marks');tools.append(reset);
 }
 if(n.access==='edit'){
  const clear=(scope,caption)=>button(caption,e=>{
   if(current?.access!=='edit')return;
   const changes=checklistRemoval(current,scope);
   if(!changes.length)return;
   const count=changes.length;
   if(!confirm((isShoppingListTitle(current.title)?'Clear the whole shopping list? Everyone with access will see the change. ':'')+'Remove '+count+' checklist '+(count===1?'item':'items')+'? Notes and photos stay.'+(count>8?' Undo can restore up to the last 8 items removed.':'')))return;
   if(isShoppingListTitle(current.title))stopGuestMic();
   void write('remove_check_batch',{parent:scope,changes},e.currentTarget);
  },scope===null?'shared-quiet shared-check-clear-all':'shared-quiet shared-check-clear');
  const clearList=clear(parent,'Clear list');clearList.setAttribute('aria-label',title?'Clear list in '+title:'Clear list');clearList.title='Delete all items in this list';clearList.disabled=!label;tools.append(clearList);
  const group=el('div');group.innerHTML=historyButtons('data-guest-history');
  if(title)for(const control of group.querySelectorAll('[data-history-direction]'))control.setAttribute('aria-label',control.getAttribute('aria-label')+' in '+title);
  tools.append(group.firstElementChild);
  if(!parent&&checklistRemoval(n,null).length>checklistRemoval(n,'').length)tools.append(clear(null,'Clear all lists'));
 }
 return tools;
}
function stopGuestMic(){const m=guestMic;guestMic=null;if(m)try{m.abort();}catch{}const b=page.querySelector('[data-guest-shopping-voice]');if(b)b.textContent='Voice tick-off';}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopGuestMic();});
function guestVoice(control){
 if(guestMic){stopGuestMic();return;}
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!R){msg('Voice tick-off is unavailable. Use the checkboxes.');return;}
 const m=new R();guestMic=m;configureShoppingRecognition(m,shoppingVoiceCandidates(current.entries.filter(x=>x.kind==='check'&&!current.parents?.[x.id]&&!x.done)),navigator.language||'en-GB');const seen=new Set();control.textContent='Stop listening';
 m.onresult=e=>{if(guestMic!==m||halted||current?.access!=='edit'){stopGuestMic();return;}if(busy||loading)return;
  for(let i=e.resultIndex||0;i<e.results.length;i++){
   if(!e.results[i].isFinal||seen.has(i))continue;seen.add(i);
   const phrase=e.results[i][0]?.transcript||'';if(/^stop listening[.!]?$/iu.test(phrase.trim())){stopGuestMic();return;}
   const pending=current.entries.filter(x=>x.kind==='check'&&!current.parents?.[x.id]&&!x.done),matched=matchShoppingRecognition(e.results[i],shoppingVoiceCandidates(pending));
   if(!matched.ids.length){msg('No exact match. Try again.');continue;}
   const ids=new Set(matched.ids),changes=pending.filter(x=>ids.has(x.id)).map(x=>({entry:x.id,version:x.version,done:true}));
   void write('tick_batch',{parent:'',changes});break;
  }
 };
 m.onerror=()=>{stopGuestMic();msg('Microphone unavailable. Use the checkboxes.');};m.onend=()=>{if(guestMic===m)stopGuestMic();};
 try{m.start();}catch{stopGuestMic();msg('Could not start microphone.');}
}
function render(n){
 const key=JSON.stringify(n);
 if(key===signature&&!page.hidden)return;
 signature=key;
 current=n;
 by('guest-title').textContent=n.title;
 by('guest-subtitle').textContent=n.subtitle||'';
 by('guest-access').textContent=n.access==='edit'?'Changes save to this note':'View only';
 refreshHistory();
 const progress=by('guest-checklist');progress.replaceChildren(makeChecklistTools(n));
 const shopping=isShoppingListTitle(n.title);
 if(shopping){const tools=el('div',null,'shared-shopping-tools'),label=el('label','Hide completed items'),hide=el('input');hide.type='checkbox';hide.checked=guestHideDone;label.prepend(hide);hide.onchange=()=>{guestHideDone=hide.checked;signature='';render(n);};tools.append(label);if(n.access==='edit'){const b=button(guestMic?'Stop listening':'Voice tick-off',()=>guestVoice(b));b.dataset.guestShoppingVoice='';tools.append(b);}progress.append(tools);}

 form.hidden=n.access!=='edit';
 by('guest-add').hidden=n.access!=='edit';
 if(!n.entries.length)by('guest-add').open=true;
 list.classList.toggle('shared-wish-grid',n.mode==='wish');
 const previous=new Map([...list.querySelectorAll('[data-key]')].filter(row=>row.dataset.key).map(row=>[row.dataset.key,row]));
 function renderItem(item,child=false){
  const kids=child?[]:n.entries.filter(e=>n.parents?.[e.id]===item.id);
  const key=JSON.stringify([item,n.access,kids]);
  if(previous.has(key))return previous.get(key);
  const row=el('li',null,'shared-entry '+(item.kind==='text'?'shared-text-card':'shared-check-card')+(item.done?' is-done':''));
  const main=el('div',null,'shared-entry-main');row.append(main);
  row.dataset.key=key;row.dataset.entry=item.id;
  function menu(edit){
   const menu=el('details',null,'shared-item-menu'), more=el('summary','⋯'), actions=el('div');
   more.setAttribute('aria-label','Entry options');more.title='Entry options';
   if(edit)actions.append(button('Edit',()=>{menu.open=false;edit();}));
   actions.append(button('Remove',e=>{
    if(kids.length&&!confirm('Remove this entry and its photos and checklist items?'))return;
    void write('delete_entry',{entry:item.id,version:item.version,parent:n.parents?.[item.id],withChildren:!!kids.length},e.currentTarget);
   }));
   menu.append(more,actions);return menu;
  }
  if(item.block==='heading'){row.className='shared-block-heading';row.append(el('h2',item.body));if(n.access==='edit')row.append(menu());return row;}
  if(item.block==='photo'){
   row.className='shared-block-photo';
   const fig=el('figure'),b=el('button','Load photo','shared-photo-load');
   b.type='button';b.dataset.sharedPhoto=item.id;b.dataset.caption=item.body;b.setAttribute('aria-label','Open photo: '+item.body);
   fig.append(b,el('figcaption',item.body));row.append(fig);if(n.access==='edit')row.append(menu());return row;
  }
  if(item.kind==='check'&&n.access==='edit'){
   const tick=button(item.done?'✓':'',()=>write('tick',{entry:item.id,version:item.version,done:!item.done},tick),'shared-tick');
   tick.setAttribute('aria-pressed',String(item.done));
   tick.setAttribute('aria-label','Tick '+item.body);main.append(tick);
  }else{
   const mark=el('span',item.kind==='check'?(item.done?'☑':'☐'):'✦','shared-entry-dot');
   if(item.kind==='check')mark.setAttribute('aria-label',item.done?'Complete':'Not complete');
   else mark.setAttribute('aria-hidden','true');
   main.append(mark);
  }
  main.append(el('p',item.body));
  if(n.access==='edit')main.append(menu(()=>{
   if(main.querySelector('form'))return;
   const f=el('form',null,'shared-form'), label=el('label','Edit entry'), input=el('textarea');
   input.rows=2;input.required=true;input.maxLength=2000;input.value=item.body;label.append(input);
   const save=el('button','Save changes');save.type='submit';
   function close(){f.remove();row.classList.remove('guest-editing');}
   f.dataset.guestEditing='';f.append(label,save,button('Cancel',close,'shared-quiet'));
   f.addEventListener('submit',e=>{e.preventDefault();if(input.value.trim())void write('edit',{entry:item.id,version:item.version,body:input.value},save,close);});
   row.classList.add('guest-editing');main.append(f);input.focus();
  }));
  if(!child&&item.kind==='text'){
   row.append(makeChecklistTools(n,item.id,item.body));if(kids.length){const group=el('ul',null,'shared-children');group.setAttribute('aria-label','Photos and checklist for this note');group.append(...kids.map(x=>renderItem(x,true)));row.append(group);}
   if(n.access==='edit')row.append(makeNestedTools(item));
  }
  return row;
 }
 if(shopping){
   const roots=n.entries.filter(e=>!n.parents?.[e.id]),checks=roots.filter(e=>e.kind==='check'&&!e.block),other=roots.filter(e=>!checks.includes(e));
   const grouped=groupShoppingItems(checks.filter(e=>!guestHideDone||!e.done).map(e=>({...e,title:e.body,shoppingAisle:guestAisles[e.id]})));
   list.replaceChildren(...grouped.map(g=>{
    const group=el('li',null,'shared-shopping-aisle'),rows=el('ul');group.append(el('h3',g.label),rows);
    for(const entry of g.items){const row=renderItem(checks.find(x=>x.id===entry.id));if(n.access==='edit'&&!row.querySelector('[data-guest-category]')){
      const fold=el('details',null,'shared-shopping-category'),select=el('select');select.dataset.guestCategory='';const auto=el('option','Suggest automatically');auto.value='';select.append(auto);
      for(const [key,label] of Object.entries(shoppingAisles)){const option=el('option',label);option.value=key;select.append(option);}
      select.value=guestAisles[entry.id]||'';select.onchange=()=>{guestAisles[entry.id]=select.value;signature='';render(n);};fold.append(el('summary','Category'),select);row.append(fold);
    }rows.append(row);}return group;
   }),...other.map(x=>renderItem(x)));
 }else list.replaceChildren(...n.entries.filter(e=>!n.parents?.[e.id]).map(x=>renderItem(x)));

 if(!n.entries.length)list.append(el('li','Nothing has been added yet.','shared-empty'));
 page.hidden=false;
 bindSharedPhotoPreviews(list,entry=>api('photo',{entry}));
}
async function refreshCover(){
 if(Date.now()-lastCover<60000)return;
 lastCover=Date.now();
 try{
  const info=await api('cover',{revision:coverRevision});
  if(halted||info?.unchanged)return;
  coverRevision=info?.revision??null;
  const jpeg=info?.jpeg;
  if(typeof jpeg==='string'&&jpeg.startsWith('/9j/')){cover.src='data:image/jpeg;base64,'+jpeg;cover.hidden=false;}
  else {cover.hidden=true;cover.removeAttribute('src');}
 }catch{}
}
async function refresh(quiet=false){
 if(halted||loading||(quiet&&busy))return;
 loading=true;
 try{render(await api('read'));void refreshCover();if(!quiet)msg('');}
 catch(err){if(err.closed)denied();else if(!quiet||page.hidden){
  msg('Could not open the shared note.');status.append(' ',button('Try again',()=>refresh(),'shared-quiet'));
 }}
 finally{loading=false;}
}
async function write(a,p,b,done,replay=''){
 if(busy||loading||halted){if(!halted)msg('Please wait a moment and try again.');return;}
 busy=true;if(b)b.disabled=true;refreshHistory();
 const before=current?.entries?.find(x=>x.id===p.entry), listScope=replay?history?.listScope??null:checklistHistoryScope(current,a,p,before);
 try {
  if(a==='remove_check_batch'){
   const result=await applyChecklistRemovalBatch(p.changes,(action,params)=>api(action,params),()=>!halted&&current?.access==='edit');
   if(result.restore.length)history=historyRecord(['remove_check_batch',{parent:p.parent,changes:result.restore}],replay,listScope);
   await refresh();
   if(!halted)msg(checklistRemovalMessage(result,replay),Boolean(replay)&&!result.failed);
   return;
  }
  if(a==='tick_batch'){
   const result=await applyChecklistBatch(p.changes,change=>api('tick',change),()=>!halted&&current?.access==='edit');
   if(result.restore.length)history=historyRecord(['tick_batch',{changes:result.restore,parent:p.parent}],replay,listScope);
   await refresh();
   if(!halted)msg(checklistBatchMessage(result,replay),Boolean(replay)&&!result.failed);
   return;
  }
  if(a==='attach'||a==='add_child'&&p.kind==='photo')p.jpeg=p.jpeg||(p.webPhoto?await compactSharedWebPhoto(p.webPhoto):await compactSharedPhoto(p.file));
  delete p.file;delete p.webPhoto;
  const result=await api(a,p);
  history=historyRecord(reverseSharedChange(a,p,before,result),replay,listScope);
  done?.();await refresh();
  if(a==='add_child'&&!halted){
   const target=list.querySelector('[data-entry="'+CSS.escape(p.parent)+'"] .shared-nested-tools');
   if(target){target.open=true;const f=target.querySelector('form');f.elements.kind.value=p.kind;f.elements.kind.dispatchEvent(new Event('change'));if(p.kind==='check')f.elements.body.focus({preventScroll:true});}
  }
  if(!halted)msg(replay==='undo'?'Change undone.':replay==='redo'?'Change redone.':a==='delete_entry'?'Entry removed.':'Saved to the shared note.',Boolean(replay));
 }catch(err){const photoMessage=b?.form?.querySelector('[data-shared-file-status]');if(photoMessage)photoMessage.textContent=err.message;await refresh();if(!halted)msg(err.message);}
 finally{busy=false;if(b)b.disabled=false;refreshHistory();}
}
function kindChanged(){
 const kind=form.elements.kind.value, photo=kind==='photo', input=form.elements.body;
 by('guest-photo-label').hidden=!photo;by('guest-body-label').hidden=photo;
 input.required=!photo;input.maxLength=kind==='text'||kind==='check'?2000:240;
 by('guest-body-label').firstChild.textContent=photo?'Caption (optional)':kind==='heading'?'Heading':'What would you like to add?';
}
form.elements.kind.addEventListener('change',kindChanged);
form.addEventListener('submit',e=>{
 e.preventDefault();const kind=form.elements.kind.value,body=form.elements.body.value.trim();
 if(kind!=='photo'&&!body)return;
 const file=photoFile(form),webPhoto=photoWebUrl(form),jpeg=photoJpeg(form);if(kind==='photo'&&!file&&!webPhoto&&!jpeg){msg('Take or choose a photo first.');return;}
 const spec=kind==='photo'?['attach',{title:form.elements.title.value,file,webPhoto,jpeg}]:
  kind==='heading'?['heading',{title:body}]:['add',{body,kind}];
 void write(...spec,e.submitter,()=>{form.reset();form.elements.kind.value=kind;photoStatus(form);kindChanged();if(kind==='check')form.elements.body.focus({preventScroll:true});});
});
document.addEventListener('click',e=>{
 sharedPhotoSearch(e);
 sharedPhotoAI(e,{canUse:target=>!halted&&current?.access==='edit'&&!page.hidden&&page.contains(target)});
});
document.addEventListener('change',e=>selectSharedPhoto(e.target));
if(/^[a-f0-9]{64}$/.test(token)){
 void refresh();
 setInterval(()=>{if(!document.hidden&&!list.querySelector('form[data-guest-editing],details[open]')&&!list.contains(document.activeElement))void refresh(true);},20000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!list.querySelector('form[data-guest-editing],details[open]'))void refresh(true);});
}else denied();

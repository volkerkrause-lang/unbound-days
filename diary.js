export const diaryToday=(now=new Date())=>[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
export function diaryDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value;
}
export function diaryEntry(diary,date){
 const value=diary?.entries?.[date]||{};
 const str=x=>typeof x==='string'?x:'';
 return {...value,date,title:str(value.title),text:str(value.text),mood:str(value.mood),tags:Array.isArray(value.tags)?value.tags.filter(t=>typeof t==='string'):[],favourite:value.favourite===true,attachments:Array.isArray(value.attachments)?value.attachments.filter(x=>x&&typeof x.id==='string'):[],snapshots:Array.isArray(value.snapshots)?value.snapshots.filter(x=>x&&typeof x.text==='string'):[]};
}
export function mergeDiaryNote(diary,{date,title='',text='',sourceId}){
 if(!diaryDate(date)||typeof sourceId!=='string'||!sourceId||typeof text!=='string'||!text.trim())return {diary,changed:false};
 const prior=diaryEntry(diary,date),snapshots=prior.snapshots||[];
 const copy={sourceId,title:String(title??'').trim(),text:text.trim()};
 const existing=snapshots.find(s=>s.sourceId===sourceId);
 if(existing?.title===copy.title&&existing?.text===copy.text)return {diary,changed:false};
 const entry={...prior,snapshots:existing?snapshots.map(s=>s.sourceId===sourceId?copy:s):[...snapshots,copy]};
 return {changed:true,diary:{...diary,entries:{...diary?.entries,[date]:entry}}};
}
export function findDiaryEntries(diary,{query='',month='',favourites=false}={}){
 const q=query.trim().toLocaleLowerCase();
 return Object.keys(diary?.entries||{}).filter(diaryDate).sort().reverse().map(d=>diaryEntry(diary,d))
 .filter(e=>(!month||e.date.startsWith(month+'-'))&&(!favourites||e.favourite)&&(!q||[e.date,e.title,e.text,e.mood,...e.tags,...(e.snapshots||[]).flatMap(s=>[s.title,s.text])].join(' ').toLocaleLowerCase().includes(q)));
}

const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const moods=['Bright','Calm','Mixed','Low','Difficult'];
const prompts=['What made today memorable?','What small moment would you like to keep?','What surprised you today?','What felt good today?','What would you tell your future self?','What are you grateful for today?','What did you learn today?'];
const promptFor=day=>prompts[new Date(day+'T12:00:00Z').getUTCDay()]||prompts[0];
export function diaryMonthDays(month){
 if(!/^\d{4}-\d{2}$/.test(month)||!diaryDate(month+'-01'))return [];
 const first=new Date(month+'-01T12:00:00Z'),offset=(first.getUTCDay()+6)%7,days=[];
 for(let i=0;i<offset;i++)days.push(null);
 const d=new Date(first);while(d.toISOString().slice(0,7)===month){days.push(d.toISOString().slice(0,10));d.setUTCDate(d.getUTCDate()+1);}
 return days;
}
const hasWriting=e=>!!(e.title||e.text||e.mood||e.tags.length||e.attachments.length||e.snapshots.length||e.favourite);
function monthGrid(diary,month,selected){
 const days=diaryMonthDays(month);if(!days.length)return '';
 return `<div class="rb-diary-calendar" aria-label="Diary calendar">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<span class="rb-diary-weekday">${d}</span>`).join('')}${days.map(day=>{if(!day)return '<span aria-hidden="true"></span>';const filled=hasWriting(diaryEntry(diary,day));return `<button type="button" data-diary-day="${day}" class="${filled?'has-entry':''}" aria-label="${escapeHtml(pretty(day))}${filled?', diary entry':''}" ${day===selected?'aria-current="date"':''}><span>${Number(day.slice(-2))}</span>${filled?'<i aria-hidden="true"></i>':''}</button>`;}).join('')}</div>`;
}

const pretty=date=>new Intl.DateTimeFormat('en-GB',{dateStyle:'full',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
function download(blob,name){
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function localFile(key,file){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('ringbound-diary-files-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('files');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('files',file?'readwrite':'readonly');
   const op=file?tx.objectStore('files').put(file,key):tx.objectStore('files').get(key);
   tx.oncomplete=()=>{db.close();resolve(op.result);};
   tx.onabort=tx.onerror=()=>{db.close();reject(tx.error);};
  };
 });
}
export function createDiary({getDiary,saveEntry,render:refresh=()=>{},toast=()=>{},openCalendar,media,scope=()=>'',readOnly=false}){
 let date=diaryToday(),view='write',queue=Promise.resolve(),message='',month=date.slice(0,7),query='',favourites=false,visibleCount=30;
 const drafts=new Map(), durableDrafts=new Set(), timers=new Map(), revisions=new Map(), bound=new WeakSet();
 const store=(day,update)=>{
  const identity=scope();
  const operation=queue.then(async()=>{
   if(scope()!==identity)throw new Error('Account changed. Reopen your diary.');
   const entry=update(diaryEntry(getDiary(),day));
   if(!entry)return false;
   if(await saveEntry(day,entry)===false)throw new Error('Diary could not be saved. Please try again.');
   return true;
  });
  queue=operation.catch(()=>{});
  return operation;
 };
 function open(day=diaryToday()){
  if(!diaryDate(day))return false;
  date=day;month=day.slice(0,7);view='write';message='';return true;
 }
 async function copyNote({date:day,title='',text='',sourceId}){
  if(!diaryDate(day)||typeof sourceId!=='string'||!sourceId||typeof text!=='string'||!text.trim())return false;
  await store(day,e=>{const merged=mergeDiaryNote({entries:{[day]:e}},{date:day,title,text,sourceId});return merged.changed?merged.diary.entries[day]:null;});
  return true;
 }
 const key=day=>'ringbound:diary:draft:'+JSON.stringify([scope(),day]);
 function draftFor(k){
  if(!drafts.has(k)){
   try{const value=localStorage.getItem(k);if(value){drafts.set(k,JSON.parse(value));durableDrafts.add(k);}}catch{}
  }
  return drafts.get(k);
 }
 function rememberDraft(k,value){
  drafts.set(k,value);
  try{localStorage.setItem(k,JSON.stringify(value));durableDrafts.add(k);}catch{durableDrafts.delete(k);}
 }
 function forgetDraft(k){
  drafts.delete(k);durableDrafts.delete(k);
  try{localStorage.removeItem(k);}catch{}
 }
 function render(){
  const diary=getDiary(),current=diaryEntry(diary,date),e={...current,...draftFor(key(date))};
  const memories=findDiaryEntries(diary).filter(d=>d.date!==date&&d.date.slice(5)===date.slice(5)&&d.date<date&&hasWriting(d)).slice(0,5);
  const matching=findDiaryEntries(diary,{query,month:view==='calendar'?month:'',favourites}).filter(hasWriting);
  return `<section data-diary class="rb-diary">
  <header class="rb-diary-hero"><div><small>RINGBOUND · PERSONAL JOURNAL</small><h1>Diary</h1><p>A few lines to remember the day.</p></div><img src="./assets/planner-art/diary.webp" alt="" decoding="async"></header>
  <nav aria-label="Diary views">${[['write','Write'],['timeline','Timeline'],['calendar','Calendar']].map(([id,label])=>`<button type="button" data-diary-view="${id}" aria-pressed="${view===id}">${label}</button>`).join('')}${openCalendar?'<button type="button" data-diary-calendar>View calendar day</button>':''}<button type="button" data-diary-export>Export entries</button></nav>
  <p role="status" data-diary-status>${escapeHtml(message||(draftFor(key(date))?'Unsaved draft recovered':''))}</p>
  ${view==='write'?`<div class="rb-diary-paper"><div class="rb-diary-date"><strong>${escapeHtml(pretty(date))}</strong><label>Change date <input data-no-writing-tools aria-label="Diary date" type="date" data-diary-date value="${date}"></label></div>
  <form data-diary-write>
  <label>Title <span>(optional)</span><input name="title" ${readOnly?'readonly':''} data-private-dictation placeholder="Give today a title" value="${escapeHtml(e.title)}" maxlength="160"></label>
  <label>Entry<textarea aria-label="Diary entry" data-private-dictation name="text" ${readOnly?'readonly':''} rows="9" placeholder="What would you like to remember today?">${escapeHtml(e.text)}</textarea></label><p class="rb-diary-dictation-hint">Tap the entry for Pen, Dictate or Type. Private dictation shows words as you speak. Tap Dictate again to stop; the last phrase may take a moment. For keyboard dictation, choose Type and use its microphone.</p><details class="rb-diary-prompt"><summary>Need a little inspiration?</summary><p>${escapeHtml(promptFor(date))}</p></details>
  <details><summary>Mood, tags and favourite</summary><div class="rb-diary-extras">
  <label>Mood <select name="mood" ${readOnly?'disabled':''}><option value="">No mood</option>${moods.map(m=>`<option${m===e.mood?' selected':''}>${m}</option>`).join('')}</select></label>
  <label>Tags <input data-private-dictation name="tags" ${readOnly?'readonly':''} maxlength="250" placeholder="Family, holiday…" value="${escapeHtml(e.tags.join(', '))}"></label>
  <label><input type="checkbox" name="favourite" ${readOnly?'disabled':''}${e.favourite?' checked':''}> Favourite</label></div></details>
  ${readOnly?'<p>Previous diary · read only. Copy your entries into the encrypted diary to edit them.</p>':'<button type="submit" class="rb-diary-save">Save entry</button>'}
  </form>
  <section class="rb-diary-files"><h2>Photos &amp; attachments</h2><div class="rb-diary-file-actions" ${readOnly?'hidden':''}><label class="rb-diary-attach">Add photos or files<input type="file" multiple data-diary-files aria-label="Attach diary photos or files"></label><label class="rb-diary-attach">Take photo<input type="file" accept="image/*" capture="environment" data-diary-files aria-label="Take a diary photo"></label></div>
  <p>File contents stay off Ringbound’s servers. ${media?.connected?.()?'Supported files up to 16 MB are also copied to your Google Drive.':'Connect Google Drive in Settings to keep private cloud copies. Until then files stay on this device.'} Export entries does not include the attachment files themselves.</p>
  ${e.attachments.map(f=>`<div class="rb-diary-file-row"><button type="button" class="rb-diary-file" data-diary-file="${escapeHtml(f.id)}">${/^image\//.test(f.type||'')?'<img hidden alt="" data-diary-thumbnail>':'↧ '} ${escapeHtml(f.name)} <small>${f.cloud?'Private Drive copy':'On this device'}</small></button>${!readOnly&&!f.cloud&&media?.connected?.()&&f.bytes<=16*1024*1024?`<button type="button" data-diary-backup="${escapeHtml(f.id)}">Back up to Drive</button>`:''}</div>`).join('')}
  </section>
  ${memories.length?`<details class="rb-diary-prompt"><summary>On this day in past years</summary><div class="rb-diary-timeline">${memories.map(d=>`<button type="button" data-diary-day="${d.date}">${escapeHtml(pretty(d.date))} · ${escapeHtml(d.title||'Diary entry')}</button>`).join('')}</div></details>`:''}
  ${(current.snapshots||[]).map(s=>`<details class="rb-diary-snapshot" open><summary>${escapeHtml(s.title||'Day note')} <small>Copied from calendar</small></summary><p>${escapeHtml(s.text)}</p></details>`).join('')}
  </div>`:`<div class="rb-diary-paper"><form data-diary-search><label>Search entries<input data-no-writing-tools name="query" type="search" value="${escapeHtml(query)}" placeholder="A word, date or tag"></label>
  <label><input name="favourites" type="checkbox"${favourites?' checked':''}> Favourites only</label>
  ${view==='calendar'?`<label>Month <input name="month" type="month" value="${month}"></label>`:''}<button type="submit">Show entries</button></form>
  ${view==='calendar'?monthGrid(diary,month,date):''}<div class="rb-diary-timeline">${matching.slice(0,visibleCount).map(d=>`<button type="button" data-diary-day="${d.date}"><small>${escapeHtml(pretty(d.date))}</small><strong>${d.favourite?'★ ':''}${escapeHtml(d.title||'Diary entry')}</strong><span>${escapeHtml((d.text||d.snapshots?.[0]?.text||'').slice(0,110))}</span></button>`).join('')||'<p>No matching entries.</p>'}</div>${matching.length>visibleCount?'<button type="button" data-diary-more>Show more entries</button>':''}</div>`}
 </section>`;
 }
 const take=form=>({title:form.elements.title.value,text:form.elements.text.value,mood:form.elements.mood.value,
  tags:[...new Set(form.elements.tags.value.split(',').map(t=>t.trim()).filter(Boolean))].slice(0,12),favourite:form.elements.favourite.checked});
 function say(root,value){message=value;const el=root.querySelector('[data-diary-status]');if(el)el.textContent=value;}
 function bind(root){
  if(!root)return;
  const identity=scope();
  for(const thumb of root.querySelectorAll('[data-diary-thumbnail]:not([data-diary-hydrated])')){
   const id=thumb.closest('[data-diary-file]').dataset.diaryFile;
   thumb.dataset.diaryHydrated='';
   void localFile(JSON.stringify([identity,id])).then(blob=>{
    if(!blob||scope()!==identity||!thumb.isConnected)return;
    const url=URL.createObjectURL(blob);
    const release=()=>URL.revokeObjectURL(url);
    thumb.onload=thumb.onerror=release;thumb.src=url;thumb.hidden=false;
    setTimeout(release,20000);
   }).catch(()=>{});
  }
  if(bound.has(root))return;bound.add(root);
  async function saveDraft(day,k,draft,revision){
   try{
    if(revisions.get(k)!==revision||k!==key(day))return;
    await store(day,entry=>({...entry,...draft}));
    if(revisions.get(k)!==revision)return;
    forgetDraft(k);
    if(date===day&&key(day)===k&&view==='write')say(root,'Entry saved');
   }catch(err){
    if(date===day&&key(day)===k&&view==='write')say(root,durableDrafts.has(k)?'Not synced. Your draft is on this device.':'Entry not saved. Keep this page open and retry Save entry.');
   }
  }
  const remember=e=>{if(readOnly)return;
   const form=e.target.closest('[data-diary-write]');if(!form)return;
   const day=date,k=key(day),draft=take(form),revision=(revisions.get(k)||0)+1;
   rememberDraft(k,draft);revisions.set(k,revision);clearTimeout(timers.get(k));
   say(root,durableDrafts.has(k)?'Draft on this device':'Saving… keep this page open until confirmed');
   timers.set(k,setTimeout(()=>{timers.delete(k);void saveDraft(day,k,draft,revision);},650));
  };
  root.addEventListener('input',remember);
  root.addEventListener('change',remember);
  root.addEventListener('click',async e=>{
   const button=e.target.closest('button[data-diary-view],button[data-diary-day],button[data-diary-file],button[data-diary-calendar],button[data-diary-export],button[data-diary-more],button[data-diary-backup]');
   if(!button)return;
   e.stopPropagation();
   if(button.hasAttribute('data-diary-more')){visibleCount+=30;refresh();return;}
   if(button.hasAttribute('data-diary-calendar')){openCalendar?.(date);return;}
   if(button.hasAttribute('data-diary-export')){download(new Blob([JSON.stringify(getDiary(),null,2)],{type:'application/json'}),'Ringbound-diary.json');return;}
   if(button.dataset.diaryView){view=button.dataset.diaryView;visibleCount=30;refresh();return;}
   if(button.dataset.diaryDay){open(button.dataset.diaryDay);refresh();return;}
   if(button.dataset.diaryBackup){
    const day=date,identity=scope(),id=button.dataset.diaryBackup;
    button.disabled=true;
    try{
     const ref=diaryEntry(getDiary(),day).attachments.find(x=>x.id===id);
     if(!ref||ref.cloud||!media?.connected?.())throw Error('Private Drive is not connected.');
     const blob=await localFile(JSON.stringify([identity,id]));if(!blob)throw Error('Open the device that has the original file.');
     if(scope()!==identity)throw Error('Account changed. Reopen your diary.');
     say(root,'Copying to your private Drive…');
     const cloud=await media.store(new File([blob],ref.name,{type:ref.type||blob.type}));
     if(!cloud||scope()!==identity)throw Error('Drive copy was not confirmed. The local original is unchanged.');
     await store(day,entry=>({...entry,attachments:entry.attachments.map(x=>x.id===id?{...x,cloud}:x)}));
     message='Private Drive copy saved.';if(date===day)refresh();
    }catch(err){say(root,err.message);if(button.isConnected)button.disabled=false;}
    return;
   }
   const ref=diaryEntry(getDiary(),date).attachments.find(x=>x.id===button.dataset.diaryFile),fileKey=ref&&JSON.stringify([scope(),ref.id]);
   if(!ref)return;
   try{
    const openingScope=scope(),local=await localFile(fileKey),blob=local||(ref.cloud&&await media?.read?.(ref.cloud));
    if(scope()!==openingScope)return;if(blob&&!local)await localFile(fileKey,blob).catch(()=>{});
    if(!blob)throw new Error('This file is not available on this device.');
    if(/^image\//.test(ref.type||blob.type)){
     const preview=document.createElement('dialog');preview.className='rb-diary-preview';
     const image=document.createElement('img'),close=document.createElement('button'),save=document.createElement('button');
     const url=URL.createObjectURL(blob);
     image.src=url;image.alt=ref.name;close.textContent='Close';save.textContent='Download photo';
     close.onclick=()=>preview.close();save.onclick=()=>download(blob,ref.name);
     preview.addEventListener('close',()=>{preview.remove();URL.revokeObjectURL(url);},{once:true});
     preview.append(image,close,save);document.body.append(preview);preview.showModal();return;
    }
    download(blob,ref.name);
   }catch(err){say(root,err.message);}
  });
  root.addEventListener('change',async e=>{
   if(e.target.matches('[data-diary-date]')&&open(e.target.value)){refresh();return;}
   if(readOnly||!e.target.matches('[data-diary-files]'))return;
   const day=date,identity=scope(),files=[...e.target.files];e.target.value='';
   let skipped=0,local=0;
   try{
    for(const file of files){
     if(file.size>64*1024*1024){skipped++;continue;}
     const id=crypto.randomUUID(),fileKey=JSON.stringify([identity,id]);say(root,'Saving attachment on this device…');await localFile(fileKey,file);
     if(scope()!==identity)throw new Error('Account changed. Reopen your diary.');
     // Commit the usable local reference first. A failed or interrupted Drive
     // request can never hide the local original or lose its notebook link.
     await store(day,entry=>({...entry,attachments:[...entry.attachments,{id,name:file.name,type:file.type,bytes:file.size}]}));
     let cloud;
     try{if(media?.store&&(!media.connected||media.connected())){say(root,'Saved here; copying to your private Drive…');cloud=await media.store(file);}}catch{}
     if(!cloud)local++;
     if(scope()!==identity)throw new Error('Account changed. Reopen your diary.');
     if(cloud)await store(day,entry=>({...entry,attachments:entry.attachments.map(item=>item.id===id?{...item,cloud}:item)}));
    }
    message=[files.length>skipped?'Attachments saved.':'',local?local+' saved on this device only.':'',skipped?'Files over 64 MB were skipped.':''].filter(Boolean).join(' ');
    if(date===day)refresh();else toast(message);
   }catch(err){say(root,err.message||'Files could not be saved.');}
  });
  root.addEventListener('submit',async e=>{
   if(e.target.matches('[data-diary-search]')){
    e.preventDefault();e.stopPropagation();visibleCount=30;query=e.target.elements.query.value;favourites=e.target.elements.favourites.checked;month=e.target.elements.month?.value??month;refresh();return;
   }
   if(!e.target.matches('[data-diary-write]'))return;if(readOnly){e.preventDefault();e.stopPropagation();return;}
   e.preventDefault();e.stopPropagation();
   const form=e.target,day=date,k=key(day),draft=take(form),revision=(revisions.get(k)||0)+1;
   rememberDraft(k,draft);revisions.set(k,revision);clearTimeout(timers.get(k));timers.delete(k);
   await saveDraft(day,k,draft,revision);
  });
 }
 return {render,open,bind,copyNote};
}

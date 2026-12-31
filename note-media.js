import {privateMediaItems,privateMediaKey} from './private-media.js?v=0.4.515';
import {imageProfiles,optimiseImage} from './image-optimisation.js?v=0.4.515';
import {createVoiceRecorder} from './voice-recorder.js?v=0.4.515';
export const readFile=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(Error('Could not read this file.'));r.readAsDataURL(file);});
const notebookFileTypes=['application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const notebookFormImages=['image/jpeg','image/png','image/webp','image/gif','image/avif'];
const notebookFileLimit=3*1024*1024;
const optimisable=file=>/^image\/(jpeg|png|webp|avif|heic|heif)$/.test(file.type);
export const noteFormAttachmentAccept=[...notebookFormImages,...notebookFileTypes].join(',');
function validateNotebookFile(file,form=false,allowLarge=false){
 if(!file||!Number.isSafeInteger(file.size)||file.size<0||(form&&file.size===0))throw Error('Choose a file with content.');
 if(file.size>(allowLarge&&optimisable(file)?16*1024*1024:notebookFileLimit))throw Error(allowLarge&&optimisable(file)?'Choose a photo under 16 MB.':'Choose a file smaller than 3 MB to keep notebook backups manageable.');
 if(!(form?notebookFormImages.includes(file.type):String(file.type||'').startsWith('image/'))&&!notebookFileTypes.includes(file.type))throw Error('Choose a supported image, PDF, text or Word file.');
}
export async function prepareFormNoteAttachment(file,{read=readFile,id=()=>crypto.randomUUID(),optimise=read===readFile?optimiseImage:null}={}){
 validateNotebookFile(file,true,!!optimise);
 const media=optimise&&optimisable(file)?await optimise(file,imageProfiles.attachment):file;
 const data=await read(media),prefix=`data:${media.type};base64,`;
 if(typeof data!=='string'||data.length>prefix.length+4*Math.ceil(notebookFileLimit/3)||!data.startsWith(prefix)||!/^[A-Za-z0-9+/]+={0,2}$/.test(data.slice(prefix.length)))throw Error('This file could not be read.');
 return {id:id(),name:String(file.name||'').trim()||'Notebook attachment',type:media.type,data,width:100,left:0};
}
export function stageFormNoteAttachment(raw,attachment){
 let entries;
 try{entries=raw===undefined||raw===''?[]:JSON.parse(raw);}catch{throw Error('The notebook page’s attachment list cannot be read. Existing attachments were kept.');}
 if(!Array.isArray(entries))throw Error('The notebook page’s attachment list cannot be read. Existing attachments were kept.');
 const existing=entries.find(item=>item?.id&&item.name===attachment.name&&item.type===attachment.type&&item.data===attachment.data);
 return existing?{id:existing.id,raw,added:false}:{id:attachment.id,raw:JSON.stringify([...entries,attachment]),added:true};
}
export function createNoteMedia({notebookId,entries,current,save,render,esc,toast,blocked,privateDrive,geometryIdleMs=240,scheduleGeometry=setTimeout,cancelGeometry=clearTimeout}){
 const key=id=>`idea:${id}:attachments`;
 const items=id=>{try{return JSON.parse(entries()[key(id)]||'[]');}catch{return [];}};
 // Undo is private to the active notebook and its current entry version.
 // Imported/duplicated note IDs can be identical across different accounts.
 const history=new Map();let historyOwner=null,historyEntries=null;
 const clearHistory=()=>{history.clear();historyOwner=null;historyEntries=null;};
 function historyFor(id){
  const owner=notebookId(),record=entries();
  if(historyOwner!==owner||historyEntries!==record){clearHistory();historyOwner=owner;historyEntries=record;}
  const raw=record[key(id)];
  if(!history.has(id)||history.get(id).expected!==raw)history.set(id,{undo:[],redo:[],expected:raw});
  return history.get(id);
 }
 const write=(id,value,remember=true)=>{
  if(!id||blocked())return false;
  const h=historyFor(id),raw=JSON.stringify(value);
  if(raw===entries()[key(id)])return false;
  if(remember){h.undo.push(items(id));if(h.undo.length>30)h.undo.shift();h.redo=[];}
  entries()[key(id)]=raw;h.expected=raw;save();return true;
 };
 let timer;
 const voice=createVoiceRecorder({capture:()=>{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Recording requires HTTPS and a supported browser.');return navigator.mediaDevices.getUserMedia({audio:true});},Recorder:()=>window.MediaRecorder,readBlob:readFile,
 store:(session,data,duration)=>{if(blocked()||session.notebook!==notebookId())throw Error('Notebook changed. Recording could not be saved here.');if(data.length>6*1024*1024)throw Error('Recording is too large for this notebook. Record a shorter memo.');const all=items(session.form);all.push({id:crypto.randomUUID(),name:'Voice memo',type:'audio',data,duration});write(session.form,all);},changed:()=>{clearInterval(timer);const update=()=>{const b=document.querySelector('[data-note-record]'),s=voice.session;if(b){b.classList.toggle('recording',!!s);b.setAttribute('aria-pressed',String(!!s));b.title=s?'Stop recording':'Record voice memo';}let status=document.querySelector('#note-record-status');if(!s){status?.remove();return;}if(!status){status=document.createElement('div');status.id='note-record-status';status.className='planning-voice-status';status.setAttribute('role','status');document.body.append(status);}status.replaceChildren();const span=document.createElement('span');span.textContent=s.phase==='recording'?`Recording · ${Math.floor((Date.now()-s.startedAt)/1000)}s`:s.phase==='requesting'?'Allow microphone access…':'Saving recording…';const stop=document.createElement('button');stop.textContent=s.phase==='requesting'?'Cancel':'Stop';stop.disabled=s.phase==='saving';stop.onclick=()=>s.phase==='requesting'?voice.cancel():voice.stop();status.append(span,stop);};update();if(voice.session)timer=setInterval(update,500);else render();},error:toast});
 let driveBusy=false;
 const privateItems=id=>privateMediaItems(entries(),id);
 function driveHtml(id){
  if(!privateDrive)return '';
  const files=privateItems(id);
  if(!files.length)return '';
  return `<div class="note-private-media">
  ${files.map(f=>`<div class="note-drive-file"><span><strong>${esc(f.name)}</strong><small>Private Google Drive · ${Math.max(1,Math.round(f.size/1024))} KB</small></span><button type="button" class="quiet-button" data-note-drive-open="${esc(f.id)}">Download file</button><button type="button" class="text-action" data-note-drive-remove="${esc(f.id)}" aria-label="Remove link to ${esc(f.name)}">Remove link</button></div>`).join('')}</div>`;
 }
 function activeFor(note,notebook){const record=entries();return ()=>!blocked()&&notebook===notebookId()&&entries()===record&&privateDrive.exists(note);}
 async function uploadPrivate(file){
  if(!privateDrive||!file||driveBusy)return;
  const note=current(),notebook=notebookId(),active=activeFor(note,notebook);
  driveBusy=true;
  try{
   if(!active())throw Error('This note is no longer available.');
   if(navigator.onLine===false)throw Error('Offline. Connect to upload a new private Drive file.');
   toast('Uploading privately to Google Drive…');
   const ref=await privateDrive.upload(file,active,privateItems(note));
   if(!active()||!await privateDrive.save({[privateMediaKey(note,ref.id)]:JSON.stringify(ref)}))throw Error('Drive file saved, but notebook link could not be saved. The original is still in My Drive.');
   if(active()&&current()===note)render();
   toast('Private Drive link saved on this device.');
  }finally{driveBusy=false;}
 }
 async function privateClick(d){
  if(!privateDrive)return false;
  if('noteDriveAttach'in d){if(!driveBusy)document.querySelector('#note-drive-file')?.click();return true;}
  const note=current(),notebook=notebookId(),active=activeFor(note,notebook);
  if(d.noteDriveOpen){
   const item=privateItems(note).find(f=>f.id===d.noteDriveOpen);
   if(!item||driveBusy)return true;
   driveBusy=true;
   try{
    if(navigator.onLine===false)throw Error('Offline. Your link is saved; reconnect to download this file.');
    toast('Checking private Drive file…');
    const blob=await privateDrive.download(item,active);
    if(!active())throw Error('Notebook changed; file was not opened.');
    // Download on demand instead of making a public URL or retaining bytes
    // in the notebook, persistent browser cache, or backup.
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=item.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   }catch(e){toast(e.message);}finally{driveBusy=false;}
   return true;
  }
  if(d.noteDriveRemove){
   const item=privateItems(note).find(f=>f.id===d.noteDriveRemove);
   if(item)privateDrive.confirm('Remove this Drive link?','The original file stays in your Google Drive. Only this notebook link is removed.',async()=>{
    if(!active())throw Error('Notebook changed. Reopen the note to remove the link.');
    if(!await privateDrive.save({[privateMediaKey(note,item.id)]:JSON.stringify({...item,deleted:true})}))throw Error('The link could not be removed. Please try again.');
    if(active()&&current()===note)render();
   },'Remove link');
   return true;
  }
  return false;
 }
 function html(id){return `<div class="note-media">${items(id).map(a=>`<figure data-note-object="${a.id}" style="width:${Number(a.width)||100}%;margin-left:${Number(a.left)||0}%">${a.type.startsWith('image/')?`<img src="${esc(a.data)}" alt="${esc(a.name)}" loading="lazy" decoding="async"><label>Size<input type="range" min="15" max="100" value="${Number(a.width)||100}" data-note-width="${a.id}" aria-label="Image width"></label><label>Position<input type="range" min="0" max="85" value="${Number(a.left)||0}" data-note-left="${a.id}" aria-label="Image horizontal position"></label>`:a.type==='audio'?`<audio controls src="${esc(a.data)}"></audio><span>${Math.round(a.duration/1000)}s</span>`:`<a download="${esc(a.name)}" href="${esc(a.data)}">${esc(a.name)}</a><button type="button" data-note-media-open="${a.id}">Open</button>`}<button type="button" data-note-media-move="${a.id}" data-direction="-1" aria-label="Move attachment up">↑</button><button type="button" data-note-media-move="${a.id}" data-direction="1" aria-label="Move attachment down">↓</button><button type="button" data-note-media-delete="${a.id}" aria-label="Remove ${esc(a.name)}">Remove</button></figure>`).join('')}</div>${driveHtml(id)}`;}
 async function click(d){const owner=notebookId(),record=entries(),note=current();if(await privateClick(d))return true;
  const action=d.noteMediaOpen||d.noteMediaMove||d.noteMediaDelete||'noteRecord'in d||'noteAttach'in d;
  if(action&&(blocked()||owner!==notebookId()||record!==entries()||note!==current()))return true;
  if(action)flushGeometry();
  if(d.noteMediaOpen){const a=items(current()).find(a=>a.id===d.noteMediaOpen);if(a){const raw=atob(a.data.split(',')[1]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes],{type:a.type}));window.open(url,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(url),60000);}return true;}if(d.noteMediaMove){const all=items(current()),from=all.findIndex(a=>a.id===d.noteMediaMove),to=from+Number(d.direction);if(from>=0&&to>=0&&to<all.length){[all[from],all[to]]=[all[to],all[from]];write(current(),all);render();}return true;}if('noteRecord'in d){await voice.toggle(current(),'memo',notebookId());return true;}if('noteAttach'in d){document.querySelector('#note-attachment-file')?.click();return true;}if(d.noteMediaDelete){write(current(),items(current()).filter(a=>a.id!==d.noteMediaDelete));render();return true;}return false;}
 async function addTo(note,file,captureId=null,notebook=notebookId(),isActive=()=>true){
  if(!file)return false;
  if(blocked()||notebook!==notebookId()||!isActive())throw Error('Notebook changed during upload. Please try again.');
  flushGeometry();
  validateNotebookFile(file,false,true);
  const record=entries();
  const media=optimisable(file)?await optimiseImage(file,imageProfiles.attachment):file;
  const data=await readFile(media);
  if(blocked()||notebook!==notebookId()||entries()!==record||!isActive())throw Error('Notebook changed during upload. Please try again.');
  const all=items(note);
  if(captureId&&all.some(item=>item.captureId===captureId))return true;
  all.push({id:crypto.randomUUID(),...(captureId?{captureId}:{}),name:file.name||'Quick note image.jpg',type:media.type,data,width:100,left:0});
  write(note,all);return true;
 }
 async function upload(file){if(!file)return;const note=current(),notebook=notebookId();await addTo(note,file,null,notebook);if(current()===note)render();}
 // Resize visually on every input, but commit a single undoable change
 // on release, on idle fallback, or before leaving the active page.
 // Attachment binary stays untouched; only dimensions are staged.
 let geometry=null,geometryTimer=null,geometryPointer=null;
 const geometryId=el=>el?.dataset?.noteWidth||el?.dataset?.noteLeft;
 function clearGeometryTimer(){if(geometryTimer!==null)cancelGeometry(geometryTimer);geometryTimer=null;}
 function clearGeometry(){clearGeometryTimer();geometry=null;geometryPointer=null;}
 function geometryActive(d){return !blocked()&&d.owner===notebookId()&&d.record===entries()&&d.raw===entries()[key(d.note)]&&(!privateDrive||privateDrive.exists(d.note));}
 function flushGeometry(){
  const d=geometry;clearGeometry();
  if(!d||!geometryActive(d))return false;
  const all=items(d.note),a=all.find(a=>a.id===d.id);
  if(!a)return false;
  a.width=d.width;a.left=d.left;
  return write(d.note,all);
 }
 function queueGeometry(delay=geometryIdleMs){clearGeometryTimer();geometryTimer=scheduleGeometry(()=>{geometryTimer=null;flushGeometry()},delay);}
 function geometryStart(event){
  const el=event?.target;if(!geometryId(el)||blocked()||el.isConnected===false)return false;
  // A new gesture finishes any previous draft, never reuses its undo state.
  if(geometry&&geometry.element!==el)flushGeometry();
  if(geometry&&!geometryActive(geometry))clearGeometry();
  clearGeometryTimer();geometryPointer={id:event.pointerId,element:el,owner:notebookId(),record:entries(),note:current()};
  return true;
 }
 function geometryEnd(event){
  if(!geometryPointer||event.pointerId!==geometryPointer.id)return false;
  geometryPointer=null;
  // Range change normally follows pointerup. A zero-delay fallback handles
  // release outside the slider without committing before its final input.
  if(geometry){if(event.type==='pointercancel')flushGeometry();else queueGeometry(0);}
  return true;
 }
 function input(el){
  const id=geometryId(el);if(!id)return false;
  if(blocked()||el.isConnected===false)return true;
  const note=current(),owner=notebookId(),record=entries(),value=Number(el.value);
  if(!Number.isFinite(value))return true;
  if(geometry&&(geometry.note!==note||geometry.id!==id||geometry.owner!==owner||geometry.record!==record||geometry.element!==el))flushGeometry();
  if(geometry&&!geometryActive(geometry)){clearGeometry();return true;}
  if(geometryPointer&&(geometryPointer.owner!==owner||geometryPointer.record!==record||geometryPointer.note!==note||geometryPointer.element!==el))geometryPointer=null;
  if(!geometry){
   const a=items(note).find(a=>a.id===id);if(!a)return true;
   geometry={owner,record,note,id,element:el,raw:record[key(note)],width:Number(a.width)||100,left:Number(a.left)||0};
  }
  if(el.dataset.noteWidth)geometry.width=Math.max(15,Math.min(100,value));
  else geometry.left=Math.max(0,Math.min(85,value));
  geometry.left=Math.min(geometry.left,100-geometry.width);
  const figure=el.closest('figure');if(figure){figure.style.width=geometry.width+'%';figure.style.marginLeft=geometry.left+'%';}
  clearGeometryTimer();
  // Pauses during a held pointer are part of a single gesture. Keyboard or
  // synthetic input without a change event uses a bounded idle fallback.
  if(!geometryPointer)queueGeometry();
  return true;
 }
 function geometryChange(el){
  const id=geometryId(el);if(!id)return false;
  if(geometry&&geometry.element===el&&geometry.id===id)flushGeometry();
  else if(geometryPointer?.element===el)geometryPointer=null;
  return true;
 }

 function undo(){if(blocked()||!current())return false;flushGeometry();const h=historyFor(current());if(!h.undo.length)return false;h.redo.push(items(current()));write(current(),h.undo.pop(),false);render();return true;}function redo(){if(blocked()||!current())return false;flushGeometry();const h=historyFor(current());if(!h.redo.length)return false;h.undo.push(items(current()));write(current(),h.redo.pop(),false);render();return true;}
 return {html,click,upload,uploadPrivate,addTo,input,geometryStart,geometryEnd,geometryChange,flushGeometry,undo,redo,cancel:()=>{clearGeometry();clearHistory();voice.cancel();}};
}

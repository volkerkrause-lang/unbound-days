import {imageProfiles,optimiseImage} from './image-optimisation.js?v=0.4.303';
import {createVoiceRecorder} from './voice-recorder.js?v=0.4.303';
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
export function createNoteMedia({notebookId,entries,current,save,render,esc,toast,blocked}){
 const key=id=>`idea:${id}:attachments`;
 const items=id=>{try{return JSON.parse(entries()[key(id)]||'[]');}catch{return [];}};
 const history=new Map();const historyFor=id=>{if(!history.has(id))history.set(id,{undo:[],redo:[]});return history.get(id);};
 const write=(id,value,remember=true)=>{if(remember){const h=historyFor(id);h.undo.push(items(id));if(h.undo.length>30)h.undo.shift();h.redo=[];}entries()[key(id)]=JSON.stringify(value);save();};
 let timer;
 const voice=createVoiceRecorder({capture:()=>{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Recording requires HTTPS and a supported browser.');return navigator.mediaDevices.getUserMedia({audio:true});},Recorder:()=>window.MediaRecorder,readBlob:readFile,
 store:(session,data,duration)=>{if(blocked()||session.notebook!==notebookId())throw Error('Notebook changed. Recording could not be saved here.');if(data.length>6*1024*1024)throw Error('Recording is too large for this notebook. Record a shorter memo.');const all=items(session.form);all.push({id:crypto.randomUUID(),name:'Voice memo',type:'audio',data,duration});write(session.form,all);},changed:()=>{clearInterval(timer);const update=()=>{const b=document.querySelector('[data-note-record]'),s=voice.session;if(b){b.classList.toggle('recording',!!s);b.setAttribute('aria-pressed',String(!!s));b.title=s?'Stop recording':'Record voice memo';}let status=document.querySelector('#note-record-status');if(!s){status?.remove();return;}if(!status){status=document.createElement('div');status.id='note-record-status';status.className='planning-voice-status';status.setAttribute('role','status');document.body.append(status);}status.replaceChildren();const span=document.createElement('span');span.textContent=s.phase==='recording'?`Recording · ${Math.floor((Date.now()-s.startedAt)/1000)}s`:s.phase==='requesting'?'Allow microphone access…':'Saving recording…';const stop=document.createElement('button');stop.textContent=s.phase==='requesting'?'Cancel':'Stop';stop.disabled=s.phase==='saving';stop.onclick=()=>s.phase==='requesting'?voice.cancel():voice.stop();status.append(span,stop);};update();if(voice.session)timer=setInterval(update,500);else render();},error:toast});
 function html(id){return `<div class="note-media">${items(id).map(a=>`<figure data-note-object="${a.id}" style="width:${Number(a.width)||100}%;margin-left:${Number(a.left)||0}%">${a.type.startsWith('image/')?`<img src="${esc(a.data)}" alt="${esc(a.name)}" loading="lazy" decoding="async"><label>Size<input type="range" min="15" max="100" value="${Number(a.width)||100}" data-note-width="${a.id}" aria-label="Image width"></label><label>Position<input type="range" min="0" max="85" value="${Number(a.left)||0}" data-note-left="${a.id}" aria-label="Image horizontal position"></label>`:a.type==='audio'?`<audio controls src="${esc(a.data)}"></audio><span>${Math.round(a.duration/1000)}s</span>`:`<a download="${esc(a.name)}" href="${esc(a.data)}">${esc(a.name)}</a><button type="button" data-note-media-open="${a.id}">Open</button>`}<button type="button" data-note-media-move="${a.id}" data-direction="-1" aria-label="Move attachment up">↑</button><button type="button" data-note-media-move="${a.id}" data-direction="1" aria-label="Move attachment down">↓</button><button type="button" data-note-media-delete="${a.id}" aria-label="Remove ${esc(a.name)}">Remove</button></figure>`).join('')}</div>`;}
 async function click(d){if(d.noteMediaOpen){const a=items(current()).find(a=>a.id===d.noteMediaOpen);if(a){const raw=atob(a.data.split(',')[1]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes],{type:a.type}));window.open(url,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(url),60000);}return true;}if(d.noteMediaMove){const all=items(current()),from=all.findIndex(a=>a.id===d.noteMediaMove),to=from+Number(d.direction);if(from>=0&&to>=0&&to<all.length){[all[from],all[to]]=[all[to],all[from]];write(current(),all);render();}return true;}if('noteRecord'in d){await voice.toggle(current(),'memo',notebookId());return true;}if('noteAttach'in d){document.querySelector('#note-attachment-file')?.click();return true;}if(d.noteMediaDelete){write(current(),items(current()).filter(a=>a.id!==d.noteMediaDelete));render();return true;}return false;}
 async function addTo(note,file,captureId=null,notebook=notebookId(),isActive=()=>true){
  if(!file)return false;
  validateNotebookFile(file,false,true);
  const media=optimisable(file)?await optimiseImage(file,imageProfiles.attachment):file;
  const data=await readFile(media);
  if(blocked()||notebook!==notebookId()||!isActive())throw Error('Notebook changed during upload. Please try again.');
  const all=items(note);
  if(captureId&&all.some(item=>item.captureId===captureId))return true;
  all.push({id:crypto.randomUUID(),...(captureId?{captureId}:{}),name:file.name||'Quick note image.jpg',type:media.type,data,width:100,left:0});
  write(note,all);return true;
 }
 async function upload(file){if(!file)return;const note=current(),notebook=notebookId();await addTo(note,file,null,notebook);if(current()===note)render();}
 function input(el){const id=el.dataset.noteWidth||el.dataset.noteLeft;if(!id)return false;const all=items(current()),a=all.find(a=>a.id===id);if(!a)return true;a[el.dataset.noteWidth?'width':'left']=Number(el.value);a.left=Math.min(a.left||0,100-(a.width||100));const figure=el.closest('figure');figure.style.width=a.width+'%';figure.style.marginLeft=a.left+'%';write(current(),all);return true;}
 function undo(){const h=historyFor(current());if(!h.undo.length)return false;h.redo.push(items(current()));write(current(),h.undo.pop(),false);render();return true;}function redo(){const h=historyFor(current());if(!h.redo.length)return false;h.undo.push(items(current()));write(current(),h.redo.pop(),false);render();return true;}
 return {html,click,upload,addTo,input,undo,redo,cancel:()=>voice.cancel()};
}

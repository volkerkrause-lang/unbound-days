import {accountConfig} from './account-config.js';
import {compactSharedPhoto} from './shared-page-photos.js?v=1';

const token=location.hash.slice(1);
const by=id=>document.getElementById(id);
const page=by('guest-page'), status=by('guest-status'), list=by('guest-entries'), form=by('guest-compose');
const el=(tag,value,css)=>{const e=document.createElement(tag);if(value!=null)e.textContent=value;if(css)e.className=css;return e;};
const button=(value,action,cls)=>{const e=el('button',value,cls);e.type='button';e.addEventListener('click',action);return e;};
let signature='', busy=false, loading=false, halted=false;
const msg=value=>{status.textContent=value;};
const denied=()=>{halted=true;page.hidden=true;list.replaceChildren();form.reset();by('guest-title').textContent='';by('guest-subtitle').textContent='';msg('This link is no longer available. Ask the person who shared the note for a new link.');};
async function api(a,p={}){
 const r=await fetch(new URL('/rest/v1/rpc/unbound_shared_guest',accountConfig.supabaseUrl), {
  method:'POST',headers:{'Content-Type':'application/json',apikey:accountConfig.supabasePublishableKey},
  body:JSON.stringify({a,p:{...p,token}}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000)
 });
 const data=await r.json();
 if(!r.ok){
  const error=new Error(['40001','P0001'].includes(data.code)?data.message:'Could not sync this note. Check your connection and try again.');
  error.closed=a==='read'&&data.code==='42501';throw error;
 }
 return data;
}
function render(n){
 const key=JSON.stringify(n);
 if(key===signature&&!page.hidden)return;
 signature=key;
 by('guest-title').textContent=n.title;
 by('guest-subtitle').textContent=n.subtitle||'';
 by('guest-access').textContent=n.access==='edit'?'Guest access · Can edit':'Guest access · View only';
 form.hidden=n.access!=='edit';
 list.classList.toggle('shared-wish-grid',n.mode==='wish');
 const previous=new Map([...list.querySelectorAll('li[data-key]')].map(row=>[row.dataset.key,row]));
 list.replaceChildren(...n.entries.map(item=>{
  const key=JSON.stringify([item,n.access]);
  if(previous.has(key))return previous.get(key);
  const row=el('li',null,'shared-entry'+(item.done?' is-done':''));
  row.dataset.key=key;
  if(item.block==='heading'){row.className='shared-block-heading';row.append(el('h2',item.body));return row;}
  if(item.block==='photo'){
   row.className='shared-block-photo';
   const fig=el('figure'), b=button('View photo',async()=>{
    b.disabled=true;
    try{
     const result=await api('photo',{entry:item.id});
     if(halted||!b.isConnected||!/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(result.jpeg||''))return;
     const img=el('img');img.alt=item.body;img.src='data:image/jpeg;base64,'+result.jpeg;b.replaceWith(img);
    }catch(err){msg(err.message);}finally{b.disabled=false;}
   },'shared-photo-load');
   fig.append(b,el('figcaption',item.body));row.append(fig);return row;
  }
  if(item.kind==='check'&&n.access==='edit'){
   const tick=button(item.done?'✓':'',()=>write('tick',{entry:item.id,version:item.version,done:!item.done},tick),'shared-tick');
   tick.setAttribute('aria-pressed',String(item.done));
   tick.setAttribute('aria-label','Tick '+item.body);row.append(tick);
  }else{
   const mark=el('span',item.kind==='check'?(item.done?'☑':'☐'):'✦','shared-entry-dot');
   if(item.kind==='check')mark.setAttribute('aria-label',item.done?'Complete':'Not complete');
   else mark.setAttribute('aria-hidden','true');
   row.append(mark);
  }
  row.append(el('p',item.body));
  if(n.access==='edit')row.append(button('Edit',()=>{
   if(row.querySelector('form'))return;
   const f=el('form',null,'shared-form'), label=el('label','Edit entry'), input=el('textarea');
   input.rows=2;input.required=true;input.maxLength=2000;input.value=item.body;label.append(input);
   const save=el('button','Save edit');save.type='submit';
   function close(){f.remove();row.classList.remove('guest-editing');}
   f.append(label,save,button('Cancel',close,'shared-quiet'));
   f.addEventListener('submit',e=>{e.preventDefault();if(input.value.trim())void write('edit',{entry:item.id,version:item.version,body:input.value},save,close);});
   row.classList.add('guest-editing');row.append(f);input.focus();
  },'shared-quiet'));
  return row;
 }));
 if(!n.entries.length)list.append(el('li','Nothing has been added yet.','shared-empty'));
 page.hidden=false;
}
async function refresh(quiet=false){
 if(halted||loading||(quiet&&busy))return;
 loading=true;
 try{render(await api('read'));if(!quiet)msg('');}
 catch(err){if(err.closed)denied();else if(!quiet||page.hidden){
  msg('Could not open the shared note.');status.append(' ',button('Try again',()=>refresh(),'shared-quiet'));
 }}
 finally{loading=false;}
}
async function write(a,p,b,done){
 if(busy||loading||halted){if(!halted)msg('Please wait a moment and try again.');return;}
 busy=true;if(b)b.disabled=true;
 try {
  if(a==='attach')p.jpeg=await compactSharedPhoto(p.file);
  delete p.file;
  await api(a,p);done?.();await refresh();
  if(!halted&&status.textContent==='')msg('Saved to the shared note.');
 }catch(err){await refresh();if(!halted)msg(err.message);}
 finally{busy=false;if(b)b.disabled=false;}
}
function kindChanged(){
 const kind=form.elements.kind.value, photo=kind==='photo', input=form.elements.body;
 by('guest-photo-label').hidden=!photo;form.elements.photo.required=photo;
 input.required=!photo;input.maxLength=kind==='text'||kind==='check'?2000:240;
 by('guest-body-label').firstChild.textContent=photo?'Caption (optional)':kind==='heading'?'Heading':'What would you like to add?';
}
form.elements.kind.addEventListener('change',kindChanged);
form.addEventListener('submit',e=>{
 e.preventDefault();const kind=form.elements.kind.value,body=form.elements.body.value.trim();
 if(kind!=='photo'&&!body)return;
 const spec=kind==='photo'?['attach',{title:body,file:form.elements.photo.files[0]}]:
  kind==='heading'?['heading',{title:body}]:['add',{body,kind}];
 void write(...spec,e.submitter,()=>{form.reset();form.elements.kind.value=kind;kindChanged();});
});
by('guest-share').addEventListener('click',async()=>{
 const url=location.href;
 if(typeof navigator.share==='function'){
  try{await navigator.share({title:by('guest-title').textContent,url});return;}catch(err){if(err.name==='AbortError')return;}
 }
 try{await navigator.clipboard.writeText(url);msg('Link copied. Paste it into your message.');}
 catch{const field=el('input');field.value=url;field.readOnly=true;field.setAttribute('aria-label','Share link');msg('Copy this link to share the note:');status.append(field);field.select();}
});
if(/^[a-f0-9]{64}$/.test(token)){
 void refresh();
 setInterval(()=>{if(!document.hidden&&!list.querySelector('form')&&!list.contains(document.activeElement))void refresh(true);},20000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!list.querySelector('form'))void refresh(true);});
}else denied();

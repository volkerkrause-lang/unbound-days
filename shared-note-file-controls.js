const webPhotos=new WeakMap(), pickers=new WeakMap();
const camera='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const gallery='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m4 17 5-5 4 4 3-3 4 4"/><circle cx="16" cy="9" r="1"/></svg>';
export function sharedPhotoInputs(){
 return `<div class="shared-attachment-fields">
   <div class="shared-photo-sources shared-attachment-sources" role="group" aria-label="Photo source">
    <label class="shared-photo-source">${camera}<span>Take photo</span><input type="file" name="camera" accept="image/*" capture="environment" aria-label="Take photo"></label>
    <label class="shared-photo-source">${gallery}<span>Choose photo</span><input type="file" name="gallery" accept="image/*" aria-label="Choose photo"></label>
    <button class="shared-photo-source shared-photo-online" type="button" data-open-photo-search><span class="shared-www" aria-hidden="true">WWW</span><span>Find photo online</span></button>
   </div>
   <p class="shared-photo-selection" data-shared-file-status aria-live="polite"></p>
   <label>Caption (optional)<input name="title" maxlength="240" placeholder="What’s in this photo?"></label>
  </div>`;
}
export function photoFile(form){return form.elements.camera?.files?.[0]||form.elements.gallery?.files?.[0];}
export function photoWebUrl(form){return webPhotos.get(form)?.url;}
function setStatus(form,message){const status=form.querySelector('[data-shared-file-status]');if(status)status.textContent=message;}
export function selectSharedPhoto(input){
 if(!input?.form||!['camera','gallery'].includes(input.name))return;
 const form=input.form,other=form.elements[input.name==='camera'?'gallery':'camera'];
 if(input.files[0]&&other){other.value='';pickers.get(form)?.();photoStatus(form);}
}
export function photoStatus(form){webPhotos.delete(form);setStatus(form,photoFile(form)?.name||'');}

// Only the exact Unbound browser window we opened may return an image.
// The picker gets no note ID, invitation token, account data or draft text.
export function sharedPhotoSearch(event){
 const b=event.target.closest('[data-open-photo-search]'),form=b?.form;
 if(!form)return;
 pickers.get(form)?.();
 const key=crypto.randomUUID();
 const picker=window.open(new URL('./shared-photo-picker.html#'+key,location.href),'_blank');
 if(!picker){setStatus(form,'Your browser blocked the new tab. Allow pop-ups or choose a saved photo.');return;}
 const timer=setTimeout(clean,600000);
 function clean(){clearTimeout(timer);window.removeEventListener('message',receive);pickers.delete(form);}
 function receive(e){
  const d=e.data;
  if(e.origin!==location.origin||e.source!==picker||d?.type!=='unbound-photo-selected'||d.key!==key)return;
  clean();
  if(!form.isConnected||!b.getClientRects().length||b.closest('dialog:not([open]),[hidden]')){
   picker.postMessage({type:'unbound-photo-target-closed',key},location.origin);return;
  }
  if(typeof d.url!=='string'||d.url.length>4096||!d.url.startsWith('https://'))return;
  form.elements.camera.value=form.elements.gallery.value='';
  webPhotos.set(form,{url:d.url});
  setStatus(form,'Online photo selected. Adding it to the note…');
  picker.postMessage({type:'unbound-photo-received',key},location.origin);
  form.requestSubmit(form.querySelector('[type=submit]'));
 }
 window.addEventListener('message',receive);
 pickers.set(form,clean);
}

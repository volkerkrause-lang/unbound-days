import {openPersonalAIImage} from './personal-ai-image.js?v=1';
import {compactSharedPhoto} from './shared-page-photos.js?v=2';

const webPhotos=new WeakMap(), aiPhotos=new WeakMap(), pickers=new WeakMap();
const camera='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const gallery='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m4 17 5-5 4 4 3-3 4 4"/><circle cx="16" cy="9" r="1"/></svg>';
export function sharedPhotoSources({cover=false}={}){
 const cameraLabel=cover?'Camera':'Take photo',galleryLabel=cover?'Photos or files':'Choose photo';
 return `<div class="shared-photo-sources shared-attachment-sources${cover?' shared-cover-row':''}" role="group" aria-label="${cover?'Cover photo source':'Photo source'}">
    <label class="shared-photo-source">${camera}<span>${cameraLabel}</span><input type="file" name="camera" accept="image/*" capture="environment" aria-label="${cameraLabel}"></label>
    <label class="shared-photo-source">${gallery}<span>${galleryLabel}</span><input type="file" name="gallery" accept="image/*" aria-label="${galleryLabel}"></label>
    <button class="shared-photo-source shared-photo-online" type="button" data-open-photo-search${cover?'="cover"':''}><span class="shared-www" aria-hidden="true">WWW</span><span>${cover?'From the web':'Find photo online'}</span></button>
   </div>
   <button class="shared-create-ai-photo" type="button" data-create-ai-photo="${cover?'cover':'attachment'}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c0 5 2 7 7 7-5 0-7 2-7 7 0-5-2-7-7-7 5 0 7-2 7-7zm7 11v6m-3-3h6"/></svg>
    Create with AI
   </button>`;
}
export function sharedPhotoInputs(){
 return `<div class="shared-attachment-fields">
   ${sharedPhotoSources()}
   <p class="shared-photo-selection" data-shared-file-status aria-live="polite"></p>
   <label>Caption (optional)<input name="title" maxlength="240" placeholder="What’s in this photo?"></label>
  </div>`;
}
export function photoFile(form){return form.elements.camera?.files?.[0]||form.elements.gallery?.files?.[0];}
export function photoWebUrl(form){return webPhotos.get(form)?.url;}
export function photoJpeg(form){return aiPhotos.get(form);}
function setStatus(form,message){const status=form.querySelector('[data-shared-file-status]');if(status)status.textContent=message;}
export function selectSharedPhoto(input){
 if(!input?.form||!['camera','gallery'].includes(input.name))return;
 const form=input.form,other=form.elements[input.name==='camera'?'gallery':'camera'];
 if(input.files[0]&&other){other.value='';pickers.get(form)?.();photoStatus(form);}
}
export function photoStatus(form){webPhotos.delete(form);aiPhotos.delete(form);setStatus(form,photoFile(form)?.name||'');}

export function sharedPhotoAI(event,{canUse,onCoverSelected}){
 const b=event.target.closest('[data-create-ai-photo]'),form=b?.form;
 if(!form)return;
 const active=()=>form.isConnected&&b.getClientRects().length>0&&!b.closest('[hidden],dialog:not([open]),details:not([open])')&&canUse(form);
 if(!active())return;
 const cover=b.dataset.createAiPhoto==='cover';
 openPersonalAIImage({
  title:cover?'Create a cover photo':'Create a photo',
  isActive:active,
  async onImage(file){
   if(!active())throw new Error('Return to the note and reopen its photo tools.');
   if(cover)return onCoverSelected(form,file,active);
   const jpeg=await compactSharedPhoto(file);
   if(!active())throw new Error('Return to the note and reopen its photo tools.');
   pickers.get(form)?.();
   form.elements.camera.value=form.elements.gallery.value='';
   webPhotos.delete(form);aiPhotos.set(form,jpeg);
   setStatus(form,'AI photo ready. Add a caption if you like, then attach it.');
   return true;
  }
 });
}

// Only the exact Unbound browser window we opened may return an image.
// The picker gets no note ID, invitation token, account data or draft text.
export function sharedPhotoSearch(event,onCoverSelected){
 const b=event.target.closest('[data-open-photo-search]'),form=b?.form;
 if(!form)return;
 pickers.get(form)?.();
 const key=crypto.randomUUID();
 const isCover=b.dataset.openPhotoSearch==='cover';
 const target=new URL('./shared-photo-picker.html',location.href);
 if(isCover)target.searchParams.set('use','cover');
 target.hash=key;
 const picker=window.open(target,'_blank');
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
  if(isCover){
   if(!onCoverSelected){picker.postMessage({type:'unbound-photo-target-closed',key},location.origin);return;}
   picker.postMessage({type:'unbound-photo-received',key},location.origin);
   onCoverSelected(form,d.url);
   return;
  }
  form.elements.camera.value=form.elements.gallery.value='';
  aiPhotos.delete(form);webPhotos.set(form,{url:d.url});
  setStatus(form,'Online photo selected. Adding it to the note…');
  picker.postMessage({type:'unbound-photo-received',key},location.origin);
  form.requestSubmit(form.querySelector('[type=submit]'));
 }
 window.addEventListener('message',receive);
 pickers.set(form,clean);
}

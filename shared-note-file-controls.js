// A mobile camera picker and a separate gallery/file picker. If a browser
// doesn't offer camera capture, the gallery option still works.
export function sharedPhotoInputs(){
 return '<div class="shared-photo-sources"><label class="shared-photo-source"><span>📷 Take photo</span><input type="file" name="camera" accept="image/*" capture="environment" aria-label="Take photo"></label><label class="shared-photo-source"><span>▧ Choose photo</span><input type="file" name="gallery" accept="image/*" aria-label="Choose stored photo"></label></div><details class="shared-web-photo"><summary>Find a photo online</summary><label>Search for an image<input type="search" data-photo-search maxlength="120" placeholder="e.g. Small cabin in the woods"></label><button type="button" data-open-photo-search>Search images ↗</button><small>Save a photo you have permission to share, then attach it with Choose photo.</small></details><p class="shared-photo-selection" data-shared-file-status aria-live="polite">No photo selected</p><label>Caption (optional)<input name="title" maxlength="240" placeholder="What’s in this photo?"></label>';
}
export function photoFile(form){return form.elements.camera.files[0]||form.elements.gallery.files[0];}
export function selectSharedPhoto(input){
 if(!input?.form||!['camera','gallery'].includes(input.name))return;
 const form=input.form,other=form.elements[input.name==='camera'?'gallery':'camera'];
 if(input.files[0]&&other)other.value='';
 photoStatus(form);
}
export function photoStatus(form){
 const status=form.querySelector('[data-shared-file-status]');
 if(status)status.textContent=photoFile(form)?.name||'No photo selected';
}

export function sharedPhotoSearch(event){
 const b=event.target.closest('[data-open-photo-search]');
 if(!b)return;
 const input=b.closest('.shared-web-photo')?.querySelector('[data-photo-search]');
 const q=input?.value.trim();
 if(!q){input?.focus();return;}
 const url=new URL('https://www.google.com/search');
 url.searchParams.set('tbm','isch');url.searchParams.set('q',q);
 window.open(url.href,'_blank','noopener,noreferrer');
}

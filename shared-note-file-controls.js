// A mobile camera picker and a separate gallery/file picker. If a browser
// doesn't offer camera capture, the gallery option still works.
export function sharedPhotoInputs(){
 return '<div class="shared-photo-sources"><label class="shared-photo-source"><span>📷 Take photo</span><input type="file" name="camera" accept="image/*" capture="environment" aria-label="Take photo"></label><label class="shared-photo-source"><span>▧ Choose photo</span><input type="file" name="gallery" accept="image/*" aria-label="Choose stored photo"></label></div><p class="shared-photo-selection" data-shared-file-status aria-live="polite">No photo selected</p><label>Caption (optional)<input name="title" maxlength="240" placeholder="What’s in this photo?"></label>';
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

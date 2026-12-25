import {openPersonalAIImage} from './personal-ai-image.js?v=0.4.395';
import {compactSharedPhoto} from './shared-page-photos.js?v=0.4.395';

export const aiPhotoGlyph='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5H4v14h16V9M4 16l4.5-4.5 4 4 2-2L20 18M9 9h.01M19 2v6m-3-3h6"/></svg>';

// These attributes and labels come from static application markup, never notebook text.
export const aiPhotoButton=(attributes,label='Create image with AI',css='')=>
 `<button type="button" class="unbound-ai-photo-action ${css}" ${attributes}>${aiPhotoGlyph}<span>${label}</span></button>`;

export function openAIPhotoSource({title='Create an image with AI',isActive,onPhoto,prefillChatGPT=true,paper=false}){
 openPersonalAIImage({title,prefillChatGPT,isActive,paper,onImage:async original=>{
  const jpeg=await compactSharedPhoto(original);
  if(!isActive())throw Error('The original editor is no longer open. Reopen it and use the saved image.');
  const file=new File([Uint8Array.from(atob(jpeg),c=>c.charCodeAt(0))],'AI illustration.jpg',{type:'image/jpeg'});
  return await onPhoto({file,jpeg,dataURL:'data:image/jpeg;base64,'+jpeg})===true;
 }});
}

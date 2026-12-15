const previewCache=new Map();
export function clearSharedPhotoCache(){previewCache.clear();}
export function bindSharedPhotoPreviews(root,load){
 const buttons=root.querySelectorAll('button[data-shared-photo]:not([data-preview-bound])');
 const observe='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){observe.unobserve(entry.target);void hydrate(entry.target);}
 },{rootMargin:'80px'}):null;
 async function hydrate(button){
  if(!button.isConnected||button.dataset.loading)return;
  button.dataset.loading='1';
  const id=button.dataset.sharedPhoto;
  try{
   let source=previewCache.get(id);
   if(!source){
    const value=(await load(id))?.jpeg;
    if(!/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value||''))return;
    if(!button.isConnected)return;
    source='data:image/jpeg;base64,'+value;
    if(previewCache.size>=24)previewCache.delete(previewCache.keys().next().value);
    previewCache.set(id,source);
   }
   if(!button.isConnected)return;
   const img=new Image();
   img.alt='';img.src=source;img.decoding='async';button.replaceChildren(img);
   button.dataset.ready='1';
   button.addEventListener('click',()=>showPhoto(source,button.dataset.caption||'Photo',{onClose:()=>button.focus()}),{once:false});
  }catch{if(button.isConnected)button.textContent='Load photo';}
  finally{delete button.dataset.loading;}
 }
 for(const button of buttons){
  button.dataset.previewBound='1';
  button.addEventListener('click',()=>{if(!button.dataset.ready)void hydrate(button);});
  if(observe)observe.observe(button);else void hydrate(button);
 }
}
function showPhoto(src,caption,{onClose}={}){
 const viewer=document.createElement('dialog');viewer.className='shared-photo-viewer';viewer.setAttribute('aria-label',caption);
 const pic=new Image();pic.src=src;pic.alt=caption;
 const bar=document.createElement('div'), label=document.createElement('span'), close=document.createElement('button');
 label.textContent=caption;close.type='button';close.textContent='Close';close.addEventListener('click',()=>viewer.close());
 bar.append(label,close);viewer.append(bar,pic);
 viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
 viewer.addEventListener('close',()=>{viewer.remove();onClose?.();},{once:true});
 document.body.append(viewer);viewer.showModal();
}

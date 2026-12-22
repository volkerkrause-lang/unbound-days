import {imageProfiles,optimiseImage,readImageData} from './image-optimisation.js?v=0.4.354';
import {aiPhotoButton,openAIPhotoSource} from './personal-ai-photo-source.js?v=0.4.354';
import {DESK_PRESETS,deskPreset,isDeskMode,composeDeskProps} from './desk-presets.js?v=0.4.354';
// Decorative desk layer; independent of notebook layout and cover personalisation.
const quickCaptureQuery=new URLSearchParams(location.search);
if(quickCaptureQuery.has('quickCapture')||['url','text','title'].some(key=>quickCaptureQuery.has(key))){
 document.body.classList.add('quick-capture-launch');
}else{
const KEY='unbound-desk-background-v1';
const dbName='unbound-desk-images';
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function storeImage(blob){const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').put(blob,'selected');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});db.close();}
async function readImage(){const db=await openDB();const result=await new Promise((resolve,reject)=>{const tx=db.transaction('images','readonly');const req=tx.objectStore('images').get('selected');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});db.close();return result;}
let imageURL,activeMode='wood',propsImage,propsClip,propsFrame=0;
const style=document.createElement('style');
style.textContent=`
body.desk-enabled{background:#dfc49d!important;background-image:url('a_clean_warmly_lit_top_down_angled_overhead_stil.webp')!important;background-size:cover!important;background-position:var(--desk-position,50% 50%)!important;background-attachment:fixed!important}
body.desk-custom{background-image:var(--desk-image)!important;background-size:cover!important;background-position:var(--desk-position,50% 50%)!important}
@media (min-width:768px) and (max-width:1200px) and (min-height:900px){body.desk-enabled:not(.desk-custom){background-size:auto 100dvh!important;background-position:76% center!important}}
body.desk-enabled:before{content:'';position:fixed;inset:0;pointer-events:none;background:linear-gradient(115deg,#fff9e62b,transparent 48%,#63401a16);z-index:0}
body.desk-enabled #app{isolation:isolate}
body.desk-enabled .desk-button{touch-action:manipulation}
@media(prefers-reduced-motion:reduce){body.desk-enabled{background-attachment:scroll!important}}
.desk-button{position:fixed;right:12px;bottom:calc(76px + env(safe-area-inset-bottom, 0px));z-index:2147483000;background:#fffaf0eF;border:1px solid #9c866b;border-radius:24px;padding:8px 13px;box-shadow:0 3px 12px #34241733;font:13px system-ui;cursor:pointer}
.desk-menu{position:fixed;right:12px;bottom:calc(120px + env(safe-area-inset-bottom, 0px));z-index:2147483001;background:#fffaf2;padding:16px;border-radius:12px;box-shadow:0 5px 24px #34241755;max-width:min(300px,calc(100vw - 24px));font:14px system-ui}
.desk-menu[hidden]{display:none!important}
.desk-menu label{display:block;margin:10px 0 4px}.desk-menu input[type=range]{width:100%}
.desk-menu button{display:block;padding:9px;margin:3px 0;width:100%;text-align:left;border-radius:6px;background:#eee4d6}
@media(max-width:700px){.desk-button{right:8px;bottom:calc(76px + env(safe-area-inset-bottom, 0px));padding:5px 8px;font-size:11px}}
`;
document.head.append(style);
const button=document.createElement('button');button.className='desk-button';button.textContent='Desk background';button.setAttribute('aria-label','Choose desk background');
const menu=document.createElement('div');menu.className='desk-menu';menu.hidden=true;
menu.innerHTML=`<strong>Desk background</strong><div class="desk-choices" role="group" aria-label="Desk photographs"><button type="button" class="desk-choice" data-desk="wood"><span class="desk-thumb desk-default-thumb" aria-hidden="true"></span><span><b>Light wooden table</b><small>Original sunlit desk</small></span></button>${DESK_PRESETS.map(p=>`<button type="button" class="desk-choice" data-desk="${p.id}"><span class="desk-thumb" data-surface="${p.surface}" style="background-color:${p.colour}" aria-hidden="true"><img alt="" data-props="${p.props}" loading="lazy"></span><span><b>${p.name}</b><small>${p.description}</small></span></button>`).join('')}</div><button data-desk="upload">Choose your own photograph</button>${aiPhotoButton('data-desk="ai"')}<button data-desk="none">No background</button><input type="file" accept="image/jpeg,image/png,image/webp" hidden><small>Desk objects stay realistically sized. On narrow screens the table may be cropped, just like a photograph.</small>`;
document.body.append(button,menu);
button.type='button';
button.className='quiet-button desk-button';
function mountDeskButton(){
  const controls=document.querySelector('.cover-controls');
  if(controls&&button.parentElement!==controls)controls.append(button);
}
const coverObserver=new MutationObserver(()=>{mountDeskButton();scheduleProps();});
coverObserver.observe(document.querySelector('#app')||document.body,{childList:true,subtree:true});
mountDeskButton();
style.textContent+=`
.desk-button{position:static!important;right:auto!important;bottom:auto!important;z-index:auto!important;background:transparent!important;border:inherit;box-shadow:inherit;font:inherit;padding:inherit;white-space:nowrap}
.cover-controls{display:flex!important;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap}
.cover-controls .desk-button{background:#f3eee4!important;border:1px solid #d4c8b7!important;border-radius:24px!important;padding:8px 13px!important;box-shadow:0 2px 5px #34241718!important;font:inherit!important;color:#50483f!important}
.cover-controls .quiet-button[data-action="gallery"]{background:#f3eee4!important;border:1px solid #d4c8b7!important;border-radius:24px!important;padding:8px 13px!important;box-shadow:0 2px 5px #34241718!important;color:#50483f!important}
.desk-menu{top:unset;bottom:calc(76px + env(safe-area-inset-bottom,0px));max-height:min(75vh,540px);overflow:auto}
@media(max-width:700px){.cover-controls{gap:6px}.cover-controls .desk-button,.cover-controls .quiet-button[data-action="gallery"]{padding:7px 10px!important;font-size:12px!important}.desk-menu{top:90px;bottom:auto;right:8px}}
`;
const input=menu.querySelector('input[type=file]');
const x={value:'50'},y={value:'50'};
function setPosition(){document.body.style.setProperty('--desk-position','50% 50%');}
setPosition();
function apply(mode,blob){if(!isDeskMode(mode))mode='wood';activeMode=mode;const preset=deskPreset(mode);document.body.classList.toggle('desk-preset',!!preset);if(preset){document.body.dataset.deskPreset=preset.id;document.body.style.setProperty('--desk-surface',`url("${preset.surface}")`);document.body.style.setProperty('--desk-surface-colour',preset.colour);document.body.style.setProperty('--desk-surface-ink',preset.ink);}else{delete document.body.dataset.deskPreset;for(const name of ['--desk-surface','--desk-surface-colour','--desk-surface-ink'])document.body.style.removeProperty(name);}for(const el of menu.querySelectorAll('[data-desk]'))if(isDeskMode(el.dataset.desk))el.setAttribute('aria-pressed',String(el.dataset.desk===mode));scheduleProps();if(imageURL){URL.revokeObjectURL(imageURL);imageURL=null;}if(mode!=='custom'||!blob)document.body.style.removeProperty('--desk-image');document.body.classList.toggle('desk-enabled',mode!=='none');document.body.classList.toggle('desk-custom',mode==='custom'&&!!blob);if(blob){imageURL=URL.createObjectURL(blob);document.body.style.setProperty('--desk-image',`url("${imageURL}")`);}try{localStorage.setItem(KEY,mode);}catch{}}
let lastRemote='';
let selectedData='';
async function ensureSelectedData(){if(selectedData)return;try{const saved=await readImage();if(saved){selectedData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(saved);});}}catch{}}
function broadcast(mode,data=''){if(mode==='custom'&&data)selectedData=data;const detail={mode,x:Number(x.value),y:Number(y.value)};lastRemote=JSON.stringify(detail);window.dispatchEvent(new CustomEvent('unbound:desk-change',{detail}));}
async function compactImage(file){return readImageData(await optimiseImage(file,imageProfiles.desk));}
window.addEventListener('unbound:desk-state',async e=>{const d=e.detail;if(!d||!isDeskMode(d.mode))return;const signature=JSON.stringify(d);if(signature===lastRemote)return;lastRemote=signature;setPosition();if(d.mode==='custom'&&typeof d.data==='string'&&d.data.startsWith('data:image/jpeg;base64,')&&d.data.length<2200000){try{const blob=await(await fetch(d.data)).blob();await storeImage(blob);selectedData=d.data;apply('custom',blob);}catch{}}else if(d.mode==='custom'){try{const local=await readImage();apply(local?'custom':'wood',local);}catch{apply('wood');}}else apply(d.mode);});
function toggleMenu(){menu.hidden=!menu.hidden;if(!menu.hidden)loadDeskThumbnails();const expanded=String(!menu.hidden);button.setAttribute('aria-expanded',expanded);}
button.onclick=toggleMenu;
menu.onclick=e=>{const action=e.target.closest('[data-desk]')?.dataset.desk;if(!action)return;if(action==='upload'){input.click();return;}
 if(action==='ai'){
  const prior=lastRemote;
  openAIPhotoSource({title:'Create a desk background',isActive:()=>!menu.hidden&&lastRemote===prior,
   onPhoto:async({file,dataURL})=>{
    await storeImage(file);
    if(menu.hidden||lastRemote!==prior)return false;
    apply('custom',file);broadcast('custom',dataURL);menu.hidden=true;button.setAttribute('aria-expanded','false');return true;
   }});
  return;
 }
 if(!isDeskMode(action))return;apply(action);broadcast(action);menu.hidden=true;button.setAttribute('aria-expanded','false');};
input.onchange=async()=>{const file=input.files?.[0];if(!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){alert('Choose a JPG, PNG or WebP image smaller than 12 MB.');return;}try{let blob=file;try{const data=await compactImage(file);blob=await(await fetch(data)).blob();}catch(error){console.warn('Desk photo compression unavailable; using original photograph',error);}apply('custom',blob);try{await storeImage(blob);}catch(error){console.warn('Desk photo storage unavailable; showing photo for this session',error);window.alert('Your photograph is displayed, but this browser could not save it permanently. It may disappear after refresh.');}broadcast('custom');menu.hidden=true;button.setAttribute('aria-expanded','false');}catch(error){console.error('Desk background upload failed',error);alert('Could not display this photograph: '+(error?.message||String(error)));}input.value='';};
document.addEventListener('click',e=>{if(!menu.contains(e.target)&&e.target!==button&&!e.target.closest?.('.personal-ai-dialog')){menu.hidden=true;button.setAttribute('aria-expanded','false');}});
(async()=>{let mode='wood';try{mode=localStorage.getItem(KEY)||'wood';}catch{}if(mode==='custom'){try{const blob=await readImage();apply(blob?'custom':'wood',blob);if(blob)await ensureSelectedData();}catch{apply('wood');}}else apply(mode);window.dispatchEvent(new Event('unbound:desk-request'));})();
style.textContent+=`
.cover-controls .desk-button,.cover-controls .quiet-button[data-action="gallery"]{background:rgba(244,238,228,.72)!important;border:1px solid rgba(110,91,72,.22)!important;color:#544a40!important;box-shadow:0 1px 3px #34241712!important;font-size:12px!important;font-weight:400!important;padding:6px 10px!important}
.cover-controls .desk-button:hover,.cover-controls .quiet-button[data-action="gallery"]:hover{background:rgba(244,238,228,.92)!important}
`;
style.textContent+=`
html,body{max-width:100%;overflow-x:clip}
body.desk-enabled{background-repeat:no-repeat!important}
.cover-controls{max-width:100%;box-sizing:border-box;min-width:0}
@media(max-width:700px){.cover-controls{width:100%;justify-content:flex-end!important;padding-inline:8px;gap:6px!important}.cover-controls .desk-button,.cover-controls .quiet-button[data-action="gallery"]{max-width:calc(50vw - 14px);font-size:clamp(10px,2.7vw,12px)!important;padding:6px 8px!important;white-space:normal;line-height:1.25}.desk-menu{max-width:calc(100vw - 16px);box-sizing:border-box}}
`;
style.textContent+=`
@media(max-width:700px){body.desk-enabled:not(.desk-custom){background-position:85% 50%!important}}
`;
style.textContent+=`
body.desk-enabled:not(.desk-custom) .cover-scene{isolation:isolate;background:transparent!important}
body.desk-enabled:not(.desk-custom) .cover-scene::before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background-image:url("./a_clean_warmly_lit_top_down_angled_overhead_stil.webp");background-repeat:no-repeat;background-size:cover;background-position:center center}
@media(max-width:700px){body.desk-enabled:not(.desk-custom) .cover-scene::before{background-position:85% center}}
`;
style.textContent+=`
body.desk-enabled:not(.desk-custom) .cover-scene>.cover-book,body.desk-enabled:not(.desk-custom) .cover-scene>.cover-controls{position:relative;z-index:1}
body.desk-enabled:not(.desk-custom) .cover-scene>.cover-controls{position:absolute;z-index:5}
`;
style.textContent+=`
body.desk-enabled .cover-scene{background-color:#dfc49d!important;background-image:url("./a_clean_warmly_lit_top_down_angled_overhead_stil.webp")!important;background-size:cover!important;background-position:var(--desk-position,50% 50%)!important;background-repeat:no-repeat!important}
body.desk-enabled.desk-custom .cover-scene{background-image:var(--desk-image)!important}
body.desk-enabled .cover-scene::before{content:none!important;display:none!important}
@media(max-width:700px){body.desk-enabled:not(.desk-custom) .cover-scene{background-position:85% center!important}}
`;

// Only request the additional photo pairs when chosen or when browsing
// the picker. A selected scene is warmed in the existing artwork cache.
function loadDeskThumbnails(){
 for(const span of menu.querySelectorAll('[data-surface]')){
  span.style.backgroundImage=`url("${span.dataset.surface}")`;
  const img=span.querySelector('[data-props]');
  if(img&&!img.hasAttribute('src'))img.src=img.dataset.props;
 }
}
function scheduleProps(){
 if(propsFrame)return;
 propsFrame=requestAnimationFrame(()=>{propsFrame=0;renderProps();});
}
function renderProps(){
 const scene=document.querySelector('#app > .cover-scene'),preset=deskPreset(activeMode);
 if(!scene||!preset){propsClip?.remove();propsImage=propsClip=undefined;return;}
 if(!propsImage||propsClip?.parentNode!==scene||propsImage.dataset.preset!==preset.id){
  propsClip?.remove();
  const clip=document.createElement('div');clip.className='desk-preset-clip';clip.setAttribute('aria-hidden','true');clip.hidden=true;
  const img=document.createElement('img');
  img.className='desk-preset-props';img.alt='';img.setAttribute('aria-hidden','true');img.dataset.preset=preset.id;
  img.addEventListener('load',scheduleProps);img.addEventListener('error',()=>{clip.hidden=true;});
  img.src=preset.props;propsImage=img;propsClip=clip;clip.append(img);scene.append(clip);
  for(const url of [preset.surface,preset.props])navigator.serviceWorker?.ready.then(reg=>reg.active?.postMessage({type:'CACHE_ACTIVE_COVER',url})).catch(()=>{});
 }
 const img=propsImage,clip=propsClip;
 if(!img.naturalWidth||!img.naturalHeight)return;
 const sceneRect=scene.getBoundingClientRect();
 const bounds={left:0,right:innerWidth,top:Math.max(0,sceneRect.top),bottom:innerHeight};
 const obstacles=[...scene.querySelectorAll(':scope > .cover-book,:scope > .cover-controls,.cover-tab,.ribbon,.cover-bookmarks,.binding-rear,.page-block')].map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0);
 const header=document.querySelector('.app-bar')?.getBoundingClientRect();if(header)obstacles.push(header);
 const book=scene.querySelector(':scope > .cover-book')?.getBoundingClientRect();
 const narrow=innerWidth<768&&innerHeight>innerWidth;
 const position=composeDeskProps(bounds,obstacles,img.naturalWidth/img.naturalHeight,{bookWidth:book?Math.min(book.width,book.height*.84):0,gap:narrow?9:14,minVisible:narrow?.28:.24,preferBottom:innerHeight>innerWidth});
 if(!position){clip.hidden=true;return;}
 // The wrapper is wholly in a safe free area. The photograph remains at its
 // natural relative scale, with any excess cropped only by an outer edge.
 clip.style.left=`${position.left-sceneRect.left-scene.clientLeft}px`;
 clip.style.top=`${position.top-sceneRect.top-scene.clientTop}px`;
 clip.style.width=`${position.width}px`;clip.style.height=`${position.height}px`;
 clip.dataset.cropped=String(position.cropped);
 img.style.left=`${position.imageLeft}px`;img.style.top=`${position.imageTop}px`;
 img.style.width=`${position.imageWidth}px`;img.style.height=`${position.imageHeight}px`;img.style.transform=position.flipX?'scaleX(-1)':'none';clip.hidden=false;
}
window.addEventListener('resize',scheduleProps,{passive:true});
window.visualViewport?.addEventListener('resize',scheduleProps,{passive:true});
document.addEventListener('visibilitychange',scheduleProps);
const resizeProps=new ResizeObserver(scheduleProps);
resizeProps.observe(document.body);
navigator.serviceWorker?.addEventListener('controllerchange',scheduleProps);

const deskAsset='./a_clean_warmly_lit_top_down_angled_overhead_stil.webp';
let deskAssetStatus='pending';
const deskNotice=document.createElement('small');
deskNotice.setAttribute('role','status');
deskNotice.style.cssText='display:block;margin-top:7px;color:#805126;overflow-wrap:anywhere';
menu.append(deskNotice);
const deskProbe=new Image();
deskProbe.onload=()=>{deskAssetStatus='ready';deskNotice.textContent='';};
deskProbe.onerror=()=>{deskAssetStatus='missing';deskNotice.textContent='The built-in desk photograph could not be loaded. The image file may be missing from the published site.';};
// The desk is already requested by the visible page. Check its availability
// only when the user opens the background menu, using the cached canonical URL.
button.addEventListener('click',()=>{if(!deskProbe.hasAttribute('src'))deskProbe.src=deskAsset;});
const oldMenuClick=menu.onclick;
menu.onclick=e=>{oldMenuClick(e);if(e.target.closest('[data-desk="wood"]')&&deskAssetStatus==='missing'){menu.hidden=false;deskNotice.textContent='The built-in desk photograph is not available at '+deskAsset;}};
style.textContent+=`
@media(max-width:700px){
 body.desk-enabled:not(.desk-custom){background-size:auto 180%!important;background-position:left center!important}
 body.desk-enabled:not(.desk-custom) .cover-scene{
  background-size:auto 180%!important;
  background-position:left center!important;
 }
}
`;
style.textContent+=`
@media (orientation:landscape) and (min-width:768px) and (min-height:521px){
 body.desk-enabled .cover-scene>.cover-book{
  left:clamp(-220px,-14vw,-90px);
 }
}
`;

/* Keep one continuous desk photo behind the cover in landscape. */
style.textContent+=`
@media (max-width:767px) and (orientation:portrait){
 body.desk-enabled:not(.desk-custom){background-size:auto 100dvh!important;background-position:40% center!important;background-repeat:no-repeat!important;background-attachment:scroll!important}
 body.desk-enabled:not(.desk-custom) .cover-scene{background-size:auto 100%!important;background-position:40% center!important;background-repeat:no-repeat!important}
}
@media (orientation:landscape) and (min-height:521px) and (max-height:1000px){
 body.desk-enabled:not(.desk-custom){background-size:auto 340dvh!important;background-position:28% center!important;background-repeat:no-repeat!important;background-attachment:scroll!important}
 body.desk-enabled:not(.desk-custom) .cover-scene{background:transparent!important}
 .cover-scene{overflow:visible!important}
 .cover-tab{right:-60px;width:63px;height:82px;font-size:14px}
 .cover-tab[data-section="calendar"]{top:28px}.cover-tab[data-section="goals"]{top:125px}.cover-tab[data-section="launchpad"]{top:222px}
 .cover-controls{top:8px;right:10px;gap:6px}.cover-controls .quiet-button{padding:6px 10px;font-size:11px}
 .ribbon{bottom:-32px;height:52px}
}
@media (orientation:landscape) and (min-height:521px) and (max-height:1000px) and (max-width:767px){
 .cover-scene{height:calc(100dvh - 115px)!important;min-height:0!important}
 .cover-scene>.cover-book{height:min(72dvh,calc(100dvh - 150px))!important}
}
@media (orientation:landscape) and (min-height:521px) and (max-height:1000px) and (min-width:768px){
 .cover-scene{height:100%!important;min-height:0!important}
 .cover-scene>.cover-book{height:min(72dvh,100%)!important}
}
`;

/* Restore the full desk composition on tablet and desktop. */
style.textContent+=`@media (min-width:768px) and (orientation:landscape) and (min-height:521px){body.desk-enabled:not(.desk-custom){background-size:cover!important;background-position:50% 50%!important;background-attachment:fixed!important}body.desk-enabled:not(.desk-custom) .cover-scene{background-color:#dfc49d!important;background-image:url("./a_clean_warmly_lit_top_down_angled_overhead_stil.webp")!important;background-size:cover!important;background-position:50% 50%!important;background-repeat:no-repeat!important}.cover-scene{overflow:visible!important}.cover-scene>.cover-book{height:min(72dvh,100%)!important}}@media (min-height:900px) and (min-width:768px) and (max-width:1100px){body.desk-enabled:not(.desk-custom){background-size:auto 100dvh!important;background-position:73% center!important;background-repeat:no-repeat!important;background-attachment:scroll!important}body.desk-enabled:not(.desk-custom) .cover-scene{background-color:#dfc49d!important;background-image:url("./a_clean_warmly_lit_top_down_angled_overhead_stil.webp")!important;background-size:auto 100%!important;background-position:73% center!important;background-repeat:no-repeat!important}}`;

/* Use one full-screen photograph on tablet and desktop, without a second crop inside the cover scene. */
style.textContent+=`@media (min-width:768px){body.desk-enabled:not(.desk-custom){background-size:cover!important;background-position:center center!important;background-repeat:no-repeat!important}body.desk-enabled:not(.desk-custom) .cover-scene{background:transparent!important}}@media (min-height:900px) and (min-width:768px) and (max-width:1100px){body.desk-enabled:not(.desk-custom){background-size:auto 100dvh!important;background-position:73% center!important;background-repeat:no-repeat!important;background-attachment:scroll!important}}`;
// Preset layers use one seamless full-screen surface; the original photo and
// custom upload CSS above are deliberately preserved.
style.textContent+=`
body.desk-enabled.desk-preset:not(.desk-custom){
 background-color:var(--desk-surface-colour)!important;
 background-image:var(--desk-surface)!important;
 background-size:cover!important;
 background-position:center center!important;
 background-repeat:no-repeat!important;
}
body.desk-enabled.desk-preset:not(.desk-custom) .cover-scene{
 background:transparent!important;
 isolation:isolate;overflow:visible!important;
}
body.desk-enabled.desk-preset:before{background:none}
body.desk-enabled.desk-preset .desk-preset-clip{position:absolute;z-index:0;pointer-events:none;overflow:visible}
body.desk-enabled.desk-preset .desk-preset-clip[data-cropped=true]{overflow:hidden}
body.desk-enabled.desk-preset .desk-preset-props{position:absolute;display:block;max-width:none;max-height:none;object-fit:contain;pointer-events:none;filter:drop-shadow(2px 5px 6px #160d0440)}
.desk-preset-clip[hidden]{display:none!important}
body.desk-enabled.desk-preset:has(#app > .cover-scene) .app-bar :is(.brand,.brand-symbol,.beta,.text-action,#save-status,.icon-button){color:var(--desk-surface-ink)!important;text-shadow:none}
@media (orientation:portrait) and (max-width:767px){
 body.desk-enabled.desk-preset:has(#app > .cover-scene) .app-bar :is(.brand,.brand-symbol,.beta,.text-action,#save-status,.icon-button){color:#fff7e4!important}
}
@media (orientation:landscape) and (max-height:520px) and (max-width:1100px){
 body.desk-enabled.desk-preset:has(#app > .cover-scene) .app-bar :is(.brand,.brand-symbol,.beta,.text-action,#save-status,.icon-button){color:#36291f!important}
}
.desk-menu{width:min(340px,calc(100vw - 16px));max-width:min(340px,calc(100vw - 16px));box-sizing:border-box}
.desk-menu .desk-choice{display:grid;grid-template-columns:78px minmax(0,1fr);align-items:center;gap:11px;padding:6px;border:1px solid #d8c9b5;background:#faf4e9;min-height:64px}
.desk-menu .desk-choice[aria-pressed=true]{border:2px solid #946b3f;background:#f2e0c8;padding:5px}
.desk-choice b{display:block;font-size:13px;color:#433126}
.desk-choice small{display:block;font-size:11px;color:#745d49;margin-top:4px;line-height:1.3}
.desk-thumb{display:flex;align-items:center;justify-content:flex-end;height:52px;border-radius:4px;background-size:cover;background-position:center;overflow:hidden}
.desk-default-thumb{background-image:url("./a_clean_warmly_lit_top_down_angled_overhead_stil.webp");background-position:right center}
.desk-thumb img{max-height:48px;max-width:64px;object-fit:contain;padding:2px}
.desk-thumb img:not([src]){display:none}
`;
}

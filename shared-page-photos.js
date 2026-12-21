import {imageProfiles,optimiseImage,optimiseDecodedImage,readImageData} from './image-optimisation.js?v=0.4.333';
async function jpegData(blob){
 const data=(await readImageData(blob)).split(',')[1];
 if(!data?.startsWith('/9j/')||data.length>245760)throw Error('This photo is too large. Try a smaller one.');
 return data;
}
export async function compactSharedPhoto(file){
 return jpegData(await optimiseImage(file,imageProfiles.shared));
}

// Load only on Save, in the user's browser. No server proxy, credentials,
// remote URL stored in the note, or requests from recipients' devices.
export async function compactSharedWebPhoto(raw){
 let url;
 try{url=new URL(raw);}catch{throw Error('Paste a direct HTTPS image link, not a search result page.');}
 const host=url.hostname.replace(/\.$/,'');
 if(url.protocol!=='https:'||url.port||url.username||url.password||host.indexOf('.')<1||!/^[a-z0-9.-]+\.[a-z][a-z0-9-]*$/i.test(host)||/\.(?:local|localhost|internal|test|invalid|lan|home|intranet)$/i.test(host))
  throw Error('Use a public HTTPS image link, or choose a saved photo.');
 const image=new Image();image.crossOrigin='anonymous';image.referrerPolicy='no-referrer';
 try{
  await new Promise((ok,no)=>{
   const clear=()=>{clearTimeout(timer);image.onload=image.onerror=null;};
   const fail=()=>{clear();no(Error('This site won’t let Unbound import the image directly. Save it in your browser and choose Photos or files instead.'));};
   const timer=setTimeout(fail,12000);
   image.onload=()=>{clear();ok();};image.onerror=fail;image.src=url.href;
  });
  return await jpegData(await optimiseDecodedImage(image,imageProfiles.shared));
 }finally{image.src='';}
}


// Reuse the existing compressed JPEG exactly; web recipe images are copied
// only after the owner explicitly chooses to create a shared checklist.
export function existingCoverJpeg(photo){
 const match=typeof photo==='string'&&photo.match(/^data:image\/jpeg;base64,(\/9j\/[A-Za-z0-9+/]*={0,2})$/u);
 return match&&match[1].length>=16&&match[1].length<=245760&&match[1].length%4===0?match[1]:'';
}
export const defaultShoppingCoverURL=new URL('./assets/planner-art/shopping-list.webp',import.meta.url).href;
export async function checklistCoverJpeg(photo){
 if(!photo)return '';
 // The built-in illustration is a known local asset, not a user-provided URL.
 if(photo===defaultShoppingCoverURL){
  const response=await fetch(defaultShoppingCoverURL,{credentials:'same-origin'});
  if(!response.ok)throw Error('The shopping illustration could not load.');
  return await compactSharedPhoto(await response.blob());
 }
 const jpeg=existingCoverJpeg(photo);
 return jpeg||await compactSharedWebPhoto(photo);
}

// Cover presentation is a display-only preference on this browser.
// Never rewrite the JPEG, change the share link, or send extra cloud requests.
const coverDisplayMemory=new Map();
const coverScope=scope=>scope==='shopping'?'shopping':'shared';
const coverDisplayKey=scope=>'unbound-cover-display:'+coverScope(scope);
export function normaliseCoverDisplay(value){return value==='banner'?'banner':'full';}
export function coverDisplayPreference(scope){
 const key=coverDisplayKey(scope);
 if(coverDisplayMemory.has(key))return coverDisplayMemory.get(key);
 try{return normaliseCoverDisplay(globalThis.localStorage?.getItem(key));}catch{return 'full';}
}
export function coverDisplayMarkup(imageMarkup,scope){
 const kind=coverScope(scope),mode=kind==='shopping'?'full':coverDisplayPreference(kind);
 return `<div class="list-cover-display" data-cover-display-scope="${kind}" data-cover-display-mode="${mode}">${imageMarkup}${kind==='shopping'?'':`<label class="list-cover-choice">Cover display <select data-cover-display-select aria-label="Cover display"><option value="full" ${mode==='full'?'selected':''}>Full image</option><option value="banner" ${mode==='banner'?'selected':''}>Cropped banner</option></select></label>`} </div>`;
}
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('change',event=>{
 const select=event.target;
 if(!select.matches?.('[data-cover-display-select]'))return;
 const frame=select.closest('[data-cover-display-scope]');
 if(!frame)return;
 const mode=normaliseCoverDisplay(select.value),scope=coverScope(frame.dataset.coverDisplayScope),key=coverDisplayKey(scope);
 coverDisplayMemory.set(key,mode);
 try{globalThis.localStorage?.setItem(key,mode);}catch{}
 frame.dataset.coverDisplayMode=mode;
});

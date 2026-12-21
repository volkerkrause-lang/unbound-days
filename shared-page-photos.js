import {imageProfiles,optimiseImage,optimiseDecodedImage,readImageData} from './image-optimisation.js?v=0.4.316';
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

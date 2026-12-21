// One bounded browser-side encoder. Existing stored images and backup formats
// are never rewritten. JPEG-only callers (shared notes/RPCs) keep that contract.
export const imageProfiles=Object.freeze({
 shared:Object.freeze({dimension:1280,bytes:184320,format:'image/jpeg',quality:.84,minimum:640}),
 cover:Object.freeze({dimension:1600,bytes:307200,quality:.88,minimum:1000}),
 illustration:Object.freeze({dimension:1800,bytes:409600,quality:.9,minimum:1000}),
 attachment:Object.freeze({dimension:2200,bytes:768000,quality:.9,minimum:1400}),
 desk:Object.freeze({dimension:1600,bytes:307200,format:'image/jpeg',quality:.85,minimum:1000})
});
const raster=/^image\/(jpeg|png|webp|avif|heic|heif)$/i;
export function imageDimensions(width,height,max){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||width*height>85_000_000||!Number.isFinite(max)||max<1)throw Error('Choose a smaller photo.');
 const scale=Math.min(1,max/Math.max(width,height));
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
export const readImageData=file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('This image could not be read.'));reader.readAsDataURL(file);});
const encode=(canvas,type,quality)=>new Promise(resolve=>canvas.toBlob(resolve,type,quality));
export async function optimiseDecodedImage(image,profile=imageProfiles.illustration){
 const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
 imageDimensions(w,h,profile.dimension); // reject unsafe decoded pixel counts
 const canvas=document.createElement('canvas'),jpeg=profile.format==='image/jpeg';
 const ctx=canvas.getContext('2d',{alpha:!jpeg});if(!ctx)throw Error('Photo processing is unavailable on this device.');
 try{
  for(let max=profile.dimension;;max=Math.max(profile.minimum,Math.floor(max*.8))){
   const size=imageDimensions(w,h,max);canvas.width=size.width;canvas.height=size.height;
   if(jpeg){ctx.fillStyle='#fff';ctx.fillRect(0,0,size.width,size.height);}
   ctx.drawImage(image,0,0,size.width,size.height);
   // Canvas output discards source metadata. WebP supports transparency;
   // fallback to PNG (not opaque JPEG) when WebP encoding is unsupported.
   for(const quality of [profile.quality,Math.max(.68,profile.quality-.1),.65]){
    let blob=await encode(canvas,jpeg?'image/jpeg':'image/webp',quality);
    if(!blob||blob.type!==(jpeg?'image/jpeg':'image/webp')){
     if(jpeg)throw Error('JPEG export is unavailable on this device.');
     blob=await encode(canvas,'image/png');
    }
    if(blob?.size&&blob.size<=profile.bytes)return blob;
    if(blob?.type==='image/png')break; // PNG quality argument is ignored
   }
   if(max<=profile.minimum)break;
  }
  throw Error('This photo is too detailed to fit safely. Choose a smaller image.');
 }finally{canvas.width=canvas.height=1;}
}
export async function optimiseImage(file,profile=imageProfiles.illustration,{preserveOriginal=false}={}){
 if(!file||!Number.isFinite(file.size)||file.size<=0||file.size>16*1024*1024)throw Error('Choose a photo under 16 MB.');
 // Do not turn animated GIFs into stills, except where an existing JPEG-only
 // destination already deliberately creates a static photograph.
 if(preserveOriginal||(!profile.format&&file.type==='image/gif')){
  if(file.size>profile.bytes)throw Error('Choose a smaller original or animated image.');
  if(!raster.test(file.type)&&file.type!=='image/gif')throw Error('Choose a supported image.');
  return file;
 }
 if(!raster.test(file.type)&&file.type!=='image/gif')throw Error('Choose a JPEG, PNG or supported photo.');
 const object=URL.createObjectURL(file);
 try{
  const image=new Image();
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('This photo could not be opened. Try a JPEG or PNG.'));image.src=object;});
  const blob=await optimiseDecodedImage(image,profile);
  // Re-encoding discards source metadata while using the browser's decoded orientation.
  return blob;
 }finally{URL.revokeObjectURL(object);}
}

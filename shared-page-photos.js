export async function compactSharedPhoto(file){
 if(!file||!/^image\/(jpeg|png|webp|avif|heic|heif|gif)$/i.test(file.type)||file.size>16*1024*1024)throw Error('Choose a photo under 16 MB.');
 const object=URL.createObjectURL(file);
 try{
  const image=new Image();
  await new Promise((ok,no)=>{image.onload=ok;image.onerror=()=>no(Error('This photo could not be opened. Try a JPEG or PNG.'));image.src=object;});
  if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>85_000_000)throw Error('Choose a smaller photo.');
  const canvas=document.createElement('canvas');
  for(const limit of [1280,1000,800,640]){
   const scale=Math.min(1,limit/Math.max(image.naturalWidth,image.naturalHeight));canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
   const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Photo processing is unavailable on this device.');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
   const data=canvas.toDataURL('image/jpeg',.77).split(',')[1];
   if(data?.startsWith('/9j/')&&data.length<=245760)return data;
  }
  throw Error('This photo is too large. Try a smaller one.');
 }finally{URL.revokeObjectURL(object);}
}

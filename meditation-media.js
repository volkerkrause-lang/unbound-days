// Media stays in a standalone, account-scoped IndexedDB store on the device.
// No file contents or URLs are written into notebook entries or Supabase.
const LIMITS={video:48*1024*1024,audio:25*1024*1024};
const types={video:new Set(['video/mp4','video/webm','video/quicktime','video/ogg']),audio:new Set(['audio/mpeg','audio/mp4','audio/x-m4a','audio/wav','audio/x-wav','audio/ogg','audio/webm','audio/aac'])};
export function validateMeditationFile(file,kind){
 if(!file||!types[kind]?.has(file.type)||!Number.isSafeInteger(file.size)||file.size<1||file.size>LIMITS[kind])throw Error(kind==='video'?'Choose a playable MP4 or WebM video under 48 MB.':'Choose a playable MP3, M4A, WAV or Ogg recording under 25 MB.');
 return file;
}
export function meditationMediaStore(scope){
 const open=()=>new Promise((resolve,reject)=>{const req=indexedDB.open('ringbound-meditation-media-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('media');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
 const key=(kind,id)=>JSON.stringify([scope,kind,id]);
 const tx=async(mode,action)=>{const db=await open();return new Promise((resolve,reject)=>{const t=db.transaction('media',mode),s=t.objectStore('media');let req;try{req=action(s)}catch(e){db.close();reject(e);return;}t.oncomplete=()=>{db.close();resolve(req?.result)};t.onabort=t.onerror=()=>{db.close();reject(t.error||Error('Device storage unavailable.'))};});};
 return {get:(kind,id)=>tx('readonly',s=>s.get(key(kind,id))),put:(kind,id,file,duration)=>tx('readwrite',s=>s.put({file:validateMeditationFile(file,kind),name:file.name||kind,type:file.type,size:file.size,duration:Number.isFinite(duration)&&duration>0?duration:null},key(kind,id))),remove:(kind,id)=>tx('readwrite',s=>s.delete(key(kind,id)))};
}
export async function verifyMediaPlayback(file,kind){
 validateMeditationFile(file,kind);
 const element=document.createElement(kind),url=URL.createObjectURL(file);
 try{
  await new Promise((resolve,reject)=>{
   let settled=false;
   const timer=setTimeout(()=>finish(new Error('This browser could not read the media. Try MP4 or MP3.')),15000);
   const finish=error=>{if(settled)return;settled=true;clearTimeout(timer);element.onloadedmetadata=element.ondurationchange=element.onerror=null;error?reject(error):resolve();};
   const ready=()=>{if(Number.isFinite(element.duration)&&element.duration>0)finish();};
   element.preload='metadata';element.onloadedmetadata=element.ondurationchange=ready;
   element.onerror=()=>finish(new Error('This browser cannot play that file. Try MP4 or MP3.'));element.src=url;element.load();ready();
  });
  if(kind==='audio'&&element.duration>3600)throw Error('Choose a recording no longer than one hour.');
  return element.duration;
 }finally{element.removeAttribute('src');element.load();URL.revokeObjectURL(url);}
}

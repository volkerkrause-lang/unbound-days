// Flashcards Deluxe attachments are read only from the archive the user selects.
export const LEARNING_MEDIA_ZIP_LIMIT=20*1024**2;
const FILE_LIMIT=409600, TOTAL_LIMIT=3*1024**2, MAX_ENTRIES=5000;
const utf8=new TextDecoder('utf-8',{fatal:true});
const fail=message=>{throw Error(message);};
const cleanPath=name=>{
 if(!name||name.length>1024||/[\x00-\x1f\x7f:\\]/.test(name))return '';
 const parts=name.normalize('NFC').split('/');
 return parts.every(x=>x&&x!=='.'&&x!=='..')?parts.join('/'):'';
};
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const crcTable=Uint32Array.from({length:256},(_,i)=>{
 for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);
 return i;
});
const crc32=bytes=>{
 let crc=-1;
 for(const b of bytes)crc=(crc>>>8)^crcTable[(crc^b)&255];
 return (crc^-1)>>>0;
};
function entriesIn(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 let end=bytes.length-22;
 for(;end>=Math.max(0,bytes.length-65557);end--){
  if(u32(end)===0x06054b50&&end+22+u16(end+20)===bytes.length)break;
 }
 if(end<Math.max(0,bytes.length-65557))fail('No valid ZIP directory was found.');
 const count=u16(end+10),size=u32(end+12),start=u32(end+16);
 if(u16(end+4)||u16(end+6)||u16(end+8)!==count||count===65535||size===0xffffffff||start===0xffffffff||(end>=20&&u32(end-20)===0x07064b50))
  fail('Split or ZIP64 archives are not supported. Create a regular ZIP.');
 if(count>MAX_ENTRIES||start+size!==end)fail('The ZIP directory is too large or inconsistent.');
 const entries=[];
 let ignored=0,i=start;
 for(let n=0;n<count;n++){
  if(i+46>end||u32(i)!==0x02014b50)fail('The ZIP directory is damaged.');
  const flags=u16(i+8),method=u16(i+10),crc=u32(i+16),packed=u32(i+20),length=u32(i+24);
  const nameLen=u16(i+28),extraLen=u16(i+30),commentLen=u16(i+32),offset=u32(i+42);
  const disk=u16(i+34),unixType=(u32(i+38)>>>16)&0xf000;
  const next=i+46+nameLen+extraLen+commentLen;
  if(next>end||disk||packed===0xffffffff||length===0xffffffff||offset===0xffffffff)fail('The ZIP has unsupported or truncated entries.');
  const raw=bytes.subarray(i+46,i+46+nameLen);
  i=next;
  let path='';
  try{path=utf8.decode(raw);}catch{ignored++;continue;}
  if(path.endsWith('/')&&cleanPath(path.slice(0,-1)))continue;
  const name=cleanPath(path);
  if(!name||unixType===0xa000){ignored++;continue;}
  if(name.startsWith('__MACOSX/')||name.split('/').at(-1).startsWith('._'))continue;
  entries.push({flags,method,crc,packed,length,offset,raw,name});
 }
 if(i!==end)fail('The ZIP directory contains unexpected data.');
 return {entries,ignored,compressedFile(entry){
  const {offset,flags,method,packed,length,crc,raw}=entry;
  if(flags&0x2041)fail('encrypted media');
  if(flags&~0x080e||![0,8].includes(method))fail('unsupported compression');
  if(!length||length>FILE_LIMIT)fail('empty file or over 400 kB');
  if(packed>FILE_LIMIT+65536)fail('compressed member is too large');
  if(!packed||offset+30>start||u32(offset)!==0x04034b50||u16(offset+6)!==flags||u16(offset+8)!==method)
   fail('inconsistent ZIP file header');
  const localLen=u16(offset+26),fileStart=offset+30+localLen+u16(offset+28);
  if(fileStart+packed>start||localLen!==raw.length||!equal(raw,bytes.subarray(offset+30,offset+30+localLen)))fail('inconsistent ZIP member name or size');
  if(!(flags&8)&&(u32(offset+14)!==crc||u32(offset+18)!==packed||u32(offset+22)!==length))fail('inconsistent ZIP sizes or checksum');
  return bytes.subarray(fileStart,fileStart+packed);
 }};
}
async function inflate(compressed,size){
 if(typeof DecompressionStream!=='function')fail('this browser cannot decompress this ZIP');
 let stream;
 try{stream=new DecompressionStream('deflate-raw');}catch{fail('this browser cannot decompress this ZIP');}
 // Feed small slices so the inflater cannot buffer the expansion of a
 // large compressed chunk before the declared-size check can cancel it.
 let inputOffset=0;
 const input=new ReadableStream({pull(controller){
  const end=Math.min(inputOffset+2048,compressed.length);
  controller.enqueue(compressed.subarray(inputOffset,end));
  inputOffset=end;
  if(end===compressed.length)controller.close();
 }});
 const reader=input.pipeThrough(stream).getReader();
 const result=new Uint8Array(size);
 let offset=0,complete=false;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done){complete=true;break;}
   if(offset+value.length>size)fail('expanded size exceeds the ZIP record');
   result.set(value,offset);offset+=value.length;
  }
 }finally{
  if(!complete)await reader.cancel().catch(()=>{});
  reader.releaseLock();
 }
 if(offset!==size)fail('expanded size does not match the ZIP record');
 return result;
}
const at=(bytes,offset,...expected)=>expected.every((v,i)=>bytes[offset+i]===v);
const str=(bytes,offset,s)=>at(bytes,offset,...Array.from(s,c=>c.charCodeAt(0)));
function mediaType(kind,bytes){
 if(kind==='picture'){
  if(at(bytes,0,0x89,0x50,0x4e,0x47,13,10,26,10))return 'image/png';
  if(at(bytes,0,0xff,0xd8,0xff))return 'image/jpeg';
  if(str(bytes,0,'GIF87a')||str(bytes,0,'GIF89a'))return 'image/gif';
  if(str(bytes,0,'RIFF')&&str(bytes,8,'WEBP'))return 'image/webp';
 }else{
  if(str(bytes,0,'RIFF')&&str(bytes,8,'WAVE'))return 'audio/wav';
  if(str(bytes,0,'OggS'))return 'audio/ogg';
  if(str(bytes,4,'ftyp')&&['M4A ','M4B ','mp41','mp42','isom'].some(brand=>str(bytes,8,brand)))return 'audio/mp4';
  if(at(bytes,0,0x1a,0x45,0xdf,0xa3)&&str(bytes,24,'webm'))return 'audio/webm';
  if(bytes[0]===0xff&&(bytes[1]&0xf6)===0xf0)return 'audio/aac';
  if(str(bytes,0,'ID3')||(bytes[0]===0xff&&(bytes[1]&0xe6)===0xe2))return 'audio/mpeg';
 }
 return '';
}
function dataURL(type,bytes){
 let binary='';
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return 'data:'+type+';base64,'+btoa(binary);
}
export async function readLearningMediaZip(input,mediaRefs){
 const assets=new Map(),warnings=[];
 let omitted=0;
 const warn=message=>warnings.length<25?warnings.push(message):omitted++;
 try{
  const bytes=input instanceof Uint8Array?input:input instanceof ArrayBuffer?new Uint8Array(input):null;
  if(!bytes||bytes.length<22)fail('Choose a valid media ZIP.');
  if(bytes.length>LEARNING_MEDIA_ZIP_LIMIT)fail('This media ZIP is over 20 MiB. Choose a smaller archive.');
  const archive=entriesIn(bytes);
  if(archive.ignored)warn(archive.ignored+' unsafe or unrecognised archive paths were ignored.');
  const exact=new Map(),base=new Map(),cache=new Map();
  const index=(map,k,e)=>map.set(k,map.has(k)?null:e);
  // Duplicate central entries and basename collisions must never select
  // an arbitrary first match. A full explicit path can still disambiguate.
  for(const e of archive.entries){
   index(exact,e.name,e);index(base,e.name.split('/').at(-1).toLowerCase(),e);
  }
  let total=0,attached=0,missing=0,unsafe=0;
  const seen=new Set();
  for(const record of Array.isArray(mediaRefs)?mediaRefs:[]){
   const {kind,ref}=record||{};
   if(!['picture','sound'].includes(kind)||typeof ref!=='string')continue;
   const key=kind+':'+ref;
   if(seen.has(key))continue;
   seen.add(key);
   const path=cleanPath(ref);
   if(!path){unsafe++;continue;}
   const entry=exact.has(path)?exact.get(path):!path.includes('/')?base.get(path.toLowerCase()):undefined;
   if(entry===undefined){missing++;continue;}
   if(entry===null){warn('More than one ZIP file matches “'+ref.slice(0,80)+'”. Rename one of the files.');continue;}
   try{
    if(!cache.has(entry)){
     if(total+entry.length>TOTAL_LIMIT)fail('combined media limit of 3 MiB reached');
     const compressed=archive.compressedFile(entry);
     const data=entry.method===0?compressed:await inflate(compressed,entry.length);
     if(data.length!==entry.length||crc32(data)!==entry.crc)fail('damaged file checksum or size');
     cache.set(entry,data);
     total+=data.length;
    }
    const data=cache.get(entry),type=mediaType(kind,data);
    if(!type)fail('file is not a supported '+(kind==='picture'?'image':'audio clip'));
    if(attached+data.length>TOTAL_LIMIT)fail('combined media limit of 3 MiB reached');
    assets.set(key,dataURL(type,data));attached+=data.length;
   }catch(err){warn('Skipped “'+ref.slice(0,80)+'”: '+err.message+'.');}
  }
  if(missing)warn(missing+' referenced media '+(missing===1?'file was':'files were')+' not found in the ZIP.');
  if(unsafe)warn(unsafe+' external or unsafe media '+(unsafe===1?'reference was':'references were')+' skipped.');
 }catch(err){warn(err.message);}
 if(omitted)warnings.push(omitted+' additional media warnings were not listed.');
 return {assets,warnings};
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {readLearningMediaZip,LEARNING_MEDIA_ZIP_LIMIT} from '../learning-media-zip.js';

// Small purpose-built archives exercise both records and compression without
// shell tools or another ZIP dependency in the browser.
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=','base64');
const WAV=Buffer.from('UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=','base64');
const ref=(kind,name)=>({kind,side:1,ref:name});
const crc=bytes=>{
 let k=-1;
 for(const byte of bytes){k^=byte;for(let i=0;i<8;i++)k=(k>>>1)^((k&1)?0xedb88320:0);}
 return (k^-1)>>>0;
};
function zip(files,comment=''){
 const items=[],directory=[];
 let offset=0;
 for(const entry of files){
  const {name,data=PNG,method=0,flags=0x800,declaredSize=data.length,checksum=crc(data),localName=name,attrs=0}=entry;
  const path=Buffer.from(name),localPath=Buffer.from(localName),packed=method===8?deflateRawSync(data):data;
  const local=Buffer.alloc(30),central=Buffer.alloc(46);
  local.writeUInt32LE(0x04034b50);central.writeUInt32LE(0x02014b50);
  local.writeUInt16LE(20,4);central.writeUInt16LE(0x0314,4);central.writeUInt16LE(20,6);
  local.writeUInt16LE(flags,6);central.writeUInt16LE(flags,8);
  local.writeUInt16LE(method,8);central.writeUInt16LE(method,10);
  if(!(flags&8)){
   local.writeUInt32LE(checksum,14);local.writeUInt32LE(packed.length,18);local.writeUInt32LE(declaredSize,22);
  }
  central.writeUInt32LE(checksum,16);central.writeUInt32LE(packed.length,20);central.writeUInt32LE(declaredSize,24);
  local.writeUInt16LE(localPath.length,26);central.writeUInt16LE(path.length,28);
  central.writeUInt32LE(attrs,38);central.writeUInt32LE(offset,42);
  items.push(local,localPath,packed);directory.push(central,path);
  offset+=local.length+localPath.length+packed.length;
  if(flags&8){
   const dd=Buffer.alloc(16);dd.writeUInt32LE(0x08074b50);dd.writeUInt32LE(checksum,4);dd.writeUInt32LE(packed.length,8);dd.writeUInt32LE(declaredSize,12);
   items.push(dd);offset+=dd.length;
  }
 }
 const bytes=Buffer.concat(directory),end=Buffer.alloc(22),suffix=Buffer.from(comment);
 end.writeUInt32LE(0x06054b50);
 end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);
 end.writeUInt32LE(bytes.length,12);end.writeUInt32LE(offset,16);end.writeUInt16LE(suffix.length,20);
 return Buffer.concat([...items,bytes,end,suffix]);
}
test('matches scoped paths and unique basenames while extracting only requested STORE and DEFLATE media',async()=>{
 const bytes=zip([
  {name:'Arabic/猫.png'},{name:'Deutsch/de.wav',data:WAV,method:8,flags:0x808},
  {name:'unused.svg',data:Buffer.from('<svg/>')},{name:'__MACOSX/._猫.png'}
 ],'ZIP comment');
 const {assets,warnings}=await readLearningMediaZip(bytes,[ref('picture','Arabic/猫.png'),ref('sound','DE.wav'),ref('picture','Arabic/猫.png')]);
 assert.deepEqual([...assets],[['picture:Arabic/猫.png','data:image/png;base64,'+PNG.toString('base64')],['sound:DE.wav','data:audio/wav;base64,'+WAV.toString('base64')]]);
 assert.deepEqual(warnings,[]);
});
test('skips external refs, traversal, symlinks, ambiguous names and active formats',async()=>{
 const bytes=zip([
  {name:'../escape.png'},{name:'/abs.png'},{name:'C:/disk.png'},{name:'back\\slash.png'},
  {name:'link.png',attrs:0xa0000000},{name:'a/duplicate.png'},{name:'b/duplicate.png'},
  {name:'image.png',data:Buffer.from('<svg onload="alert(1)"/>')},{name:'sound.png',data:WAV}
 ]);
 const result=await readLearningMediaZip(bytes,[ref('picture','https://evil.test/escape.png'),ref('picture','../escape.png'),ref('picture','link.png'),ref('picture','duplicate.png'),ref('picture','image.png'),ref('picture','sound.png'),ref('picture','a/duplicate.png')]);
 assert.deepEqual([...result.assets.keys()],['picture:a/duplicate.png']);
 assert.match(result.warnings.join(' '),/unsafe or unrecognised archive paths/);
 assert.match(result.warnings.join(' '),/More than one/);
 assert.match(result.warnings.join(' '),/not a supported image/);
 assert.match(result.warnings.join(' '),/2 external or unsafe/);
});
test('rejects invalid and large ZIPs and unsupported members, preserving other valid files',async()=>{
 const zip64=zip([{name:'normal.png'}]);zip64.writeUInt16LE(65535,zip64.length-12);
 for(const [bytes,error] of [[Buffer.from('wrong'),/valid media ZIP/],[new Uint8Array(LEARNING_MEDIA_ZIP_LIMIT+1),/20 MiB/],[zip64,/ZIP64/]]){
  const result=await readLearningMediaZip(bytes,[ref('picture','normal.png')]);
  assert.equal(result.assets.size,0);assert.match(result.warnings.join(' '),error);
 }
 const entries=[
  {name:'normal.png'},{name:'encrypted.png',flags:0x801},{name:'unknown.png',method:12},
  {name:'large.png',data:Buffer.alloc(409601),method:8},
  {name:'bomb.png',data:Buffer.alloc(1_000_000),method:8,declaredSize:50},
  {name:'broken.png',checksum:1},{name:'confused.png',localName:'else.png'}
 ];
 const result=await readLearningMediaZip(zip(entries),entries.map(file=>ref('picture',file.name)));
 assert.deepEqual([...result.assets.keys()],['picture:normal.png']);
 for(const issue of [/encrypted/,/unsupported compression/,/over 400 kB/,/expanded size/,/checksum/,/inconsistent ZIP member name/])
  assert.match(result.warnings.join(' '),issue);
});
test('combined output is bounded before repeated browser storage and content cannot be selected by duplicate exact path',async()=>{
 const data=Buffer.alloc(409600);PNG.copy(data);
 const files=Array.from({length:9},(_,i)=>({name:i+'.png',method:8,data}));
 files.push({name:'same.png'},{name:'same.png'});
 const result=await readLearningMediaZip(zip(files),files.map(file=>ref('picture',file.name)));
 assert.equal(result.assets.size,7);
 assert.match(result.warnings.join(' '),/combined media limit/);
 assert.match(result.warnings.join(' '),/More than one ZIP file matches/);
});

import {deflateRawSync} from 'node:zlib';
export const picture=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aJJ0AAAAASUVORK5CYII=','base64');
export const sound=Buffer.from('524946462600000057415645666d74201000000001000100401f0000401f00000100080064617461020000008080','hex');
const crc=buf=>{
 let sum=0xffffffff;
 for(const value of buf){
  sum ^= value;
  for(let i=0;i<8;i++)sum=(sum>>>1)^((sum&1)?0xedb88320:0);
 }
 return (sum^0xffffffff)>>>0;
};
export function makeZip(files){
 const records=[],directory=[];
 let offset=0;
 for(const {name,data,compress=false} of files){
  const path=Buffer.from(name),payload=compress?deflateRawSync(data):data,digest=crc(data);
  const local=Buffer.alloc(30),central=Buffer.alloc(46);
  local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(0x0800,6);local.writeUInt16LE(compress?8:0,8);local.writeUInt32LE(digest,14);local.writeUInt32LE(payload.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(path.length,26);
  central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt16LE(0x0800,8);central.writeUInt16LE(compress?8:0,10);central.writeUInt32LE(digest,16);central.writeUInt32LE(payload.length,20);central.writeUInt32LE(data.length,24);central.writeUInt16LE(path.length,28);central.writeUInt32LE(offset,42);
  records.push(local,path,payload);directory.push(central,path);offset+=local.length+path.length+payload.length;
 }
 const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(directory.reduce((n,b)=>n+b.length,0),12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...records,...directory,end]);
}
export const deluxeText='Text 1\tText 2\tPicture 1\tSound 2\tCategory 1\nBonjour\tHello\tbonjour.png\tbonjour.wav\tFrench\n';
export const deluxeZip=makeZip([{name:'Deck Media/bonjour.png',data:picture,compress:true},{name:'Deck Media/bonjour.wav',data:sound}]);

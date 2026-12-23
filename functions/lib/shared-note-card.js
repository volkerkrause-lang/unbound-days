import { art, glyphs } from './shared-note-card-data.js';

export const width=800, height=420, fallback='Shared note';
export const description='Open the shared note in Ringbound. No account needed.';
export const cleanTitle=value=>Array.from(String(value||'').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/gu,' ').trim()).slice(0,120).join('')||fallback;
export const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export function invitationMeta(url){
 const title=cleanTitle(url.searchParams.get('title'));
 const image=new URL('/api/shared-note-card',url.origin);
 image.searchParams.set('title',title);
 image.searchParams.set('v','2');
 const canonical=new URL('/shared-note',url.origin);
 canonical.searchParams.set('title',title);
 if(url.searchParams.get('card')==='2')canonical.searchParams.set('card','2');
 const props={'og:type':'website','og:site_name':'Ringbound','og:title':title,'og:description':description,'og:url':canonical.href,'og:image':image.href,'og:image:alt':title+' · Ringbound Shared Notes','og:image:type':'image/png','og:image:width':width,'og:image:height':height};
 return Object.entries(props).map(([k,v])=>`<meta property="${k}" content="${escapeHtml(v)}">`).join('')+'<meta name="twitter:card" content="summary_large_image">';
}
const signature=new Uint8Array([137,80,78,71,13,10,26,10]);
const crc=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n>>>0;});
function chunk(type,data){
 const out=new Uint8Array(12+data.length), v=new DataView(out.buffer);
 v.setUint32(0,data.length);out.set(new TextEncoder().encode(type),4);out.set(data,8);
 let c=0xffffffff;
 for(let i=4;i<out.length-4;i++)c=(c>>>8)^crc[(c^out[i])&255];
 v.setUint32(out.length-4,(c^0xffffffff)>>>0);
 return out;
}
const measure=text=>Array.from(text).reduce((n,c)=>n+glyphs[c][5],0);
function linesFor(title){
 // The source title is always preserved in the link metadata. Use a neutral graphic
 // if the embedded font atlas cannot display the alphabet instead of rendering boxes.
 const s=Array.from(title).every(c=>glyphs[c])?title:fallback;
 const limit=596, lines=[];
 let line='';
 for(const word of s.split(' ')){
  if(line&&measure(line+' '+word)<=limit){line+=' '+word;continue;}
  if(line)lines.push(line);
  line='';
  for(const c of word){
   if(line&&measure(line+c)>limit){lines.push(line);line='';}
   line+=c;
  }
 }
 if(line)lines.push(line);
 if(lines.length>2){
  let clipped=lines[1];while(clipped&&measure(clipped+'…')>limit)clipped=clipped.slice(0,-1);
  lines.splice(1,lines.length,clipped.trimEnd()+'…');
 }
 return lines;
}
let artwork;
function source(){
 return artwork??=(async()=>{
  const raw=Uint8Array.from(atob(art),c=>c.charCodeAt(0));
  return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 })();
}
export async function renderCard(title){
 const raw=await source(), pixels=raw.slice(0,width*height*3), lines=linesFor(cleanTitle(title));
 for(let row=0;row<lines.length;row++){
  let x=Math.round((width-measure(lines[row]))/2);const baseline=lines.length===1?239:192+row*78;
  for(const c of lines[row]){
   const [off,dx,dy,w,h,advance]=glyphs[c];
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=raw[off+j*w+i];
    if(!a)continue;
    const p=((baseline+dy+j)*width+x+dx+i)*3;
    pixels[p]=(pixels[p]*(255-a)+a*28+127)/255;
    pixels[p+1]=(pixels[p+1]*(255-a)+a*60+127)/255;
    pixels[p+2]=(pixels[p+2]*(255-a)+a*48+127)/255;
   }
   x+=advance;
  }
 }
 // PNG Sub filtering keeps the invitation lightweight without a third-party image service.
 const stride=width*3, scan=new Uint8Array((stride+1)*height);
 for(let y=0;y<height;y++){
  const i=y*stride,q=y*(stride+1);scan[q]=1;
  for(let x=0;x<stride;x++)scan[q+x+1]=pixels[i+x]-(x>=3?pixels[i+x-3]:0);
 }
 const packed=new Uint8Array(await new Response(new Blob([scan]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
 const header=new Uint8Array(13), view=new DataView(header.buffer);view.setUint32(0,width);view.setUint32(4,height);header[8]=8;header[9]=2;
 return new Blob([signature,chunk('IHDR',header),chunk('IDAT',packed),chunk('IEND',new Uint8Array())],{type:'image/png'});
}

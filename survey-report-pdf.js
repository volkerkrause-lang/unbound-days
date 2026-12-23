// Local image-backed A4 export. All drawing uses canvas text, so responses are
// data rather than markup or PDF commands, and can use the device's fonts.
const W=595,H=842,M=45,R=W-M, BODY=747,SCALE=2;
const C={ink:'#234435',dark:'#163629',soft:'#4d5b4f',paper:'#fbf6e9',cream:'#fffdf6',line:'#dfd2b7',gold:'#93602d',rule:'#d0ad72',sage:'#466f57'};
const palette=['#527760','#9a6d3e','#456d7a','#a26856','#767e58','#736550'];
const typeNames={choice:'Single choice',select:'Dropdown',multi:'Multiple selections',rating:'Rating',number:'Number',date:'Date',short:'Short answer',text:'Written answer'};
const sampleLimit=3, excerptLimit=280;
const countLabel=(n,label)=>n+' '+label+(n===1?'':'s');
function bookMark(ctx,x,y,size){
 ctx.save();ctx.translate(x,y);ctx.scale(size/128,size/128);
 ctx.fillStyle='#193b35';ctx.beginPath();ctx.roundRect(0,0,128,128,28);ctx.fill();
 ctx.translate(13,12);ctx.scale(.8,.8);
 ctx.fillStyle='#b99a61';
 ctx.fill(new Path2D('M40 14h54a13 13 0 0 1 13 13v58a13 13 0 0 1-13 13H40a13 13 0 0 1-13-13V27a13 13 0 0 1 13-13ZM41 34a6.4 6.4 0 1 0 0 12.8A6.4 6.4 0 0 0 41 34Zm0 28a6.4 6.4 0 1 0 0 12.8A6.4 6.4 0 0 0 41 62Z'),'evenodd');
 ctx.strokeStyle='#b99a61';ctx.lineWidth=5.5;
 ctx.stroke(new Path2D('M25 35h16a5.4 5.4 0 0 1 0 10.8H25a5.4 5.4 0 0 1 0-10.8Zm0 28h16a5.4 5.4 0 0 1 0 10.8H25a5.4 5.4 0 0 1 0-10.8Z'));
 ctx.fill(new Path2D('M45 100h21v18l-10.5-8-10.5 8Z'));ctx.restore();
}
function wax(ctx,x,y){
 ctx.save();ctx.translate(x,y);ctx.beginPath();
 for(let i=0;i<100;i++){
  const a=i*Math.PI/50,r=25+1.1*Math.cos(a*9)+.8*Math.sin(a*6);
  if(!i)ctx.moveTo(r*Math.cos(a),r*Math.sin(a));else ctx.lineTo(r*Math.cos(a),r*Math.sin(a));
 }
 ctx.closePath();
 const tint=ctx.createRadialGradient(-11,-13,2,4,5,32);
 tint.addColorStop(0,'#af6756');tint.addColorStop(.64,'#803b32');tint.addColorStop(1,'#4f251f');
 ctx.shadowBlur=5;ctx.shadowColor='#893e3850';ctx.shadowOffsetY=3;ctx.fillStyle=tint;ctx.fill();ctx.shadowColor='transparent';
 for(const [rad,colour] of [[20,'#5d2b26'],[17.5,'#cc8a70']]){ctx.strokeStyle=colour;ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,rad,0,Math.PI*2);ctx.stroke();}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 21px Georgia, serif';ctx.fillStyle='#efb99b';ctx.fillText('R',0,1);
 ctx.restore();
}
function jpeg(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(async blob=>{
  if(!blob){reject(Error('Could not render the report'));return;}
  try{resolve(new Uint8Array(await blob.arrayBuffer()));}catch(error){reject(error);}
 },'image/jpeg',.91));
}
// Minimal PDF container. Only dimensions/offsets and JPEG byte streams are
// written here; user text never enters the PDF syntax.
function imagePdf(pages){
 const enc=new TextEncoder(), parts=[], offsets=[0];let bytes=0;
 const add=data=>{const chunk=typeof data==='string'?enc.encode(data):data;parts.push(chunk);bytes+=chunk.length;};
 const obj=(id,body,stream)=>{offsets[id]=bytes;add(id+' 0 obj\n'+body+'\n');if(stream){add('stream\n');add(stream);add('\nendstream\n');}add('endobj\n');};
 add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(i*3+3)+' 0 R').join(' ')+'] >>');
 for(const [i,data] of pages.entries()){
  const id=i*3+3, commands=enc.encode('q '+W+' 0 0 '+H+' 0 0 cm /Art Do Q\n');
  obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /XObject << /Art '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');
  obj(id+1,'<< /Type /XObject /Subtype /Image /Width '+(W*SCALE)+' /Height '+(H*SCALE)+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+data.length+' >>',data);
  obj(id+2,'<< /Length '+commands.length+' >>',commands);
 }
 const xref=bytes;
 add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 for(const p of offsets.slice(1))add(String(p).padStart(10,'0')+' 00000 n \n');
 add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'});
}
export async function surveyReportPdf({title,summary,scope='',date=new Date()}){
 const canvas=document.createElement('canvas');canvas.width=W*SCALE;canvas.height=H*SCALE;
 const ctx=canvas.getContext('2d',{alpha:false});ctx.scale(SCALE,SCALE);
 const pages=[];let y=0, page=0;
 const sans=(size,weight='')=>[weight,size+'px Arial, sans-serif'].filter(Boolean).join(' ');
 const serif=(size,weight='')=>[weight,size+'px Georgia, serif'].filter(Boolean).join(' ');
 function label(value,x,at,font=sans(10),colour=C.ink,align='left'){
  ctx.font=font;ctx.fillStyle=colour;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(value,x,at);
 }
 function rect(x,at,w,h,fill,stroke=null,r=8){
  ctx.beginPath();ctx.roundRect(x,at,w,h,r);ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
 }
 function rule(at){ctx.fillStyle=C.line;ctx.fillRect(M,at,R-M,1);}
 function lines(value,width,font){
  ctx.font=font;
  const rows=[];
  for(const paragraph of String(value).trim().split(/\r?\n/)){
   let line='';
   for(const word of paragraph.trim().split(/\s+/)){
    const next=line?line+' '+word:word;
    if(ctx.measureText(next).width<=width){line=next;continue;}
    if(line)rows.push(line);
    line='';
    for(const glyph of word){
     if(line&&ctx.measureText(line+glyph).width>width){rows.push(line);line='';}
     line+=glyph;
    }
   }
   rows.push(line);
  }
  return rows;
 }
 const paragraph=(value,at,font,leading,colour=C.ink,x=M,width=R-x)=>{for(const row of lines(value,width,font)){label(row,x,at,font,colour);at+=leading;}return at;};
 const dateLabel=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric'}).format(date);
 function open(){
  page++;
  ctx.fillStyle=C.paper;ctx.fillRect(0,0,W,H);
  ctx.fillStyle=C.dark;ctx.fillRect(0,0,W,7);
  ctx.fillStyle=C.rule;ctx.fillRect(0,7,W,2);
  bookMark(ctx,M,31,29);
  label('RINGBOUND',M+41,52,sans(12,'bold'),C.dark);
  label('SURVEY STUDIO  /  RESPONSE REPORT',R,50,sans(8,'bold'),C.gold,'right');
  rule(68);y=91;
  if(page>1){
   const recap=lines(title,R-M,serif(17)).slice(0,4);
   for(const row of recap){label(row,M,y,serif(17));y+=20;}
   y+=13;
  }
 }
 async function finish(final=false){
  rule(765);
  label('SURVEY EVALUATION',M,788,sans(8,'bold'),C.gold);
  label(dateLabel,M,805,sans(9),C.soft);
  label('Page '+page,R,805,sans(9),C.soft,'right');
  if(final)wax(ctx,W/2,798);
  pages.push(await jpeg(canvas));
 }
 async function room(height){if(y+height>BODY){await finish();open();}}
 function caption(value){label(value,M,y,sans(9,'bold'),C.gold);y+=18;}
 open();
 caption('FEEDBACK EVALUATION');
 y=paragraph(title,y+18,serif(29,'bold'),34)+4;
 y=paragraph(scope||'All responses',y,sans(10),16,C.soft)+12;
 const columns=[[summary.responses===1?'Response':'Responses',summary.responses],[summary.questions===1?'Question':'Questions',summary.questions],[summary.comments===1?'Written reply':'Written replies',summary.comments]];
 const card=(R-M-20)/3;
 columns.forEach(([name,n],i)=>{
  const x=M+i*(card+10);
  rect(x,y,card,61,C.cream,C.line);
  label(n,x+13,y+29,serif(24,'bold'));
  label(name,x+13,y+46,sans(9,'bold'),C.soft);
 });
 y+=91;
 if(!summary.responses) y=paragraph('No responses in this report yet.',y,sans(12),17,C.soft);
 for(const [i,q] of (summary.responses?summary.items:[]).entries()){
  const questionLines=lines(q.prompt,R-M,serif(16,'bold'));
  await room(63+20*questionLines.length);
  rule(y-12);
  const section=String(i+1).padStart(2,'0')+'  /  '+typeNames[q.kind].toUpperCase();
  caption(section);
  y=paragraph(q.prompt,y,serif(16,'bold'),20)+1;
  const note=!q.count?'No answers to this question.':
   q.kind==='rating'?'Average: '+q.mean.toFixed(1)+' / 5  ·  '+countLabel(q.count,'answer'):
   q.kind==='number'?'Average: '+q.mean.toLocaleString('en-GB',{maximumFractionDigits:2})+'  ·  '+countLabel(q.count,'answer'):
   countLabel(q.count,'answer')+(q.kind==='multi'?'  ·  % of people who answered':'');
  y=paragraph(note,y,sans(10,'bold'),15,C.soft)+7;
  async function continuation(height){
   if(y+height<=BODY)return;
   await room(height);
   caption(section+'  /  CONTINUED');
  }
  if(q.count&&q.bins){
   for(const [b,bin] of q.bins.entries()){
    const wrapped=lines(bin.label,R-M-89,sans(10));
    await continuation(12*wrapped.length+22);
    for(const [j,row] of wrapped.entries())label(row,M,y+j*12,sans(10));
    label(bin.count+' ('+bin.percent+'%)',R,y,sans(10,'bold'),C.ink,'right');
    y+=wrapped.length*12;
    rect(M,y,R-M,6,'#eae1cd',null,3);
    if(bin.percent)rect(M,y,Math.max(2,bin.percent/100*(R-M)),6,palette[b%palette.length],null,3);
    y+=16;
   }
  }else if(q.count&&q.kind==='number'){
   y=paragraph('Range: '+Math.min(...q.values).toLocaleString('en-GB')+' to '+Math.max(...q.values).toLocaleString('en-GB'),y,sans(10),15,C.soft);
  }else if(q.count&&q.comments){
   const shown=q.comments.slice(0,sampleLimit);
   const shortened=shown.some(value=>Array.from(value).length>excerptLimit);
   if(q.count>shown.length||shortened){
    await continuation(30);
    y=paragraph('Showing '+shown.length+' of '+q.count+(shortened?' · long answers shortened.':'.'),y,sans(9),14,C.soft)+3;
   }
   for(const value of shown){
    const chars=Array.from(value),excerpt=chars.length>excerptLimit?chars.slice(0,excerptLimit).join('')+'…':value;
    // Fold excessive blank/short lines within excerpts to keep cards readable.
    const wrapped=lines(excerpt.replace(/\s+/g,' '),R-M-30,sans(10));
    const height=wrapped.length*14+16;
    await continuation(height+8);
    rect(M,y-9,R-M,height,C.cream,C.line,6);
    for(const [j,row] of wrapped.entries())label(row,M+15,y+8+j*14,sans(10));
    y+=height+9;
   }
  }
  y+=16;
 }
 await finish(true);
 return imagePdf(pages);
}

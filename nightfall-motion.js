// Small, silent cinemagraph layers aligned to Ringbound's existing 512px
// square illustrations. No video, canvas loop, remote assets or new audio.
// The painted original is always present behind feathered moving regions.
const validCover=/^\.\/assets\/nightfall\/covers\/[a-z0-9-]+\.webp$/;
let serial=0;
const supported=new Set(['rain-window','hearth','moonlit-ocean','forest-stream','winter-sanctuary','rainforest','night-train','summer-evening','deep-stillness','aurora','selene','thousand-moons','midnight-express','alexandria','heather-hills','whispering-fountains','bookshop','world-tree','lighthouse','stars']);
export const animatedNightfallIds=Object.freeze([...supported]);
export function nightfallMotion(asset,{full=false}={}){
 if(!supported.has(asset?.id)||!validCover.test(asset.cover))return '<div class="nf-motion" aria-hidden="true"></div>';
 const id='nf-cine-'+(++serial),defs=[],layers=[];
 let seq=0;
 const name=kind=>id+'-'+kind+'-'+(++seq);
 const clip=paths=>{const k=name('clip');defs.push('<clipPath id="'+k+'">'+paths+'</clipPath>');return k;};
 const soft=(cx,cy,rx,ry)=>{
  const g=name('gradient'),m=name('mask');
  defs.push('<radialGradient id="'+g+'"><stop offset="0" stop-color="white"/><stop offset=".58" stop-color="white"/><stop offset="1" stop-color="black"/></radialGradient><mask id="'+m+'" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="url(#'+g+')"/></mask>');
  return m;
 };
 // Moving exact painted pixels through a stationary feathered mask keeps
 // solid objects, composition and borders still; only the local region moves.
 const patch=(cx,cy,rx,ry,kind,seconds,dx,dy,clipId='')=>{
  const m=soft(cx,cy,rx,ry),attrs=' style="--nf-duration:'+seconds+'s;--nf-dx:'+dx+'px;--nf-dy:'+dy+'px;--nf-origin:'+cx+'px '+cy+'px;--nf-delay:-'+((seq*3)%seconds)+'s"';
  const content='<g mask="url(#'+m+')"><image href="'+asset.cover+'" width="512" height="512" class="nf-cine-moving nf-cine-'+kind+'"'+attrs+'/></g>';
  layers.push(clipId?'<g clip-path="url(#'+clipId+')">'+content+'</g>':content);
 };
 const glow=(cx,cy,rx,ry,color,seconds=9)=>{
  const g=name('glow');defs.push('<radialGradient id="'+g+'"><stop stop-color="'+color+'" stop-opacity=".38"/><stop offset=".48" stop-color="'+color+'" stop-opacity=".18"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient>');
  layers.push('<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="url(#'+g+')" class="nf-cine-moving nf-cine-glow" style="--nf-duration:'+seconds+'s;--nf-delay:-'+(seq%5)+'s"/>');
 };
 const drops=(areas,paths,count=24,kind='rain')=>{
  const c=clip(paths),parts=[];
  for(let i=0;i<count;i++){
   const [x1,y1,x2,y2]=areas[i%areas.length],x=x1+((i*73+17)%97)/97*(x2-x1),y=y1+((i*41+31)%101)/101*(y2-y1),duration=(kind==='snow'?16:5)+(i*7%10),travel=kind==='snow'?45+(i%5)*16:30+(i%7)*9;
   const style=' style="--nf-duration:'+duration+'s;--nf-delay:-'+((i*2.71)%duration).toFixed(2)+'s;--nf-dy:'+travel+'px;--nf-dx:'+(kind==='snow'?(i%2?8:-8):((i%3)-1)*1.5)+'px"';
   if(kind==='snow')parts.push('<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+(.6+(i%4)*.28)+'" fill="#dceafb" class="nf-cine-moving nf-cine-snow"'+style+'/>');
   else parts.push('<g class="nf-cine-moving nf-cine-drop"'+style+'><path d="M'+x.toFixed(1)+' '+(y-9).toFixed(1)+'q.6 4 0 8" stroke="#c3d8e7" stroke-width=".65" stroke-linecap="round" fill="none"/><ellipse cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" rx="'+(.9+(i%3)*.25)+'" ry="'+(1.8+(i%3)*.65)+'" fill="#c9ddea" fill-opacity=".35" stroke="#e4f4ff" stroke-opacity=".55" stroke-width=".45"/></g>');
  }
  layers.push('<g clip-path="url(#'+c+')">'+parts.join('')+'</g>');
 };
 const lights=(points,color='#ffe3a1',kind='light')=>{
  for(let i=0;i<points.length;i++){const [x,y,r=1.6]=points[i],g=name('spark');defs.push('<radialGradient id="'+g+'"><stop stop-color="'+color+'" stop-opacity=".9"/><stop offset=".24" stop-color="'+color+'" stop-opacity=".55"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient>');layers.push('<circle cx="'+x+'" cy="'+y+'" r="'+r*2.8+'" fill="url(#'+g+')" class="nf-cine-moving nf-cine-'+kind+'" style="--nf-duration:'+(7+i%5*2)+'s;--nf-delay:-'+i*1.7+'s;--nf-dx:'+((i%3)-1)*6+'px;--nf-dy:'+(-7-i%3*5)+'px"/>');}
 };
 const rings=(points,color='#dae7d5')=>{
  for(let i=0;i<points.length;i++){const [x,y,rx,ry]=points[i];layers.push('<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="none" stroke="'+color+'" stroke-width=".65" class="nf-cine-moving nf-cine-ring" style="--nf-duration:'+(7+i*1.5)+'s;--nf-delay:-'+i*2.3+'s"/>');}
 };
 const all='<rect width="512" height="512"/>';
 switch(asset.id){
  case 'rain-window':
   drops([[184,5,233,143],[264,8,483,141],[128,170,226,237],[264,168,485,286],[331,290,485,405]],'<path d="M180 0H234V145L130 151Z M254 0H493V139L254 145Z M127 170L234 163V239L125 239Z M255 166L493 154V424L320 411V315L255 299Z"/>',33);
   glow(438,230,36,58,'#f2be75',12);break;
  case 'hearth':
   patch(240,282,107,102,'fire',5,2,3,clip('<path d="M128 249Q140 200 240 201Q334 205 351 250L349 370H131Z"/>'));
   glow(240,315,118,95,'#ee8e36',8);lights([[213,327,1.2],[246,302,1],[257,333,1.5],[228,293,.8],[269,320,1]],'#ffbc68','ember');break;
  case 'moonlit-ocean':
   patch(254,392,264,170,'water',11,7,4,clip('<rect y="225" width="512" height="287"/>'));
   patch(277,263,222,48,'water',17,4,2,clip('<rect y="225" width="512" height="287"/>'));
   patch(99,91,112,83,'drift',38,12,2);patch(413,149,94,59,'drift',46,11,3);break;
  case 'forest-stream':
   patch(335,411,155,83,'water',9,2,6);patch(319,274,83,39,'water',12,2,4);rings([[287,453,22,3],[345,318,14,2]],'#bccfcd');break;
  case 'winter-sanctuary':
   drops([[0,0,512,446]],all,35,'snow');patch(373,70,46,70,'drift',24,8,-6);glow(299,293,62,56,'#f6bc68',13);break;
  case 'rainforest':
   drops([[265,0,345,290],[168,203,259,366],[345,135,416,261],[5,125,46,236]],'<path d="M274 0L338 0L348 158L312 314L257 313L247 230Z M7 126L49 131L57 247L5 236Z M172 206L252 242L262 360L184 345Z M345 139L416 151L396 256L337 258Z"/>',30);break;
  case 'night-train':
   patch(335,236,175,92,'drift',26,15,1,clip('<path d="M170 151L503 133V264L424 312H192L171 286Z"/>'));glow(62,135,62,62,'#ffd592',16);break;
  case 'summer-evening':
   patch(217,341,233,178,'drift',15,4,2);lights([[25,241],[186,213],[296,254],[451,212],[372,301],[290,324],[241,456],[432,446]],'#ffe4a1');break;
  case 'deep-stillness':
   patch(254,250,286,260,'water',32,12,5);glow(403,83,123,71,'#dcaf7c',28);break;
  case 'aurora':
   patch(216,115,220,137,'drift',32,13,5,clip('<path d="M0 0H512V242L352 230L240 280L78 241L0 251Z"/>'));patch(254,433,256,85,'water',22,5,4);break;
  case 'selene':
   patch(399,415,116,86,'water',16,4,3,clip('<path d="M337 339L512 337V448L388 455L342 405Z"/>'));patch(87,101,92,65,'drift',40,8,2);lights([[43,39,.9],[150,15,.9],[174,58,.8],[493,21,.8],[449,90,1]],'#dce9ff','star');break;
  case 'thousand-moons':
   patch(307,378,165,116,'water',15,4,3,clip('<path d="M185 287L456 283L469 326L476 390L394 431L364 512H146L178 419Z"/>'));rings([[321,435,24,6],[238,308,21,4],[405,371,18,3]],'#f3dcae');glow(220,215,43,45,'#e9b965',12);break;
  case 'midnight-express':
   patch(345,217,142,77,'drift',32,11,1,clip('<path d="M215 146L433 131L466 214L416 283H219Z"/>'));glow(466,272,46,57,'#ffcc80',16);break;
  case 'alexandria':
   patch(231,358,18,34,'fire',5,1,2);glow(230,370,42,33,'#ffd389',9);patch(407,309,49,20,'water',14,3,2);break;
  case 'heather-hills':
   patch(156,145,134,38,'drift',33,10,2);patch(245,236,91,16,'water',17,3,1);patch(384,195,22,25,'drift',22,5,-6);glow(367,239,31,22,'#ffcd7b',13);break;
  case 'whispering-fountains':
   patch(301,346,23,45,'water',8,1,4);rings([[301,388,25,7],[301,388,36,10],[301,388,45,13]],'#e9e5c9');glow(214,225,28,38,'#ffce80',14);break;
  case 'bookshop':
   drops([[402,0,508,442],[330,160,375,311],[243,70,325,199]],'<path d="M398 0H512V486L430 417L400 274Z M330 160L376 181V309L331 329Z M243 75L325 97V197L245 182Z"/>',28);
   glow(170,282,50,66,'#ffd083',14);patch(450,457,62,54,'water',19,3,2);break;
  case 'world-tree':
   patch(119,47,130,78,'drift',34,10,4);patch(464,57,71,73,'drift',38,8,3);lights([[81,401],[147,434],[232,412],[302,446],[376,394],[433,425],[261,389]],'#f1d39c');break;
  case 'lighthouse':
   patch(401,321,112,74,'water',15,4,3,clip('<path d="M259 254H512V420L386 349L295 306Z"/>'));patch(411,389,100,35,'water',11,3,2);glow(214,108,43,34,'#ffcc7a',16);break;
  case 'stars':
   patch(258,291,193,142,'drift',38,7,3);lights([[93,60,1.1],[146,66,1],[245,47,1],[339,190,1.1],[121,382,1.3],[50,327,.9],[393,357,1.2],[496,100,.9]],'#e1edff','star');break;
 }
 return '<div class="nf-motion nf-motion-cinematic" data-nf-motion="'+asset.id+'" aria-hidden="true"><svg viewBox="0 0 512 512" preserveAspectRatio="xMidYMid '+(full?'meet':'slice')+'" focusable="false"><defs>'+defs.join('')+'</defs>'+layers.join('')+'</svg></div>';
}

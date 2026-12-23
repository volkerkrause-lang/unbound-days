// Additive catalogue. IDs 0–39 are the original collection and never change.
export const categories=[
 ['leather','Leather & Suede',['Calfskin cognac','Distressed saddle','Crocodile oxblood','Ostrich ivory','Velvet suede','Quilted midnight','Hand-tooled forest','Saffiano burgundy']],
 ['metal','Metals',['Brushed titanium','Polished chrome','Hammered copper','Aged bronze','Damascus steel','Rose gold','Oxidised silver','Champagne brass']],
 ['glass','Glass & Crystal',['Cathedral stained glass','Frosted sea glass','Dichroic prism','Murano lagoon','Cut crystal','Art Nouveau glass','Smoked glass','Amber mosaic']],
 ['gems','Gemstones & Jewels',['Emerald facets','Sapphire midnight','Ruby cabochon','Amethyst geode','Opal fire','Lapis constellations','Malachite bands','Mother-of-pearl']],
 ['wood','Wood & Natural Materials',['Walnut burl','Ebony grain','Rosewood','Olive wood','Bamboo','Cork','Florentine marquetry','Birch inlay']],
 ['fabric','Fabrics & Textiles',['Midnight velvet','Champagne silk','Natural linen','Royal brocade','Sage damask','Highland tweed','Embroidered tapestry','Kimono silk']],
 ['stone','Stone & Marble',['Nero gold marble','Carrara marble','Honey onyx','Jade stone','Midnight granite','Alabaster','Travertine','Blue sodalite']],
 ['historic','Historical & Artistic Styles',['Art Deco sunburst','Art Nouveau vines','Victorian atelier','Baroque gilding','Rococo blush','Renaissance medallion','Gothic tracery','Byzantine mosaic']],
 ['fantasy','Fantasy & Imagination',['Steampunk observatory','Celestial atlas','Alchemy manuscript','Enchanted forest','Dragon scales','Mechanical clockwork','Cosmic nebula','Lunar eclipse']],
 ['nature','Nature & Botanical',['Pressed wildflowers','Autumn canopy','Kintsugi garden','Botanical study','Moss woodland','Ocean currents','Butterfly wings','Fern herbarium']],
 ['modern','Modern & Abstract',['Bauhaus composition','Quiet minimalism','Geometric relief','Mid-century rhythm','Liquid metal','Holographic spectrum','Optical labyrinth','Sculpted dunes']],
 ['books','Rare Books & Manuscripts',['Illuminated hours','Medieval binding','Antique atlas','Gilded folio','Parchment study','Scientific archive','Astronomer’s journal','Venetian endpaper']]
].map(([id,name,names])=>({id,name,names}));
const palettes=[['#653326','#bb7f4b'],['#26343d','#c3b8a5'],['#194653','#73bdb3'],['#113d39','#5da88c'],['#37281e','#b98b51'],['#34304c','#9c899d'],['#242d30','#d4c6aa'],['#253d3c','#bd9d56'],['#182d3c','#8f9fb0'],['#29473b','#99af7c'],['#283c4c','#e1ad73'],['#59402b','#c6ac70']];
// COVER_ASSET_MAP_BEGIN
const coverAssetFiles={"40":"assets/collection/cover-40.webp","41":"assets/collection/cover-41.webp","42":"assets/collection/cover-42.webp","43":"assets/collection/cover-43.webp","44":"assets/collection/cover-44.webp","45":"assets/collection/cover-45.webp","46":"assets/collection/cover-46.webp","47":"assets/collection/cover-47.webp","48":"assets/collection/cover-48.webp","49":"assets/collection/cover-49.webp","50":"assets/collection/cover-50.webp","51":"assets/collection/cover-51.webp","52":"assets/collection/cover-52.webp","53":"assets/collection/cover-53.webp","54":"assets/collection/cover-54.webp","55":"assets/collection/cover-55.webp","56":"assets/collection/cover-56.webp","57":"assets/collection/cover-57.webp","58":"assets/collection/cover-58.webp","59":"assets/collection/cover-59.webp","60":"assets/collection/cover-60.webp","61":"assets/collection/cover-61.webp","62":"assets/collection/cover-62.webp","63":"assets/collection/cover-63.webp","64":"assets/collection/cover-64.webp","65":"assets/collection/cover-65.webp","66":"assets/collection/cover-66.webp","67":"assets/collection/cover-67.webp","68":"assets/collection/cover-68.webp","69":"assets/collection/cover-69.webp","70":"assets/collection/cover-70.webp","71":"assets/collection/cover-71.webp","72":"assets/collection/cover-72.webp","73":"assets/collection/cover-73.webp","74":"assets/collection/cover-74.webp","75":"assets/collection/cover-75.webp","76":"assets/collection/cover-76.webp","77":"assets/collection/cover-77.webp","78":"assets/collection/cover-78.webp","79":"assets/collection/cover-79.webp","80":"assets/collection/cover-80.webp","81":"assets/collection/cover-81.webp","82":"assets/collection/cover-82.webp","83":"assets/collection/cover-83.webp","84":"assets/collection/cover-84.webp","85":"assets/collection/cover-85.webp","86":"assets/collection/cover-86.webp","87":"assets/collection/cover-87.webp","88":"assets/collection/cover-88.webp","89":"assets/collection/cover-89.webp","90":"assets/collection/cover-90.webp","91":"assets/collection/cover-91.webp","92":"assets/collection/cover-92.webp","93":"assets/collection/cover-93.webp","94":"assets/collection/cover-94.webp","95":"assets/collection/cover-95.webp","96":"assets/collection/cover-96.webp","97":"assets/collection/cover-97.webp","98":"assets/collection/cover-98.webp","99":"assets/collection/cover-99.webp","100":"assets/collection/cover-100.webp","101":"assets/collection/cover-101.webp","102":"assets/collection/cover-102.webp","103":"assets/collection/cover-103.webp","104":"assets/collection/cover-104.webp","105":"assets/collection/cover-105.webp","106":"assets/collection/cover-106-premium-v4.webp","107":"assets/collection/cover-107-premium-v4.webp","108":"assets/collection/cover-108-premium-v4.webp","109":"assets/collection/cover-109-premium-v4.webp","110":"assets/collection/cover-110.webp","111":"assets/collection/cover-111-premium-v4.webp","112":"assets/collection/cover-112-premium-v4.webp","113":"assets/collection/cover-113-premium-v4.webp","114":"assets/collection/cover-114-premium-v4.webp","115":"assets/collection/cover-115-premium-v4.webp","116":"assets/collection/cover-116-premium-v4.webp","117":"assets/collection/cover-117-premium-v4.webp","118":"assets/collection/cover-118-premium-v4.webp","119":"assets/collection/cover-119-premium-v4.webp","120":"assets/collection/cover-120-premium-v4.webp","121":"assets/collection/cover-121-premium-v4.webp","122":"assets/collection/cover-122-premium-v4.webp","123":"assets/collection/cover-123-premium-v4.webp","124":"assets/collection/cover-124-premium-v4.webp","125":"assets/collection/cover-125-premium-v4.webp","126":"assets/collection/cover-126-premium-v4.webp","127":"assets/collection/cover-127-premium-v4.webp","128":"assets/collection/cover-128-premium-v4.webp","129":"assets/collection/cover-129-premium-v4.webp","130":"assets/collection/cover-130-premium-v4.webp","131":"assets/collection/cover-131-premium-v4.webp","132":"assets/collection/cover-132-premium-v4.webp","133":"assets/collection/cover-133-premium-v4.webp","134":"assets/collection/cover-134-premium-v4.webp","135":"assets/collection/cover-135-premium-v4.webp"};
// COVER_ASSET_MAP_END
export const newCovers=categories.flatMap((category,g)=>category.names.map((name,v)=>({id:40+g*8+v,name,category:category.id,material:['leather','foil','gloss','gloss','relief','cloth','gloss','relief','relief','printed','gloss','leather'][g],group:g,variant:v,colors:palettes[g],file:coverAssetFiles[40+g*8+v]+'?v=4',featured:v===0,light:(g===6&&[1,4,6].includes(v))||(g===5&&[1,2].includes(v))})));
export const coverById=id=>newCovers.find(c=>c.id===Number(id));
export const defaultOptions=Object.freeze({finish:'natural',decoration:'none',clasp:'none',lettering:'full',tint:'original'});
export const optionChoices={finish:['natural','matte','glossy','brushed','distressed','iridescent'],decoration:['none','gold corners','embossed border','filigree','gemstones'],clasp:['none','leather strap','magnetic','antique brass','silver'],lettering:['full','initials','name','year','none'],tint:['original','warm','cool','rose']};
export function readCoverOptions(entries){let raw;try{raw=JSON.parse(entries?.['cover:personalisation']||'{}');}catch{raw={};}return Object.fromEntries(Object.entries(defaultOptions).map(([k,v])=>[k,optionChoices[k].includes(raw?.[k])?raw[k]:v]));}
export function coverAttributes(){return 'data-finish="natural" data-decoration="none" data-clasp="none" data-lettering="full" data-tint="original"';}
export function ornaments(){return '';}
// Individual palettes and motifs are intentional: category membership must not
// turn differently named materials into recoloured copies of one placeholder.
const materialPalettes=[
 ['#653020/#bb824b','#48271b/#9f6337','#310d20/#881c37','#b6a589/#eee1bd','#5d3959/#b79cae','#091b34/#395777','#092c22/#497d45','#320f24/#7f304b'],
 ['#424c54/#b8c0c5','#576575/#f2f8ff','#66331e/#e7a27b','#35392a/#ad9755','#172735/#8d9fa8','#9e5b65/#f2c2ac','#24232d/#a4a5b0','#847047/#f2dc9e'],
 ['#122a47/#d5a243','#9ecbc3/#e1eee7','#31125a/#7ce8f1','#073e4a/#3eada8','#9eb7c8/#f5fcff','#143e35/#a9bd79','#151e29/#536471','#6c3114/#e1a33f'],
 ['#032d26/#17a574','#07162e/#3465c0','#3b061c/#d73659','#281139/#b178d5','#c3c5b9/#f3f0df','#091c52/#476aaa','#073b2b/#68bd77','#bdc5cb/#f8e8dd'],
 ['#302014/#b0884b','#080f13/#414951','#2c1014/#984d37','#68522b/#c6af73','#7b7442/#ded5a0','#78563b/#b99b73','#241b19/#c49c55','#aa8e62/#e6d7ac'],
 ['#080f2a/#36406e','#ad9774/#f5e8ca','#b3a389/#ebe1c9','#251337/#b39a54','#556b59/#a6b299','#3c4143/#9a8a72','#243b42/#cfa678','#40162b/#ca8998'],
 ['#0b1116/#bc9b51','#c4cbce/#f2f3ee','#71421c/#e8bb6d','#164d3a/#8abfa0','#111d29/#627a88','#b0a38c/#eee5ce','#927650/#d9c29b','#122c60/#5e91c1'],
 ['#0c2732/#d4b265','#20352d/#b2b678','#33203a/#bd9974','#2d1c15/#d1a445','#b9777d/#f5d5b3','#273a4b/#c7a76b','#172333/#a9a9a4','#35254b/#dab152'],
 ['#1c272b/#ba8854','#091b36/#bac6d1','#302c1f/#c4b27c','#092d29/#528a58','#142a29/#5c9177','#281a12/#c79a59','#160f38/#8a6fc0','#070f20/#b1bac9'],
 ['#a59675/#e3d6ae','#422620/#c68536','#173e39/#bda55e','#b8baa0/#e9e3c9','#16372b/#7a9868','#053346/#409daf','#173750/#a5bbce','#647454/#ced4aa'],
 ['#c8bca1/#f0dfbc','#d3cbbf/#f2eee6','#263b43/#9aacae','#243c3a/#d8a770','#24323d/#d0dae1','#403457/#c4d5d8','#141d27/#a7b6ba','#b08869/#e5c8a1'],
 ['#15294a/#d2b667','#311e19/#ad8351','#9f8762/#e6d5ac','#152c29/#d0ac5c','#b5a07e/#e5d5b0','#382e23/#b9ac86','#102137/#c8b676','#193f47/#b79163']
].map(row=>row.map(x=>x.split('/')));
export function artwork(c){
 const {group:g,variant:v}=c,[base,accent]=materialPalettes[g][v],gold='#d2b16d';let art='';
 const path=(d,col=accent,w=2,op=.65)=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" opacity="${op}"/>`;
 const rect=(x,y,w,h,fill,op=1,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" opacity="${op}" ${extra}/>`;
 const circle=(x,y,r,fill=accent,op=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${op}"/>`;
 const border=(inset=48,col=accent)=>rect(inset,inset,1200-inset*2,840-inset*2,'none',.7,`rx="12" stroke="${col}" stroke-width="3"`);
 const leaf=(x,y,s=1,col=accent)=>`<g transform="translate(${x} ${y}) scale(${s})">${path('M0 60Q-30 -20 0 -85Q50 -30 0 60',col,3)}${path('M0 60V-75M0 0l-15 -22M0 20l20 -30',col,2)}</g>`;
 const gear=(x,y,r,col=gold)=>`<g transform="translate(${x} ${y})"><circle r="${r}" fill="none" stroke="${col}" stroke-width="14"/>${Array.from({length:16},(_,i)=>`<path transform="rotate(${i*22.5})" d="M-7 -${r-8}v-24h14v24" fill="${col}"/>`).join('')}<circle r="${r*.55}" fill="none" stroke="${col}" stroke-width="3"/>${path(`M-${r} 0H${r}M0 -${r}V${r}`,col,4)}</g>`;
 if(g===0){
  art+=border();
  if(v===0)for(let i=0;i<2400;i++)art+=circle(i*83%1200,i*137%840,.6+i%3*.45,accent,.16);
  if(v===1)for(let i=0;i<90;i++)art+=path(`M${i*67%1200} ${i*113%840}l${40+i%80} -15`,'#e7c494',1,.3);
  if(v===2)for(let y=0;y<840;y+=65)for(let x=0;x<1200;x+=90)art+=rect(x+(y%130?45:0),y,82,57,'none',.6,`rx="15" stroke="${accent}" stroke-width="5"`);
  if(v===3)for(let y=0;y<840;y+=34)for(let x=0;x<1200;x+=38)art+=circle(x+(y%68?19:0),y,3,'#766448',.5);
  if(v===4)for(let i=0;i<360;i++)art+=path(`M0 ${i*3}h1200`,accent,1,.14);
  if(v===5)for(let i=-900;i<1300;i+=90)art+=path(`M${i} 0l840 840M${i} 840l840 -840`,accent,4,.65);
  if(v===6)for(let x=90;x<1200;x+=120)for(let y=70;y<850;y+=180)art+=leaf(x,y,.8)+leaf(x+40,y+40,-.6);
  if(v===7)for(let i=-840;i<1200;i+=12)art+=path(`M${i} 0l840 840M${i} 840l840 -840`,accent,1,.4);
 }
 if(g===1){
  if([0,1,5,7].includes(v))for(let i=0;i<230;i++)art+=path(`M0 ${i*4}h1200`,accent,i%5?1:2,.2);
  if(v===1)art+=path('M-100 700L900 -100M200 940L1300 100','#fff',170,.35);
  if(v===2)for(let i=0;i<850;i++)art+=`<ellipse cx="${i*97%1200}" cy="${i*73%840}" rx="18" ry="13" fill="none" stroke="${accent}" stroke-width="3" opacity=".32"/>`;
  if(v===3)for(let i=0;i<150;i++)art+=circle(i*131%1200,i*181%840,10+i%30,'#529b7f',.18);
  if(v===4)for(let i=-30;i<110;i++)art+=path(`M-20 ${i*13}C260 ${i*13-180} 440 ${i*13+200} 650 ${i*13}S950 ${i*13-160} 1240 ${i*13+40}`,accent,3,.6);
  if(v===6)for(let i=0;i<180;i++)art+=circle(i*139%1200,i*193%840,8+i%55,'#12101e',.17);
 }
 if(g===2){
  if(v===0||v===7)for(let y=0;y<900;y+=100)for(let x=0;x<1250;x+=100)art+=rect(x,y,96,96,`hsl(${v===0?(x*3+y)%360:25+(x+y)%30} 45% ${25+(x+y)%35}%)`,.85,'stroke="#16262d" stroke-width="6"');
  if(v===1)for(let i=0;i<50;i++)art+=circle(i*137%1200,i*193%840,40+i%50,'#d5f1e5',.18);
  if(v===2)for(let i=-5;i<16;i++)art+=`<path d="M${i*100} 0l240 420 -240 420 -100 -420Z" fill="hsl(${i*39+180} 70% 70%)" opacity=".45"/>`;
  if(v===3)for(let i=0;i<40;i++)art+=path(`M-20 ${i*25}Q280 ${i*25-170} 600 ${i*25}T1220 ${i*25}`,i%3?'#69d2c2':gold,8,.5);
  if(v===4)for(let x=-100;x<1300;x+=150)for(let y=-50;y<900;y+=150)art+=`<path d="M${x} ${y}l75 -75 75 75 -75 75Z" fill="#fff" opacity=".2" stroke="${base}" stroke-width="3"/>`;
  if(v===5)for(let x=80;x<1250;x+=180)art+=leaf(x,580,3,gold)+path(`M${x} 0Q${x+150} 420 ${x} 840`,gold,5,.65);
  if(v===6)art+=path('M-100 600L900 -100M200 940L1300 100','#b2c7ce',120,.14);
 }
 if(g===3){
  if(v===0||v===1)for(let y=-80;y<900;y+=170)for(let x=-90;x<1300;x+=210)art+=`<path d="M${x} ${y}l105 -60 105 60v115l-105 60 -105 -60Z M${x} ${y}l105 65 105 -65M${x+105} ${y+65}v110" fill="${accent}" fill-opacity="${.16+(x+y+200)%5*.07}" stroke="${accent}" stroke-width="4"/>`;
  if(v===2)for(let y=75;y<850;y+=170)for(let x=85;x<1200;x+=180)art+=`<ellipse cx="${x}" cy="${y}" rx="65" ry="80" fill="${accent}" opacity=".5" stroke="${gold}" stroke-width="4"/>`+circle(x-20,y-30,13,'#fff',.3);
  if(v===3)for(let i=0;i<22;i++)art+=`<ellipse cx="600" cy="420" rx="${70+i*32}" ry="${40+i*24}" fill="none" stroke="${i%3?accent:'#e5d8ed'}" stroke-width="12" opacity=".55"/>`;
  if(v===4||v===7)for(let i=0;i<130;i++)art+=`<ellipse cx="${i*137%1200}" cy="${i*179%840}" rx="${v===4?50:100}" ry="${v===4?24:60}" transform="rotate(${i*31})" fill="hsl(${i*37%360} ${v===4?65:25}% ${v===4?70:86}%)" opacity=".45"/>`;
  if(v===5)for(let i=0;i<160;i++)art+=circle(i*131%1200,i*193%840,i%5===0?3:1.5,gold,.85);
  if(v===6)for(let i=0;i<45;i++)art+=`<ellipse cx="260" cy="470" rx="${50+i*27}" ry="${30+i*17}" fill="none" stroke="${i%2?accent:'#072e23'}" stroke-width="10"/>`;
 }
 if(g===4){
  if(v<4)for(let i=0;i<110;i++)art+=path(`M${i*13} -20C${i*13+160} 180 ${i*13-140} 580 ${i*13+25} 870`,accent,i%5?2:5,.36);
  if(v===0)for(let i=0;i<12;i++)art+=`<ellipse cx="${i*197%1200}" cy="${i*173%840}" rx="${30+i*5}" ry="${15+i*3}" fill="none" stroke="${base}" stroke-width="8" opacity=".55"/>`;
  if(v===4)for(let x=0;x<1200;x+=65)art+=rect(x,0,58,840,accent,.22)+path(`M${x} 260h58M${x} 570h58`,base,6,.7);
  if(v===5)for(let i=0;i<2300;i++)art+=circle(i*131%1200,i*193%840,2+i%5,i%2?base:accent,.4);
  if(v===6||v===7)for(let x=-100;x<1300;x+=140)for(let y=-80;y<900;y+=140)art+=`<path d="M${x} ${y}l70 -70 70 70 -70 70Z" fill="${(x+y)%280===0?accent:base}" stroke="${gold}" stroke-width="2" opacity=".7"/>`;
 }
 if(g===5){
  for(let x=0;x<1200;x+=6)art+=path(`M${x} 0v840`,accent,1,.15);for(let y=0;y<840;y+=8)art+=path(`M0 ${y}h1200`,accent,1,.12);
  if(v===1)for(let i=0;i<15;i++)art+=path(`M${i*110-100} 0Q${i*110+140} 400 ${i*110-80} 840`,'#fff',35,.12);
  if(v===3||v===4||v===6)for(let x=80;x<1200;x+=150)for(let y=90;y<840;y+=180)art+=leaf(x,y,1.1,v===6?'#cf9a82':accent)+leaf(x+30,y+70,-.8);
  if(v===5)for(let i=0;i<1200;i+=60)art+=rect(i,0,20,840,'#c09664',.2)+rect(0,i,1200,20,'#c09664',.2);
  if(v===7)for(let x=0;x<1200;x+=130)for(let y=0;y<840;y+=130)art+=`<path d="M${x} ${y}q65 -110 130 0q-65 110 -130 0Z" fill="none" stroke="${accent}" stroke-width="5"/>`;
 }
 if(g===6){
  if(v!==4&&v!==6)for(let i=-10;i<35;i++)art+=path(`M${i*65} -20Q${i*65+270} 200 ${i*65-70} 440T${i*65+200} 900`,v===1?'#6e7e85':i%4?accent:gold,i%5?2:7,.5);
  if(v===4)for(let i=0;i<2200;i++)art+=circle(i*131%1200,i*193%840,1+i%4,i%2?accent:'#e1d8c8',.45);
  if(v===6)for(let i=0;i<100;i++)art+=path(`M0 ${i*9}q300 -15 600 0t600 0`,accent,i%3?2:5,.5);
 }
 if(g===7||g===11){
  art+=border(40,gold)+border(58,gold);
  if((g===7&&v===0)||(g===11&&v===6))for(let i=0;i<25;i++)art+=path(`M600 730L${i*60-120} 65`,gold,3,.65);
  else if((g===7&&[1,2,3,4].includes(v))||(g===11&&v===0))for(let x of [95,1105])for(let y=100;y<820;y+=130)art+=leaf(x,y,1,gold)+leaf(x+30,y+50,-.7,gold);
  else if((g===7&&v===6)||(g===11&&v===1))for(let x=160;x<1200;x+=220)art+=path(`M${x-80} 770V270Q${x-80} 150 ${x} 80Q${x+80} 150 ${x+80} 270V770`,gold,5,.7);
  else if((g===7&&v===7)||(g===11&&v===7))for(let x=90;x<1150;x+=65)for(let y=90;y<800;y+=65)art+=rect(x,y,55,55,`hsl(${(x+y)*3%360} 35% 45%)`,.65);
  else if(g===11&&v===4)for(let y=160;y<740;y+=35)art+=path(`M160 ${y}h${650+y%170}`,base,2,.25);
  else if(g===11&&v===5)for(let x=180;x<1100;x+=200)art+=path(`M${x} 160q-100 200 0 400t0 200`,gold,2,.5);
  else {art+=`<ellipse cx="600" cy="420" rx="240" ry="300" fill="none" stroke="${gold}" stroke-width="8"/>`;for(let i=0;i<16;i++)art+=`<g transform="rotate(${i*22.5} 600 420)">${leaf(600,180,.8,gold)}</g>`;}
  if(g===11&&v===2)for(let i=0;i<13;i++)art+=path(`M${i*100} 90q100 300 0 660M90 ${i*60}h1020`,base,2,.25);
 }
 if(g===8){
  if([0,5].includes(v))for(let i=0;i<13;i++)art+=gear(i*271%1200,i*197%840,45+i%4*18);
  if([1,6,7].includes(v)){for(let i=0;i<280;i++)art+=circle(i*131%1200,i*193%840,i%7===0?3:1,'#e0d9c6',.7);if(v===1)for(let i=0;i<20;i++)art+=path(`M${i*61} ${i*137%840}l90 -50 80 90`,accent,1,.55);if(v===6)for(let i=0;i<35;i++)art+=circle(i*137%1200,i*193%840,70,'#b65dbd',.07);if(v===7)art+=circle(600,420,210,'#ccd2d9',.85)+circle(655,390,198,base);}
  if(v===2){art+=border(65,gold);for(let i=0;i<7;i++)art+=`<g transform="translate(${170+i*140} ${i%2?650:170})">${path('M0 -55L48 28H-48Z',gold,3)}<circle r="60" fill="none" stroke="${gold}" stroke-width="2"/></g>`;}
  if(v===3)for(let x=0;x<1250;x+=95)art+=path(`M${x} 900Q${x-40} 400 ${x+30} -30`,accent,16,.5)+leaf(x,370,2);
  if(v===4)for(let y=-60;y<900;y+=85)for(let x=0;x<1300;x+=110)art+=`<path d="M${x+(y%170?55:0)-55} ${y}q55 130 110 0" fill="${base}" stroke="${accent}" stroke-width="4"/>`;
 }
 if(g===9){
  if([0,3,4,7].includes(v))for(let i=0;i<30;i++){const x=i*137%1200,y=i*193%840;art+=leaf(x,y,1.2);if(v===0)for(let j=0;j<6;j++)art+=`<ellipse cx="${x}" cy="${y-65}" rx="10" ry="24" transform="rotate(${j*60} ${x} ${y-45})" fill="${['#965571','#b58d46','#788bab'][i%3]}"/>`;if(v===7)for(let j=0;j<7;j++)art+=leaf(x+10,y-j*18,.3);}
  if(v===1)for(let i=0;i<100;i++)art+=leaf(i*137%1200,i*193%840,.9,['#b86f29','#ca9e46','#873c2f'][i%3]);
  if(v===2)for(let i=0;i<12;i++)art+=path(`M${i*110} 0l-30 150 90 170 -65 200 100 320`,gold,4,.85);
  if(v===5)for(let i=-8;i<40;i++)art+=path(`M-20 ${i*28}Q300 ${i*28-240} 600 ${i*28}T1220 ${i*28}`,accent,5,.55);
  if(v===6)for(let i=0;i<24;i++){const x=i*137%1200,y=i*193%840;art+=`<path d="M${x} ${y}c-120 -140 -130 100 0 30c130 70 120 -170 0 -30Z" fill="${accent}" opacity=".65"/>`+path(`M${x} ${y-10}v65`,base,4,1);}
 }
 if(g===10){
  if(v===0||v===3)for(let i=0;i<24;i++){const x=i*137%1200,y=i*193%840;art+=i%2?circle(x,y,35+i%4*15,['#b04432','#d8a640','#304c65'][i%3],.85):rect(x,y,110,100,['#b04432','#d8a640','#304c65'][i%3],.85);}
  if(v===1)art+=circle(900,210,130,accent,.7)+path('M170 650H1030',base,2,.5);
  if(v===2)for(let x=-100;x<1300;x+=140)for(let y=-50;y<900;y+=140)art+=`<path d="M${x} ${y}l70 -40 70 40v80l-70 40 -70 -40Z M${x} ${y}l70 40 70 -40M${x+70} ${y+40}v120" fill="none" stroke="${accent}" stroke-width="4"/>`;
  if(v===4||v===7)for(let i=-10;i<55;i++)art+=path(`M-30 ${i*25}C300 ${i*25-190} 600 ${i*25+190} 1230 ${i*25-150}`,accent,v===4?12:3,.5);
  if(v===5)for(let i=0;i<20;i++)art+=`<path d="M${i*70-100} 0l300 840h90L${i*70-10} 0Z" fill="hsl(${i*32} 65% 75%)" opacity=".4"/>`;
  if(v===6)for(let i=0;i<20;i++)art+=rect(i*28,i*20,1200-i*56,840-i*40,'none',.75,`stroke="${accent}" stroke-width="7"`);
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="840" viewBox="0 0 1200 840"><title>${c.name.replaceAll('&','&amp;')}</title><defs><linearGradient id="base" x2="100%" y2="100%"><stop stop-color="${base}"/><stop offset=".52" stop-color="${accent}"/><stop offset="1" stop-color="${base}"/></linearGradient><linearGradient id="spine"><stop stop-color="#000" stop-opacity=".6"/><stop offset=".035" stop-color="#fff" stop-opacity=".22"/><stop offset=".075" stop-color="#000" stop-opacity=".3"/><stop offset=".14" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient><filter id="grain"><feTurbulence baseFrequency="${g===0?.6:.18}" numOctaves="2" seed="${c.id}" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter></defs>${rect(0,0,1200,840,'url(#base)')}${art}${rect(0,0,1200,840,'#fff',.055,'filter="url(#grain)"')}${rect(0,0,1200,840,'url(#spine)')}</svg>`;
}

// COVER_INK_TONES_BEGIN
const coverInkTones={"0":["#ffffff","#bb6c47"],"1":["#dbe0dc","#475c4c"],"2":["#dfdfde","#565656"],"3":["#e3e9e0","#936548"],"4":["#272116","#ac9263"],"5":["#000000","#9a8163"],"6":["#26211a","#8f8e79"],"7":["#232122","#8f7e79"],"8":["#dbdee0","#747554"],"9":["#000000","#9b938c"],"10":["#d9dce1","#465368"],"11":["#292622","#a29481"],"12":["#e7dada","#814646"],"13":["#d9dfe5","#46647e"],"14":["#ffffff","#c56449"],"15":["#e7e0dd","#886554"],"16":["#dae0de","#4e6257"],"17":["#1e2224","#8998a0"],"18":["#d9dbdd","#474e58"],"19":["#ffffff","#9b9a81"],"20":["#f2e4dc","#ab6a4b"],"21":["#e4dcdb","#724a4a"],"22":["#dddddd","#4f4f4f"],"23":["#262422","#91897e"],"24":["#e9e0dc","#7b5c4e"],"25":["#e5dfdd","#68534d"],"26":["#191913","#73603e"],"27":["#e6e5e5","#696866"],"28":["#dbdee1","#535f6c"],"29":["#e6e0dc","#886654"],"30":["#222529","#717b89"],"31":["#dfdadc","#594650"],"32":["#e4dfdd","#706152"],"33":["#dddddc","#7f6953"],"34":["#dcdee0","#515964"],"35":["#e5dbdb","#774949"],"36":["#e5dfdd","#775a4e"],"37":["#dee0dc","#957d58"],"38":["#dce4e4","#74776e"],"39":["#dedddd","#575655"],"40":["#f0e2dc","#aa664a"],"41":["#e9e1dd","#7d5d4f"],"42":["#e4dbdc","#6c494c"],"43":["#282521","#9e917e"],"44":["#e8e1e2","#816166"],"45":["#dbdcde","#4c5156"],"46":["#dde0dd","#5e6053"],"47":["#e5dbdc","#744b4e"],"48":["#1a1917","#5e5852"],"49":["#262627","#a4a4a4"],"50":["#000000","#b27c65"],"51":["#e8e5e1","#7c6c5c"],"52":["#e6e6e6","#7c7c79"],"53":["#211712","#b48c77"],"54":["#e5e4e3","#6b6966"],"55":["#241c0f","#80602f"],"56":["#000000","#47748f"],"57":["#1b2320","#4a705e"],"58":["#202523","#6e8984"],"59":["#111d1b","#4e8d8d"],"60":["#252322","#88807a"],"61":["#23231f","#767b65"],"62":["#e8e8e8","#84817c"],"63":["#2a1f0e","#996214"],"64":["#d9e1dc","#4a6d59"],"65":["#dadbde","#49515d"],"66":["#e9dadb","#8f474d"],"67":["#e4dfe5","#9c858f"],"68":["#23211c","#80755e"],"69":["#dbdde5","#4d597b"],"70":["#dae4de","#4c8d6c"],"71":["#242221","#88807e"],"72":["#ebe2dd","#a27359"],"73":["#dedddd","#595655"],"74":["#e5dedc","#76564f"],"75":["#281c0e","#99682f"],"76":["#271e0f","#976c34"],"77":["#261a10","#936239"],"78":["#dddcdc","#635651"],"79":["#282118","#9a7854"],"80":["#d9dadc","#484b56"],"81":["#24201c","#8a7764"],"82":["#24211e","#8e8376"],"83":["#dbdee3","#4c576c"],"84":["#ffffff","#97957a"],"85":["#e3e1de","#736c5e"],"86":["#d9dbde","#484e57"],"87":["#25211e","#928176"],"88":["#dbdbda","#53504c"],"89":["#292928","#a3a3a2"],"90":["#272117","#997848"],"91":["#e2e8e2","#728b6d"],"92":["#dbdbdb","#4b4b4b"],"93":["#2a2826","#a49f97"],"94":["#28231d","#998063"],"95":["#dde1e8","#516182"],"96":["#dcdfdd","#4e5b53"],"97":["#dee0dd","#535f52"],"98":["#dcdedd","#525955"],"99":["#dcdddf","#4e555d"],"100":["#231915","#81584a"],"101":["#dcdfdf","#4e5c59"],"102":["#dddedf","#535559"],"103":["#dbdee1","#616061"],"104":["#dddee0","#53575f"],"105":["#dcdddf","#4f535c"],"106":["#e1dbda","#624a48"],"107":["#dee0de","#5b6259"],"108":["#dcdedd","#516154"],"109":["#e1e1e1","#a1978d"],"110":["#dcdde1","#50535c"],"111":["#dddddd","#515151"],"112":["#292724","#a39989"],"113":["#e9dfdb","#875b4d"],"114":["#1e1f1b","#737866"],"115":["#292621","#a5957b"],"116":["#e7e3e1","#736960"],"117":["#d9e5e7","#4e92a3"],"118":["#dcdde1","#4c5161"],"119":["#2a261f","#a69073"],"120":["#dfdfde","#5e5d5b"],"121":["#272523","#968e83"],"122":["#e5e7ea","#7c8289"],"123":["#e9e2de","#64726f"],"124":["#e5e6e6","#8e8f90"],"125":["#000000","#4a6383"],"126":["#e1e1e1","#9a9896"],"127":["#24211d","#937f69"],"128":["#dcdee1","#545a66"],"129":["#e2e0de","#735f55"],"130":["#282118","#92744a"],"131":["#dce0dc","#4e5e51"],"132":["#26221b","#998665"],"133":["#e8dedd","#815352"],"134":["#dcdde0","#4d535e"],"135":["#27231e","#866a49"]};
// COVER_INK_TONES_END
// Physical substrate drives both the personal lettering and permanent brand.
export function coverSurface(id){
 const n=Number(id),design=coverById(n);
 const overrides={2:'stone',3:'glass',4:'parchment',6:'parchment',17:'parchment',104:'leather',105:'leather',106:'leather',107:'wood',108:'leather',109:'metal',110:'glass',111:'stone',112:'parchment',113:'leather',114:'stone',115:'parchment',116:'wood',117:'glass',118:'fabric',119:'parchment',120:'leather',121:'stone',122:'metal',123:'wood',124:'metal',125:'glass',126:'metal',127:'stone',128:'leather',129:'leather',130:'parchment',131:'leather',132:'parchment',133:'leather',134:'leather',135:'parchment'};
 if(overrides[n])return overrides[n];
 if(design)return ['leather','metal','glass','gem','wood','fabric','stone','leather'][design.group]||'leather';
 return [3,7,30,38].includes(n)?'gem':[9,27].includes(n)?'metal':[5,6].includes(n)?'metal':[8,10,14,19,28,31].includes(n)?'fabric':[15,29].includes(n)?'wood':'leather';
}
// Colour is a finish preference, not a fixed flat pigment. On a pale cover
// gold becomes antique gold rather than disappearing into the artwork.
export function coverLetteringPalette(id,ink=''){
 const tones=coverInkTones[Number(id)];
 const lightInk=tones&&[1,3,5].reduce((sum,i)=>sum+parseInt(tones[0].slice(i,i+2),16),0)/3>128;
 const pale=!!tones&&!lightInk;
 const surface=coverSurface(id);
 const gold=ink.toLowerCase()==='#e4c18c'||(!ink&&surface==='leather');
 const white=ink.toLowerCase()==='#fff9ec';
 const black=ink.toLowerCase()==='#273238';
 const custom=/^#[0-9a-f]{6}$/i.test(ink)?ink:'';
 const mix=(a,b,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
 const cast=surface==='metal'||surface==='stone'||surface==='glass'||surface==='gem';
 const face=gold?(cast?(pale?'#a78b52':'#c5ae75'):(pale?'#a87325':'#d9ae54')):white?'#fff9ec':black?'#273238':custom||tones?.[0]||'#d9b66b';
 const highlight=gold?(cast?mix(face,'#fff2cf',.36):(pale?'#ecce86':'#fff1b7')):mix(face,'#ffffff',.65);
 const shade=gold?(cast?mix(face,'#5b482b',.28):(pale?'#70430e':'#805014')):mix(face,'#161716',.50);
 const bevel=gold?(cast?mix(face,'#fff7df',.55):(pale?'#f7e3b5':'#ffe6a7')):mix(face,'#ffffff',.53);
 const depth=black?'#151a1d':gold?(cast?mix(face,'#342d20',.38):(pale?'#5a3810':'#52310c')):mix(face,'#171619',.52);
 const rim=pale?'#44301da8':'#120d09c9';
 const satin=mix(face,highlight,.46),softshade=mix(face,shade,.5);
 return {face,highlight,shade,bevel,depth,rim,satin,softshade,contact:pale?'#fff5d9b8':'#fff8d590',pale};
}
export function coverInscription({id,owner='',title='',year,ink='',escape:esc}){
 const design=coverById(id),g=design?.group,surface=coverSurface(id);
 const ornate=design&&![0,4,6].includes(g),tones=coverInkTones[Number(id)];
 const palette=coverLetteringPalette(id,ink);
 const inkStyle=Object.entries(palette).filter(([key])=>key!=='pale').map(([key,value])=>'--letter-'+key+':'+value).join(';');
 const brandStyle=tones?` style="--cover-brand-ink:${tones[1]}"`:'';
 // The solid text is always present; only the decorative face uses clipped
 // gradients. Safari can therefore never make the lettering disappear.
 const letter=(cls,value)=>{const text=esc(String(value));return `<span class="${cls}"><span class="cover-letter-base">${text}</span><span class="cover-letter-finish" aria-hidden="true" data-relief="${text}"></span></span>`;};
 return `<span class="cover-inscription" style="${inkStyle}" data-surface="${surface}" data-tone="${palette.pale?'pale':'dark'}" data-placement="${ornate?'left':'centre'}">${letter('cover-year',year)}${owner?letter('cover-owner',owner):''}${title?letter('cover-title',title):''}</span><span class="emboss-logo cover-brand"${brandStyle} data-surface="${surface}" data-placement="${ornate?'left':'centre'}" aria-label="Ringbound"><svg viewBox="0 0 128 128" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="M40 14h54a13 13 0 0 1 13 13v58a13 13 0 0 1-13 13H40a13 13 0 0 1-13-13V27a13 13 0 0 1 13-13ZM41 34a6.4 6.4 0 1 0 0 12.8A6.4 6.4 0 0 0 41 34Zm0 28a6.4 6.4 0 1 0 0 12.8A6.4 6.4 0 0 0 41 62Z"/><path d="M25 35h16a5.4 5.4 0 0 1 0 10.8H25a5.4 5.4 0 0 1 0-10.8Zm0 28h16a5.4 5.4 0 0 1 0 10.8H25a5.4 5.4 0 0 1 0-10.8Z" fill="none" stroke="currentColor" stroke-width="5.5"/><path d="M45 100h21v18l-10.5-8-10.5 8Z" fill="currentColor"/></svg><span>Ringbound</span></span>`;
}

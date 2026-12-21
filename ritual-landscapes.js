// Weekly miniature paper landscapes. Every scene is authored as a different
// composition (not a seed changing the same hills). No external assets or I/O.
// Rows: title, unique motif, season, movement, palette, terrain, focal objects,
// night movement. The optional 53rd ISO week has its own winter scene.
const rows = [
 ['Snowy railway station','snow-station','winter','snow','frost','plain','station train pine','lantern'],
 ['Alpine cable cars','alpine-cable','winter','snow','ice','peaks','cable chalet pine','aurora'],
 ['Skaters on a frozen pond','frozen-skate','winter','snow','lilac','ice','skaters pine','stars'],
 ['Snow in the fir forest','fir-snow','winter','snow','pine','forest','firgrove deer','aurora'],
 ['A winter lighthouse','winter-light','winter','snow','coastal','sea','lighthouse wave','beam'],
 ['Snow on the city roofs','snow-city','winter','snow','rosefrost','city','town clock','windows'],
 ['A fireside cottage','winter-cottage','winter','snow','frost','hills','cottage smoke fir','smoke'],
 ['Frost on the canal','frost-canal','winter','snow','ice','canal','narrowboat swans bridge','ripples'],
 ['First crocuses','crocuses','spring','petals','mint','garden','crocus gate','fireflies'],
 ['Apple orchard blossom','apple-blossom','spring','petals','blossom','hills','orchard basket','lantern'],
 ['Willow beside the river','willow-river','spring','ripples','mint','river','willow swans','ripples'],
 ['Dutch tulip fields','tulip-mill','spring','breeze','tulip','fields','tulips mill','windows'],
 ['Cherry blossom and pagoda','cherry-pagoda','spring','blossom','blossom','garden','pagoda cherry','lantern'],
 ['A little April shower','april-shower','spring','rain','rain','lane','umbrella puddle','rain'],
 ['Koi in the garden pond','koi-garden','spring','ripples','jade','pond','koi archedbridge lotus','fireflies'],
 ['Spring harbour','spring-harbour','spring','birds','coastal','sea','harbour gull','beam'],
 ['Bluebell woods','bluebell-wood','spring','petals','lilac','forest','bluebells deer','fireflies'],
 ['Bicycle on the towpath','canal-bike','spring','breeze','mint','canal','bicycle narrowboat','lantern'],
 ['Green vineyard','spring-vines','spring','breeze','jade','fields','vines villa','stars'],
 ['White cliffs and sheep','white-cliffs','spring','birds','coastal','cliffs','sheep gull','stars'],
 ['Wildflower garden','wildflowers','spring','butterflies','tulip','garden','wildflowers bees','fireflies'],
 ['Sailing on the blue sea','summer-sail','summer','sails','blue','sea','sails buoy','ripples'],
 ['Kites over the dunes','summer-kite','summer','breeze','sand','dunes','kite beachhut','stars'],
 ['Lavender in Provence','lavender','summer','butterflies','lavender','fields','lavender farmhouse','fireflies'],
 ['Balloons over the hills','balloons','summer','breeze','peach','hills','balloons picnic','stars'],
 ['Red poppy meadow','poppies','summer','breeze','poppy','garden','poppies butterfly','fireflies'],
 ['Mediterranean morning','med-coast','summer','waves','blue','cliffs','villa cypress boat','windows'],
 ['Waterfall in the mountains','waterfall','summer','ripples','jade','peaks','waterfall canoe','stars'],
 ['A fountain in the park','city-fountain','summer','ripples','mint','park','fountain bench','lantern'],
 ['Golden wheat fields','wheat-field','summer','breeze','wheat','fields','wheat barn','fireflies'],
 ['Island boats and palms','island-harbour','summer','sails','blue','lagoon','palms boats','ripples'],
 ['A walk above the clouds','summit','summer','birds','ice','peaks','summit eagle','stars'],
 ['Train over a stone viaduct','viaduct','summer','breeze','peach','river','viaduct train','windows'],
 ['Sunflowers at the farm','sunflowers','summer','butterflies','wheat','fields','sunflowers barn','fireflies'],
 ['Apple harvest','apple-harvest','autumn','leaves','copper','orchard','appletree basket','lantern'],
 ['A fox in crimson woods','crimson-fox','autumn','leaves','crimson','forest','redgrove fox','fireflies'],
 ['The harvest windmill','harvest-mill','autumn','breeze','wheat','fields','mill hay','windows'],
 ['Copper lake and canoe','copper-lake','autumn','leaves','copper','lake','canoe reed','ripples'],
 ['Mist at the canal lock','misty-lock','autumn','mist','mist','canal','lock narrowboat','mist'],
 ['A cottage in amber hills','amber-cottage','autumn','leaves','copper','hills','cottage smoke oak','smoke'],
 ['Pumpkins at the gate','pumpkin-gate','autumn','leaves','pumpkin','garden','pumpkins gate','lantern'],
 ['Wind along the cliffs','autumn-cliffs','autumn','birds','storm','cliffs','gull rocky','beam'],
 ['Lanterns in the old town','lantern-town','autumn','leaves','crimson','city','town lanterns','lantern'],
 ['Golden birches','golden-birches','autumn','leaves','gold','forest','birches path','fireflies'],
 ['Quiet woodland river','woodland-stream','autumn','mist','mist','river','log bridge heron','ripples'],
 ['Fishing boats in November','nov-harbour','autumn','waves','storm','sea','fishing harbour','windows'],
 ['Bonfire and autumn stars','bonfire','autumn','leaves','pumpkin','plain','bonfire hay','embers'],
 ['Snow on the mountain pass','snow-pass','winter','snow','ice','peaks','mountainroad chalet','aurora'],
 ['The winter market','winter-market','winter','snow','rosefrost','city','market lanterns','lantern'],
 ['A palace made of ice','ice-palace','winter','snow','lilac','ice','palace fir','stars'],
 ['Snowy woodland & northern lights','winter-aurora','winter','snow','pine','forest','firgrove snowman','aurora'],
 ['Christmas lights in the snow','christmas-square','winter','snow','rosefrost','plain','festivetree chalets garland','lantern'],
];
export const ritualScenes=Object.freeze(rows.map(row=>Object.freeze(row)));
const extraWeek=Object.freeze(['New Year fireworks','new-year','winter','snow','lilac','city','town fireworks','fireworks']);
export function weeklyScene(week){
 const index=week===53?52:week-1;
 const [name,motif,season,motion,palette,terrain,objects,nightMotion]=index===52?extraWeek:ritualScenes[index]||ritualScenes[0];
 return {index,week,name,motif,season,motion,palette,terrain,objects,nightMotion};
}
const colourways={
 frost:['#bed5e5','#fff4e3','#acc6d3','#819eae','#53788b','#bddeed','#d26f54','#223849','#435d78'],
 ice:['#a6cfe7','#e9f4f3','#bdd9e8','#82afca','#4b82a0','#a7d2e6','#faad6d','#162b51','#4e7196'],
 lilac:['#d0c6e4','#f7eaf5','#b9bdd8','#8d9bae','#627290','#b5cdda','#d28f9d','#262345','#65678f'],
 pine:['#bfd6db','#eff6e9','#a0c0c2','#588b80','#285c58','#a2cdd1','#e8bd7a','#132f3b','#385b69'],
 coastal:['#a3d7e3','#ffe7c1','#a7cbd0','#669ca9','#326b83','#6ab9c8','#ed815e','#193850','#376681'],
 rosefrost:['#e1c0cb','#ffebde','#c4c6d9','#a493ac','#655978','#b8d6df','#d36556','#3c294c','#665173'],
 mint:['#bfe2d4','#fff3d1','#c0d9bf','#75ac8b','#39775f','#9ed3c3','#dbb36d','#194741','#4e7774'],
 blossom:['#e3c9d8','#fff0db','#d6d9be','#8bab88','#597d62','#a6d0cb','#e78ea4','#392b51','#735c7c'],
 tulip:['#c6e1df','#fff4bb','#b8d3a2','#78ac75','#437053','#94d3ca','#e54d65','#253c55','#6d607f'],
 rain:['#9cb7c6','#dce5dc','#b0bfb5','#71928a','#436967','#8fbdcb','#e5af58','#293b55','#52697d'],
 jade:['#bde6d7','#eaf3cc','#a5c6b2','#5ca88a','#286f5c','#8dd1c4','#eea96d','#173c3e','#3a7067'],
 blue:['#82c9eb','#fff0c6','#a6c6c7','#69a6a0','#3e7883','#419ec1','#f29b64','#153554','#3e6a99'],
 sand:['#bae0ee','#fff0bc','#decaa0','#d3ad72','#a2804b','#73bfc8','#ed8155','#243b50','#776476'],
 lavender:['#cfcae9','#ffe7cc','#d2c2d9','#9f91b8','#67648d','#a3c8d5','#9466bd','#2f294f','#685d92'],
 peach:['#c1dde0','#ffcfab','#e0d2ae','#9ab593','#5c8c78','#9ccdc8','#e8906e','#333b59','#785975'],
 poppy:['#b7dcd5','#fff1b6','#c5d8a4','#7fa66c','#477750','#86c6be','#d74243','#263e44','#735c6a'],
 wheat:['#bcdbe9','#ffe9a9','#d9ce9a','#c1a55c','#8f7840','#86bbbf','#e3a042','#283c51','#76664f'],
 copper:['#d9c5ad','#ffe7ba','#d3b88a','#ad835b','#825a48','#a2c1c4','#c96854','#392e46','#80615e'],
 crimson:['#d9bec3','#ffcfaa','#caa19b','#ad6463','#704c57','#a1bbc9','#c74d50','#40263e','#704865'],
 mist:['#bfc9cf','#e8e1ca','#c0c2b5','#889b91','#5f7068','#99b8be','#d2a472','#303c4a','#596775'],
 pumpkin:['#dbd1b4','#ffd7ac','#d2b78f','#b58859','#866044','#b2c5b8','#e87937','#38313d','#80604e'],
 storm:['#acb6cb','#e8ded4','#b4b4bd','#7b8c9a','#4e657a','#83a9b7','#d6a478','#25344c','#55667d'],
 gold:['#c8d5d7','#ffe4a4','#ddc99a','#b99d63','#88764d','#b3c6bf','#e3a33b','#313b4b','#80705d'],
};
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const g=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const path=(d,f,s='',w=1)=>`<path d="${d}" fill="${f}"${s?` stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`:''}/>`;
const circ=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const rect=(x,y,w,h,f,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const motion=(name,body,delay=0)=>`<g class="ritual-scene-motion ritual-motion-${name}" style="--scene-delay:-${delay}s">${body}</g>`;
function colours(scene,night){
 const [sky,horizon,far,mid,front,water,accent,dark,dusk]=colourways[scene.palette];
 return {sky:night?dark:sky,horizon:night?dusk:horizon,far:night?mix(far,dark,.51):far,mid:night?mix(mid,dark,.46):mid,front:night?mix(front,dark,.4):front,water:night?mix(water,dark,.5):water,accent:night?mix(accent,'#ffe4ad',.28):accent,paper:night?'#d2ddec':'#fffaf2',light:night?'#ffe2a0':'#fcf7e7',ink:night?'#253649':'#514f58',night,winter:scene.season==='winter'};
}
function landscape(type,c){
 const {far,mid,front,water,paper,winter}=c;
 const snow=winter?mix(paper,far,.18):mid;
 switch(type){
 case 'peaks':return path('M0 135L36 93 62 116 112 58 142 91 183 21 219 77 256 36 299 104 340 72V180H0Z',far)+path('M150 55l33-34 33 47-14-7-9 5-10-20-12 17-9-6zM238 58l18-22 29 47-14-8-10-11-7 7z',paper)+path('M0 142Q115 85 205 133T340 103V180H0Z',mid)+path('M0 165Q143 131 219 150T340 136V180H0Z',snow);
 case 'forest':return path('M0 120Q67 56 112 98T180 75Q252 41 340 100V180H0Z',far)+path('M0 144Q80 98 158 135Q260 85 340 119V180H0Z',mid)+path('M0 170Q112 145 213 156T340 142V180H0Z',winter?snow:front);
 case 'sea':case 'lagoon':return path('M0 106Q60 99 115 103T340 102V180H0Z',water)+motion('waves',path('M160 126q22-5 43 0t44 0t45 0t48 0M174 145q25-5 54 0t54 0t58 0M202 166q29-5 54 0t57 0', 'none',paper,1.6))+path(type==='lagoon'?'M0 165Q112 134 154 166T340 160V180H0Z':'M0 151Q82 126 148 161L179 180H0Z',mid);
 case 'cliffs':return path('M0 106H340V180H0Z',water)+path('M0 119Q109 70 164 99L222 92 247 112 228 154 208 161 179 180H0Z',paper)+path('M0 111Q110 60 163 91L224 85 248 105 231 114 214 106 198 115 168 101 143 109Z',mid)+motion('waves',path('M241 149q22-5 48 0t51 0M253 167q25-5 49 0t38 0','none',paper,1.4));
 case 'river':return path('M0 106Q90 65 173 105T340 84V180H0Z',far)+path('M0 129Q110 92 340 112V180H0Z',mid)+path('M0 164Q113 118 176 139T340 120V180H0Z',water)+path('M0 177Q150 157 228 170T340 155V180H0Z',front)+motion('waves',path('M177 150l45-3m50-11 42-2M247 157l35-2','none',paper,1.2));
 case 'pond':case 'lake':case 'ice':return path('M0 116Q80 77 162 105T340 83V180H0Z',far)+path('M0 131Q105 97 340 113V180H0Z',mid)+`<ellipse cx="249" cy="144" rx="99" ry="30" fill="${type==='ice'?mix(water,paper,.52):water}"/>`+motion('waves',path('M188 140h31m28-8h40m-63 25h74m-23-12h26','none',paper,1.3))+path('M0 160Q92 140 158 168T340 168V180H0Z',winter?snow:front);
 case 'canal':return path('M0 105Q95 78 171 110T340 96V180H0Z',far)+path('M0 130L340 106V180H0Z',mid)+path('M0 155L340 119V155L0 180Z',water)+path('M0 140L340 106V115L0 151Z',winter?snow:paper)+motion('waves',path('M185 145l63-7m12 15 45-6','none',paper,1.4));
 case 'fields':case 'orchard':return path('M0 113Q83 67 178 112T340 92V180H0Z',far)+path('M0 136Q104 91 340 105V180H0Z',mid)+[0,1,2,3,4,5].map(i=>path(`M${185+i*28} 115Q${154+i*30} 140 ${115+i*42} 180h15Q${175+i*31} 140 ${192+i*28} 115Z`,i%2?mix(front,mid,.25):mix(c.accent,mid,.5))).join('');
 case 'dunes':return path('M0 116H340V180H0Z',water)+path('M0 150Q123 84 217 137T340 116V180H0Z',far)+path('M0 174Q108 133 210 163T340 149V180H0Z',mid)+path('M190 158q30-9 58-5m36 7 28-5','none',paper,1.6);
 case 'city':return path('M0 122H340V180H0Z',far)+path('M0 148Q135 121 340 134V180H0Z',winter?snow:mid)+path('M0 173L340 157V180H0Z',front);
 case 'park':case 'garden':return path('M0 120Q123 66 340 108V180H0Z',far)+path('M0 149Q100 108 340 120V180H0Z',mid)+path('M0 172Q111 135 340 158V180H0Z',front)+path('M151 180Q191 154 261 145L279 151Q235 161 213 180Z',mix(paper,far,.5));
 case 'lane':return path('M0 119Q96 76 340 112V180H0Z',far)+path('M0 148Q111 108 340 127V180H0Z',mid)+path('M149 180Q186 143 307 118L322 122Q235 151 215 180Z',mix(front,paper,.34));
 default:return path('M0 124Q78 76 161 121T340 93V180H0Z',far)+path('M0 150Q106 105 208 133T340 118V180H0Z',mid)+path('M0 170Q116 142 214 155T340 145V180H0Z',winter?snow:front);
 }
}
function tree(x,y,s,c,kind='oak'){
 const {mid,front,paper,accent,ink,winter}=c;
 let trunk=path('M-1 0v29M0 12l-8-9M0 10l8-10','none',kind==='birch'?paper:ink,2);
 if(['pine','fir','cypress'].includes(kind)){
  const shape=kind==='cypress'?'M0-35Q-15-9-5 19H5Q15-9 0-35Z':'M0-31-15-7H-8L-19 8H-11L-22 23H22L11 8H19L8-7H15Z';
  return g(x,y,s,trunk+path(shape,front)+ (winter?path('M0-31l-10 18 10-4 10 4zM-18 10l18 5 18-5-9 11h-18z',paper):path('M0-30l-9 18 9-3 9 3z',mid)));
 }
 if(kind==='willow')return g(x,y,s,trunk+motion('sway',path('M0-21Q-24-25-28 8L-20 24-16 0-10 25-6 3 0 27 6 3 12 22 17-1 22 19Q29-17 0-21Z',mid)));
 if(kind==='birch')return g(x,y,s,path('M-2-17v46h4V-17z',paper)+path('M-2-7h4m-4 12h4m-4 8h4m-4 9h4','none',ink,1)+motion('sway',circ(0,-23,12,accent)+circ(-7,-15,8,mid)+circ(7,-15,9,accent)));
 const col=kind==='cherry'?'#efa8b8':kind==='red'?'#bc5f5f':kind==='apple'?'#94ac66':accent;
 return g(x,y,s,trunk+motion('sway',circ(0,-9,15,mid)+circ(-11,-2,10,mid)+circ(10,-3,11,col)+circ(-3,-15,9,col)+(kind==='apple'?circ(-9,-4,2,'#d35d52')+circ(8,-9,2,'#d35d52')+circ(4,0,2,'#d35d52'):'')));
}
function house(x,y,s,c,kind='cottage'){
 const {ink,paper,accent,night,light,winter}=c,h=kind==='villa'?34:kind==='town'?38:25,w=kind==='villa'?37:kind==='town'?22:28;
 const roof=kind==='villa'?path(`M-3 0H${w+3}L${w-2}-7H3Z`,accent):path(`M-5 2 ${w/2}-17 ${w+5} 2Z`,mix(accent,ink,.4));
 return g(x,y,s,rect(0,0,w,h,mix(paper,accent,.18),1)+roof+(winter?path(`M-5 2 ${w/2}-17 ${w+5} 2 ${w+1} 2 ${w/2}-12 -1 2Z`,paper):'')+rect(w-8,-10,5,9,ink)+rect(w/2-3,h-10,7,10,ink)+[0,1].map(i=>rect(4+i*(w-12),7,6,7,ink,1)+motion(night?'window':'still',rect(5+i*(w-12),8,4,5,night?light:c.water,1),i*2)).join(''));
}
function boat(x,y,s,c,kind='sail'){
 return g(x,y,s,motion('bob',path('M-18 4h36l-6 9h-25Z',c.accent,c.ink,.8)+(kind==='sail'?path('M0-27V4','none',c.ink,1.5)+path('M-2-26-17 1H-2Z',c.paper)+path('M2-19 15 1H2Z',c.light):kind==='fishing'?rect(-8,-8,17,12,c.paper,1)+rect(-5,-5,4,4,c.light)+rect(2,-5,4,4,c.light)+path('M3-8v-10l13 8','none',c.ink,1.5):path('M-13 1h25M-3-5l9 16','none',c.paper,1.5))));
}
function flowers(x,y,s,c,kind,count=5){
 const flower=(i)=>{const col=kind==='poppy'?'#e65e61':kind==='lavender'?'#9b78c4':kind==='bluebell'?'#747fdd':kind==='crocus'?'#b78bdd':kind==='sunflower'?'#ffc853':kind==='tulip'?['#e0646c','#ffcd64','#f49cac'][i%3]:c.accent;
 const petals=kind==='wheat'?path('M0-10l4 5-4 3-4-3zM0-6l4 5-4 3-4-3z',col):kind==='tulip'?path('M-5-5q1-7 5-2 4-5 5 2v3q-5 6-10 0z',col):kind==='lavender'||kind==='bluebell'?circ(-2,-7,2.4,col)+circ(2,-4,2.4,col)+circ(-2,-1,2.4,col):kind==='crocus'?path('M-5 2q-4-11 2-11l3 8 3-8q6 0 2 11Z',col):circ(0,-3,kind==='sunflower'?6:4,col)+circ(-4,-3,3,col)+circ(4,-3,3,col)+circ(0,-7,3,col)+circ(0,1,3,col)+circ(0,-3,2,kind==='sunflower'?'#82523b':'#f5d789');
 return motion('sway',path('M0 0v15m0-7-5-4m5 8 6-7','none',c.front,1.8)+petals,i*.63);};
 return Array.from({length:count},(_,i)=>g(x+(i%5)*14,y+Math.floor(i/5)*17+(i%2)*4,s*(.85+(i%3)*.14),flower(i))).join('');
}
function silhouette(kind,x,y,s,c){
 const {ink,accent,paper,light,night}=c;let body='';
 if(kind==='deer')body=path('M-12 3q-7-7 1-9h14l5-10 4 1 1 7-3 7-4 5v9m-5-11-3 11m-10-10-3 10','none',accent,3)+path('M10-14l-2-7m4 7 3-6','none',ink,1.4);
 if(kind==='fox')body=path('M-17 4q-5-7 2-11L0-5 6-11 12-6 20-2 12 2 6 1 4 8H1V3H-7l-3 5h-3l1-6q-13 7-18 1Z',accent)+path('M-26 4l-4-2 5 2M15-2l4 0-7 3Z',paper);
 if(kind==='sheep')body=circ(-6,-2,8,paper)+circ(2,-2,9,paper)+circ(9,0,5,ink)+path('M-7 4v8m9-7v7','none',ink,2);
 if(kind==='swans')body=path('M-14 3q8-9 18-4 4-3 1-8-4-6 2-9 6-2 7 4l-5 2 3 8q2 8-6 11h-15z',paper)+path('M13-15h5l-4 3Z',accent);
 if(kind==='heron')body=path('M-5 5q-8-8 2-14l9 2 4-11-1-8 5-1 2 9-5 16-6 6-1 15M1 4l-1 16','none',paper,2.4);
 if(kind==='gull'||kind==='eagle')body=path('M-22 2Q-9-10 0 0 10-10 22 2M-10 0 0 4 10 0','none',night?paper:ink,kind==='eagle'?2.5:1.7);
 if(kind==='butterfly')body=path('M0 2Q-14-13-11-2L0 5Q14-13 11-2L0 5Z',accent)+path('M0-3v10','none',ink,1);
 if(kind==='bees')body=circ(0,0,3,light)+path('M-1-3v6M1-3v6','none',ink,1)+circ(-2,-4,2,paper)+circ(2,-4,2,paper);
 return g(x,y,s,motion(kind==='gull'||kind==='eagle'?'flight':kind==='swans'?'bob':kind==='bees'||kind==='butterfly'?'flutter':'gentle',body));
}
function focal(token,c){
 const t=(x,y,s=1,k='oak')=>tree(x,y,s,c,k),h=(x,y,s=1,k='cottage')=>house(x,y,s,c,k),b=(x,y,s=1,k='sail')=>boat(x,y,s,c,k),f=(x,y,s,k,n)=>flowers(x,y,s,c,k,n),a=(k,x,y,s=1)=>silhouette(k,x,y,s,c);
 const {ink,paper,accent,mid,front,water,light,night,winter}=c;
 switch(token){
 case 'station':return h(190,108,1.25,'villa')+rect(177,142,153,5,paper)+path('M176 154h164M176 160h164','none',ink,1.5);
 case 'train':return g(244,146,.95,motion('travel',rect(-48,-13,68,13,accent,4)+rect(22,-15,19,15,ink,3)+rect(33,-22,5,7,ink)+[-40,-26,-12,2,25].map(x=>rect(x,-10,8,6,night?light:paper,1)).join('')+[-38,-12,15,31].map(x=>circ(x,2,4,ink)).join('')));
 case 'cable':return path('M159 30 340 90','none',ink,1.3)+g(238,56,1,motion('travel',path('M0 0v9','none',ink,2)+rect(-10,9,20,17,accent,3)+rect(-7,12,14,8,night?light:paper,1)));
 case 'chalet':return h(276,125,1.1)+t(311,126,.6,'pine');
 case 'pine':return t(190,119,.7,'pine')+t(319,126,.8,'pine');
 case 'fir':return t(327,122,1.3,'fir');
 case 'firgrove':return t(195,111,1.2,'fir')+t(228,119,.9,'fir')+t(275,100,1.6,'fir')+t(322,121,1.12,'fir');
 case 'skaters':return [0,1,2].map((i)=>g(204+i*43,135+i%2*12,.86,motion('skate',circ(0,-20,4,paper)+path('M0-17v11m0-8-8 4m8-4 8-3M0-6l-7 9m7-9 7 9','none',i%2?accent:ink,3)+path('M-10 4h6m8 0h6','none',paper,1.4),i*2))).join('');
 case 'deer':return a('deer',260,153,.85);
 case 'fox':return a('fox',270,158,.9);
 case 'lighthouse':return g(282,115,1.3,path('M-8 32-5-26H5L8 32Z',paper,ink,.7)+rect(-6,-16,12,6,accent)+rect(-7,5,14,6,accent)+rect(-7,-32,14,7,night?light:water)+path('M-10-32 0-41 10-32Z',ink)+ (night?motion('beam',path('M0-29 41-47V-12L0-25Z',light)):''));
 case 'wave':return motion('waves',path('M181 139q17-13 32 0t34 0t34 0M217 163q22-12 44 0t44 0','none',paper,2.5));
 case 'town':return h(166,111,.85,'town')+h(193,100,1.15,'town')+h(225,114,.82,'town')+h(259,92,1.3,'town')+h(302,108,1.03,'town');
 case 'clock':return g(260,81,.9,rect(-9,-13,18,34,paper)+path('M-12-13 0-25 12-13Z',ink)+circ(0,-3,6,night?light:paper)+path('M0-3v-4m0 4 3 2','none',ink,1.3));
 case 'cottage':return h(242,121,1.5)+t(218,132,.85,winter?'pine':'oak');
 case 'smoke':return motion('smoke',path('M275 102q-8-12 1-19t3-18','none',paper,4));
 case 'narrowboat':return g(250,142,1.15,motion('bob',path('M-32 2h70l-7 8h-51Z',accent)+rect(-23,-8,45,10,paper,2)+[-18,-6,6,17].map(x=>rect(x,-6,6,6,night?light:water,1)).join('')));
 case 'swans':return a('swans',204,149,.72)+a('swans',295,156,.56);
 case 'bridge':return g(260,125,1.15,path('M-55 0Q-32-31 0 0T55 0v9h-110Z',mix(paper,ink,.18))+path('M-43 9Q-28-9-13 9M13 9Q28-9 43 9',water)+path('M-55 0Q-32-31 0 0T55 0','none',paper,2));
 case 'archedbridge':return g(252,121,1.25,path('M-46 3Q0-27 46 3','none',accent,6)+path('M-46-6Q0-36 46-6M-31-15v16m31-21V-7m31-8V1','none',ink,1.6));
 case 'crocus':return f(210,132,1.25,'crocus',10);
 case 'gate':return g(302,113,1,path('M-9 23V-14M24 23V-14M-9-13q16-14 33 0M-9-2h33M-9 12h33M0-13v36m8-39v39m8-37v37','none',paper,2.1));
 case 'orchard':return t(187,115,.85,'cherry')+t(232,106,1.25,'cherry')+t(289,119,1.05,'cherry');
 case 'basket':return g(290,152,1.1,path('M-13 0h26l-3 13h-20Z',accent)+path('M-9 0q9-18 18 0','none',ink,2)+circ(-5,0,4,'#db7567')+circ(2,-2,4,'#e1ae55')+circ(7,0,3,'#ce6253'));
 case 'willow':return t(278,104,1.6,'willow');
 case 'tulips':return f(174,143,.9,'tulip',13);
 case 'mill':return g(269,99,1.45,path('M-10 29-5-11H5l10 40Z',paper)+path('M-8-11 0-21 8-11Z',accent)+rect(-3,19,6,10,ink)+motion('spin',path('M0-25v50M-25 0h50','none',ink,1.6)+path('M2-24h7v22H2Zm-4 26h-7v22h7Zm4 0h22v7H2Zm-4-4h-22v-7h22Z',paper,ink,.7)));
 case 'pagoda':return g(274,108,1.25,rect(-17,-23,34,50,mix(paper,accent,.25))+[-18,-4,10].map(y=>path(`M-23 ${y} 0 ${y-13} 23 ${y}Z`,accent,ink,.6)+rect(-3,y,6,9,night?light:ink)).join('')+path('M0-33v-7','none',accent,2));
 case 'cherry':return t(205,103,1.4,'cherry')+t(326,115,.8,'cherry');
 case 'umbrella':return g(258,124,1.4,motion('gentle',path('M-24-14Q0-42 24-14Q16-18 8-13 0-18-8-13-16-18-24-14Z',accent)+path('M0-37v48q0 8 7 6','none',ink,2)+circ(-1,-5,4,paper)+path('M-3 0v17m0-10-7 8m7-8 6 8','none',ink,4)));
 case 'puddle':return g(282,159,1,motion('waves',`<ellipse rx="30" ry="8" fill="${water}"/><ellipse rx="16" ry="4" fill="none" stroke="${paper}" stroke-width="1"/>`));
 case 'koi':return [0,1,2].map(i=>g(211+i*38,143+(i%2)*12,.8,motion('bob',path('M-10 0q8-11 18 0-10 11-18 0l-7-5v10z',i%2?paper:accent)+circ(5,-1,1,ink),i*1.8))).join('');
 case 'lotus':return f(294,137,.7,'crocus',4);
 case 'harbour':return h(237,102,.8,'town')+h(261,95,.95,'town')+h(290,105,.8,'town')+b(223,153,.87,'fishing')+b(305,149,.65);
 case 'gull':return a('gull',216,53,.8)+a('gull',271,64,.5);
 case 'bluebells':return f(199,145,1,'bluebell',10)+t(309,99,1.4,'oak');
 case 'bicycle':return g(224,133,.95,motion('travel',`<g stroke="${ink}" fill="none" stroke-width="2"><circle cx="-11" cy="7" r="11"/><circle cx="17" cy="7" r="11"/><path d="M-11 7 0-8 10 7h-21m21 0 7-19 5-3M-3-8h9"/></g>`+circ(0,-17,3,paper)+path('M0-14 4-7 9-1','none',accent,3)));
 case 'vines':return f(202,135,.8,'tulip',11)+path('M183 126h146m-130-10v24m28-26v24m29-26v24m28-26v24','none',ink,1.3);
 case 'villa':return h(267,108,1.1,'villa');
 case 'sheep':return a('sheep',185,116,.58)+a('sheep',214,111,.67);
 case 'wildflowers':return f(184,134,.95,'wild',12);
 case 'bees':return night?'':a('bees',225,115,1.3)+a('bees',294,130,1.2);
 case 'sails':return b(244,139,1.32)+b(302,154,.68);
 case 'buoy':return g(194,158,1,motion('bob',path('M-6 0h12l-2 6h-8zM0 0v-10','none',accent,2)+circ(0,-11,2.5,light)));
 case 'kite':return g(267,51,1,motion('flutter',path('M0-17 15 0 0 18-15 0Z',accent)+path('M0-17v35m-15-18h30M0 18q16 12 4 34t-7 35','none',paper,1.2)));
 case 'beachhut':return h(281,132,.8)+path('M274 155h46','none',ink,1.8);
 case 'lavender':return f(182,130,1.15,'lavender',13);
 case 'farmhouse':return h(276,99,1,'villa')+t(324,113,.6,'cypress');
 case 'balloons':return [0,1,2].map(i=>g(213+i*47,46+(i%2)*21,.8+(i===1?.3:0),motion('float',`<ellipse cy="-5" rx="16" ry="21" fill="${[accent,paper,mid][i]}"/>`+path('M-12-19q12 22 0 31M0-26V16M12-19q-12 22 0 31M-5 15l1 8h8l1-8','none',ink,.8)+rect(-5,22,10,7,accent),i*3))).join('');
 case 'picnic':return g(283,149,1,path('M-21 0h39l11 12h-60Z',paper)+path('M-12 0-5 12m9-12 7 12m-30-6h41','none',accent,1.5));
 case 'poppies':return f(185,136,1.16,'poppy',12);
 case 'butterfly':return night?'':a('butterfly',277,115,1.3);
 case 'cypress':return t(198,111,.85,'cypress')+t(321,98,1.2,'cypress');
 case 'boat':return b(284,153,.9);
 case 'waterfall':return path('M260 67 256 110 245 137 271 144 280 110 274 67Z',water)+motion('fall',path('M266 76v32l-10 20M272 85v24l-6 22','none',paper,2.1));
 case 'canoe':return b(242,155,.78,'canoe');
 case 'fountain':return g(266,121,1.25,`<ellipse cy="26" rx="34" ry="9" fill="${water}"/>`+path('M-27 20q27 17 54 0','none',paper,3)+path('M-4 20V-4h8v24','none',paper,5)+motion('fountain',path('M0-5Q-26-28-25 12M0-5Q26-28 25 12M0-5Q0-37 0-15','none',light,1.6)));
 case 'bench':return g(206,145,.95,path('M-13-5h26v9h-26zM-10 4v9m20-9v9','none',ink,2)+path('M-13-1h26','none',accent,3));
 case 'wheat':return f(184,134,1.3,'wheat',13);
 case 'barn':return g(286,113,1.15,rect(-15,0,36,25,accent)+path('M-19 0 3-17 25 0Z',ink)+rect(-2,12,12,13,ink)+rect(0,14,8,10,night?light:paper));
 case 'palms':return [0,1].map(i=>g(291+i*30,115+i*8,1.05-i*.25,path('M-2 26Q7 7 0-13','none',ink,3)+motion('sway',path('M0-13q-20-17-29-1 16-3 29 1-12-4-19 15L0-13q11-11 27-2L0-13q17 4 20 21Z',front)))).join('');
 case 'boats':return b(218,152,.85)+b(262,164,.65,'fishing');
 case 'summit':return t(310,127,.65,'pine')+g(237,100,1,path('M0 24v-34','none',ink,2)+motion('sway',path('M1-10q11-6 19 0L1-2Z',accent)));
 case 'eagle':return a('eagle',258,53,1);
 case 'viaduct':return g(257,132,1.05,path('M-81-1H79v10H-81Z',paper)+[-75,-40,-5,30,65].map(x=>path(`M${x} 8v28h10V8Z`,c.far)).join('')+path('M-81-2H79','none',ink,2));
 case 'sunflowers':return f(175,130,1.35,'sunflower',12);
 case 'appletree':return t(217,103,1.5,'apple')+t(301,121,.9,'apple');
 case 'redgrove':return t(188,117,1.1,'red')+t(232,101,1.4,'red')+t(316,112,1.25,'red');
 case 'hay':return [0,1,2].map(i=>g(194+i*40,152+i%2*9,.85,circ(0,0,11,c.accent)+circ(-2,0,7,mix(accent,paper,.35))+path('M-5-4q13-2 6 6l-5-1','none',ink,.8))).join('');
 case 'reed':return f(302,138,.75,'wheat',5);
 case 'lock':return g(278,129,1.15,path('M-27-14 0 12 27-14V14h-54Z',ink)+path('M-27-8 0 18 27-8M-22-16v-16m44 16v-16','none',paper,2));
 case 'oak':return t(330,114,1.25,'oak');
 case 'pumpkins':return [0,1,2,3,4].map(i=>g(198+i*26,148+(i%2)*10,.8+(i%3)*.2,circ(0,0,10,accent)+`<ellipse rx="5" ry="10" fill="${mix(accent,paper,.2)}"/>`+path('M0-9q-2-7 4-7','none',front,2))).join('');
 case 'rocky':return path('M245 165l15-20 13 7 14-19 27 32Z',c.far);
 case 'lanterns':return [0,1,2].map(i=>g(181+i*64,103+i%2*8,1.1,path('M0 30V-6h7','none',ink,2)+motion('glimmer',circ(7,-1,8,light)+rect(4,-6,6,10,accent,2),i*1.5))).join('');
 case 'birches':return t(192,105,1.25,'birch')+t(227,123,.9,'birch')+t(272,100,1.5,'birch')+t(323,115,1.1,'birch');
 case 'path':return path('M183 180Q205 150 248 143L263 144Q245 164 230 180Z',paper);
 case 'log':return path('M187 158l39-8 5 7-42 13z',accent,ink,1);
 case 'heron':return a('heron',288,145,1);
 case 'fishing':return b(257,145,1.25,'fishing');
 case 'bonfire':return g(254,146,1.15,path('M-18 12 16 5M-16 4l32 9','none',ink,5)+motion('flame',path('M0 8Q-22 2-8-15-8-3 0-20 5-27 7-34 21-9 15 2 8 10 0 8Z',accent)+path('M0 6q-8-9 4-19 9 11 3 17Z',light)));
 case 'mountainroad':return path('M148 180q32-27 91-31 56-5 85-37l-16 1q-43 26-86 29-63 4-97 38z',c.front)+path('M181 176q30-16 56-19m25-6 23-8','none',paper,1.5);
 case 'market':return [0,1,2].map(i=>g(191+i*49,123+(i%2)*5,.9,rect(-14,0,31,23,paper,1)+path('M-20 1-13-14H14L21 1Z',accent)+path('M-16 1-10-14M-1 1 0-14M13 1 10-14','none',paper,3)+rect(-9,8,21,9,night?light:ink))).join('');
 case 'palace':return g(262,112,1.13,rect(-32,-6,64,48,mix(paper,water,.2))+[-35,-17,0,17,35].map((x,i)=>rect(x-7,-24-(i%2)*12,14,66,mix(paper,water,.28))+path(`M${x-9} ${-24-(i%2)*12} ${x} ${-47-(i%2)*12} ${x+9} ${-24-(i%2)*12}Z`,paper)+rect(x-2,-9,4,12,night?light:water,2)).join('')+rect(-6,24,12,18,c.front,5));
 case 'snowman':return g(259,146,.9,circ(0,9,12,paper)+circ(0,-9,9,paper)+circ(-3,-11,1,ink)+circ(3,-11,1,ink)+path('M0-7h9l-8 2z',accent)+rect(-8,-22,16,4,ink)+rect(-5,-29,10,8,ink)+path('M-8-1h16','none',accent,3));
 case 'festivetree':return g(266,112,1.65,path('M0-44-17-15h7L-23 6h9L-29 25h58L14 6h9L10-15h7Z',front)+path('M-17-15q18 10 34 0m-40 21q22 11 46 0m-52 19q27-4 58 0','none',paper,1.9)+path('M0-53l2 5 6 1-5 4 1 6-4-3-5 3 1-6-4-4 6-1Z',light)+Array.from({length:15},(_,i)=>motion('glimmer',circ(((i*13)%31)-15,-19+(i*7)%41,1.9,[light,accent,'#efd6ae'][i%3]),i*.4)).join('')+rect(-3,25,6,8,ink));
 case 'chalets':return h(184,131,.82)+h(306,123,.95);
 case 'garland':return path('M190 127q38 21 45 1M298 128q12 15 35 0','none',ink,1)+[0,1,2,3,4].map(i=>motion('glimmer',circ(197+i*7,132+(i%3)*3,1.8,light),i*.8)).join('');
 case 'fireworks':return night?g(253,36,1,motion('burst',Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return path(`M0 0L${Math.cos(a)*25} ${Math.sin(a)*25}`,'none',light,1.7)}).join(''))):'';
 }
 return '';
}

function weather(scene,c){
 const kind=scene.motion,night=c.night,k=scene.index;
 if(kind==='snow'||kind==='rain'||kind==='petals'||kind==='blossom'||kind==='leaves'){
  const count=kind==='snow'?22:kind==='rain'?19:13;
  return `<g class="ritual-weather-particles" data-motion="${kind}">${Array.from({length:count},(_,i)=>{
   const x=158+(i*41+k*9)%180,y=9+(i*31+k*5)%150,sz=1.3+(i%4)*.55;
   const mark=kind==='snow'?(i%4===0?path(`M${-sz} 0h${sz*2}M0 ${-sz}v${sz*2}M${-sz*.68} ${-sz*.68}l${sz*1.36} ${sz*1.36}M${-sz*.68} ${sz*.68}l${sz*1.36} ${-sz*1.36}`,'none','#fdfdff',.8):circ(0,0,sz*.8,'#fff')):kind==='rain'?path('M2-5-2 5','none',c.paper,1.2):kind==='leaves'?path('M-4 1Q-2-5 5-4 4 3-4 1M-3 2 2-2',c.accent,c.front,.65):`<ellipse rx="${sz+1}" ry="${sz*.57}" transform="rotate(${i*29})" fill="${kind==='blossom'?'#f5b2c7':c.accent}"/>`;
   return g(x,y,1,motion(kind==='snow'?'snow':kind==='rain'?'rain':'drift',mark,i*.67));
  }).join('')}</g>`;
 }
 if(kind==='mist')return motion('mist',path('M150 93q50-9 98 0t92 0M165 115q48-8 175 0','none',c.paper,5));
 if(kind==='birds'&&!night)return silhouette('gull',211,34,.58,c)+silhouette('gull',295,71,.47,c);
 if(kind==='butterflies'&&!night)return silhouette('butterfly',229,111,.85,c)+silhouette('butterfly',307,103,.68,c);
 if(kind==='breeze'&&!night)return motion('wind',path('M175 52q22-9 36 0t27-3M255 73q21-8 37-2','none',c.paper,1.7));
 return '';
}
function eveningMotion(scene,c){
 if(!c.night)return '';
 const k=scene.index,effect=scene.nightMotion;
 if(effect==='aurora')return motion('aurora',path('M141 20Q208-7 245 26T340 6v21q-65 22-98 4T141 42Z','#80d7bb')+path('M147 40Q209 13 251 45T340 22v6q-62 30-92 24T147 57Z','#b9a1db'));
 if(effect==='fireflies'||effect==='embers')return `<g data-night-motion="${effect}">${Array.from({length:9},(_,i)=>g(181+(i*29+k*3)%151,81+(i*13)%80,1,motion(effect==='embers'?'ember':'firefly',circ(0,0,1.7,c.light),i*.7))).join('')}</g>`;
 if(effect==='mist'||effect==='rain'||effect==='ripples')return motion(effect==='mist'?'mist':effect==='rain'?'rain':'waves',path('M181 130q33-7 73 0t86 0M220 158h64','none',c.light,1.3));
 if(effect==='lantern'||effect==='windows'||effect==='smoke')return motion('glimmer',circ(321,107,3.5,c.light)+circ(321,107,8,mix(c.light,c.horizon,.65)));
 if(effect==='beam')return motion('glimmer',path('M296 42v10m-5-5h10','none',c.light,1.3));
 if(effect==='fireworks')return g(286,49,1.1,motion('burst',Array.from({length:8},(_,i)=>path(`M0 0L${Math.cos(i*Math.PI/4)*19} ${Math.sin(i*Math.PI/4)*19}`,'none','#f9b9c5',1.8)).join(''),1.7));
 return g(244+(k%3)*22,38,1,motion('shooting',path('M-15 9 0 0','none',c.light,1.4)+circ(0,0,1.4,c.light),k%5));
}
function celestial(scene,c){
 const k=scene.index,x=220+(k%4)*23,y=32+(k%3)*9;
 if(c.night){
  const stars=Array.from({length:16},(_,i)=>g(154+(i*41+k*11)%178,7+(i*17+k*3)%78,1,motion('twinkle',i%5===0?path('M-3 0h6M0-3v6','none',c.light,1):circ(0,0,i%3?1:1.65,c.light),i*.55))).join('');
  const moon=k%4===0?circ(x,y,19,c.light):k%4===1?path(`M${x} ${y-20}a20 20 0 1 0 19 27q-24 5-19-27Z`,c.light):k%4===2?path(`M${x} ${y-20}a20 20 0 0 1 0 40a15 20 0 0 0 0-40Z`,c.light):path(`M${x} ${y-20}a20 20 0 0 0 0 40a17 20 0 0 1 0-40Z`,c.light);
  return stars+g(x,y,1,motion('glimmer',circ(0,0,28,mix(c.light,c.sky,.85))))+moon+motion('nightcloud',path(`M${x-28} ${y+5}q4-9 13-6 9-15 22-5 11-4 22 10Z`,mix(c.paper,c.sky,.45)));
 }
 const muted=scene.motion==='rain'||scene.motion==='mist',sun=muted?'#f5e9c9':mix('#ffb65c',c.horizon,.2);
 const rays=Array.from({length:k%3===0?12:8},(_,i)=>{const a=2*Math.PI*i/(k%3===0?12:8);return path(`M${Math.round(Math.cos(a)*25)} ${Math.round(Math.sin(a)*25)}l${Math.round(Math.cos(a)*5)} ${Math.round(Math.sin(a)*5)}`,'none',mix(sun,c.accent,.5),1.5)}).join('');
 const cloud=path('M-32 4Q-29-9-16-6-9-25 8-13 22-17 32 4Z',mix(c.paper,c.sky,muted?.36:.08));
 return g(x,y,1,motion('glimmer',circ(0,0,31,mix(sun,c.sky,.6)))+circ(0,0,muted?15:21,sun)+(!muted?motion('spin',rays):''))+g(190+(k%3)*15,24+(k%4)*9,1.0,motion('cloud',cloud,k%5))+g(300,19,0.54,motion('cloudback',cloud,2+k%5));
}
export function renderWeeklyArt(mode,scene){
 const night=mode==='close',c=colours(scene,night),k=scene.index,id='ritual-scene-sky-'+k+(night?'n':'d');
 const focalArt=scene.objects.split(' ').map(token=>focal(token,c)).join('');
 // Each world has a distinct scene identifier and object composition. The
 // decorative paint and motion are isolated from headings and user content.
 return `<svg class="ritual-landscape ritual-weekly-world" data-ritual-scene="${k}" data-ritual-motif="${scene.motif}" data-season="${scene.season}" data-palette="${scene.palette}" data-night-motion="${night?scene.nightMotion:''}" data-world-mode="${night?'night':'day'}" viewBox="0 0 340 180" preserveAspectRatio="xMaxYMid slice" fill="none" aria-hidden="true" focusable="false">
 <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${c.sky}"/><stop offset="1" stop-color="${c.horizon}"/></linearGradient></defs>
 <path d="M0 0h340v180H0z" fill="url(#${id})"/>
 ${celestial(scene,c)}${c.night&&scene.nightMotion==='aurora'?eveningMotion(scene,c):''}
 ${landscape(scene.terrain,c)}<g data-scene-composition="${scene.motif}">${focalArt}</g>
 ${weather(scene,c)}${c.night&&scene.nightMotion!=='aurora'?eveningMotion(scene,c):''}
 </svg>`;
}

import { addDays, isoWeek } from './calendar.js?v=0.4.302';

const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value + 'T12:00:00Z'))
  && new Date(value+'T12:00:00Z').toISOString().slice(0,10) === value;
const liveTask = task => task && typeof task.id === 'string' && !task.deleted && !task.archived;

// Keep dated unfinished tasks separate from actual accomplishments.
// Old active ticks without a recorded completion day keep their legacy due-day view.
export function dayRitualTasks(tasks, day) {
  if (!validDate(day)) return {yesterday:[],unfinished:[],completed:[]};
  const active=(Array.isArray(tasks)?tasks:[]).filter(liveTask);
  return {
    yesterday:active.filter(t=>!t.done&&t.date===addDays(day,-1)),
    unfinished:active.filter(t=>!t.done&&t.date===day),
    completed:(Array.isArray(tasks)?tasks:[]).filter(t=>t&&typeof t.id==='string'&&!t.deleted&&t.done&&(validDate(t.completedOn)?t.completedOn===day:!t.archived&&t.date===day)),
  };
}

export function ritualTaskDate(task, day, mode, destination='next') {
  if (!validDate(day) || !liveTask(task) || task.done) return null;
  if (mode==='open' && task.date===addDays(day,-1)&&destination==='next') return day;
  if (mode==='close' && task.date===day) {
    if(destination==='monday')return ritualWeekday(day)===5?addDays(day,3):null;
    if(destination==='next')return addDays(day,1);
  }
  return null; // stale, already moved or not part of this page
}

export function dayRitualKeys(day) {
  if(!validDate(day))return null;
  return {priorities:[1,2,3].map(n=>`day:${day}:priority:${n}`),intention:`day:${day}:intention`,evening:`day:${day}:evening-note`,opened:`day:${day}:ritual-opened`,closed:`day:${day}:ritual-closed`};
}

// Short, original notebook prompts; no quotes, AI calls or productivity scores.
const openingLines=[
 'Make a little room for what matters.',
 'A good day starts with one manageable step.',
 'Choose what deserves your attention, not everything that asks for it.',
 'Leave some breathing room in your plans.',
 'You can change the plan as the day unfolds.',
 'Take a moment before the day gathers pace.',
 'A thoughtful start is more useful than a perfect plan.',
];
const closingLines=[
 'Set down what can wait. Keep what was good.',
 'There is no need to finish everything to finish the day.',
 'Let the little things you did today count.',
 'Take a breath and give yourself permission to stop.',
 'Notice something worth remembering.',
 'Tomorrow is another page, not another deadline.',
 'A quiet moment to look back and let go.',
];
export function dayRitualLine(day,mode) {
 if(!validDate(day))return '';
 const lines=mode==='close'?closingLines:openingLines;
 return lines[new Date(day+'T12:00:00Z').getUTCDay()];
}
// Link a task to a focus slot without duplicating, completing or deleting it.
export function ritualPriorityPatch(task, day, entries={}) {
 const keys=dayRitualKeys(day);
 if(!keys||!liveTask(task)||task.done||task.date!==day||!String(task.title||'').trim())return null;
 const title=String(task.title).trim().slice(0,200);
 const canonical=value=>String(value||'').trim().replace(/\s+/gu,' ').toLocaleLowerCase('en-GB');
 if(keys.priorities.some(k=>entries[k+':taskId']===task.id))return null;
 const matching=keys.priorities.filter(k=>canonical(entries[k])===canonical(title));
 // Clicking Prioritise explicitly can link an older, unlinked copy in place.
 if(matching.length&&(matching.length!==1||entries[matching[0]+':taskId']||entries[matching[0]+':done']==='true'))return null;
 const key=matching[0]||keys.priorities.find(k=>!String(entries[k]||'').trim());
 return key?{[key]:title,[key+':done']:'false',[key+':taskId']:task.id}:null;
}

// Small original vector illustrations keep both rituals available offline.
// They are decorative, so the headings and labels remain the accessible cues.
function classicRitualArt(mode) {
 const morning=mode!=='close';
 if(morning)return `<svg class="ritual-landscape" viewBox="0 0 220 145" preserveAspectRatio="xMaxYMid slice" fill="none" aria-hidden="true" focusable="false">
 <circle class="ritual-sun-glow" cx="136" cy="59" r="39" fill="#F9CC62" opacity=".24"/>
 <circle cx="136" cy="59" r="27" fill="#FFAD50" stroke="#E99A38" stroke-width="1.3"/>
 <g class="ritual-sun-rays" stroke="#D88D3C" stroke-width="1.4" stroke-linecap="round" opacity=".86"><path d="M136 13v8M136 97v8M90 59h8M174 59h8M103 26l6 6M163 86l6 6M169 26l-6 6M109 86l-6 6"/></g>
 <g fill="#FFF9EB" stroke="#C6C9AD" stroke-width=".85"><path class="ritual-cloud ritual-cloud-near" d="M115 42c3-5 10-7 15-3 3-11 22-12 27 0 8-4 14 0 17 6h-59z"/><path class="ritual-cloud ritual-cloud-far" d="M173 25c2-5 7-6 10-3 4-9 16-9 20 0 6-2 10 1 11 5h-41z" opacity=".95"/></g>
 <path d="M0 100 47 63 82 91 119 66 157 102 184 79 220 102v43H0z" fill="#97C5AF"/>
 <path d="M0 108q45-35 97-2t123-12v51H0z" fill="#52A68E"/>
 <path d="M0 128q44-27 91-16t129-1v34H0z" fill="#34785D"/>
 <path d="M100 145c11-12 37-18 55-25-12 2-36 5-49 10l-32 15z" fill="#C3EAD6"/>
 <g stroke="#2C6653" stroke-width="1.8" stroke-linecap="round" opacity=".8"><path d="M24 130v-14m-5 5 5 4 6-7M42 135v-13m-4 4 4 5 5-6M201 126v-12m-4 4 4 5 5-8"/></g>
 <g class="ritual-birds" stroke="#815D48" stroke-width="1.2" stroke-linecap="round"><path d="m76 42 5-3 5 3m11-8 4-2 5 2"/></g></svg>`;
 return `<svg class="ritual-landscape" viewBox="0 0 220 145" preserveAspectRatio="xMaxYMid slice" fill="none" aria-hidden="true" focusable="false">
 <circle class="ritual-moon-glow" cx="151" cy="51" r="39" fill="#F6DDA9" opacity=".08"/>
 <circle cx="151" cy="51" r="33" fill="#F6DDA9" opacity=".09"/>
 <path d="M153 22c-12 9-15 26-4 37 8 8 20 10 29 4-4 12-17 22-31 20-17-2-29-16-27-33 1-13 15-25 33-28z" fill="#FBE4AC" stroke="#FFDDA0" stroke-width="1.1"/>
 <g class="ritual-stars" fill="#FFEDC7"><circle cx="23" cy="27" r="1.3"/><circle cx="49" cy="15" r="1.7"/><circle cx="79" cy="43" r="1.4"/><circle cx="195" cy="26" r="1.7"/><circle cx="207" cy="60" r="1.25"/><circle cx="105" cy="15" r="1.4"/><circle cx="36" cy="73" r="1.4"/></g>
 <g class="ritual-stars" stroke="#FFDDA0" stroke-width="1.3" stroke-linecap="round"><path d="M69 23v8m-4-4h8M190 47v10m-5-5h10M99 61v7m-3.5-3.5h7M18 51v6m-3-3h6"/></g>
 <g class="ritual-night-cloud" fill="#9EABC7" opacity=".9"><path d="M132 56q4-6 12-6 5-13 17-8 9-7 17 5 10-1 15 8l4 3h-65z"/><path d="M137 57h56l-7 3h-43z" fill="#7183A4"/></g>
 <path d="M0 101 42 70 85 99 121 76 162 104 192 79 220 106v39H0z" fill="#797BA2"/>
 <path d="M0 117q44-24 100-13t120-6v47H0z" fill="#515E88"/>
 <path d="M0 128q45-24 105-10t115-6v33H0z" fill="#30486D"/>
 <path d="M0 137q57-14 112-1t108-9v18H0z" fill="#263D60"/>
 <path class="ritual-water-shimmer" d="M85 145c15-12 42-14 68-24-21 4-44 8-59 13l-24 11z" fill="#AEACC7" opacity=".65"/>
 <g class="ritual-village" stroke-linejoin="round">
  <path d="M161 107q22-6 59-2v11h-59z" fill="#31466A" opacity=".8"/>
  <g stroke="#243653" stroke-width=".8">
   <path d="M168 93h13v15h-13z" fill="#9C91A7"/><path d="M165 94l9.5-8 9.5 8z" fill="#384867"/>
   <path d="M174 101h3v7h-3z" fill="#374663"/><path d="M169.5 96h3.5v4h-3.5z" fill="#263653"/>
   <path d="M186 87h15v18h-15z" fill="#B1A1AC"/><path d="M183 88l10.5-10 10.5 10z" fill="#384867"/><path d="M197 80h2.5v6H197z" fill="#435371"/>
   <path d="M192 98h3v7h-3z" fill="#374663"/><path d="M188 91h4v4h-4zM195 91h4v4h-4z" fill="#263653"/>
   <path d="M204 94h13v13h-13z" fill="#8C96AE"/><path d="M201 95l9.5-8 9.5 8z" fill="#354665"/>
   <path d="M210 101h3v6h-3z" fill="#374663"/><path d="M206 96h4v4h-4z" fill="#263653"/>
  </g>
  <g fill="#FFE4A1">
   <path class="ritual-window ritual-window-first" d="M170 96.5h2.5v3h-2.5z"/>
   <path class="ritual-window ritual-window-second" d="M188.5 91.5h3v3h-3zM195.5 91.5h3v3h-3z"/>
   <path class="ritual-window ritual-window-third" d="M206.5 96.5h3v3h-3z"/>
  </g>
 </g>
 <g stroke="#B1C3D5" stroke-width="1.3" stroke-linecap="round" opacity=".65"><path d="M23 135v-10m-4 3 4 4 4-4M195 129v-13m-4 4 4 5 5-6"/></g></svg>`;
}
// A year of deliberately paired miniature landscapes. Each entry has a
// different motif, palette and accent motion. No downloads, storage writes or
// scheduled jobs: the selected notebook date determines the ISO week.
export const ritualScenes=Object.freeze([
 ['Snow on the rooftops','village','winter','snow'],['Alpine dawn','alpine','winter','snow'],['Frozen lake','lake','winter','snow'],['Pines in the frost','forest','winter','snow'],['Winter lighthouse','lighthouse','winter','waves'],['A snowy city','city','winter','snow'],['Chalet in the valley','cottage','winter','smoke'],['Frost on the canal','canal','winter','mist'],['First crocuses','garden','spring','petals'],
 ['Orchard blossom','orchard','spring','petals'],['Willow by the river','river','spring','ripples'],['The old windmill','windmill','spring','breeze'],['Cherry blossom','orchard','spring','blossom'],['April showers','meadow','spring','rain'],['A garden bridge','bridge','spring','petals'],['Harbour in spring','harbour','spring','waves'],['Bluebell woodland','forest','spring','petals'],['Canal towpath','canal','spring','ripples'],['Green vineyard','vineyard','spring','breeze'],['Cliffs in sunlight','coast','spring','birds'],['The wildflower field','meadow','spring','petals'],
 ['Sailing on the lake','lake','summer','sails'],['Seaside dunes','coast','summer','waves'],['Lavender fields','garden','summer','breeze'],['Hilltop windmill','windmill','summer','birds'],['Summer meadow','meadow','summer','butterflies'],['A day by the ocean','lighthouse','summer','waves'],['Mountain lake','lake','summer','ripples'],['A city park','city','summer','birds'],['Golden wheat','vineyard','summer','breeze'],['Island harbour','harbour','summer','sails'],['High mountains','alpine','summer','birds'],['Stone bridge at dusk','bridge','summer','ripples'],['Sunflower afternoon','garden','summer','butterflies'],['Seaside cottages','village','summer','waves'],
 ['Grapes at harvest','vineyard','autumn','leaves'],['Crimson woodland','forest','autumn','leaves'],['Harvest windmill','windmill','autumn','breeze'],['Copper-coloured lake','lake','autumn','leaves'],['Mist on the canal','canal','autumn','mist'],['Cottage in the hills','cottage','autumn','smoke'],['Pumpkin garden','garden','autumn','leaves'],['Windy autumn cliffs','coast','autumn','birds'],['Lantern-lit street','city','autumn','lanterns'],['Golden birch trees','orchard','autumn','leaves'],['Quiet autumn river','river','autumn','mist'],['Harbour in November','harbour','autumn','waves'],
 ['Mountain snow','alpine','winter','snow'],['Winter market','city','winter','lanterns'],['Cottage by candlelight','cottage','winter','smoke'],['The village goes to sleep','classic','winter','lights'],['New year in the village','village','winter','snow'],
].map(row=>Object.freeze(row)));
export function ritualSceneFor(day){
 if(!validDate(day))return null;
 const {week}=isoWeek(day);
 // Occasional ISO week 53 uses another winter scene, distinct from weeks
 // 52 and 1. Every ordinary week has its own permanent seasonal pair.
 const index=week===53?1:week-1;
 const [name,motif,season,motion]=ritualScenes[index];
 return {index,week,name,motif,season,motion};
}
const scenePalettes={
 winter:['#CDDDE6','#EEF4F5','#BCCAD5','#839DB2','#586E89','#CBE0ED','#F5F6F2'],
 spring:['#C9E5D7','#FAE9C4','#A7CBB6','#5A9C88','#4F8064','#D7EFDE','#F8A7AE'],
 summer:['#F9DDB3','#FFEDAF','#B3CBA1','#6BA088','#497B5F','#B5DFE3','#F9CF65'],
 autumn:['#F4D8B5','#FFE9C6','#D3AF84','#B78564','#78594F','#C6DCE0','#DA9958'],
};
const nightPalettes={
 winter:['#283A65','#465984','#7D8CA9','#556789','#314A6D','#9CAFC9','#F7D89A'],
 spring:['#293E61','#586487','#8297A4','#4B7480','#34515F','#9FC6CC','#F9B9C8'],
 summer:['#293F67','#655D89','#8997A2','#516D84','#344966','#9ECCD0','#F6D897'],
 autumn:['#343656','#79658A','#947A91','#705D77','#4F465F','#B1BACD','#F3BB86'],
};
function sceneHouse(x,y,s,night,idx=0){
 return `<g transform="translate(${x} ${y}) scale(${s})" stroke-linejoin="round"><path d="M0 5h15v15H0z" fill="${night?'#A3A0B6':'#FAE0AF'}" stroke="#536178" stroke-width=".8"/><path d="M-3 6 7.5-4 18 6z" fill="${night?'#394D6A':'#915D49'}"/><path d="M10-3h3v6h-3z" fill="#536178"/><path d="M6 13h4v7H6z" fill="#536178"/><path d="M2 8h4v4H2zM10 8h3v4h-3z" fill="#273854"/><path class="${night?'ritual-window ritual-window-'+['first','second','third'][idx%3]:''}" d="M2.5 8.5h3v3h-3zM10.5 8.5h2v3h-2z" fill="${night?'#FFE4A1':'#B5D6D9'}"/></g>`;
}
function sceneTree(x,y,s,kind,fill,accent){
 if(kind==='pine')return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 3v19" stroke="#655C62" stroke-width="2"/><path d="M0-9-9 7h6L-12 15h24L3 7h6z" fill="${fill}"/><path d="M0-9-5 0H5z" fill="${accent}" opacity=".65"/></g>`;
 return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0v22m0-9-6-7m6 4 6-8" stroke="#715C50" stroke-width="2" stroke-linecap="round"/><g class="ritual-foliage" style="transform-origin:0px 20px"><circle cy="-3" r="11" fill="${fill}"/><circle cx="-7" cy="3" r="8" fill="${fill}"/><circle cx="8" cy="3" r="8" fill="${accent}"/><circle cx="-2" cy="-7" r="7" fill="${accent}" opacity=".6"/></g></g>`;
}
function sceneBoat(x,y,night,s=1){
 return `<g transform="translate(${x} ${y}) scale(${s})"><g class="ritual-sailing"><path d="M-15 7h32l-6 6h-20z" fill="${night?'#778CA9':'#A05B47'}"/><path d="M0-21v29" stroke="#6D6973" stroke-width="1.3"/><path d="M-1-20-13 5h12z" fill="${night?'#BAC5D6':'#FFF9E8'}"/><path d="M2-15 13 5H2z" fill="${night?'#788FB1':'#E9B86D'}"/>${night?'<circle class="ritual-stars" cy="4" r="1.5" fill="#FFE8B6"/>':''}</g></g>`;
}
function sceneMotif(scene,night,p){
 const [, ,far,mid,front,water,accent]=p,k=scene.index,m=scene.motif,trees=scene.season==='winter'?'pine':'round',x=188+k%4*4;
 const house=(x,y,s,i)=>sceneHouse(x,y,s,night,i);
 const tree=(x,y,s,kind=trees)=>sceneTree(x,y,s,kind,mid,accent);
 const river=`<path d="M0 110Q60 100 125 115T300 107v38H0z" fill="${water}"/><path class="ritual-water-shimmer" d="M176 125q29-4 58-3l31 5-50 2zM248 112h35v2h-35z" fill="${night?'#F2D9AA':'#FFF8E4'}" opacity=".6"/>`;
 switch(m){
 case 'village':return tree(x-10,87,.75)+house(x+12,88,1,0)+house(x+38,80,1.25,1)+house(x+66,91,.92,2);
 case 'cottage':return tree(x-12,89,1.05)+tree(282,86,.8)+house(x+20,78,1.7,0)+`<path class="ritual-chimney-smoke" d="M${x+41} 74q-12-12 2-21t7-18" stroke="${night?'#BCC4D9':'#FAF9EC'}" stroke-width="4" opacity=".6" fill="none" stroke-linecap="round"/>`;
 case 'alpine':return `<path d="M116 106l67-83 44 56 31-49 42 76z" fill="${far}"/><path d="m157 55 26-32 23 29-18-8-7 8-8-9zM238 62l20-32 22 41-16-11-7 6-8-9z" fill="${night?'#D0D9E7':'#FFFCF5'}"/>`+tree(215,99,.85,'pine')+house(267,91,.8,0);
 case 'forest':return tree(174,84,1.25)+tree(203,95,.9)+tree(232,68,1.5)+tree(270,87,1.15)+tree(293,105,.72);
 case 'orchard':return tree(166,87,.95,'round')+tree(202,79,1.2,'round')+tree(248,94,1,'round')+tree(286,79,1.2,'round');
 case 'lake':return river+tree(280,81,.65,'pine')+sceneBoat(x+35,112,night,1.1);
 case 'harbour':return river+house(250,83,.8,0)+house(266,76,1,1)+house(285,88,.75,2)+sceneBoat(x+12,111,night,.9)+sceneBoat(x+47,120,night,.66);
 case 'canal':return river+`<path d="M143 108h157v6H143z" fill="${mid}"/><path d="M150 111v-5m17 5v-5m17 5v-5" stroke="#B2A38D" stroke-width="1.2"/><g class="ritual-sailing"><path d="M203 116h55l-6 8h-40z" fill="#A26857"/><path d="M213 107h35v9h-35z" fill="${night?'#697A99':'#F4DC9C'}"/><path d="M217 109h5v4h-5zM227 109h5v4h-5zM237 109h5v4h-5z" fill="${night?'#FFE4AA':'#AACCCB'}"/></g>`+tree(285,82,.75);
 case 'river':case 'bridge':return river+`<path d="M154 112q50-36 110 0v9h-110z" fill="${night?'#747D99':'#D3B79C'}"/><path d="M171 121q39-32 78 0" fill="${water}"/><path d="M154 110q50-36 110 0" stroke="${night?'#B6BBD0':'#F1D4B1'}" stroke-width="3" fill="none"/>`+tree(282,86,.8);
 case 'lighthouse':case 'coast':return river+`<path d="M183 108q45-42 117-9v26h-117z" fill="${front}"/><g transform="translate(251 63)"><path class="ritual-lighthouse-beam" d="M5 5 49-12v35L5 10z" fill="#FFF2AE" opacity="${night?'.45':'.13'}"/><path d="M-5 39-2 2h9l3 37z" fill="${night?'#BCC3D2':'#FFF9EB'}"/><path d="M-2 14h10v6H-3zM-4 28h13v6H-4z" fill="#AD635A"/><path d="M-5 0h15v7H-5z" fill="${night?'#FFE7A2':'#91BBC7'}"/><path d="M-7 0 2.5-7 12 0z" fill="#5B6074"/></g>`+sceneBoat(207,121,night,.65);
 case 'windmill':return `<g transform="translate(242 84)"><path d="M-11 22-4-17H4l11 39z" fill="${night?'#A5A5BC':'#EFD4A5'}"/><path d="M-8-16 0-25 8-16z" fill="#775D56"/><path d="M-2 15h5v7h-5z" fill="#4F5367"/><g class="ritual-mill"><path d="M0-27v54M-27 0h54" stroke="${night?'#D3D8E4':'#F9F2E1'}" stroke-width="2"/><path d="M2-26h7v22H2zM-9 4h7v22h-7zM4 2h22v7H4zM-26-9h22v7h-22z" fill="${night?'#BAC4D7':'#FBF7E9'}" stroke="#77828B" stroke-width=".5"/></g></g>`+tree(286,97,.7);
 case 'city':return [0,1,2,3,4].map((j)=>{const xx=177+j*23,h=24+(j*13+k*7)%24;return `<g><path d="M${xx} ${110-h}h19v${h}h-19z" fill="${[far,mid,accent][j%3]}" stroke="#53617B" stroke-width=".6"/>${[0,1,2].map(r=>`<path class="${night?'ritual-window ritual-window-'+['first','second','third'][(j+r)%3]:''}" d="M${xx+4} ${115-h+r*7}h3v4h-3zM${xx+12} ${115-h+r*7}h3v4h-3z" fill="${night?'#FFE4A1':'#EBF1E9'}"/>`).join('')}</g>`}).join('');
 case 'vineyard':return [0,1,2,3].map(j=>`<path d="M${167+j*32} 105q-16 16-28 40h16q10-23 20-40z" fill="${j%2?accent:mid}" opacity=".8"/>`).join('')+house(262,79,.9,0);
 case 'garden':case 'meadow':return Array.from({length:11},(_,j)=>{const xx=171+j*12,yy=89+(j*17+k)%29,scale=.65+(j%3)*.17;return `<g transform="translate(${xx} ${yy}) scale(${scale})"><g class="ritual-foliage"><path d="M0 0v16m0-6 5-4m-5 8-5-5" stroke="${front}" stroke-width="1.5"/><g fill="${accent}"><circle cx="-3" cy="-2" r="2.8"/><circle cx="3" cy="-2" r="2.8"/><circle cy="-5" r="2.8"/><circle cy="1" r="2.8"/></g><circle cy="-2" r="1.8" fill="#F6DB8F"/></g></g>`}).join('');
 }
 return '';
}
function sceneParticles(scene,night,p){
 const motion=scene.motion,accent=p[6],k=scene.index;
 if(['snow','petals','blossom','leaves','rain','butterflies'].includes(motion)){
  const mark=motion==='snow'?'❄':motion==='leaves'?'◆':null;
  return `<g class="ritual-particles" data-motion="${motion}" fill="${motion==='snow'?'#FDFEFF':motion==='rain'?'#C0D7E8':accent}">${Array.from({length:10},(_,j)=>{const xx=155+(j*37+k*11)%142,yy=13+(j*19+k)%89;return motion==='rain'?`<path class="ritual-particle" style="--particle-delay:-${j*.8}s" d="M${xx} ${yy}l-2 7" stroke="#B5CBDF" stroke-width="1" stroke-linecap="round"/>`:mark?`<text class="ritual-particle" x="${xx}" y="${yy}" font-size="${3+j%3}" style="--particle-delay:-${j*.7}s">${mark}</text>`:`<ellipse class="ritual-particle" cx="${xx}" cy="${yy}" rx="${2+j%2}" ry="1.4" style="--particle-delay:-${j*.7}s"/>`}).join('')}</g>`;
 }
 if(night&&['breeze','birds','lanterns','mist'].includes(motion))return `<g class="ritual-fireflies" fill="#FFE0A0">${[0,1,2,3,4].map(j=>`<circle class="ritual-particle" cx="${177+j*23}" cy="${86+(j*13)%20}" r="1.4" style="--particle-delay:-${j}s"/>`).join('')}</g>`;
 return '';
}
export function dayRitualArt(mode,day){
 const scene=ritualSceneFor(day);
 if(!scene||scene.motif==='classic')return classicRitualArt(mode).replace('class="ritual-landscape"',`class="ritual-landscape" data-ritual-scene="${scene?.index??50}"`);
 const night=mode==='close',p=(night?nightPalettes:scenePalettes)[scene.season],k=scene.index;
 const [sky,horizon,far,mid,front,water,accent]=p,cx=220+k%4*5,cy=43+k%3*3;
 const sun=night?`<circle class="ritual-moon-glow" cx="${cx}" cy="${cy}" r="32" fill="#F6DDA9" opacity=".12"/><path d="M${cx} ${cy-22}a23 23 0 1 0 22 29q-28 9-22-29" fill="#FBE4AC"/><g class="ritual-stars" fill="#FFEDC7">${Array.from({length:12},(_,j)=>`<circle cx="${155+(j*43+k*7)%142}" cy="${7+(j*17+k)%53}" r="${j%3===0?1.7:.9}"/>`).join('')}</g><g transform="translate(${cx-135} ${cy-51})"><g class="ritual-night-cloud" fill="#9EABC7" opacity=".9"><path d="M132 56q4-6 12-6 5-13 17-8 9-7 17 5 10-1 15 8l4 3h-65z"/></g></g>`:`<circle class="ritual-sun-glow" cx="${cx}" cy="${cy}" r="33" fill="#F9BC62" opacity=".3"/><circle cx="${cx}" cy="${cy}" r="21" fill="#FFB65F" stroke="#E79B47" stroke-width="1.1"/><g transform="translate(${cx} ${cy})"><g class="ritual-sun-rays ritual-weekly-rays" stroke="#D69049" stroke-width="1.3" stroke-linecap="round"><path d="M0-34v6M0 28v6M-34 0h6M28 0h6M-24-24l4 4M20 20l4 4M24-24l-4 4M-20 20l-4 4"/></g></g><g transform="translate(54 0)" fill="#FFF9EB" stroke="#C6C9AD" stroke-width=".8"><path class="ritual-cloud-near" d="M115 42c3-5 10-7 15-3 3-11 22-12 27 0 8-4 14 0 17 6h-59z"/><path class="ritual-cloud-far" d="M173 25c2-5 7-6 10-3 4-9 16-9 20 0 6-2 10 1 11 5h-41z"/></g>`;
 return `<svg class="ritual-landscape ritual-seasonal-landscape" data-ritual-scene="${k}" data-ritual-motif="${scene.motif}" data-season="${scene.season}" viewBox="0 0 300 145" preserveAspectRatio="xMaxYMid slice" fill="none" aria-hidden="true" focusable="false">
 <defs><linearGradient id="ritual-week-sky-${k}-${night?'n':'d'}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${horizon}"/></linearGradient></defs><path d="M0 0h300v145H0z" fill="url(#ritual-week-sky-${k}-${night?'n':'d'})"/>
 ${sun}<path d="M0 105 55 ${58+k%17} 106 98 165 ${62+k%13} 220 106 264 ${76+k%11} 300 104v41H0z" fill="${far}"/><path d="M0 114Q75 ${72+k%26} 150 114T300 98v47H0z" fill="${mid}"/><path d="M0 138Q90 109 165 128T300 112v33H0z" fill="${front}"/>
 ${sceneMotif(scene,night,p)}${sceneParticles(scene,night,p)}
 </svg>`;
}

export function dayRitualStepIcon(mode,step){
 const morning=mode!=='close';
 const paths=morning?[
  'M4 6h16v15H4zM4 10h16M8 3v6M16 3v6M8 14h3M13 14h3M8 17h3',
  'M4 5h16v5H4zM4 10v10h16V10M9 13h6M12 12v5m-2-2 2 2 2-2',
  'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11v2l4 2M17 4h3v3',
 ]:[
  'M12 3a9 9 0 1 0 9 9M8 12l3 3 6-7M19 3v4m-2-2h4',
  'M3 6h13v14H3zM7 3v6M12 3v6M7 12h5M15 15h6m-3-3 3 3-3 3',
  'M5 4h14v16H5zM8 8h8M8 12h6M8 16h4M17 18l4-4',
 ];
 const path=paths[step-1];return path?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`:'';
}


export const ritualWeekday=day=>validDate(day)?new Date(day+'T12:00:00Z').getUTCDay():-1;
export function ritualWeekGlance(day,eventsOn){
 if(ritualWeekday(day)!==1||typeof eventsOn!=='function')return null;
 const seen=new Set(),items=[];
 for(let n=0;n<7;n++){const date=addDays(day,n);for(const e of eventsOn(date)||[]){
  if(!e?.id||seen.has(e.id)||e.deleted||e.source==='notebook-reminder'||e.mealPlannerRecipeId)continue;
  const title=String(e.title||'').trim();if(!title)continue;
  seen.add(e.id);items.push({id:e.id,date,title,time:e.time||''});
 }}
 return {count:items.length,highlights:items.slice(0,3)};
}
const choices={open:{weather:'Weather',meal:'Meal tonight',habits:'Habits',weekly:'Weekly glance'},close:{meal:'Meal tonight',habits:'Habits',tomorrow:'Tomorrow peek',reflection:'Reflection line'}};
export function ritualStripChoices(mode){return choices[mode]||{};}
export function ritualStripPrefs(mode,value){return Object.fromEntries(Object.keys(ritualStripChoices(mode)).map(key=>[key,value?.[mode]?.[key]!==false]));}

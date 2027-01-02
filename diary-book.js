import {createVault,unlockVault,registerDeviceUnlock,unlockWithDevice,validVault,createUnprotectedVault,validProtection,protectionModes,makeProtection,openProtection,openProtectionMaterial,unlockVaultMaterial,importDiaryMaterial,sealLocalRecovery,revealLocalRecovery,encryptRecord,decryptRecord,encryptMedia,decryptMedia,createVaultStorage,reconciliation,parseEnvelope,vaultConfigKey,vaultPrefix,vaultRecordKey,b64,unb64,validId,canRestartUnlinkedDiary,archiveDiaryMirror} from './diary-vault.js?v=0.4.545';
import {diaryDate,diaryToday} from './diary.js?v=0.4.545';
import {heritageDiaryCovers,diaryCoverById,diaryCoverOrnament} from './diary-covers.js?v=0.4.545';
import {drawInkStroke,eventToInkPoint,appendDistinctPoint} from './idea-workspace.js?v=0.4.545';
import {optimiseImage,imageProfiles} from './image-optimisation.js?v=0.4.545';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uuid=()=>crypto.randomUUID();
const clone=v=>structuredClone(v);
const dateLabel=d=>new Intl.DateTimeFormat('en-GB',{dateStyle:'full',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
const monthLabel=m=>new Intl.DateTimeFormat('en-GB',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-01T12:00:00Z'));
export const papers={'ivory':'Warm ivory','cream':'Classic cream','white':'Crisp white','recycled':'Recycled paper','cotton':'Textured cotton','parchment':'Vintage parchment','watercolour':'Watercolour','rose':'Soft rose','sage':'Soft sage','dark':'Midnight paper'};
const rules={plain:'Plain',lined:'Lined',squared:'Squared',dotted:'Dotted'};
const ribbons={burgundy:'Burgundy',gold:'Antique gold',sage:'Sage',navy:'Midnight blue',rose:'Dusty rose'};
export const diaryWritingFonts=Object.freeze({hand:'Natural handwriting',patrick:'Neat everyday handwriting',kalam:'Relaxed penmanship',script:'Elegant cursive',serif:'Classic serif',sans:'Clear sans serif'});
const fonts=diaryWritingFonts;
export const coverLetteringColours=Object.freeze({match:'Match cover',gold:'Gold',black:'Black',ivory:'Ivory'});
export const coverLetteringFonts=Object.freeze({classic:'Classic engraved',hand:'Handwritten',modern:'Modern lettering'});
const penTools={pen:'Pen',pencil:'Pencil',highlighter:'Highlighter',eraser:'Eraser'};
const inkColours=['#382e2a','#1c4363','#88475b','#38624d','#d4a65e','#f7f0dc'];
const prompts=['What made you smile today?','What surprised you?','What would you like to remember about today?','What are you grateful for?','What did you learn?','What would you like to leave behind today?','What small moment would you like to keep?'];
// The artwork below is drawn specifically for Ringbound, using lightweight vector geometry.
// Preferences and entry overrides are metadata inside the existing encrypted vault records.
export const illuminationStyles=Object.freeze({
 off:{name:'Off',description:'Your ordinary diary paper, without an illustrated initial.'},
 celtic:{name:'Celtic Monastic',description:'Interlaced ribbons in emerald, sapphire and antique gold.',paper:'#f5e9ca',ink:'#25483b',accent:'#9b742f',field:'#214d49',art:'<path d="M7 17 Q17 2 28 17 T49 17 T73 17 T93 17 M7 83 Q17 98 28 83 T49 83 T73 83 T93 83 M17 7 Q2 17 17 28 T17 49 T17 73 T17 93 M83 7 Q98 17 83 28 T83 49 T83 73 T83 93" stroke-width="3"/><path d="M8 12l9 6-10 6 11 5 M92 88l-9-6 10-6-11-5" stroke="#e0bc72" stroke-width="2"/><path d="M7 31q15-15 21-5l-5 5-7-2 2-6m75 46q-15 15-21 5l5-5 7 2-2 6" stroke="#7eafd0" stroke-width="2.3"/><circle cx="23" cy="27" r="1.4" fill="#f4dd9a"/><circle cx="77" cy="73" r="1.4" fill="#f4dd9a"/>'},
 lindisfarne:{name:'Lindisfarne-inspired',description:'Small geometric carpet motifs and patterned edging.',paper:'#f3e6c8',ink:'#5d302f',accent:'#a47b37',field:'#633b52',art:'<path d="M10 10h80v80H10z M16 16h68v68H16z M7 50 17 40 27 50 17 60z M73 50 83 40 93 50 83 60z M40 17 50 7 60 17 50 27z M40 83 50 73 60 83 50 93z" stroke-width="1.8"/><path d="M12 12l12 12m64-12L76 24M12 88l12-12m64 12L76 76"/>'},
 botanical:{name:'Botanical Scriptorium',description:'Tender leaves, wildflowers and earthy natural pigments.',paper:'#f4f0da',ink:'#39553b',accent:'#9b8448',field:'#3e6048',art:'<path d="M9 91Q25 66 13 22Q10 10 23 10M91 9Q75 34 87 78Q90 90 77 90" stroke-width="2"/><path d="M14 62q20-13 15-23-17 3-15 23zm0-20Q-2 23 5 17q17 9 9 25zm72-4q-20 13-15 23 17-3 15-23zm0 20q16 19 9 25-17-9-9-25z" fill="currentColor"/><circle cx="23" cy="10" r="4"/><circle cx="77" cy="90" r="4"/>'},
 royal:{name:'Royal Medieval',description:'Crimson and lapis with heraldic shields and gilded corners.',paper:'#fcf0db',ink:'#713333',accent:'#b98b3d',field:'#722f39',art:'<path d="M9 8h82v84H9z M14 14h72v72H14z M9 9v17h17M91 9v17H74M9 91V74h17M91 91V74H74" stroke-width="2"/><path d="M46 6h8v10l-4 4-4-4z M46 80h8v10l-4 4-4-4z M18 43l8 7-8 7-8-7z M82 43l8 7-8 7-8-7z" fill="#264c84" stroke="#e7c071" stroke-width="2"/>'},
 gothic:{name:'Gothic Cathedral',description:'Pointed arches, ruby and stained-glass tracery.',paper:'#eee8eb',ink:'#433e61',accent:'#b69562',field:'#414465',art:'<path d="M9 91V32Q9 17 50 5 91 17 91 32v59H9z M16 85V34Q16 22 50 13 84 22 84 34v51z M10 45l12 13-12 13M90 45 78 58 90 71" stroke-width="2"/><path d="M50 6l6 8-6 8-6-8z" fill="#a75a65"/><path d="M7 45l7 13-7 13m86-26-7 13 7 13" fill="#839cb9"/><path d="M17 29l8-7 3 11-7 5zm66 0-8-7-3 11 7 5z" fill="#479587"/>'},
 renaissance:{name:'Renaissance Humanist',description:'Classical frames and gently curling foliage.',paper:'#f7ecd9',ink:'#5b5136',accent:'#a58646',field:'#716341',art:'<path d="M8 16h84M8 84h84M15 8v84M85 8v84 M14 23q18 0 16-12-2-8-11-2m67 14q-18 0-16-12 2-8 11-2M14 77q18 0 16 12-2 8-11 2m67-14q-18 0-16 12 2 8 11 2" stroke-width="2"/><path d="M9 45q15 5 0 10m82-10q-15 5 0 10" stroke-width="3"/>'},
 victorian:{name:'Victorian Leather Journal',description:'A restrained brass frame with embossed leather tones.',paper:'#efe0c5',ink:'#594333',accent:'#a9804e',field:'#50392f',art:'<rect x="8" y="8" width="84" height="84" rx="9" stroke-width="2"/><rect x="14" y="14" width="72" height="72" rx="6" stroke-dasharray="1 3"/><path d="M8 22q14 0 14-14M78 8q0 14 14 14M8 78q14 0 14 14m56 0q0-14 14-14" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="88" cy="88" r="2" fill="currentColor"/>'},
 japanese:{name:'Japanese Illuminated',description:'Soft washi, elegant brush arcs and seasonal blossoms.',paper:'#f4e9db',ink:'#3c4947',accent:'#a77471',field:'#334e52',art:'<path d="M10 78C22 90 52 99 89 80M13 70C7 45 12 20 38 10" stroke-width="3" stroke-linecap="round"/><path d="M70 7q7 13 15 15m-15-15 4 17m11-2 8 9" stroke-width="1.8"/><g fill="currentColor"><circle cx="74" cy="8" r="3"/><circle cx="80" cy="13" r="2.8"/><circle cx="88" cy="23" r="3"/><circle cx="92" cy="29" r="2.2"/><circle cx="68" cy="17" r="2.8"/></g>'},
 celestial:{name:'Celestial Manuscript',description:'Midnight blue, constellations and glimmering stars.',paper:'#24324b',ink:'#f7ecd4',accent:'#d8b776',field:'#263b61',art:'<path d="M11 15 23 21 13 37 8 54m81-39L77 21l10 16 5 17M11 85l12-6m66 6-12-6" stroke-width="1"/><g fill="currentColor"><path d="M12 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z M88 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z M16 78l2 5 5 2-5 2-2 5-2-5-5-2 5-2z M84 78l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle cx="23" cy="21" r="2"/><circle cx="77" cy="21" r="2"/><circle cx="50" cy="9" r="2"/></g>'},
 linen:{name:'Quiet Linen',description:'Fine flax paper, a muted initial and understated sprigs.',paper:'#f1ecdf',ink:'#545b48',accent:'#8b9275',field:'#e7dfcc',art:'<path d="M12 86q18-9 20-30m56-42q-18 9-20 30M14 78q18 2 12-8-9-1-12 8zm72-56q-18-2-12 8 9 1 12-8zM8 9h84v82H8z" stroke-width="1.1"/><path d="M13 14h22m30 72h22" stroke-width="1.8"/>'}
});
export function normalizeIllumination(value){
 const v=value&&typeof value==='object'?value:{};
 return {style:Object.hasOwn(illuminationStyles,v.style)?v.style:'off',paper:Object.hasOwn(illuminationStyles,v.paper)&&v.paper!=='off'?v.paper:'none',frequency:v.frequency==='page'?'page':'entry'};
}
export function effectiveIllumination(prefs,entry){return normalizeIllumination(entry?.illumination??prefs?.illumination);}
// Split only the opening alphabetic character in the page body, never the title.
// Opening quotation marks, whitespace and combining marks are preserved; a
// numerical heading or other significant prefix is left unembellished.
export function splitIlluminatedText(value){
 const text=String(value??''),match=text.match(/^([\s“‘"'«‹¿¡([{—–-]*)(\p{L}\p{M}*)/u);
 return match?{prefix:match[1],letter:match[2],rest:text.slice(match[0].length)}:{prefix:'',letter:'',rest:text};
}
export function illuminatedLetter(entry,index,setting){
 if(setting.style==='off'||(setting.frequency!=='page'&&index!==0))return '';
 return splitIlluminatedText(entry?.pages?.[index]?.text).letter.toLocaleUpperCase();
}
const illuminationName=id=>illuminationStyles[id]?.name||'Original paper';
// Small, original hand-drawn motifs in an intentionally limited palette.
// Repeating botanical, textile and architectural forms are vector geometry,
// not scans or borrowed manuscript artwork. No filter or external asset is
// required, including for offline use and printing.
const turn=(angle,content)=>'<g transform="rotate('+angle+' 50 50)">'+content+'</g>';
const around=content=>[0,90,180,270].map(a=>turn(a,content)).join('');
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="none"/>';
const leaf=(x,y,a,c)=>'<path transform="translate('+x+' '+y+') rotate('+a+')" d="M0 0Q-7-8 0-15Q7-8 0 0Z" fill="'+c+'" stroke="#d3b77b" stroke-width=".45"/>';
const flower=(x,y,c,r=1)=>'<g transform="translate('+x+' '+y+') scale('+r+')"><g fill="'+c+'" stroke="#f3dba2" stroke-width=".5">'+[0,72,144,216,288].map(a=>'<ellipse cx="0" cy="-3.7" rx="2.2" ry="3.3" transform="rotate('+a+')"/>').join('')+'</g><circle r="1.8" fill="#f5ce79" stroke="#92652f" stroke-width=".5"/></g>';
const star=(x,y,r,c)=>'<path d="M'+x+' '+(y-r)+'L'+(x+r*.25)+' '+(y-r*.25)+' '+(x+r)+' '+y+' '+(x+r*.25)+' '+(y+r*.25)+' '+x+' '+(y+r)+' '+(x-r*.25)+' '+(y+r*.25)+' '+(x-r)+' '+y+' '+(x-r*.25)+' '+(y-r*.25)+'Z" fill="'+c+'"/>';
function ornateDetails(id){
 const gold='#e2bf73',cream='#f8e9b9',teal='#7db9a5',ruby='#b75861',lapis='#4c7bb6';
 const line=(d,c=gold,w=1.2)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
 const braid='M9 16Q14 7 20 16T31 16T42 16T53 16T64 16T75 16T86 16T92 16M9 10Q14 19 20 10T31 10T42 10T53 10T64 10T75 10T86 10T92 10';
 switch(id){
 case 'celtic':return around(line(braid,'#142f37',5)+line(braid,gold,3)+line('M8 23H92',teal,1)+[13,35,57,79].map(x=>dot(x,13,1.5,cream)).join(''))+around('<path d="M6 25Q21 20 24 6L27 10Q23 29 10 29Z" fill="'+lapis+'" stroke="'+gold+'" stroke-width=".8"/>');
 case 'lindisfarne':return around([13,26,39,52,65,78,91].map((x,i)=>'<path d="M'+x+' 6l5 6-5 6-5-6Z" fill="'+[teal,ruby,lapis][i%3]+'" stroke="'+gold+'" stroke-width="1"/><path d="M'+x+' 8l3 4-3 4-3-4Z" fill="'+cream+'" opacity=".75"/>').join('')+line('M7 22H93',cream,1.3))+around('<path d="M7 7H25V25H7Z M9 16H23M16 9V23" fill="#763e55" stroke="'+gold+'" stroke-width="1.7"/>');
 case 'botanical':return around(line('M8 8C35 6 14 31 10 43C7 53 19 53 18 67C17 77 8 86 9 92',teal,1.6)+[leaf(13,24,24,'#799d65'),leaf(11,42,-48,'#b0bb76'),leaf(17,63,39,'#6f9a77'),leaf(10,84,-23,'#a6b88c'),flower(13,10,ruby,.9),flower(15,52,'#a7bad2',.8),flower(13,89,'#d7a16f',.8)].join(''));
 case 'royal':return around('<path d="M7 7H24V24H7Z" fill="#254d85" stroke="'+gold+'" stroke-width="1.2"/><path d="M15 10q-7 6 0 9-3-6-5-1m5-8q7 6 0 9 3-6 5-1M15 10v12" stroke="'+cream+'" stroke-width="1.2" fill="none"/><path d="M28 9H72L68 15H32Z" fill="#982e42" stroke="'+gold+'" stroke-width=".7"/>'+[35,45,55,65].map(x=>star(x,12,2.7,cream)).join(''))+around(line('M24 26Q40 16 48 23Q28 20 28 39',gold,1.3));
 case 'gothic':return around('<path d="M6 29V13Q15 5 24 13V29Z" fill="#33588a" stroke="'+gold+'" stroke-width="1"/><path d="M9 24V15l6-5 6 5v9l-6 5Z" fill="#a65364" stroke="'+cream+'" stroke-width=".8"/><path d="M12 14l3-3 3 3v10h-6Z" fill="#84afad"/><path d="M29 7H71L66 17H34Z" fill="#557696" stroke="'+gold+'" stroke-width=".8"/>'+[37,50,63].map(x=>'<circle cx="'+x+'" cy="12" r="3.6" fill="'+ruby+'" stroke="'+cream+'" stroke-width=".55"/>'+star(x,12,2.4,cream)).join(''))+around(line('M8 40Q14 34 20 40V70Q14 76 8 70',teal,1.1));
 case 'renaissance':return around(line('M8 26Q6 8 25 8C42 8 28 30 20 22C14 16 24 13 25 19M28 8C41 8 41 18 50 19C59 18 59 8 72 8',gold,1.5)+[leaf(19,23,-65,'#98a36e'),leaf(31,14,45,'#b0a772'),leaf(45,17,-25,'#8e9b6a'),leaf(58,17,25,'#8e9b6a'),flower(10,10,ruby,.7)].join(''));
 case 'victorian':return around(line('M7 27Q7 7 27 7M11 25Q11 11 25 11M14 24C31 19 18 31 19 17C20 11 12 16 17 20',gold,1.2)+line('M30 8H70M30 12H70','#b58c57',.7)+Array.from({length:12},(_,i)=>dot(29+i*3.7,10,.52,cream)).join('')+'<path d="M41 7Q50 2 59 7L50 15Z" fill="#8d6546" stroke="'+gold+'" stroke-width=".8"/>');
 case 'japanese':return line('M5 76Q27 95 52 90Q72 87 95 73M7 81Q29 99 54 95Q76 91 94 78','#b1c4ba',1)+line('M4 16Q22 6 39 8M4 22Q22 12 39 14','#a0b8ba',.9)+line('M72 5Q66 16 84 24Q91 33 93 51','#be9c7b',1.6)+[flower(72,8,'#c78291',1.2),flower(80,16,'#f0b4b7',.9),flower(90,26,'#b76270',1.1),flower(93,40,'#e4a1aa',.7),flower(12,84,'#c78291',.8),flower(28,91,'#eab6a5',.8)].join('')+'<path d="M82 81h11v11H82z M85 84h5v5h-5z" fill="#a9424a" stroke="#f0b4a0" stroke-width=".7"/>';
 case 'celestial':return '<circle cx="50" cy="50" r="40" stroke="#a68b60" stroke-width=".6" stroke-dasharray="1 3" fill="none"/><circle cx="50" cy="50" r="36" stroke="#7595ba" stroke-width=".8" fill="none"/><path d="M12 35Q50 1 88 35M12 65Q50 99 88 65" stroke="#6284b4" stroke-width=".7" fill="none"/><path d="M79 6a10 10 0 1 0 10 14A8 8 0 0 1 79 6Z" fill="'+gold+'"/>'+[[11,12,4],[24,10,2],[38,8,3],[61,9,2],[91,34,3],[89,51,5],[90,70,2],[76,87,4],[59,91,2],[31,90,4],[11,80,3],[9,52,2],[13,40,2]].map(([x,y,r])=>star(x,y,r,iColour(x,y))).join('')+[[18,31],[16,67],[83,27],[83,64],[24,78]].map(([x,y])=>dot(x,y,1.1,cream)).join('');
 case 'linen':return around(line('M7 7H93M7 11H93','#b4b29b',.6)+Array.from({length:16},(_,i)=>line('M'+(9+i*5.1)+' 8v2','#7d8f70',.55)).join(''))+around(line('M10 26Q8 14 25 10','#87967f',1)+leaf(12,21,80,'#a1ae98')+leaf(18,14,-45,'#a6b394')+flower(11,10,'#b8b6a1',.66));
 default:return '';
 }
 function iColour(x,y){return (x+y)%3===0?'#a1c5e3':cream;}
}
let illuminationArtworkSequence=0;
export function initialArtwork(id,letter){
 const s=illuminationStyles[id];if(!s||id==='off')return '';
 const pale=id==='linen',edge=pale?'#9c9f81':'#8f6534',frame=pale?'#b2b4a0':'#ddbe76';
 // Distinct references per SVG, so the toolbar icon and page initial may
 // use different palettes without an ID collision in the same document.
 const ref='rb-initial-'+(++illuminationArtworkSequence),glyph=ref+'-glyph',foil=ref+'-foil',etch=ref+'-etch';
 const defs='<defs><linearGradient id="'+foil+'" x1="0" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="'+(pale?'#637761':'#fff5c9')+'"/><stop offset=".27" stop-color="'+(pale?'#405847':'#ecd49a')+'"/><stop offset=".43" stop-color="'+(pale?'#6d806c':'#fff0b8')+'"/><stop offset=".67" stop-color="'+(pale?'#405847':'#d5ab5b')+'"/><stop offset="1" stop-color="'+(pale?'#566b53':'#fff0c2')+'"/></linearGradient><pattern id="'+etch+'" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 2.5 2.5 0 5 2.5 2.5 5Z" stroke="'+(pale?'#c0c4ac':'#8b6833')+'" stroke-width=".35" fill="none" opacity=".55"/><circle cx="2.5" cy="2.5" r=".45" fill="'+(pale?'#e6dfc9':'#fff5cd')+'"/></pattern><text id="'+glyph+'" x="50" y="73" text-anchor="middle" font-family="Georgia,Times New Roman,serif" font-weight="700" font-size="68" textLength="48" lengthAdjust="spacingAndGlyphs">'+esc(letter)+'</text></defs>';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false" class="rb-illumination-art" style="color:'+s.accent+'">'+defs+'<rect x="1.5" y="1.5" width="97" height="97" rx="4" fill="'+s.field+'" stroke="'+edge+'" stroke-width="2"/><rect x="4" y="4" width="92" height="92" rx="2.5" fill="none" stroke="'+frame+'" stroke-width="1.25"/><g aria-hidden="true" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" fill="none">'+s.art+'</g><g aria-hidden="true">'+ornateDetails(id)+'</g><path d="M27 25Q50 17 73 25L77 74Q50 83 23 74Z" fill="'+s.field+'" fill-opacity=".54" stroke="'+frame+'" stroke-opacity=".63" stroke-width=".55"/><use href="#'+glyph+'" fill="url(#'+foil+')" stroke="'+edge+'" stroke-width="1.2" paint-order="stroke fill"/><use href="#'+glyph+'" fill="url(#'+etch+')" opacity=".67"/></svg>';
}

export function illuminatedBody(text,setting){
 const {prefix,letter,rest}=splitIlluminatedText(text);
 if(!letter||setting.style==='off')return esc(text);
 const punctuation=prefix.trim(),spacing=punctuation?prefix.slice(0,prefix.indexOf(punctuation)):prefix;
 return esc(spacing)+'<span class="rb-dropcap" data-illumination-initial>'+(punctuation?'<span class="rb-dropcap-prefix">'+esc(punctuation)+'</span>':'')+initialArtwork(setting.style,letter.toLocaleUpperCase())+'</span><span class="rb-illumination-continuation">'+esc(rest)+'</span>';
}

function illuminationPaper(settings){
 const s=illuminationStyles[settings.paper];
 return s&&settings.paper!=='off'?' rb-illuminated-paper rb-illumination-paper-'+settings.paper:'';
}
function illuminationVars(settings){
 const s=illuminationStyles[settings.paper];
 return s&&settings.paper!=='off'?';--illum-paper:'+s.paper+';--illum-ink:'+s.ink+';--illum-accent:'+s.accent:'';
}
function illuminatePage(setting,index){return setting.style!=='off'&&(setting.frequency==='page'||index===0);}
function illuminatedBodyMarkup(text,setting){
 const active=!!splitIlluminatedText(text).letter;
 return '<div class="rb-illuminated-reading" aria-hidden="true" data-illuminated-reading'+(active?'':' hidden')+'>'+illuminatedBody(text,setting)+'</div>';
}


export const defaultDiaryPrefs=Object.freeze({title:'My Diary',coverName:'',coverInk:'match',coverFont:'classic',cover:1001,ribbon:'burgundy',paper:'cream',rule:'lined',font:'hand',size:22,ink:'#382e2a',spacing:1.55,penTool:'pen',penSize:3,penInk:'#382e2a',prompts:true,lockOnLeave:true,lockMinutes:10,lastId:'',lastPage:'',coverPhoto:null,useCoverPhoto:false,intro:true,illumination:Object.freeze(normalizeIllumination())});
export function diaryPrefs(value={}){
 const p={...defaultDiaryPrefs,...value};
 return {...p,illumination:normalizeIllumination(p.illumination),useCoverPhoto:!!p.coverPhoto&&value.useCoverPhoto!==false,title:String(p.title||'My Diary').slice(0,80),coverName:String(p.coverName||'').slice(0,80),coverInk:Object.hasOwn(coverLetteringColours,p.coverInk)?p.coverInk:'match',coverFont:Object.hasOwn(coverLetteringFonts,p.coverFont)?p.coverFont:'classic',cover:diaryCoverById(p.cover)?Number(p.cover):1001,ribbon:Object.hasOwn(ribbons,p.ribbon)?p.ribbon:'burgundy',paper:Object.hasOwn(papers,p.paper)?p.paper:'cream',rule:Object.hasOwn(rules,p.rule)?p.rule:'lined',font:Object.hasOwn(fonts,p.font)?p.font:'hand',size:Math.max(16,Math.min(32,Number(p.size)||22)),spacing:[1.35,1.55,1.8].includes(Number(p.spacing))?Number(p.spacing):1.55,ink:inkColours.includes(p.ink)?p.ink:'#382e2a',penTool:Object.hasOwn(penTools,p.penTool)?p.penTool:'pen',penSize:Math.max(1,Math.min(16,Number(p.penSize)||3)),penInk:inkColours.includes(p.penInk)?p.penInk:'#382e2a',lockMinutes:[1,5,10,30].includes(Number(p.lockMinutes))?Number(p.lockMinutes):10};
}
export function selectDiaryCover(prefs,id){
 if(!diaryCoverById(id))throw Error('Choose a diary cover.');
 return diaryPrefs({...prefs,cover:Number(id),useCoverPhoto:false});
}
export function newDiaryPage(prefs,id=uuid()){return {id,text:'',paper:prefs.paper,rule:prefs.rule,media:[],ink:null};}
export function newDiaryEntry(day,prefs,id=uuid()){return {id,date:diaryDate(day)?day:diaryToday(),title:'',mood:'',tags:[],favourite:false,pages:[newDiaryPage(prefs)],sources:[],created:new Date().toISOString(),deleted:false,illumination:null};}
export function normalizeDiaryEntry(value,prefs){
 if(!value||!validId(value.id)||!diaryDate(value.date))throw Error('Invalid diary entry.');
 const safeRef=m=>({...m,id:m.id,name:String(m.name||'Memory').slice(0,160),type:typeof m.type==='string'?m.type:'application/octet-stream',caption:String(m.caption||'').slice(0,500),frame:['print','polaroid','plain'].includes(m.frame)?m.frame:'print',width:['small','medium','full'].includes(m.width)?m.width:'full',align:['left','centre','right'].includes(m.align)?m.align:'centre'});
 const e={...newDiaryEntry(value.date,prefs,value.id),...value,title:String(value.title||'').slice(0,160),created:typeof value.created==='string'?value.created:new Date().toISOString(),mood:typeof value.mood==='string'?value.mood:'',favourite:value.favourite===true,deleted:value.deleted===true,illumination:value.illumination&&typeof value.illumination==='object'?normalizeIllumination(value.illumination):null};
 e.pages=(Array.isArray(value.pages)?value.pages:[]).filter(p=>validId(p.id)).map(p=>({...newDiaryPage(prefs,p.id),...p,text:typeof p.text==='string'?p.text:'',paper:Object.hasOwn(papers,p.paper)?p.paper:prefs.paper,rule:Object.hasOwn(rules,p.rule)?p.rule:prefs.rule,media:Array.isArray(p.media)?p.media.filter(x=>x&&validId(x.id)).map(safeRef):[],ink:p.ink&&validId(p.ink.id)?safeRef(p.ink):null}));
 if(!e.pages.length)e.pages=[newDiaryPage(prefs)];e.tags=Array.isArray(e.tags)?e.tags.filter(t=>typeof t==='string').slice(0,12):[];e.sources=Array.isArray(e.sources)?e.sources:[];return e;
}
export const diaryHasContent=e=>!!(e?.title?.trim()||e?.mood||e?.tags?.length||e?.favourite||e?.pages?.some(p=>p.text?.trim()||p.media?.length||p.ink));
export function orderedDiaryEntries(entries,{search='',month='',favourites=false,trash=false}={}){
 const q=search.trim().toLowerCase();return [...entries].filter(e=>!!e.deleted===trash&&diaryHasContent(e)&&(!month||e.date.startsWith(month))&&(!favourites||e.favourite)&&(!q||[e.title,e.date,e.mood,...e.tags,...e.pages.flatMap(p=>[p.text,...p.media.map(m=>m.caption)])].join(' ').toLowerCase().includes(q))).sort((a,b)=>a.date.localeCompare(b.date)||a.created.localeCompare(b.created)||a.id.localeCompare(b.id));
}
export function copyDiarySections(entry,sections,sourceId,prefs){
 const text=sections.filter(s=>s.selected!==false&&String(s.text||'').trim()).map(s=>s.label+'\n'+s.text.trim()).join('\n\n');
 if(!text)return null;const source={sourceId,text};
 if(entry.sources.some(s=>s.sourceId===sourceId&&s.text===text))return null;
 const next=clone(entry),page=next.pages.at(-1);
 if(page.text.trim()||page.media.length||page.ink)next.pages.push({...newDiaryPage(prefs),text});else page.text=text;
 next.sources.push(source);return next;
}
const selectOptions=(choices,selected)=>Object.entries(choices).map(([id,label])=>'<option value="'+esc(id)+'" '+(id===String(selected)?'selected':'')+'>'+esc(label)+'</option>').join('');
const download=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);};
const readJson=s=>{try{return JSON.parse(s);}catch{return null;}};
const mediaNames={print:'Photographic print',polaroid:'Polaroid',plain:'Full image'};
export function createBookDiary({scope,remote,savePatch,render:refresh,toast,openCalendar,media,onDates=()=>{},dictationDismiss=()=>{},storage=createVaultStorage(scope),active=()=>true}){
 let config=null,key=null,deviceUnlock=null,protection=null,creating=null,loaded=false,loading=null,view='cover',prefs=diaryPrefs(),records=new Map(),envelopes=new Map(),dirty=new Set(),conflicts=[],currentId='',pageIndex=0,selectionDate=diaryToday(),pendingCopy=null,search='',month='',favourites=false,message='',recoveryCode='',pendingArchive=null;
 let coverSelection=0,letteringTimer=null,pendingLettering=false,letteringRevision=0,letteringSave=null,personalisationState="saved",settingsReturn="cover",requestedDate=false,syncing=false,editBaseline=null,openingCover=false,coverAnimationCleanup=null,initializationFailed=false,restartAvailable=false,replacement=null;
 let illuminationReturn='write',illuminationScope='diary',illuminationDraft=normalizeIllumination(),illuminationInherit=false;
 const lifecycle=new AbortController();
 let op=Promise.resolve(),syncTimer=null,idleTimer=null,saveTimer=null,pendingWrite=null,generation=0,rootNow=null,urls=[],binding=null,lockPending=false,editing=false,voice=null,inkFlush=null;
 const undo=new Map(),redo=new Map(),mediaUploads=new Map(),localAncestors=new Map(),disclosures=new Map();
 const disclosure=(name,initial=false)=>'data-book-disclosure="'+name+'" '+((disclosures.get(name)??initial)?'open':'');
 function rememberDisclosures(){for(const d of rootNow?.querySelectorAll("details[data-book-disclosure]")||[])disclosures.set(d.dataset.bookDisclosure,d.open);}
 const status=(text)=>{message=text;const el=rootNow?.querySelector('[data-diary-status]');if(el)el.textContent=(rootNow.classList.contains('rb-closed-diary')||view==='settings')&&/^Saved (privately|on this device)/.test(text)?'':text;};
 const current=()=>records.get(currentId),page=()=>current()?.pages[pageIndex];
 const isCurrent=g=>scope&&active()&&generation===g&&!!key;
 const cleanupUrls=()=>{for(const u of urls)URL.revokeObjectURL(u);urls=[];};
 const protectionMode=()=>validProtection(protection,config)?protection.mode:(config?.defaultProtection==='none'?'none':'password');
 const protectedDiary=()=>!!config&&protectionMode()!=='none';
 const setTimer=()=>{clearTimeout(idleTimer);if(key&&protectedDiary())idleTimer=setTimeout(()=>void lock(),prefs.lockMinutes*60000);};
 function remoteConfig(){return parseEnvelope(remote()?.[vaultConfigKey]);}
 // A different encrypted cloud vault is a sync status, not a writing-page
 // warning. Keep both copies intact and expose the status only on request.
 function cloudCopyPaused(){const cloud=remoteConfig();return !!(config&&cloud&&cloud.id!==config.id&&replacement?.previousId!==cloud.id);}

 function remoteRecord(id){const e=parseEnvelope(remote()?.[vaultRecordKey(id)]);return e?.vault===config?.id&&e.cipher&&e.iv?e:null;}
 async function initialize(){
  if(loaded&&!initializationFailed)return;if(loading)return loading;
  loading=(async()=>{initializationFailed=false;const local=await storage.get('config'),cloud=remoteConfig();if(validVault(local))config=local;else if(validVault(cloud)){config=cloud;await storage.put('config',cloud);}
   deviceUnlock=await storage.get('device-unlock');protection=await storage.get('local-protection');replacement=await storage.get('pending-diary-replacement');restartAvailable=canRestartUnlinkedDiary(config,protection,deviceUnlock);
   if(config&&validProtection(protection,config)&&protection.mode==='none'){try{await activate(await openProtection(config,protection),config,requestedDate?'day':'cover');}catch{status('Your device key is unavailable. Use your recovery code.');}}
   else if(!config&&pendingCopy)await setupNoLock();loaded=true;})().catch(()=>{initializationFailed=true;loaded=true;status('Could not open secure local diary storage. Tap the cover to try again. Existing data was kept.');}).finally(()=>{loading=null;});
  return loading;
 }
 async function activate(unlocked,selectedConfig=config,destination='resume'){
  const g=++generation;key=unlocked;config=selectedConfig;records.clear();envelopes.clear();dirty.clear();localAncestors.clear();conflicts=[];
  const localRows=await storage.list(),local=new Map(localRows.filter(r=>r.id.startsWith('record:')&&r.value?.envelope?.vault===config.id).map(r=>[r.id.slice(7),r.value]));
  if(!isCurrent(g))return;const cloud=remoteConfig(),canCloud=!cloud||cloud.id===config.id,ids=new Set(local.keys());
  if(canCloud)for(const k of Object.keys(remote()||{}))if(k.startsWith(vaultPrefix+'record:'))ids.add(k.slice((vaultPrefix+'record:').length));
  for(const id of ids){
   if(!validId(id))continue;const l=local.get(id),r=canCloud?remoteRecord(id):null,decision=reconciliation(l,r);
   if(decision==='none')continue;
   const envelope=decision==='remote'?r:l?.envelope||r;
   try{
    const plain=await decryptRecord(key,config.id,id,envelope);if(!isCurrent(g))return;
    if(decision==='conflict'&&r?.vault===config.id){try{const other=await decryptRecord(key,config.id,id,r);await storage.put('conflict:'+id+':'+r.revision,r);conflicts.push({id,revision:r.revision,value:other});}catch{status('A cloud record could not be decrypted; the original was retained.');}}
    if(id==='preferences')prefs=diaryPrefs(plain);else records.set(id,normalizeDiaryEntry(plain,prefs));
    envelopes.set(id,envelope);
    if(decision==='local'&&(!r||l?.pending)){dirty.add(id);localAncestors.set(id,(l?.ancestors||[]).filter(validId).slice(-64));}else if(decision==='remote'||decision==='same')await storage.put('record:'+id,{envelope,pending:false});
   }catch{status('An encrypted entry could not be opened. Its original ciphertext was kept.');}
  }
  if(!isCurrent(g))return;
  if(!canCloud&&replacement?.previousId===cloud?.id)status('New diary is ready. Earlier encrypted entries are preserved.');
  else if(canCloud&&conflicts.length)status('Conflicting copies were preserved. Review them under Diary settings.');
  if(!currentId||!records.has(currentId))currentId=records.has(prefs.lastId)?prefs.lastId:orderedDiaryEntries(records.values()).at(-1)?.id||'';
  pageIndex=Math.max(0,(current()?.pages||[]).findIndex(p=>p.id===prefs.lastPage));
  if(current()&&pageIndex>=current().pages.length)pageIndex=0;
  view=pendingCopy?'copy':destination==='cover'?'cover':currentId?'write':'cover';setTimer();scheduleSync();void updateDateMarkers();
  if(!pendingCopy&&destination==='day')return openSelectedDay();
  refresh();
 }
 async function setupNoLock(){
  if(config)return;if(creating)return creating;const cloud=remoteConfig();if(validVault(cloud)){config=cloud;await storage.put('config',cloud);status('Open your existing diary using its recovery credential.');refresh();return;}
  creating=(async()=>{const made=await createUnprotectedVault();if(!active())throw Error('Notebook changed.');
   // One transaction: never leave an unusable half-created diary.
   await storage.putMany({'config':made.config,'local-protection':made.protection,'local-recovery':made.recoverySeal});
   config=made.config;protection=made.protection;loaded=true;await activate(made.key);void storage.requestPersistence();
  })().finally(()=>{creating=null;});return creating;
 }
 async function restartUnlinkedDiary(){
  await initialize();if(!config||key||creating||!restartAvailable||!canRestartUnlinkedDiary(config,protection,deviceUnlock))throw Error('This diary cannot be restarted here.');
  const prior=config;
  if(!confirm('Start a fresh diary without a PIN or recovery code? The earlier diary will be set aside as an encrypted archive, not deleted. Existing entries will no longer appear in the new diary.'))return;
  creating=(async()=>{
   if(!await animateCover())return;
   const made=await createUnprotectedVault(),latest=remote()||{},local=await storage.list(),cloud=remoteConfig();
   if(!active()||config!==prior||!canRestartUnlinkedDiary(prior,protection,deviceUnlock)||(cloud&&cloud.id!==prior.id))throw Error('The diary changed. No data was replaced.');
   const stored={},changes={};
   // Preserve exact encrypted originals and any device-local key wrappers.
   // Media IDs are random and the original encrypted media remain untouched.
   for(const row of local){
    if(['config','local-protection','local-recovery','device-unlock','calendar-days'].includes(row.id)||row.id.startsWith('record:')||row.id.startsWith('conflict:')){
     stored[row.id]=row.value;
     if(row.id.startsWith('record:')||row.id.startsWith('conflict:'))changes[row.id]=null;
    }
   }
   const oldMirror=Object.fromEntries(Object.entries(latest).filter(([k,v])=>k.startsWith(vaultPrefix+'record:')&&parseEnvelope(v)?.vault===prior.id));
   const nextReplacement={previousId:prior.id,previousConfig:prior};
   await storage.putMany({...changes,['retired-setup:'+prior.id]:{config:prior,stored,remoteRecords:oldMirror},'config':made.config,'local-protection':made.protection,'local-recovery':made.recoverySeal,'device-unlock':null,'calendar-days':[],'pending-diary-replacement':nextReplacement});
   replacement=nextReplacement;config=made.config;protection=made.protection;deviceUnlock=null;restartAvailable=false;
   await activate(made.key);if(!pendingCopy)await openSelectedDay();
   void storage.requestPersistence();
  })().finally(()=>{finishCoverAnimation();creating=null;});return creating;
 }
 async function unlock(credential,recovery=false){
  await initialize();if(!config)throw Error('Open the diary first.');
  if(validProtection(protection,config)&&!recovery){const unlocked=await openProtection(config,protection,credential);try{if(!await animateCover())return;await activate(unlocked,config,'day');}finally{finishCoverAnimation();}return;}
  const raw=await unlockVaultMaterial(config,credential,{recovery});try{const unlocked=await importDiaryMaterial(raw);
   // An automatic local key is never copied to the cloud. A new browser can
   // trust this device using the original recovery code, without a daily password.
   if(!validProtection(protection,config)&&config.defaultProtection==='none'){
    const p=await makeProtection(config,raw,'none'),values={'local-protection':p};
    if(recovery)values['local-recovery']=await sealLocalRecovery(unlocked,config,credential.trim());
    await storage.putMany(values);protection=p;restartAvailable=false;
   }
   if(!await animateCover())return;await activate(unlocked,config,'day');
  }finally{finishCoverAnimation();raw.fill(0);}
 }
 async function changeProtection(f){
  if(!key||!config)throw Error('Open your diary first.');
  const mode=String(f.get('mode')),credential=String(f.get('newCredential')||''),confirm=String(f.get('confirmCredential')||'');
  if(!Object.hasOwn(protectionModes,mode))throw Error('Choose a protection option.');
  if((mode==='pin'||mode==='password')&&credential!==confirm)throw Error('The new credentials do not match.');
  const g=generation;await flush();let raw;
  try{
   const currentCredential=String(f.get('currentCredential')||''),recovery=!!f.get('useRecovery');
   if(recovery||!validProtection(protection,config))raw=await unlockVaultMaterial(config,currentCredential,{recovery});
   else raw=await openProtectionMaterial(config,protection,currentCredential);
   const sameCredential=validProtection(protection,config)&&mode===protection.mode&&!credential;const next=sameCredential?protection:await makeProtection(config,raw,mode,credential);if(!isCurrent(g))throw Error('Diary closed. Try again.');
   // Authenticate the existing key and replace only the local wrapper. Never
   // rewrite any diary data, retain the no-lock key or remove recovery access.
   clearTimeout(idleTimer);await storage.putMany({'local-protection':next,'device-unlock':null});protection=next;deviceUnlock=null;
   prefs.lockMinutes=Number(f.get('lockMinutes'))||10;prefs.lockOnLeave=!!f.get('lockOnLeave');await savePrefs();setTimer();status(protectionModes[mode]+' saved on this device. Encryption remains enabled.');refresh();
  }finally{raw?.fill(0);}
 }
 async function updateDateMarkers(){if(!key)return;const days=[...new Set(orderedDiaryEntries(records.values()).map(e=>e.date))];try{await storage.put('calendar-days',days);if(key&&active())onDates(days);}catch{}}
 function scheduleSync(){clearTimeout(syncTimer);syncTimer=setTimeout(()=>void sync(),1800);}
 async function sync(){
  if(syncing||!config||!active())return;syncing=true;try{const remoteCfg=remoteConfig(),remoteEntries={...(remote()||{})};
  // Do not publish an empty diary merely because its cover was opened or a
  // writing style was chosen. Another device must not see a setup it cannot open.
  const hasEntries=[...records.values()].some(diaryHasContent)||[...envelopes.keys()].some(id=>id!=='preferences');
  const replacing=remoteCfg&&replacement?.previousId===remoteCfg.id&&remoteCfg.id!==config.id;
  if(remoteCfg&&remoteCfg.id!==config.id&&!replacing)return;
  if((!remoteCfg||replacing)&&!hasEntries)return;
  const patch={};if(!remoteCfg||replacing)patch[vaultConfigKey]=JSON.stringify(config);
  if(replacing)Object.assign(patch,archiveDiaryMirror(remoteCfg,remoteEntries));

  const syncing=[];
  for(const id of dirty){let envelope=envelopes.get(id);const old=remoteRecord(id);if(!envelope)continue;
   if(old&&old.revision!==envelope.parent&&old.revision!==envelope.revision&&key&&localAncestors.get(id)?.includes(old.revision)){
    // A prior write from this device reached the notebook mirror while a newer
    // encrypted draft was being prepared. It is an ancestor, not a competing edit.
    // Rebase the exact ciphertext's content before publishing; serialize with edits.
    const prior=envelope,g=generation,k=key,cfg=config;
    const job=op.then(async()=>{if(!isCurrent(g)||envelopes.get(id)?.revision!==prior.revision)return null;
     const plain=await decryptRecord(k,cfg.id,id,prior),rebased=await encryptRecord(k,cfg.id,id,plain,old.revision);
     if(!isCurrent(g))return null;const ancestors=[...new Set([...(localAncestors.get(id)||[]),prior.revision])].slice(-64);
     await storage.put('record:'+id,{envelope:rebased,pending:true,ancestors});if(!isCurrent(g))return null;
     envelopes.set(id,rebased);localAncestors.set(id,ancestors);return rebased;});
    op=job.catch(()=>{});try{envelope=await job;}catch{envelope=null;}if(!envelope){scheduleSync();continue;}
   }
   if(old&&old.revision!==envelope.parent&&old.revision!==envelope.revision){
    // Preserve the encrypted competitor, do not overwrite it.
    await storage.put('conflict:'+id+':'+old.revision,old).catch(()=>{});
    if(key&&!conflicts.some(c=>c.id===id&&c.revision===old.revision))try{conflicts.push({id,revision:old.revision,value:await decryptRecord(key,config.id,id,old)});}catch{}
    status('A conflicting copy was kept; resolve it before syncing this entry.');continue;
   }
   patch[vaultRecordKey(id)]=JSON.stringify(envelope);syncing.push([id,envelope]);
  }
  if(!Object.keys(patch).length)return;
  if(replacing&&JSON.stringify(remote()||{})!==JSON.stringify(remoteEntries)){scheduleSync();return;}
  let ok=false;try{ok=await savePatch(patch);}catch{}
  if(ok){const ack=op.then(async()=>{if(replacing){await storage.put('pending-diary-replacement',null);replacement=null;}for(const [id,e] of syncing)if(envelopes.get(id)?.revision===e.revision){await storage.put('record:'+id,{envelope:e,pending:false});dirty.delete(id);localAncestors.delete(id);}});op=ack.catch(()=>{});try{await ack;}catch{status('Saved on this device · cloud sync pending');}if(!conflicts.length)status('Saved on this device · notebook sync queued');}
  else status('Saved on this device · cloud sync pending');
  }finally{syncing=false;}
 }
 function saveRecord(id,value){
  const g=generation,k=key,cfg=config,data=clone(value);if(!k||!cfg)return Promise.reject(Error('Unlock the diary first.'));
  const job=op.then(async()=>{
   if(!active()||generation!==g)throw Error('Diary locked or notebook changed.');
   const base=envelopes.get(id),parent=dirty.has(id)?base?.parent||null:base?.revision||null;const ancestors=[...new Set([...(dirty.has(id)?localAncestors.get(id)||[]:[]),...(base?.revision?[base.revision]:[])])].slice(-64);
   const envelope=await encryptRecord(k,cfg.id,id,data,parent);
   if(!isCurrent(g))throw Error('Diary locked.');
   await storage.put('record:'+id,{envelope,pending:true,ancestors});if(!isCurrent(g))return;
   envelopes.set(id,envelope);localAncestors.set(id,ancestors);dirty.add(id);status('Saved privately on this device');scheduleSync();
  });
  op=job.catch(()=>{});return job;
 }
 const savePrefs=()=>saveRecord('preferences',prefs);
 function personalisationFeedback(state){
  personalisationState=state;
  for(const label of rootNow?.querySelectorAll('[data-book-lettering-status],[data-book-preview-status]')||[]){label.dataset.state=state;label.textContent=state==='saving'?'Saving changes…':state==='error'?'Not saved. Tap Retry.':'✓ Changes saved on this device';}
  const retry=rootNow?.querySelector('[data-book="retry-personalisation"]');if(retry)retry.hidden=state!=='error';
 }
 function updateCoverPreview(form,{replace=false}={}){
  const host=form?.querySelector('[data-book-cover-preview]');if(!host)return;
  const c=diaryCoverById(prefs.cover)||heritageDiaryCovers[0];
  if(replace){host.innerHTML=uiCover(true);void hydrateCover(host);}
  else{
   const surface=host.querySelector('.rb-cover-surface'),ribbon=host.querySelector('.rb-book-cover-ribbon');
   if(surface){surface.className='rb-cover-surface material-'+c.material+' theme-'+c.theme+' tone-'+c.tone+' ink-'+prefs.coverInk+' lettering-'+prefs.coverFont;surface.querySelector('.rb-book-lettering').textContent=prefs.title;surface.querySelector('small').textContent=prefs.coverName||'PRIVATE JOURNAL';}
   if(ribbon)ribbon.className='rb-book-cover-ribbon ribbon-'+prefs.ribbon;
  }
  const name=form.querySelector('[data-book-current-cover]');if(name)name.textContent=prefs.useCoverPhoto?'Your own cover photo':c.name;
  const writing=form.querySelector('[data-book-font-preview]');if(writing){writing.className='rb-writing-sample paper-'+prefs.paper+' rule-'+prefs.rule+' font-'+prefs.font;writing.style.setProperty('--diary-size',prefs.size+'px');writing.style.setProperty('--diary-spacing',String(prefs.spacing));writing.style.setProperty('--diary-ink',prefs.paper==='dark'&&prefs.ink==='#382e2a'?'#f7f0dc':prefs.ink);}
 }
 function queuePersonalisation({immediate=false}={}){
  pendingLettering=true;letteringRevision++;personalisationFeedback('saving');clearTimeout(letteringTimer);
  if(immediate)return saveLettering();
  letteringTimer=setTimeout(()=>void saveLettering().catch(()=>{}),220);
 }
 function updateLettering(form){
  const f=new FormData(form),next=diaryPrefs({...prefs,title:f.get('title'),coverName:f.get('coverName'),coverInk:f.get('coverInk'),coverFont:f.get('coverFont'),paper:f.get('paper'),rule:f.get('rule'),ribbon:f.get('ribbon'),font:f.get('font'),size:Number(f.get('size')),spacing:Number(f.get('spacing')),ink:f.get('ink'),penTool:f.get('penTool'),penSize:Number(f.get('penSize')),penInk:f.get('penInk'),prompts:!!f.get('prompts')});
  if(JSON.stringify(next)===JSON.stringify(prefs))return;
  prefs=next;updateCoverPreview(form);queuePersonalisation();
 }
 async function saveLettering(){
  clearTimeout(letteringTimer);letteringTimer=null;
  if(letteringSave){await letteringSave;if(pendingLettering)return saveLettering();return;}
  if(!pendingLettering)return;
  pendingLettering=false;const n=letteringRevision,g=generation;
  const job=(async()=>{try{await savePrefs();if(isCurrent(g)&&n===letteringRevision)personalisationFeedback('saved');}
   catch(error){if(isCurrent(g)){pendingLettering=true;if(n===letteringRevision)personalisationFeedback('error');}throw error;}})();
  letteringSave=job;
  try{await job;}finally{if(letteringSave===job)letteringSave=null;}
 }
 function coverFeedback(form,text){
  const feedback=form?.querySelector('[data-book-cover-status]');if(feedback)feedback.textContent=text;
  const photoChoice=form?.querySelector('[data-book-photo-choice]');
  if(photoChoice){photoChoice.dataset.book=prefs.useCoverPhoto?'remove-cover':'use-saved-cover';photoChoice.textContent=prefs.useCoverPhoto?'Use a designed cover instead':'Use my saved cover photo';}
  if(form)for(const radio of form.querySelectorAll('[name=cover]'))radio.checked=!prefs.useCoverPhoto&&Number(radio.value)===prefs.cover;
 }
 async function saveCoverChoice(form,choice){
  if(!key)throw Error('Open your diary first.');
  const g=generation,n=++coverSelection;
  prefs=choice==='photo'?diaryPrefs({...prefs,useCoverPhoto:true}):selectDiaryCover(prefs,choice);
  const label=prefs.useCoverPhoto?'Your own photo':diaryCoverById(prefs.cover).name;
  updateCoverPreview(form,{replace:true});coverFeedback(form,label+' selected');
  await queuePersonalisation({immediate:true});
  if(isCurrent(g)&&n===coverSelection)coverFeedback(rootNow?.querySelector('[data-book-prefs]'),label+' saved on this device.');
 }

 function updateEntry(e,{undoable=false}={}){
  const old=records.get(e.id);if(undoable&&old){const history=undo.get(e.id)||[];history.push(clone(old));undo.set(e.id,history.slice(-30));redo.delete(e.id);}
  records.set(e.id,e);return saveRecord(e.id,e).then(()=>updateDateMarkers());
 }
 function enqueueWrite(){
  if(!current())return;pendingWrite=clone(current());clearTimeout(saveTimer);saveTimer=setTimeout(()=>void flush(),180);status('Saving privately…');
 }
 async function flush(){
  clearTimeout(saveTimer);saveTimer=null;
  await saveLettering();
  if(pendingWrite){const e=pendingWrite;pendingWrite=null;try{await updateEntry(e);}catch{pendingWrite=e;status('Could not save this writing. Keep the diary open and retry.');throw Error('Diary writing could not be saved.');}}
  await op;
 }
 async function lock(){
  finishCoverAnimation();
  if(!key||lockPending||!protectedDiary())return;lockPending=true;dictationDismiss();try{await stopVoice();await inkFlush?.();await flush();await sync();}catch{lockPending=false;status('Diary could not lock safely until writing is saved.');return;}
  if(voice){try{voice.recorder.stop();voice.stream.getTracks().forEach(t=>t.stop());}catch{}voice=null;}
  document.querySelector('.rb-diary-print')?.remove();generation++;key=null;records.clear();envelopes.clear();dirty.clear();localAncestors.clear();conflicts=[];undo.clear();redo.clear();pendingWrite=null;recoveryCode='';prefs=diaryPrefs();currentId='';view='cover';clearTimeout(idleTimer);cleanupUrls();lockPending=false;refresh();
 }
 function leave(){finishCoverAnimation();dictationDismiss();if(voice&&(!protectedDiary()||!prefs.lockOnLeave))void stopVoice();if(key&&protectedDiary()&&prefs.lockOnLeave)void lock();else if(key){void flush().catch(()=>{});cleanupUrls();}}
 function dispose(){finishCoverAnimation();lifecycle.abort();generation++;clearTimeout(saveTimer);clearTimeout(letteringTimer);pendingLettering=false;clearTimeout(syncTimer);clearTimeout(idleTimer);dictationDismiss();key=null;records.clear();envelopes.clear();dirty.clear();localAncestors.clear();conflicts=[];pendingCopy=null;pendingWrite=null;recoveryCode='';binding?.abort();cleanupUrls();if(voice){try{voice.stream.getTracks().forEach(t=>t.stop());voice.recorder.stop();}catch{}voice=null;}return op;}
 function open(day=diaryToday()){setTimer();disclosures.set('navigation',false);selectionDate=diaryDate(day)?day:diaryToday();requestedDate=false;view='cover';message='';void initialize().then(()=>{if(rootNow?.isConnected)refresh();});return true;}
 function requestCopy({date,sections,sourceId,strokes=[]}){pendingCopy={date,sections:sections.map(s=>({...s,selected:true})),sourceId,strokes};selectionDate=date;requestedDate=false;view=key?'copy':'cover';if(loaded&&!config)void setupNoLock().catch(e=>status(e.message));return true;}
 function openDate(day){selectionDate=diaryDate(day)?day:diaryToday();requestedDate=true;const e=orderedDiaryEntries(records.values()).filter(x=>x.date===selectionDate).at(-1);if(key&&e){currentId=e.id;pageIndex=0;view='write';requestedDate=false;}else view='cover';return true;}
 // A normal cover opening targets the local calendar day, not the last
 // edited entry. An explicit calendar link instead preserves its requested date.
 // A blank page stays a draft until it has content, just like a new entry.
 async function openSelectedDay(){
  if(!key||!active())return;
  const explicit=requestedDate,day=explicit?selectionDate:diaryToday();
  selectionDate=day;requestedDate=false;
  const here=current(),dated=orderedDiaryEntries(records.values()).filter(e=>e.date===day).at(-1);
  const chosen=here&&!here.deleted&&here.date===day&&(diaryHasContent(here)||!dated)?here:dated;
  if(chosen===here&&chosen&&!explicit){view='write';refresh();return;}
  if(chosen)return goEntry(chosen.id,0);
  return create(day);
 }
 async function goEntry(id,index=0){await flush();const e=records.get(id);if(!e||e.deleted)return;currentId=id;pageIndex=Math.max(0,Math.min(index,e.pages.length-1));view='write';prefs.lastId=id;prefs.lastPage=e.pages[pageIndex].id;void savePrefs().catch(()=>{});refresh();}
 async function create(day=diaryToday(),text=''){await flush();const e=newDiaryEntry(day,prefs);e.pages[0].text=text;records.set(e.id,e);currentId=e.id;pageIndex=0;view='write';prefs.lastId=e.id;prefs.lastPage=e.pages[0].id;if(diaryHasContent(e))await updateEntry(e);void savePrefs().catch(()=>{});refresh();}
 async function turn(delta){const e=current();if(!e)return;const next=pageIndex+delta;if(next>=0&&next<e.pages.length){await goEntry(e.id,next);return;}
  const timeline=orderedDiaryEntries(records.values()),i=timeline.findIndex(x=>x.id===e.id),other=i>=0?timeline[i+delta]:delta<0?timeline.filter(x=>x.date<=e.date).at(-1):timeline.find(x=>x.date>e.date);if(other)await goEntry(other.id,delta<0?other.pages.length-1:0);}
 function coverSurface(c,title,{thumbnail=false,photo=false}={}){
  const name=thumbnail?'My Diary':title,lettering=thumbnail?'':' ink-'+prefs.coverInk+' lettering-'+prefs.coverFont;
  return '<span class="rb-cover-surface material-'+esc(c.material||'leather')+' theme-'+esc(c.theme||'classic')+' tone-'+esc(c.tone||'dark')+lettering+'"><img class="rb-book-cover-art" src="'+esc(c.file)+'" alt="" '+(thumbnail?'loading="lazy"':'')+'>'+(!thumbnail&&photo?'<img data-book-cover-photo alt="" hidden>':'')+'<span class="rb-book-cover-border"></span>'+diaryCoverOrnament(c)+'<span class="rb-book-lettering">'+esc(name)+'</span>'+(thumbnail?'':'<small>'+esc(key?prefs.coverName||'PRIVATE JOURNAL':'PRIVATE JOURNAL')+'</small>')+'</span>';
 }
 function coverChoice(c){return '<label class="rb-cover-choice '+(c.theme?'rb-heritage-choice':'')+'"><input type="radio" name="cover" value="'+c.id+'" '+(c.id===prefs.cover&&!prefs.useCoverPhoto?'checked':'')+'><span class="rb-cover-sample">'+coverSurface(c,'My Diary',{thumbnail:true})+'</span><span class="rb-cover-choice-name">'+esc(c.name)+'</span>'+(c.inspired?'<span class="rb-cover-inspiration">Inspired by '+esc(c.inspired)+'</span><span class="rb-cover-description">'+esc(c.description)+'</span>':'')+'</label>';}
 function uiCover(preview=false){const cover=diaryCoverById(prefs.cover)||heritageDiaryCovers[0];
  return (preview?'<div class="rb-book-cover rb-cover-preview-object" role="img" aria-label="Current diary cover">':'<button type="button" class="rb-book-cover" data-book="open" aria-label="Open diary" title="Open diary">')+'<span class="rb-cover-inner-paper" aria-hidden="true"></span>'+coverSurface(cover,key?prefs.title:'My Diary',{photo:!!(key&&prefs.useCoverPhoto&&prefs.coverPhoto)})+'<i class="rb-book-cover-ribbon ribbon-'+esc(prefs.ribbon)+'" aria-hidden="true"></i>'+(preview?'</div>':'</button>');}
 // The two-page spread exists only during the cover transition. The real
 // single-page editor (and its encrypted record, inputs and media) is unchanged.
 function finishCoverAnimation(){coverAnimationCleanup?.();}
 async function animateCover(){
  const root=rootNow,button=root?.querySelector('.rb-book-cover'),face=button?.querySelector('.rb-cover-surface'),scene=button?.closest('.rb-book-cover-scene');
  if(!root?.isConnected||!face||!scene||matchMedia('(prefers-reduced-motion: reduce)').matches||typeof face.animate!=='function')return true;
  if(coverAnimationCleanup)return false;
  const bounds=button.getBoundingClientRect(),available=scene.clientWidth-20;
  if(!bounds.width||!bounds.height||available<=0)return true;
  const g=generation,p=key?page():null;
  const paper=p?.paper||prefs.paper,rule=p?.rule||prefs.rule;
  // Never copy private title, text, handwriting or images into the decorative preview.
  const right=document.createElement('span'),leaf=document.createElement('span'),left=document.createElement('span');
  for(const node of [left,right]){
   node.className='rb-opening-paper paper-'+paper+' rule-'+rule;
   node.setAttribute('aria-hidden','true');
   node.style.setProperty('--opening-line-height',Math.max(15,prefs.size*prefs.spacing)+'px');
  }
  right.classList.add('rb-opening-right');left.classList.add('rb-opening-left');
  leaf.className='rb-opening-leaf';leaf.setAttribute('aria-hidden','true');leaf.append(left);
  button.append(right,leaf);
  const animations=[];
  const play=(element,frames,options)=>{const a=element.animate(frames,{fill:'forwards',...options});animations.push(a);return a.finished.catch(()=>{});};
  const cleanup=()=>{for(const a of animations)a.cancel();right.remove();leaf.remove();button.removeAttribute('aria-busy');button.classList.remove('rb-opening');scene.classList.remove('rb-opening-scene');delete scene.dataset.bookOpeningPhase;coverAnimationCleanup=null;};
  coverAnimationCleanup=cleanup;
  let complete=false;
  const present=()=>coverAnimationCleanup===cleanup&&rootNow===root&&button.isConnected&&active()&&view==='cover'&&generation===g&&!lifecycle.signal.aborted;
  button.setAttribute('aria-busy','true');button.classList.add('rb-opening');scene.classList.add('rb-opening-scene');scene.dataset.bookOpeningPhase='opening';
  const spreadScale=Math.min(1,available/(bounds.width*2));
  const spreadTransform='translateX('+bounds.width*spreadScale/2+'px) scale('+spreadScale+')';
  const rotation=[{transform:'rotateY(0deg)'},{transform:'rotateY(-28deg)',offset:.24},{transform:'rotateY(-92deg)',offset:.62},{transform:'rotateY(-180deg)'}];
  const opening={duration:2300,easing:'cubic-bezier(.32,.08,.4,1)'};
  try{
   await Promise.all([play(face,rotation,opening),play(leaf,rotation,opening),play(button,[{transform:'none'},{transform:spreadTransform}],opening)]);
   if(!present())return false;
   scene.dataset.bookOpeningPhase='spread';
   await play(button,[{transform:spreadTransform},{transform:spreadTransform}],{duration:600});
   if(!present())return false;
   scene.dataset.bookOpeningPhase='zoom';
   // Centre the blank left-hand page and zoom towards its top writing area;
   // clipping at the scene boundary prevents a transient horizontal scrollbar.
   const zoomScale=Math.max(spreadScale,Math.min(3.4,available/bounds.width));
   const zoomTop=Math.max(0,(zoomScale-1)*bounds.height/2);
   const zoomLeft=bounds.width*zoomScale;
   await play(button,[{transform:spreadTransform},{transform:'translate('+zoomLeft+'px,'+zoomTop+'px) scale('+zoomScale+')'}],{duration:1120,easing:'cubic-bezier(.42,0,.23,1)'});
   complete=present();return complete;
  }finally{if(!complete&&coverAnimationCleanup===cleanup)cleanup();}
 }
 async function openCover(){
  if(openingCover)return;openingCover=true;disclosures.set('navigation',false);
  try{if(loading)await loading;else if(!loaded||initializationFailed)await initialize();if(initializationFailed)return;
   if(!key&&config){if(restartAvailable)return restartUnlinkedDiary();rootNow?.querySelector('[data-book-unlock] input[type=password]')?.focus();return;}
   if(pendingArchive&&!key){rootNow?.querySelector('[data-book-restore-unlock] input[type=password]')?.focus();return;}
   if(!await animateCover())return;
   if(!key&&!config)await setupNoLock();
   if(!key)return;
   if(pendingCopy){view='copy';refresh();return;}
   return await openSelectedDay();
  }finally{finishCoverAnimation();openingCover=false;}
 }
 const inkOptions=()=>Object.fromEntries(inkColours.map((c,i)=>[c,['Ink black','Blue','Burgundy','Forest','Gold','Ivory'][i]]));
 function writingFormat(inside=false){
  const a=inside?' data-book-writing-pref':'';
  return '<div class="rb-pref-grid"><label>Writing style<select name="font"'+a+'>'+selectOptions(fonts,prefs.font)+'</select></label><label>Text size<input type="range" name="size" min="16" max="32" value="'+prefs.size+'"'+a+'></label><label>Line spacing<select name="spacing"'+a+'>'+selectOptions({1.35:'Compact',1.55:'Natural',1.8:'Spacious'},prefs.spacing)+'</select></label><label>Writing colour<select name="ink"'+a+'>'+selectOptions(inkOptions(),prefs.ink)+'</select></label></div>';
 }
 function penFormat(inside=false){
  const a=inside?' data-book-writing-pref':'',ink=inside?' data-book-ink-tool':'',colour=inside?' data-book-ink-colour':'',size=inside?' data-book-ink-size':'';
  return '<div class="rb-ink-tools"><label>Pen<select name="penTool"'+a+ink+'>'+selectOptions(penTools,prefs.penTool)+'</select></label><label>Colour<select name="penInk"'+a+colour+'>'+selectOptions(inkOptions(),prefs.penInk)+'</select></label><label>Width<input type="range" name="penSize" min="1" max="16" value="'+prefs.penSize+'"'+a+size+'></label></div>';
 }
 function updateWritingPreference(el){
  const name=el.name;if(!['font','size','spacing','ink','penTool','penInk','penSize'].includes(name))return;
  const next=diaryPrefs({...prefs,[name]:el.value});if(JSON.stringify(next)===JSON.stringify(prefs))return;
  prefs=next;const sheet=rootNow?.querySelector('.rb-active-page');
  if(sheet){for(const font of Object.keys(fonts))sheet.classList.toggle('font-'+font,font===prefs.font);sheet.style.setProperty('--diary-size',prefs.size+'px');sheet.style.setProperty('--diary-spacing',String(prefs.spacing));sheet.style.setProperty('--diary-ink',page()?.paper==='dark'&&prefs.ink==='#382e2a'?'#f7f0dc':prefs.ink);}
  queuePersonalisation();
 }
 function banner(){return '<header class="rb-book-top"><div><small>RINGBOUND · PERSONAL DIARY</small><h1>'+esc(key?prefs.title:'Personal Diary')+'</h1></div><button type="button" data-book="help" aria-label="Diary help" title="Diary help">ⓘ</button></header>';}
 function render(){
  rememberDisclosures();
  const e=current(),p=page(),entries=key?orderedDiaryEntries(records.values()):[],months=[...new Set(entries.map(x=>x.date.slice(0,7)))];
  const statusLine='<p role="status" data-diary-status class="rb-book-status">'+esc(view==='settings'&&/^Saved (privately|on this device)/.test(message)?'':message)+'</p>';
  if(!loaded&&!loading)void initialize().then(()=>{if(rootNow?.isConnected)refresh();});
  if(view==='cover'||!key){
   const mode=protectionMode(),valid=validProtection(protection,config),needsRecovery=config?.defaultProtection==='none'&&!valid;
   const lockLabel=needsRecovery||mode==='biometric'?'Recovery code':mode==='pin'?'PIN':'Password';
   const controls=!loaded?'<p class="rb-book-status">Opening diary…</p>':!key&&config?
    (restartAvailable?'<div class="rb-book-cover-actions"><button type="button" data-book="restart-unlinked">Start a new diary without a code</button></div><details class="rb-diary-link-options"><summary>Open an existing encrypted diary instead</summary>':'')+'<form method="dialog" data-book-unlock class="rb-lock-panel">'+(needsRecovery?'<h3>Link existing diary once</h3><p>Your browser has found an encrypted diary setup, but does not have its key. If you have written entries on another device, use its recovery code from Diary settings once. No new PIN or password is being set.</p>':(!valid?'<h3>Open your existing diary</h3><p>Enter the credential from your existing encrypted diary. You can remove the extra lock in Diary settings after opening it.</p>':''))+'<label>'+esc(lockLabel)+'<input type="password" name="credential" '+(mode==='pin'?'inputmode="numeric" ':'')+'autocomplete="current-password" data-no-writing-tools></label><label class="rb-book-check"><input name="recovery" type="checkbox" '+((needsRecovery||mode==='biometric')?'checked':'')+'> Use recovery code</label><button type="submit">'+(needsRecovery?'Link this device':'Unlock diary')+'</button><button type="submit" data-book-unlock-settings>Unlock to personalise</button>'+((valid&&mode==='biometric')||deviceUnlock?.vault===config.id?'<button type="button" data-book="device-unlock">Unlock with device</button><button type="button" data-book="device-unlock-settings">Personalise with device</button>':'')+'</form>'+(restartAvailable?'</details>':''):
    '<div class="rb-book-cover-actions">'+(key?'<button data-book="new">New dated entry</button><button data-book="settings">Personalise diary</button><button type="button" data-book="help" aria-label="Diary help" title="Diary help">ⓘ</button>':'<button data-book="settings">Personalise diary</button><label class="rb-file-btn">Restore diary<input type="file" data-book-restore accept=".rbdiary,.json,application/json"></label>')+(key&&protectedDiary()?'<button data-book="lock">Lock</button>':'')+'</div>';
   return '<section class="rb-diary rb-personal-diary rb-closed-diary" data-diary>'+(!message||/^Saved (privately|on this device)/.test(message)?'<p role="status" data-diary-status class="rb-book-status rb-cover-status"></p>':statusLine)+'<div class="rb-book-cover-scene">'+uiCover()+'</div>'+controls+
    (pendingArchive&&!key?'<form method="dialog" data-book-restore-unlock class="rb-lock-panel"><h3>Unlock the backup</h3><label>Passphrase or recovery code<input name="credential" type="password" required data-no-writing-tools></label><label class="rb-book-check"><input type="checkbox" name="recovery" '+(pendingArchive.config?.defaultProtection==='none'&&!pendingArchive.protection?'checked':'')+'> Recovery code</label><button>Restore without replacing existing entries</button><button type="button" data-book="cancel-restore">Back to diary</button></form>':'')+'</section>';
  }
  const nav='<nav class="rb-book-nav rb-book-nav-compact" aria-label="Diary navigation"><button data-book="new">New dated entry</button><details '+disclosure('navigation')+' class="rb-book-menu"><summary>Diary menu</summary><div><button data-book="latest">Latest entry</button><button data-book="timeline">Memories</button>'+'</div></details></nav>';

  let body='';
  if(view==='help'){body='<article class="rb-sheet"><h2>A book of your own</h2><p>Open a page, write, draw or dictate. You can add more pages to an entry, and revisit past dates from the month tabs or Memories.</p><p>New entries and files are encrypted. An extra lock is optional. Keep your recovery code for restoring on a new device. No PIN, password or fingerprint is required unless you turn on extra protection in Diary settings.</p><p>Save a complete encrypted backup to Files or your own cloud. Browser storage can be cleared. Ringbound cannot recover a lost passphrase and recovery code.</p></article>';}
  else if(view==='recovery'){body='<article class="rb-sheet rb-recovery"><h2>Keep your recovery code</h2><p>Optional backup credential. The diary remains usable without any extra lock. Keep this code somewhere safe if you want to recover your encrypted diary on a different device.</p><code>'+esc(recoveryCode)+'</code><button data-book="copy-recovery">Copy recovery code</button><button data-book="recovery-done">Back to diary settings</button></article>';}
  else if(view==='illumination'){body=illuminationForm();}
  else if(view==='settings'){
   body='<article class="rb-sheet rb-diary-personalisation"><h2>Personalise your diary</h2><form data-book-prefs><div class="rb-personalisation-preview"><div class="rb-preview-scene" data-book-cover-preview>'+uiCover(true)+'</div><div><small>YOUR CURRENT COVER</small><h3 data-book-current-cover>'+esc(prefs.useCoverPhoto?'Your own cover photo':diaryCoverById(prefs.cover)?.name||'Diary cover')+'</h3><p>See your changes on the book as you make them.</p><p data-book-preview-status data-state="'+personalisationState+'">'+(personalisationState==='saving'?'Saving changes…':personalisationState==='error'?'Not saved. Tap Retry.':'✓ Changes saved on this device')+'</p></div></div><details '+disclosure('settings-covers',true)+' class="rb-heritage-fieldset rb-custom-section"><summary>Choose a cover <small>5 designs &amp; your own photo</small></summary><p class="rb-cover-save-status" role="status" data-book-cover-status>'+esc(prefs.useCoverPhoto?'Your own photo selected':(diaryCoverById(prefs.cover)?.name||'Diary cover')+' selected')+'</p><div class="rb-cover-grid rb-heritage-grid">'+heritageDiaryCovers.map(coverChoice).join('')+'</div><div class="rb-book-cover-actions"><label class="rb-file-btn">Use my own cover photo<input type="file" data-book-cover-upload accept="image/*"></label>'+(prefs.coverPhoto?'<button type="button" data-book-photo-choice data-book="'+(prefs.useCoverPhoto?'remove-cover':'use-saved-cover')+'">'+(prefs.useCoverPhoto?'Use a designed cover instead':'Use my saved cover photo')+'</button>':'')+'</div><label>Ribbon<select name="ribbon">'+selectOptions(ribbons,prefs.ribbon)+'</select></label></details><details '+disclosure('settings-lettering')+' class="rb-custom-section"><summary>Cover lettering <small>Title, name &amp; engraving</small></summary><div class="rb-pref-grid"><label>Diary title<input name="title" value="'+esc(prefs.title)+'" maxlength="80" data-private-dictation></label><label>Your name or inscription<input name="coverName" value="'+esc(prefs.coverName)+'" maxlength="80" placeholder="Optional" data-private-dictation></label><label>Lettering colour<select name="coverInk">'+selectOptions(coverLetteringColours,prefs.coverInk)+'</select></label><label>Lettering style<select name="coverFont">'+selectOptions(coverLetteringFonts,prefs.coverFont)+'</select></label></div></details><details '+disclosure('settings-writing')+' class="rb-custom-section"><summary>Writing <small>Font, ink &amp; size</small></summary>'+writingFormat()+penFormat()+'<label class="rb-book-check"><input name="prompts" type="checkbox" '+(prefs.prompts?'checked':'')+'> Offer gentle daily prompts</label></details><details '+disclosure('settings-paper')+' class="rb-custom-section"><summary>Paper <small>Colour, texture &amp; guidelines</small></summary><div class="rb-pref-grid"><label>Paper for new pages<select name="paper">'+selectOptions(papers,prefs.paper)+'</select></label><label>Guidelines<select name="rule">'+selectOptions(rules,prefs.rule)+'</select></label></div><p class="rb-cover-caption">Change the paper on an individual page from Diary tools.</p></details><button type="button" class="rb-illumination-open" data-book="illumination">✦ Illumination style</button><div class="rb-writing-sample paper-'+esc(prefs.paper)+' rule-'+esc(prefs.rule)+' font-'+esc(prefs.font)+'" data-book-font-preview style="--diary-size:'+prefs.size+'px;--diary-spacing:'+prefs.spacing+';--diary-ink:'+esc(prefs.paper==='dark'&&prefs.ink==='#382e2a'?'#f7f0dc':prefs.ink)+'">Every page holds a little piece of my story.</div></form><details class="rb-security"><summary>Diary protection · '+esc(protectionModes[protectionMode()])+'</summary><p>Protection is optional on this browser. Entries and files are always encrypted. With no extra lock, anyone who can use this unlocked browser account can open the diary. A numerical PIN is less resistant to offline guessing than a strong password; fingerprint or Face ID requires a compatible browser and device. If it is unavailable, choose a PIN or no additional lock.</p><form data-book-protection method="dialog"><label>Protection<select name="mode">'+selectOptions(protectionModes,protectionMode())+'</select></label><label '+(protectionMode()==='none'?'hidden':'')+'>Current PIN, password or recovery code<input type="password" name="currentCredential" autocomplete="current-password" data-no-writing-tools></label>'+(protectionMode()!=='none'?'<label class="rb-book-check"><input name="useRecovery" type="checkbox"> Use recovery code as current credential</label>':'')+'<div data-book-new-credential '+(['pin','password'].includes(protectionMode())?'':'hidden')+'><label>New PIN or password<input name="newCredential" type="password" autocomplete="new-password" data-no-writing-tools></label><label>Repeat new PIN or password<input name="confirmCredential" type="password" autocomplete="new-password" data-no-writing-tools></label><small>PIN: 6–12 digits. Password: at least 12 characters.</small></div><div data-book-auto-lock '+(protectedDiary()?'':'hidden')+'><label>Auto-lock<select name="lockMinutes">'+selectOptions({1:'1 minute',5:'5 minutes',10:'10 minutes',30:'30 minutes'},prefs.lockMinutes)+'</select></label><label class="rb-book-check"><input name="lockOnLeave" type="checkbox" '+(prefs.lockOnLeave?'checked':'')+'> Lock when closing or leaving the diary</label></div><button type="submit">Save protection</button></form>'+(protectedDiary()?'<button type="button" data-book="lock">Lock diary now</button>':'')+'</details><details><summary>Privacy, backup & recovery</summary>'+(cloudCopyPaused()?'<p data-book-cloud-copy-status class="rb-book-status">Cloud copying is paused because a different encrypted diary exists in your cloud notebook. Your local diary remains available and neither copy will be overwritten.</p>':'')+'<p>Keep the recovery code somewhere safe. New devices need a recovery credential once before they can open this encrypted diary. Changing this browser’s lock does not change other devices or previously exported backups.</p><button data-book="show-recovery">Show recovery code</button><button data-book="backup">Encrypted backup</button><form data-book-range><label>Export from<input type="date" name="from" required></label><label>To<input type="date" name="to" required></label><button>Export encrypted date range</button></form><label class="rb-file-btn">Restore encrypted backup<input type="file" data-book-restore accept=".rbdiary,.json,application/json"></label><button data-book="persist">Request persistent storage</button><p>Apple devices can save the backup to Files/iCloud Drive; automatic iCloud access is not available to this web app.</p></details>'+(conflicts.length?'<details open><summary>Conflicting versions</summary><p>Both encrypted copies were retained.</p>'+conflicts.map((c,i)=>'<button data-book-conflict="'+i+'">Keep recovered copy as a separate entry</button>').join('')+'</details>':'')+'<footer class="rb-personalisation-footer"><p role="status" aria-live="polite" data-book-lettering-status data-state="'+personalisationState+'">'+(personalisationState==='error'?'Not saved. Tap Retry.':personalisationState==='saving'?'Saving changes…':'✓ Changes saved on this device')+'</p><button type="button" data-book="retry-personalisation" '+(personalisationState==='error'?'':'hidden')+'>Retry</button><button type="button" data-book="back-to-diary">‹ Back to diary</button></footer></article>';
  }else if(view==='timeline'||view==='trash'){
   const results=orderedDiaryEntries(records.values(),{search,month,favourites,trash:view==='trash'});const memories=entries.filter(d=>d.date<selectionDate&&d.date.slice(5)===selectionDate.slice(5));
   body='<article class="rb-sheet rb-memory-sheet"><h2>'+(view==='trash'?'Recently removed':'Memories')+'</h2><form data-book-search><label>Search your diary<input name="query" type="search" value="'+esc(search)+'" placeholder="Date or memory" data-private-dictation></label><label>Month<select name="month"><option value="">All months</option>'+months.map(m=>'<option value="'+m+'" '+(m===month?'selected':'')+'>'+monthLabel(m)+'</option>').join('')+'</select></label><button>Find entries</button></form><div class="rb-book-memories">'+results.map(d=>'<article><button data-book-entry="'+esc(d.id)+'"><small>'+esc(dateLabel(d.date))+'</small><strong>'+esc(d.title||'Diary entry')+'</strong><span>'+esc(d.pages[0]?.text?.slice(0,110)||'A memory with photographs or handwriting')+'</span></button>'+(d.deleted?'<button data-book-restore-entry="'+esc(d.id)+'">Restore</button>':'<button type="button" class="rb-memory-print" data-book-print-entry="'+esc(d.id)+'" aria-label="Print or save PDF of '+esc(d.title||'Diary entry')+'" title="Print / Save PDF"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6z"/></svg> Print / Save PDF</button>')+'</article>').join('')+(results.length?'':'<p>No entries here yet.</p>')+'</div>'+(view!=='trash'&&memories.length?'<details><summary>On this day</summary>'+memories.map(d=>'<button data-book-entry="'+d.id+'">'+esc(dateLabel(d.date))+'</button>').join('')+'</details>':'')+'<button data-book="'+(view==='trash'?'timeline':'trash')+'">'+(view==='trash'?'Back to memories':'Recently removed')+'</button></article>';
  }else if(view==='copy'&&pendingCopy){
   const copy=pendingCopy;const same=entries.filter(d=>d.date===copy.date);
   body='<article class="rb-sheet"><h2>Copy notes to your diary</h2><p>'+esc(dateLabel(copy.date))+' · choose the parts to keep. The original daily note will not change.</p><form data-book-copy>'+copy.sections.map((s,i)=>'<label class="rb-copy-section"><input type="checkbox" name="section" value="'+i+'" checked><strong>'+esc(s.label)+'</strong><span>'+esc(s.text)+'</span></label>').join('')+'<label>Save to<select name="target"><option value="new">A new diary entry</option>'+same.map(d=>'<option value="'+d.id+'">Append to '+esc(d.title||'Diary entry')+'</option>').join('')+'</select></label><button>Copy selected sections</button><button type="button" data-book="cancel-copy">Cancel</button></form></article>';
  }else if(view==='write'&&e&&p){
   const idx=entries.findIndex(x=>x.id===e.id);
   const frame=(m)=>'<figure class="rb-diary-photo frame-'+esc(m.frame||'print')+' align-'+esc(m.align||'centre')+' width-'+esc(m.width||'full')+'"><img data-book-media="'+esc(m.id)+'" alt="'+esc(m.caption||'Diary photo')+'" hidden><p data-book-placeholder="'+esc(m.id)+'">Loading your private memory…</p><input aria-label="Photo caption" data-book-caption="'+esc(m.id)+'" value="'+esc(m.caption||'')+'" placeholder="Caption" data-private-dictation></figure>';
   const mediaOptions=p.media.map(m=>'<details class="rb-control-media-item" data-book-media-options-id="'+esc(m.id)+'"><summary>'+esc(m.caption||m.name||'Attachment')+'</summary>'+(m.type.startsWith('image/')?'<div class="rb-pref-grid"><label>Size<select data-book-media-setting="'+esc(m.id)+'" data-property="width">'+selectOptions({small:'Small',medium:'Medium',full:'Full width'},m.width||'full')+'</select></label><label>Position<select data-book-media-setting="'+esc(m.id)+'" data-property="align">'+selectOptions({left:'Left',centre:'Centre',right:'Right'},m.align||'centre')+'</select></label><label>Frame<select data-book-media-setting="'+esc(m.id)+'" data-property="frame">'+selectOptions(mediaNames,m.frame||'print')+'</select></label></div>':'')+'<button type="button" data-book-remove-media="'+esc(m.id)+'">Remove '+(m.type.startsWith('image/')?'photo':'attachment')+'</button></details>').join('');
   const controlIcon=(name)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+({
    undo:'<path d="M8 5 3 10l5 5M3 10h10a6 6 0 0 1 0 12" transform="translate(0 -2)"/>',
    redo:'<path d="m16 5 5 5-5 5m5-5H11a6 6 0 0 0 0 12" transform="translate(0 -2)"/>',
    add:'<path d="M5 3h10l4 4v14H5zM15 3v5h4M12 11v6m-3-3h6"/>',
    remove:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/>',
    paper:'<path d="M5 3h10l4 4v14H5zM15 3v5h4M8 12h8m-8 4h8"/>',
    pen:'<path d="m4 20 4-1 12-12-3-3L5 16zM14 7l3 3M4 20l1-4"/>',
    photo:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 18 6-6 3 3 3-4 5 6"/>',
    illumination:'<path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/>',
    pages:'<rect x="6" y="3" width="13" height="15" rx="1.5"/><path d="M3 6v15h13M9 7h7m-7 4h7"/>',
    more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    prev:'<path d="M15 5 8 12l7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',find:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',latest:'<path d="m4 5 8 7-8 7m12-14 4 7-4 7"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',export:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>'
   }[name]||'')+'</svg>';
   const quickPageControls='<div class="rb-diary-quick-actions" role="group" aria-label="Page and entry controls"><button type="button" data-book="undo" title="Undo last writing or page change" aria-label="Undo">'+controlIcon('undo')+'</button><button type="button" data-book="redo" title="Redo last writing or page change" aria-label="Redo">'+controlIcon('redo')+'</button><button type="button" class="rb-add-page" data-book-page-picker aria-controls="rb-new-page-options" aria-expanded="false" title="Add a blank page after this page" aria-label="Add page">'+controlIcon('add')+'</button><button type="button" class="rb-delete-entry" data-book="remove-entry" title="Delete this diary entry" aria-label="Delete entry">'+controlIcon('remove')+'</button></div><div class="rb-new-page-options" id="rb-new-page-options" hidden><strong>Choose the new page</strong><div class="rb-new-page-format"><label>Paper<select data-book-new-paper>'+selectOptions(papers,p.paper)+'</select></label><label>Guidelines<select data-book-new-rule>'+selectOptions(rules,p.rule)+'</select></label></div><div class="rb-new-page-buttons"><button type="button" data-book="add-page" title="Add a page with this paper and guidelines">Add page</button><button type="button" data-book-page-cancel>Cancel</button></div></div>';
   const moreButton=(action,icon,short,label,disabled=false)=>'<button type="button" data-book="'+action+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" '+(disabled?'disabled':'')+'>'+controlIcon(icon)+'<small aria-hidden="true">'+short+'</small></button>';
   const moreActions='<div class="rb-more-icon-row" role="group" aria-label="Diary navigation and export">'+[
    moreButton('prev','prev','Prev','Previous page or entry',pageIndex===0&&(idx===0||(idx<0&&!entries.some(x=>x.date<=e.date)))),
    moreButton('next','next','Next','Next page or entry',pageIndex===e.pages.length-1&&(idx===entries.length-1||(idx<0&&!entries.some(x=>x.date>e.date)))),
    moreButton('new','add','New','New dated entry — start a separate entry today'),
    moreButton('timeline','find','Find','Find entries'),
    moreButton('latest','latest','Latest','Latest entry'),
    moreButton('calendar','calendar','Day','Calendar day'),
    moreButton('export-entry','export','Export','Export entry')
   ].join('')+'</div><button type="button" class="rb-illumination-open" data-book="illumination">'+controlIcon('illumination')+' Illumination style</button>';
   const tools='<nav class="rb-book-nav-compact rb-writing-nav rb-diary-toolbar" aria-label="Diary controls"><details '+disclosure('navigation')+' class="rb-book-menu rb-writing-menu rb-diary-controlbar"><summary class="rb-control-summary"><span class="rb-control-plus" aria-hidden="true"></span><span class="rb-control-name">Diary controls</span><span class="rb-control-recording" role="status" data-diary-voice-status '+(voice?'data-voice-recording':'hidden')+'>'+(voice?'Voice recording':'')+'</span><span class="rb-control-page" aria-label="Page '+(pageIndex+1)+' of '+e.pages.length+'">Page '+(pageIndex+1)+' / '+e.pages.length+'</span><span class="rb-control-chevron" aria-hidden="true"></span></summary><div class="rb-control-panel rb-writing-controls" data-diary-control-panel>'+quickPageControls+
    '<div class="rb-control-submenus"><details '+disclosure('writing-format')+' class="rb-control-submenu" name="diary-tool-panel"><summary aria-label="Paper &amp; text" title="Paper &amp; text">'+controlIcon('paper')+'<span>Paper</span></summary>'+writingFormat(true)+'<div class="rb-pref-grid"><label>Paper on this page<select data-book-page-format="paper">'+selectOptions(papers,p.paper)+'</select></label><label>Guidelines<select data-book-page-format="rule">'+selectOptions(rules,p.rule)+'</select></label></div></details>'+
    '<details '+disclosure('handwriting')+' class="rb-control-submenu" name="diary-tool-panel"><summary aria-label="Pen &amp; sketch" title="Pen &amp; sketch">'+controlIcon('pen')+'<span>Pen</span></summary>'+penFormat(true)+'<div class="rb-ink-actions"><button data-book="ink-undo">↶ Undo ink</button><button data-book="ink-redo">↷ Redo ink</button><button type="button" data-book-show-ink>Write or draw on the page</button></div></details>'+
    '<details '+disclosure('media')+' class="rb-control-submenu" name="diary-tool-panel"><summary aria-label="Photos &amp; voice" title="Photos &amp; voice">'+controlIcon('photo')+'<span>Media</span></summary><div class="rb-book-media-actions"><label class="rb-file-btn">Attach photo or file<input type="file" data-book-attach multiple></label><label class="rb-file-btn">Camera<input type="file" data-book-attach accept="image/*" capture="environment"></label><button data-book="record-voice">'+(voice?'Stop recording':'Record voice')+'</button><button data-book="backup-media">Back up media</button></div>'+mediaOptions+'</details>'+
    '<details '+disclosure('page-options')+' class="rb-control-submenu" name="diary-tool-panel"><summary aria-label="Pages" title="Pages">'+controlIcon('pages')+'<span>Pages</span></summary><div class="rb-pref-grid"><label>Entry date<input type="date" data-book-date value="'+e.date+'"></label></div><div class="rb-page-actions"><button data-book="duplicate-page">Duplicate this page</button><button data-book="page-up" '+(pageIndex===0?'disabled':'')+'>↑ Move page earlier</button><button data-book="page-down" '+(pageIndex===e.pages.length-1?'disabled':'')+'>↓ Move page later</button><button data-book="remove-page">Delete page</button></div></details>'+
    '<details '+disclosure('diary-navigation')+' class="rb-control-submenu" name="diary-tool-panel"><summary aria-label="More" title="More">'+controlIcon('more')+'<span>More</span></summary>'+moreActions+'</details></div><p class="rb-tool-save-note" role="status" data-book-lettering-status data-state="'+personalisationState+'">'+(personalisationState==='saving'?'Saving changes…':personalisationState==='error'?'Not saved. Tap Retry.':'✓ Changes saved on this device')+'</p><button data-book="retry-personalisation" '+(personalisationState==='error'?'':'hidden')+'>Retry</button></div></details><button type="button" class="rb-illumination-shortcut" data-book="illumination" aria-label="Illumination style" title="Illumination style">'+initialArtwork('royal','A')+'</button></nav>';
   const illumination=effectiveIllumination(prefs,e);
   const emptyEntry=pageIndex===0&&!e.title.trim()&&!e.pages.some(item=>item.text.trim()||item.ink||item.media.length);
   const prompt=emptyEntry&&prefs.prompts?prompts[new Date(e.date+'T12:00:00Z').getUTCDay()]:'';
   const writingControls='<div class="rb-diary-contextual-writing" data-diary-writing-row hidden><button type="button" class="rb-control-target" data-diary-target-label data-diary-hide-writing aria-label="Hide writing controls" title="Hide writing controls">Writing: Entry</button><span class="rb-control-recording" role="status" data-diary-control-status hidden></span><div data-diary-writing-host></div></div>';
   body=tools+writingControls+'<div class="rb-book-shell rb-single-book ribbon-'+esc(prefs.ribbon)+'"><div class="rb-book-spread"><article class="rb-sheet rb-active-page paper-'+esc(p.paper)+' rule-'+esc(p.rule)+' font-'+esc(prefs.font)+illuminationPaper(illumination)+'" style="--diary-size:'+prefs.size+'px;--diary-spacing:'+prefs.spacing+';--diary-ink:'+esc(p.paper==='dark'&&prefs.ink==='#382e2a'?'#f7f0dc':prefs.ink)+illuminationVars(illumination)+'"><div class="rb-page-date"><strong>'+esc(dateLabel(e.date))+'</strong></div>'+'<form data-book-writing><div class="rb-diary-writing-field"><input aria-label="Diary entry title" name="title" value="'+esc(e.title)+'" placeholder="'+(emptyEntry?'Give this memory a title':'')+'" maxlength="160" data-private-dictation data-no-quick-delete></div><div class="rb-diary-writing-field" data-book-writing-surface>'+(illuminatePage(illumination,pageIndex)?'<div class="rb-illuminated-body'+(splitIlluminatedText(p.text).letter?' has-letter':'')+'" data-illuminated-body>':'')+'<textarea aria-label="Diary entry" name="text" data-private-dictation data-no-quick-delete rows="10" placeholder="'+esc(prompt)+'">'+esc(p.text)+'</textarea>'+(illuminatePage(illumination,pageIndex)?illuminatedBodyMarkup(p.text,illumination)+'</div>':'')+
    '<div class="rb-book-ink-panel" '+(!p.ink&&!(disclosures.get('navigation')&&disclosures.get('handwriting'))?'hidden':'')+'><canvas data-book-ink tabindex="0" aria-label="Draw or handwrite with a stylus, touch or mouse"></canvas></div></div></form>'+
    '<section class="rb-book-media">'+p.media.map(m=>m.type.startsWith('image/')?frame(m):'<div class="rb-book-attachment"><button data-book-open-media="'+m.id+'">'+esc(m.type.startsWith('audio/')?'▶ Play '+m.name:m.name)+'</button><span data-book-audio="'+m.id+'"></span><small>'+(m.cloud?'Private Drive copy':'Saved locally')+'</small></div>').join('')+'</section>'+
    '</article></div></div>';

  }else{body='<article class="rb-sheet rb-blank"><img src="./assets/planner-art/diary.webp" alt=""><h2>Your story begins here</h2><p>There are no blank dates to fill. Write whenever you feel like it.</p><button data-book="new">Write your first entry</button></article>';}
  return '<section class="rb-diary rb-personal-diary rb-diary-view-'+view+'" data-diary><div class="rb-diary-top-back"><button type="button" class="notebook-back" data-book="cover">Back to Diary</button>'+(protectedDiary()?'<button type="button" class="rb-top-lock" data-book="lock" aria-label="Lock diary" title="Lock diary">🔒</button>':'')+'</div>'+(['settings','write','illumination'].includes(view)?'':banner()+nav)+statusLine+body+'</section>';
 }
 async function getFile(ref,{downloadCloud=true}={}){
  const g=generation,k=key,cfg=config;let blob=await storage.get('media:'+ref.id);
  if(!blob&&ref.cloud&&downloadCloud&&media?.connected?.()){blob=await media.read(ref.cloud);if(!isCurrent(g))throw Error('Diary locked.');await storage.put('media:'+ref.id,blob);}
  if(!blob)throw Error('This private file is not on this device. Connect the original Drive or restore your encrypted backup.');
  if(!isCurrent(g))throw Error('Diary locked.');return decryptMedia(k,cfg.id,ref.id,blob,ref.type);
 }
 async function attachFile(file,{cover=false,targetId=currentId,targetPage=page()?.id}={}){
  if(!key||!file?.size||file.size>64*1024*1024)throw Error('Choose a file under 64 MB.');
  const g=generation,id=uuid(),target=targetId,pageId=targetPage;
  let source=file;if(/^image\//.test(file.type)&&file.size<=16*1024*1024){try{source=await optimiseImage(file,cover?imageProfiles.cover:imageProfiles.attachment);}catch{/* keep original if compression fails */}}
  if(!isCurrent(g))throw Error('Diary locked.');
  const ref={id,name:String(file.name||'Memory').slice(0,160),type:source.type||'application/octet-stream',size:source.size,caption:'',frame:'print',align:'centre',width:'full',cloud:null};
  const blob=await encryptMedia(key,config.id,id,source);if(!isCurrent(g))throw Error('Diary locked.');await storage.put('media:'+id,blob);if(!isCurrent(g))throw Error('Diary locked.');
  if(cover){prefs.coverPhoto=ref;prefs.useCoverPhoto=true;await queuePersonalisation({immediate:true});}
  else{const e=records.get(target),p=e?.pages.find(x=>x.id===pageId);if(!p)throw Error('Page changed. Your encrypted file remains in local storage.');p.media.push(ref);await updateEntry(e);}
  status('Encrypted attachment saved on this device');if(media?.connected?.()&&blob.size<=16*1024*1024)void uploadRef(ref,target,pageId,cover).catch(()=>{});return ref;
 }
 async function uploadRef(ref,target,pageId,cover=false){
  if(mediaUploads.has(ref.id))return mediaUploads.get(ref.id);
  const g=generation,job=(async()=>{
   const blob=await storage.get('media:'+ref.id);if(!blob||blob.size>16*1024*1024||!media?.connected?.()||!isCurrent(g))return false;
   const encrypted=new File([blob],'ringbound-diary-'+ref.id+'.rbvault',{type:'application/octet-stream'});
   let cloud;try{cloud=await media.store(encrypted);}catch{return false;}if(!cloud||!isCurrent(g))return false;
   if(cover){if(prefs.coverPhoto?.id!==ref.id)return false;prefs.coverPhoto={...prefs.coverPhoto,cloud};await savePrefs();}
   else{const e=records.get(target),p=e?.pages.find(x=>x.id===pageId);if(!p)return false;const file=p.media.find(x=>x.id===ref.id)||((p.ink?.id===ref.id)?p.ink:null);if(!file)return false;file.cloud=cloud;await updateEntry(e);}
   status('Encrypted file copied to your private Drive');return true;
  })();mediaUploads.set(ref.id,job);try{return await job;}finally{mediaUploads.delete(ref.id);}
 }
 async function hydrateCover(root){
  const g=generation,ref=prefs.coverPhoto,img=root.querySelector('[data-book-cover-photo]');
  if(!key||!prefs.useCoverPhoto||!ref||!img)return;
  try{const blob=await getFile(ref);if(isCurrent(g)&&img.isConnected&&prefs.useCoverPhoto&&prefs.coverPhoto?.id===ref.id){const u=URL.createObjectURL(blob);urls.push(u);img.src=u;img.hidden=false;}}catch{}
 }
 async function hydrate(root){
  const g=generation,e=current(),p=page();void hydrateCover(root);
  if(!e||!p||!key)return;
  for(const ref of p.media.filter(m=>m.type.startsWith('image/'))){const img=root.querySelector('[data-book-media="'+ref.id+'"]'),placeholder=root.querySelector('[data-book-placeholder="'+ref.id+'"]');if(!img)continue;
   try{const blob=await getFile(ref);if(!isCurrent(g)||!img.isConnected)return;const u=URL.createObjectURL(blob);urls.push(u);img.src=u;img.hidden=false;if(placeholder)placeholder.hidden=true;}
   catch{if(placeholder?.isConnected){placeholder.textContent='Photo unavailable on this device. Reconnect Drive or choose Diary controls · Photos & voice to relink a copy.';const label=document.createElement('label');label.className='rb-file-btn';label.textContent='Relink photo';const input=document.createElement('input');input.type='file';input.accept='image/*';input.dataset.bookRelink=ref.id;label.append(input);const options=root.querySelector('[data-book-media-options-id="'+ref.id+'"]');if(options)options.append(label);else placeholder.after(label);}}
  }
 }
 async function savePageInk(e,p,strokes){
  const g=generation;await flush();if(!isCurrent(g))return;
  const prior=records.get(e.id)?.pages.find(x=>x.id===p.id);if(!prior)return;
  const id=prior.ink?.id||uuid(),blob=await encryptMedia(key,config.id,id,new Blob([JSON.stringify(strokes)],{type:'application/json'}));
  if(!isCurrent(g))return;await storage.put('media:'+id,blob);
  const currentEntry=records.get(e.id),currentPage=currentEntry?.pages.find(x=>x.id===p.id);if(!currentPage||!isCurrent(g))return;
  currentPage.ink={id,type:'application/json',name:'Handwriting and sketches',size:blob.size,cloud:null};
  // A simultaneous typed/dictated input may have staged a copy of the page
  // while media encryption was running. Retain its ink reference as well.
  const staged=pendingWrite?.id===e.id&&pendingWrite.pages.find(x=>x.id===p.id);if(staged)staged.ink=clone(currentPage.ink);
  await updateEntry(currentEntry);
 }
 function dismissInspiration(root){for(const field of root.querySelectorAll('[data-book-writing] [placeholder]'))field.removeAttribute('placeholder');}
 function bindInk(root,signal){
  const canvas=root.querySelector('[data-book-ink]'),e=current(),p=page();if(!canvas||!e||!p)return;
  const g=generation,ctx=canvas.getContext('2d');if(!ctx)return;
  let strokes=[],undone=[],activeStroke=null,pointer=null,frame=0,drawn=false,saveSequence=Promise.resolve(),loadedInk=!p.ink;
  const draw=()=>{frame=0;const box=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);if(!box.width||!box.height)return;
   const w=Math.round(box.width*dpr),h=Math.round(box.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,box.width,box.height);
   for(const s of strokes)drawInkStroke(ctx,s,box.width,box.height);if(activeStroke)drawInkStroke(ctx,activeStroke,box.width,box.height);};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw);};
  const persist=()=>{const snapshot=clone(strokes);saveSequence=saveSequence.then(()=>savePageInk(e,p,snapshot)).catch(()=>status('Handwriting could not be saved. Keep this page open.'));return saveSequence;};
  inkFlush=()=>{if(activeStroke){strokes.push(activeStroke);activeStroke=null;pointer=null;void persist();}return saveSequence;};
  if(p.ink)void getFile(p.ink).then(async blob=>{const parsed=JSON.parse(await blob.text());if(isCurrent(g)&&canvas.isConnected&&!drawn&&Array.isArray(parsed)){strokes=parsed;loadedInk=true;schedule();}}).catch(()=>{status('Handwriting is not available on this device yet. Connect your Drive or restore a backup.');});
  const observer=new ResizeObserver(schedule);observer.observe(canvas);signal.addEventListener('abort',()=>{observer.disconnect();if(frame)cancelAnimationFrame(frame);},{once:true});
  canvas.addEventListener('pointerdown',ev=>{
   if(!loadedInk||pointer!==null||ev.pointerType==='mouse'&&ev.button!==0||!isCurrent(g))return;
   ev.preventDefault();drawn=true;pointer=ev.pointerId;canvas.setPointerCapture?.(pointer);
   const point=eventToInkPoint(ev,canvas.getBoundingClientRect());if(!point){pointer=null;return;}
   const selected=root.querySelector('[data-book-ink-tool]').value,tool=ev.button===5||ev.buttons===32?'eraser':selected;
   if(tool!=='eraser')dismissInspiration(root);
   activeStroke={tool,color:root.querySelector('[data-book-ink-colour]').value,size:Number(root.querySelector('[data-book-ink-size]').value),points:[point]};schedule();
  },{signal});
  canvas.addEventListener('pointermove',ev=>{if(ev.pointerId!==pointer||!activeStroke)return;ev.preventDefault();const rect=canvas.getBoundingClientRect();for(const x of ev.getCoalescedEvents?.()||[ev]){const point=eventToInkPoint(x,rect);if(point)appendDistinctPoint(activeStroke.points,point,rect.width,rect.height);}schedule();},{signal});
  const finish=ev=>{if(ev.pointerId!==pointer||!activeStroke)return;strokes.push(activeStroke);activeStroke=null;pointer=null;undone=[];schedule();void persist();};
  canvas.addEventListener('pointerup',finish,{signal});canvas.addEventListener('pointercancel',finish,{signal});
  const undoInk=()=>{if(strokes.length){undone.push(strokes.pop());schedule();void persist();}else status('Nothing to undo in your handwriting.');};
  const redoInk=()=>{if(undone.length){strokes.push(undone.pop());schedule();void persist();}else status('Nothing to redo in your handwriting.');};
  root.querySelector('[data-book="ink-undo"]')?.addEventListener('click',ev=>{ev.stopPropagation();undoInk();},{signal});
  root.querySelector('[data-book="ink-redo"]')?.addEventListener('click',ev=>{ev.stopPropagation();redoInk();},{signal});
  for(const [name,apply] of [['undo',undoInk],['redo',redoInk]])root.querySelector('[data-book="'+name+'"]')?.addEventListener('click',ev=>{if(canvas.closest('[data-book-writing-surface]')?.classList.contains('rb-pen-active')){ev.stopPropagation();apply();}},{signal});
  schedule();
 }
 async function duplicatePage(){
  const e=current(),p=page();if(!e||!p)return;await inkFlush?.();const copy={...clone(p),id:uuid()};
  if(p.ink){const plain=await getFile(p.ink),id=uuid(),blob=await encryptMedia(key,config.id,id,plain);await storage.put('media:'+id,blob);copy.ink={...p.ink,id,cloud:null};}
  const next=clone(e);next.pages.splice(pageIndex+1,0,copy);await updateEntry(next,{undoable:true});pageIndex++;refresh();
 }
 async function backupArchive({only=null,range=null}={}){
  await inkFlush?.();await flush();const ids=only?[only,'preferences']:range?[...records.values()].filter(e=>e.date>=range.from&&e.date<=range.to).map(e=>e.id).concat('preferences'):[...envelopes.keys()],mediaRefs=new Map();
  for(const id of ids){const d=records.get(id);for(const p of d?.pages||[])for(const ref of [...p.media,...(p.ink?[p.ink]:[])])mediaRefs.set(ref.id,ref);}
  if(prefs.coverPhoto)mediaRefs.set(prefs.coverPhoto.id,prefs.coverPhoto);
  const files={},missing=[];
  for(const [id,ref] of mediaRefs){let blob=await storage.get('media:'+id);if(!blob&&ref.cloud&&media?.connected?.())try{await getFile(ref);blob=await storage.get('media:'+id);}catch{}if(!blob){missing.push(id);continue;}files[id]=b64(await blob.arrayBuffer());}
  const archive={format:'ringbound-diary-encrypted',version:1,config,...(validProtection(protection,config)&&protection.mode==='password'?{protection}:{}),records:ids.map(id=>envelopes.get(id)).filter(Boolean),media:files,missing};
  if(missing.length&&!confirm('Some media are unavailable on this device. Export the encrypted entries and available files anyway?'))return;
  download(new Blob([JSON.stringify(archive)],{type:'application/json'}),(only?'Ringbound-entry':'Ringbound-diary')+'-'+diaryToday()+'.rbdiary');status(missing.length?'Encrypted backup created; '+missing.length+' files unavailable.':'Encrypted backup created with available attachments.');
 }
 async function restoreArchive(archive,k,raw=null,credential=''){
  if(!archive||archive.format!=='ringbound-diary-encrypted'||archive.version!==1||!validVault(archive.config)||!Array.isArray(archive.records)||archive.records.length>5000)throw Error('Not a supported encrypted diary backup.');
  if(config&&config.id!==archive.config.id)throw Error('This backup belongs to a different diary. Existing data was not changed.');
  const decoded=[];
  for(const record of archive.records){if(!validId(record.id))throw Error('Backup contains an invalid entry');const value=await decryptRecord(k,archive.config.id,record.id,record);decoded.push([record,value]);}
  const refs=new Map();
  for(const [record,value] of decoded){
   if(record.id==='preferences'){if(value.coverPhoto)refs.set(value.coverPhoto.id,value.coverPhoto);continue;}
   const e=normalizeDiaryEntry(value,diaryPrefs());for(const p of e.pages)for(const ref of [...p.media,...(p.ink?[p.ink]:[])])refs.set(ref.id,ref);
  }
  const files=new Map(),relinked=new Map();
  for(const [id,encoded] of Object.entries(archive.media||{})){
   if(!validId(id)||!refs.has(id)||typeof encoded!=='string'||encoded.length>90*1024*1024)throw Error('Backup contains invalid media');
   const encrypted=new Blob([unb64(encoded)],{type:'application/octet-stream'}),plain=await decryptMedia(k,archive.config.id,id,encrypted,refs.get(id).type);
   const old=await storage.get('media:'+id);if(old){const a=await old.arrayBuffer(),b=await encrypted.arrayBuffer();const same=a.byteLength===b.byteLength&&(()=>{const aa=new Uint8Array(a),bb=new Uint8Array(b);return aa.every((n,i)=>n===bb[i]);})();if(!same){const newId=uuid();files.set(newId,await encryptMedia(k,archive.config.id,newId,plain));relinked.set(id,newId);}}
   else files.set(id,encrypted);
  }
  // All data authenticated before any write. Existing record IDs are never
  // overwritten; divergent versions become new entries.
  if(!config){const values={'config':archive.config};if(raw){values['local-protection']=await makeProtection(archive.config,raw,'none');if(credential)values['local-recovery']=await sealLocalRecovery(k,archive.config,credential);}await storage.putMany(values);config=archive.config;protection=values['local-protection']||null;loaded=true;await activate(k);}
  for(const [id,blob] of files)await storage.put('media:'+id,blob);
  let restored=0;
  for(const [record,value] of decoded){
   if(record.id==='preferences'){if(!envelopes.has('preferences')){prefs=diaryPrefs(value);if(prefs.coverPhoto&&relinked.has(prefs.coverPhoto.id))prefs.coverPhoto={...prefs.coverPhoto,id:relinked.get(prefs.coverPhoto.id),cloud:null};await savePrefs();}continue;}
   if(envelopes.get(record.id)?.revision===record.revision||[...records.values()].some(x=>x.restoredFrom?.id===record.id&&x.restoredFrom?.revision===record.revision))continue;
   const e=normalizeDiaryEntry(value,prefs);for(const p of e.pages){for(const ref of [...p.media,...(p.ink?[p.ink]:[])])if(relinked.has(ref.id)){ref.id=relinked.get(ref.id);ref.cloud=null;}}
   if(records.has(e.id)){e.id=uuid();e.title=(e.title||'Diary entry')+' · recovered copy';}e.restoredFrom={id:record.id,revision:record.revision};
   await updateEntry(e);restored++;
  }
  status(restored+' entries restored without removing anything.');pendingArchive=null;view='timeline';refresh();
 }
 async function printEntry(e=current()){
  const g=generation;if(!key||!e||e.deleted)return;await inkFlush?.();await flush();
  if(!isCurrent(g))return;
  if(!confirm('Print or save an unencrypted PDF? Anyone with the PDF can read it.'))return;
  const sheet=document.createElement('div');sheet.className='rb-diary-print font-'+prefs.font;sheet.style.setProperty('--diary-size',prefs.size+'px');sheet.style.setProperty('--diary-spacing',prefs.spacing);sheet.style.setProperty('--diary-ink',prefs.ink);sheet.setAttribute('aria-hidden','true');
  const printUrls=[];
  for(const p of e.pages){const article=document.createElement('article');article.className='paper-'+p.paper+' rule-'+p.rule;
   const h=document.createElement('h2');h.textContent=e.title||'Diary entry';const date=document.createElement('p');date.textContent=dateLabel(e.date);const text=document.createElement('p');text.className='rb-print-text';const setting=effectiveIllumination(prefs,e);if(illuminatePage(setting,e.pages.indexOf(p)))text.innerHTML=illuminatedBody(p.text,setting);else text.textContent=p.text;article.append(h,date,text);
   for(const m of p.media.filter(x=>x.type.startsWith('image/')))try{const blob=await getFile(m);const img=document.createElement('img'),u=URL.createObjectURL(blob);printUrls.push(u);img.src=u;article.append(img);if(m.caption){const cap=document.createElement('p');cap.textContent=m.caption;article.append(cap);}await img.decode().catch(()=>{});}catch{const miss=document.createElement('p');miss.textContent='Photo unavailable on this device';article.append(miss);}
   if(p.ink)try{const blob=await getFile(p.ink),strokes=JSON.parse(await blob.text()),c=document.createElement('canvas');c.width=800;c.height=250;for(const s of strokes)drawInkStroke(c.getContext('2d'),s,c.width,c.height);article.append(c);}catch{}
   sheet.append(article);
  }
  if(!isCurrent(g)){for(const u of printUrls)URL.revokeObjectURL(u);return;}
  document.body.append(sheet);const cleanup=()=>{sheet.remove();for(const u of printUrls)URL.revokeObjectURL(u);};window.addEventListener('afterprint',cleanup,{once:true});setTimeout(cleanup,120000);window.print();
 }
 async function stopVoice(){if(!voice)return;const v=voice;try{if(v.recorder.state!=='inactive')v.recorder.stop();}catch{v.stream.getTracks().forEach(t=>t.stop());}await v.done; }
 function finishWritingEdit(){
  if(!editBaseline)return;const e=current();if(e?.id===editBaseline.id&&JSON.stringify(e)!==JSON.stringify(editBaseline)){const history=undo.get(e.id)||[];history.push(editBaseline);undo.set(e.id,history.slice(-30));redo.delete(e.id);}editBaseline=null;
 }
 function illuminationPreview(){
  const v=illuminationInherit?normalizeIllumination(prefs.illumination):illuminationDraft;
  const sample={title:'A moment to remember',pages:[{text:'Today the sunlight fell across the kitchen table. I paused to enjoy a quiet cup of tea and the beautiful ordinariness of the morning.'}]};
  return '<div class="rb-illumination-preview'+illuminationPaper(v)+' paper-'+esc(page()?.paper||prefs.paper)+'" style="'+illuminationVars(v).slice(1)+'"><div class="rb-illumination-preview-heading"><small>Sample diary page</small></div><h3>A moment to remember</h3><p class="rb-illumination-preview-body">'+illuminatedBody(sample.pages[0].text,v)+'</p></div>';
 }
 function illuminationForm(){
  const currentEntry=current(),v=illuminationInherit?normalizeIllumination(prefs.illumination):illuminationDraft;
  const choices=Object.fromEntries(Object.entries(illuminationStyles).map(([id,s])=>[id,s.name]));
  return '<article class="rb-sheet rb-illumination-settings"><h2>Illumination style</h2><p>Give your diary a little of the art of historic manuscripts. The illuminated opening letter flows into the first paragraph. Tap the writing to edit normally; the artwork returns when you leave the field. Your original text and paper choices stay intact.</p><form data-book-illumination><label>Apply to<select name="scope">'+selectOptions(currentEntry?{diary:'Entire diary',entry:'This entry only'}:{diary:'Entire diary'},illuminationScope)+'</select></label>'+(illuminationScope==='entry'?'<label class="rb-book-check"><input name="inherit" type="checkbox" '+(illuminationInherit?'checked':'')+'> Use the diary-wide style</label>':'')+'<fieldset '+(illuminationInherit?'disabled':'')+'><legend>Choose a style</legend><label>Artwork<select name="style">'+selectOptions(choices,v.style)+'</select></label><p data-illumination-description>'+esc(illuminationStyles[v.style].description)+'</p><label>Decorative paper<select name="paper">'+selectOptions({none:'Keep original paper',...Object.fromEntries(Object.entries(illuminationStyles).filter(([id])=>id!=='off').map(([id,s])=>[id,s.name]))},v.paper)+'</select></label><label>Show the illuminated initial<select name="frequency">'+selectOptions({entry:'First page of each entry',page:'Every written page'},v.frequency)+'</select></label><small>Ringbound uses one entry across one or more pages. Choose whether to decorate its opening page or each written page. Off removes the initial but keeps your chosen decorative paper.</small></fieldset><div data-illumination-preview>'+illuminationPreview()+'</div><div class="rb-illumination-actions"><button type="submit">Apply style</button><button type="button" data-book="cancel-illumination">Cancel</button></div></form></article>';
 }
 function resetIlluminationDraft(scope){
  illuminationScope=scope==='entry'&&current()?'entry':'diary';
  illuminationInherit=illuminationScope==='entry'&&!current()?.illumination;
  illuminationDraft=illuminationScope==='entry'?effectiveIllumination(prefs,current()):normalizeIllumination(prefs.illumination);
 }
 function updateIlluminationPreview(form,field){
  if(field.name==='scope'){resetIlluminationDraft(field.value);refresh();return;}
  if(field.name==='inherit'){illuminationInherit=field.checked;refresh();return;}
  if(field.name==='style'&&field.value!=='off'){
   // Pair a newly chosen style with a coordinated paper; user may still keep the original paper.
   form.elements.paper.value=field.value;
  }
  illuminationDraft=normalizeIllumination({style:form.elements.style.value,paper:form.elements.paper.value,frequency:form.elements.frequency.value});
  form.querySelector('[data-illumination-description]').textContent=illuminationStyles[illuminationDraft.style].description;
  form.querySelector('[data-illumination-preview]').innerHTML=illuminationPreview();
 }
 function refreshIlluminatedLetter(root){
  const body=root.querySelector('[data-illuminated-body]'),reading=body?.querySelector('[data-illuminated-reading]');if(!reading)return;
  const setting=effectiveIllumination(prefs,current()),text=page()?.text||'',active=!!splitIlluminatedText(text).letter;
  reading.hidden=!active;body.classList.toggle('has-letter',active);
  reading.innerHTML=active?illuminatedBody(text,setting):'';
 }
 async function action(name){
  setTimer();finishWritingEdit();const menu=rootNow?.querySelector('.rb-book-menu');if(menu&&!['record-voice','backup-media','retry-personalisation','undo','redo','add-page','duplicate-page','page-up','page-down','remove-page','remove-entry','save'].includes(name))menu.open=false;
  // Navigation or a page mutation ends the prior writing session, never the
  // native disclosure toggle itself. Keep visible transcribed words.
  if(view==='write')dictationDismiss();
  if(voice&&name!=='record-voice')await stopVoice();if(name!=='lock'){await inkFlush?.();await flush();}
  const e=current(),p=page();
  switch(name){
   case 'open':return openCover();
   case 'restart-unlinked':return restartUnlinkedDiary();
   case 'cover':if(protectedDiary()&&prefs.lockOnLeave)return lock();view='cover';break;
   case 'help':if(!key){status('Use a passphrase or recovery code to open the private diary. Your diary is encrypted.');return;}view='help';break;
   case 'new':return create(diaryToday());
   case 'latest':{const latest=orderedDiaryEntries(records.values()).at(-1);if(latest)return goEntry(latest.id);return create(diaryToday());}
   case 'bookmark':if(prefs.lastId&&records.has(prefs.lastId))return goEntry(prefs.lastId,Math.max(0,records.get(prefs.lastId).pages.findIndex(x=>x.id===prefs.lastPage)));break;
   case 'settings':settingsReturn=view==='cover'||!current()?'cover':'write';if(!key&&!config)await setupNoLock();if(!key)return;view='settings';break;
   case 'back-to-diary':if(protectedDiary()&&prefs.lockOnLeave)return lock();view='cover';break;
   case 'illumination':if(key){illuminationReturn=view==='settings'?'settings':'write';resetIlluminationDraft('diary');view='illumination';}break;
   case 'cancel-illumination':view=illuminationReturn;break;
   case 'retry-personalisation':return saveLettering();
   case 'device-unlock':case 'device-unlock-settings':{if(validProtection(protection,config)&&protection.mode==='biometric')await activate(await openProtection(config,protection),config,name==='device-unlock-settings'?'cover':'day');else{if(!config||!deviceUnlock)throw Error('Use your recovery code.');await activate(await unlockWithDevice(config,deviceUnlock),config,name==='device-unlock-settings'?'cover':'day');}if(name==='device-unlock-settings'&&key){settingsReturn='cover';view='settings';refresh();}return;}
   case 'forget-device':await storage.put('device-unlock',null);deviceUnlock=null;status('Device unlock disabled. Your encrypted entries and passphrase are unchanged.');break;
   case 'timeline':view='timeline';search='';month='';favourites=false;break;
   case 'trash':view='trash';search='';month='';favourites=false;break;
   case 'lock':return lock();
   case 'show-recovery':{const sealed=await storage.get('local-recovery');if(!sealed){status('Use the recovery code you saved when creating this diary.');return;}recoveryCode=await revealLocalRecovery(key,config,sealed);view='recovery';break;}
    case 'copy-recovery':await navigator.clipboard.writeText(recoveryCode);status('Recovery code copied. Store it safely.');return;
   case 'recovery-done':recoveryCode='';prefs.intro=false;await savePrefs();view=pendingCopy?'copy':'settings';break;
   case 'cancel-restore':pendingArchive=null;view='cover';break;
   case 'cancel-copy':pendingCopy=null;view=e?'write':'cover';break;
   case 'prev':return turn(-1);
   case 'next':return turn(1);
   case 'calendar':if(e){openCalendar(e.date);return;}break;
   case 'add-page':if(e&&p){const paper=rootNow?.querySelector('[data-book-new-paper]')?.value,rule=rootNow?.querySelector('[data-book-new-rule]')?.value;const next=clone(e);next.pages.splice(pageIndex+1,0,newDiaryPage({...prefs,paper:Object.hasOwn(papers,paper)?paper:p.paper,rule:Object.hasOwn(rules,rule)?rule:p.rule}));await updateEntry(next,{undoable:true});pageIndex++;}break;
   case 'duplicate-page':return duplicatePage();
   case 'page-up':case 'page-down':if(e){const to=pageIndex+(name==='page-up'?-1:1);if(to<0||to>=e.pages.length)return;const next=clone(e);[next.pages[pageIndex],next.pages[to]]=[next.pages[to],next.pages[pageIndex]];await updateEntry(next,{undoable:true});pageIndex=to;}break;
   case 'remove-page':if(e){if(!confirm('Are you sure you want to delete this page? You can use Undo to restore it.'))return;const next=clone(e);next.pages.splice(pageIndex,1);if(!next.pages.length)next.pages.push(newDiaryPage(prefs));await updateEntry(next,{undoable:true});pageIndex=Math.min(pageIndex,next.pages.length-1);}break;
   case 'remove-entry':if(e){if(!confirm('Are you sure you want to delete this entry? All of its pages will move to Recently removed, where you can restore them.'))return;await updateEntry({...e,deleted:true},{undoable:true});currentId='';view='timeline';}break;
   case 'undo':case 'redo':if(e){const from=name==='undo'?undo:redo,to=name==='undo'?redo:undo,stack=from.get(e.id)||[],prior=stack.pop();if(!prior){status('Nothing to '+name+'.');return;}from.set(e.id,stack);const back=to.get(e.id)||[];back.push(clone(e));to.set(e.id,back);await updateEntry(prior);pageIndex=Math.min(pageIndex,prior.pages.length-1);}break;
   case 'save':await flush();return;
   case 'backup':return backupArchive();
   case 'export-entry':if(e)return backupArchive({only:e.id});break;
   case 'print':return printEntry();
   case 'persist':status(await storage.requestPersistence()?'Persistent storage requested successfully.':'This browser did not grant persistent storage. Keep encrypted backups.');return;
   case 'remove-cover':return saveCoverChoice(rootNow?.querySelector('[data-book-prefs]'),prefs.cover);
   case 'use-saved-cover':if(prefs.coverPhoto)return saveCoverChoice(rootNow?.querySelector('[data-book-prefs]'),'photo');break;
   case 'backup-media':if(!media?.connected?.()){status('Connect your own Google Drive first. Your encrypted originals remain local.');return;}if(e&&p){let count=0;for(const ref of [...p.media,...(p.ink?[p.ink]:[])])if(!ref.cloud&&await uploadRef(ref,e.id,p.id))count++;status(count+' encrypted files copied to Drive. Files larger than 16 MB stay local; export a backup.');return;}break;
   case 'record-voice':{
    if(voice){voice.recorder.stop();return;}if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){status('Voice recordings are not supported by this browser.');return;}
    const g=generation,stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!isCurrent(g)){stream.getTracks().forEach(t=>t.stop());return;}
    const recorder=new MediaRecorder(stream),chunks=[],targetId=currentId,targetPage=page()?.id;let done;const completion=new Promise(resolve=>done=resolve);voice={recorder,stream,done:completion};recorder.ondataavailable=x=>{if(x.data.size)chunks.push(x.data);};recorder.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());voice=null;try{if(!isCurrent(g))return;await attachFile(new File(chunks,'Voice memory.'+(recorder.mimeType.includes('mp4')?'m4a':'webm'),{type:recorder.mimeType||'audio/webm'}),{targetId,targetPage});refresh();}catch(err){status(err.message);}finally{done();}};recorder.onerror=()=>{stream.getTracks().forEach(t=>t.stop());voice=null;status('Voice recording could not finish. Your diary writing was kept.');done();};recorder.start();rootNow?.querySelector('[data-book="record-voice"]')?.replaceChildren(document.createTextNode('Stop recording'));status('Recording a voice memory. Tap Stop recording to save privately.');return;
   }
  }
  refresh();
 }
 function bind(root){
  if(rootNow!==root||!root?.querySelector('.rb-book-cover.rb-opening'))finishCoverAnimation();
  rootNow=root;if(!root)return;binding?.abort();binding=new AbortController();const signal=binding.signal;
  cleanupUrls();void hydrate(root);bindInk(root,signal);
  const writing=root.querySelector('[data-book-writing] textarea');const sizeWriting=()=>{if(!writing?.isConnected)return;writing.style.height='auto';writing.style.height=Math.max(writing.scrollHeight,parseFloat(getComputedStyle(writing).minHeight)||0)+'px';};if(writing){sizeWriting();writing.addEventListener('input',sizeWriting,{signal});writing.addEventListener('focus',sizeWriting,{signal});window.addEventListener('resize',sizeWriting,{signal});document.fonts?.ready.then(sizeWriting);}
  // Native details toggle notifications are deferred. Close the preceding
  // settings section at the next click, before the new summary opens, so an
  // older notification cannot close the newly selected section.
  root.addEventListener('click',ev=>{
   const summary=ev.target.closest?.('summary'),d=summary?.parentElement;
   if(!d?.matches('details[data-book-disclosure].rb-custom-section')||d.open)return;
   for(const other of root.querySelectorAll('.rb-custom-section[open]'))if(other!==d){other.open=false;disclosures.set(other.dataset.bookDisclosure,false);}
  },{signal,capture:true});
  root.addEventListener('toggle',ev=>{const d=ev.target;if(!d.matches?.('details[data-book-disclosure]'))return;disclosures.set(d.dataset.bookDisclosure,d.open);if(d.dataset.bookDisclosure==='handwriting'){const panel=root.querySelector('.rb-book-ink-panel');if(panel)panel.hidden=!d.open&&!page()?.ink&&!panel.closest('[data-book-writing-surface]')?.classList.contains('rb-pen-active');}if(d.open&&(d.classList.contains('rb-custom-section')||d.classList.contains('rb-control-submenu'))){if(d.classList.contains('rb-control-submenu'))togglePagePicker(false);const group=d.classList.contains('rb-control-submenu')?'.rb-control-submenu[open]':'.rb-custom-section[open]';for(const other of root.querySelectorAll(group))if(other!==d){other.open=false;disclosures.set(other.dataset.bookDisclosure,false);}}},{signal,capture:true});
  root.addEventListener('pointerdown',()=>setTimer(),{signal});root.addEventListener('keydown',()=>setTimer(),{signal});
  root.addEventListener('focusin',ev=>{if(ev.target.matches('[data-book-writing] [name=title],[data-book-writing] [name=text]')&&current()&&!editBaseline)editBaseline=clone(current());},{signal});
  root.addEventListener('focusout',ev=>{if(ev.target.matches('[data-book-writing] [name=title],[data-book-writing] [name=text]'))finishWritingEdit();},{signal});
  const picker=root.querySelector('[data-book-page-picker]'),pageOptions=root.querySelector('.rb-new-page-options');
  function togglePagePicker(open){if(!picker||!pageOptions)return;if(open)for(const group of root.querySelectorAll('.rb-control-submenu[open]'))group.open=false;pageOptions.hidden=!open;picker.setAttribute('aria-expanded',String(open));}
  picker?.addEventListener('click',()=>togglePagePicker(pageOptions.hidden),{signal});
  root.querySelector('[data-book-page-cancel]')?.addEventListener('click',()=>{togglePagePicker(false);picker?.focus();},{signal});
  pageOptions?.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();togglePagePicker(false);picker?.focus();}},{signal});
  root.addEventListener('ringbound:diary-writing-mode',ev=>{
   const surface=root.querySelector('[data-book-writing-surface]'),panel=surface?.querySelector('.rb-book-ink-panel');if(!surface||!panel)return;
   const useInk=ev.detail.mode==='pencil'&&ev.detail.field===surface.querySelector('textarea');
   surface.classList.toggle('rb-pen-active',useInk);
   if(useInk){panel.hidden=false;ev.detail.field.blur();panel.querySelector('canvas')?.focus({preventScroll:true});}
   else if(!page()?.ink&&!disclosures.get('handwriting')){void Promise.resolve(inkFlush?.()).then(()=>{if(panel.isConnected&&!surface.classList.contains('rb-pen-active')&&!page()?.ink)panel.hidden=true;});}
  },{signal});
  root.addEventListener('input',ev=>{
   if(ev.target.closest('[data-book-prefs]')){if(ev.target.matches('[name=title],[name=coverName],[name=coverInk],[name=coverFont],[name=paper],[name=rule],[name=ribbon],[name=font],[name=size],[name=spacing],[name=ink],[name=penTool],[name=penInk],[name=penSize],[name=prompts]'))updateLettering(ev.target.closest('form'));return;}
   if(ev.target.matches('[data-book-writing-pref]')){updateWritingPreference(ev.target);return;}
   const e=current();if(!key||!e)return;setTimer();
   if(ev.target.matches('[data-book-writing] [name=title]')){if(!editBaseline)editBaseline=clone(e);e.title=ev.target.value;if(ev.target.value.trim())dismissInspiration(root);enqueueWrite();}
   else if(ev.target.matches('[data-book-writing] [name=text]')){if(!editBaseline)editBaseline=clone(e);page().text=ev.target.value;if(ev.target.value.trim())dismissInspiration(root);refreshIlluminatedLetter(root);enqueueWrite();}
   else if(ev.target.matches('[data-book-caption]')){const ref=page().media.find(x=>x.id===ev.target.dataset.bookCaption);if(ref){ref.caption=ev.target.value;enqueueWrite();}}
  },{signal});
  root.addEventListener('submit',async ev=>{
   const form=ev.target;if(!form.matches('[data-book-protection],[data-book-unlock],[data-book-writing],[data-book-extras],[data-book-prefs],[data-book-search],[data-book-copy],[data-book-restore-unlock],[data-book-range],[data-book-device-enrol],[data-book-illumination]'))return;ev.preventDefault();ev.stopPropagation();const button=ev.submitter||form.querySelector('[type=submit],button:not([type])');if(button)button.disabled=true;
   try{const f=new FormData(form);
    if(form.matches('[data-book-illumination]')){
     const g=generation,entryId=current()?.id,target=illuminationScope,inherit=illuminationInherit,draft=normalizeIllumination(illuminationDraft),returnView=illuminationReturn;
     await flush();if(!isCurrent(g)||view!=='illumination'||!form.isConnected||current()?.id!==entryId)throw Error('Diary changed. Reopen Illumination style.');
     if(target==='entry'){
      const previous=clone(current()),next=clone(previous);next.illumination=inherit?null:draft;
      try{await updateEntry(next,{undoable:true});}catch(err){if(isCurrent(g))records.set(previous.id,previous);throw err;}
     }else{
      const previous=prefs;prefs=diaryPrefs({...prefs,illumination:draft});try{await savePrefs();}catch(err){if(isCurrent(g))prefs=previous;throw err;}
     }
     if(isCurrent(g)&&view==='illumination'&&current()?.id===entryId){view=returnView;refresh();}
    }
    else if(form.matches('[data-book-protection]'))await changeProtection(f);
    else if(form.matches('[data-book-unlock]')){const personalise=ev.submitter?.hasAttribute('data-book-unlock-settings');await unlock(String(f.get('credential')),!!f.get('recovery'));if(personalise&&key){settingsReturn='cover';view='settings';refresh();}}
    else if(form.matches('[data-book-restore-unlock]')){if(!pendingArchive)throw Error('Choose the backup first.');const a=pendingArchive,credential=String(f.get('credential')),recovery=!!f.get('recovery');const raw=!recovery&&validProtection(a.protection,a.config)&&a.protection.mode==='password'?await openProtectionMaterial(a.config,a.protection,credential):await unlockVaultMaterial(a.config,credential,{recovery});try{await restoreArchive(a,await importDiaryMaterial(raw),raw,recovery?credential.trim():'');}finally{raw.fill(0);}}
    else if(form.matches('[data-book-device-enrol]')){const g=generation;deviceUnlock=await registerDeviceUnlock(config,String(f.get('pass')));if(!isCurrent(g))throw Error('Diary locked.');await storage.put('device-unlock',deviceUnlock);status('Device unlock enabled on this browser. Keep your recovery code.');refresh();}
    else if(form.matches('[data-book-writing]'))await flush();
    else if(form.matches('[data-book-prefs]')){updateLettering(form);await flush();}
    else if(form.matches('[data-book-extras]')){await flush();const e=clone(current());e.pages[pageIndex].paper=f.get('paper');e.pages[pageIndex].rule=f.get('rule');await updateEntry(e,{undoable:true});refresh();}
    else if(form.matches('[data-book-range]')){const from=String(f.get('from')),to=String(f.get('to'));if(!diaryDate(from)||!diaryDate(to)||from>to)throw Error('Choose a valid date range.');await backupArchive({range:{from,to}});}
    else if(form.matches('[data-book-search]')){search=String(f.get('query'));month=String(f.get('month'));favourites=!!f.get('favourites');refresh();}
    else if(form.matches('[data-book-copy]')){const copy=pendingCopy,ids=f.getAll('section').map(Number),target=f.get('target'),base=target==='new'?newDiaryEntry(copy.date,prefs):records.get(target);if(!base||base.date!==copy.date)throw Error('Choose an entry on this date.');
     const selected=copy.sections.map((s,i)=>({...s,selected:ids.includes(i)}));const next=copyDiarySections(base,selected,copy.sourceId,prefs);
     if(!next){status('These sections are already copied, or nothing was selected.');return;}if(target==='new'&&[...records.values()].some(d=>!d.deleted&&d.sources.some(s=>s.sourceId===copy.sourceId&&s.text===next.sources.at(-1).text))&&!confirm('These notes already appear in another diary entry. Create another copy?'))return;
     await updateEntry(next);if(selected.some(s=>s.ink&&s.selected)&&copy.strokes?.length)await savePageInk(next,next.pages.at(-1),copy.strokes);pendingCopy=null;return goEntry(next.id,next.pages.length-1);}
   }catch(err){status(err.message||'Diary action could not finish.');}finally{if(button?.isConnected)button.disabled=false;}
  },{signal});
  root.querySelector('[data-book-show-ink]')?.addEventListener('click',()=>{const panel=root.querySelector('.rb-book-ink-panel');if(panel){panel.hidden=false;panel.scrollIntoView({block:'nearest',behavior:'auto'});}} ,{signal});
  root.addEventListener('click',async ev=>{
   const button=ev.target.closest('[data-book],[data-book-entry],[data-book-print-entry],[data-book-month],[data-book-remove-media],[data-book-open-media],[data-book-restore-entry],[data-book-conflict]');
   if(!button||button.matches('[data-book="ink-undo"],[data-book="ink-redo"]'))return;ev.stopPropagation();setTimer();
   try{
    if(button.dataset.bookEntry)return await goEntry(button.dataset.bookEntry);
    if(button.dataset.bookPrintEntry)return await printEntry(records.get(button.dataset.bookPrintEntry));
    if(button.dataset.bookMonth){month=button.dataset.bookMonth;view='timeline';refresh();return;}
    if(button.dataset.bookRestoreEntry){const e=records.get(button.dataset.bookRestoreEntry);if(e){await updateEntry({...e,deleted:false});await goEntry(e.id);}return;}
    if(button.dataset.bookConflict!==undefined){const c=conflicts[Number(button.dataset.bookConflict)];if(!c||c.id==='preferences'){status('A settings conflict was preserved. No settings were replaced.');return;}const recovered=normalizeDiaryEntry(c.value,prefs);recovered.id=uuid();recovered.title=(recovered.title||'Diary entry')+' · recovered copy';await updateEntry(recovered);const local=records.get(c.id),remoteEnvelope=remoteRecord(c.id);if(local&&remoteEnvelope){envelopes.set(c.id,remoteEnvelope);dirty.delete(c.id);await updateEntry(local);}conflicts=conflicts.filter(x=>x!==c);status('Both versions retained.');refresh();return;}
    if(button.dataset.bookRemoveMedia){if(confirm('Remove this attachment from the page? The encrypted original is retained in local recovery storage.')){const e=clone(current()),p=e.pages[pageIndex];p.media=p.media.filter(m=>m.id!==button.dataset.bookRemoveMedia);await updateEntry(e,{undoable:true});refresh();}return;}
    if(button.dataset.bookOpenMedia){const ref=page()?.media.find(m=>m.id===button.dataset.bookOpenMedia);if(ref){const blob=await getFile(ref);if(!key)return;if(ref.type.startsWith('audio/')){const host=root.querySelector('[data-book-audio="'+ref.id+'"]');if(host){const url=URL.createObjectURL(blob);urls.push(url);const audio=document.createElement('audio');audio.controls=true;audio.src=url;host.replaceChildren(audio);void audio.play().catch(()=>{});}return;}if(confirm('Download an unencrypted copy of this private file?'))download(blob,ref.name);}return;}
    await action(button.dataset.book);
   }catch(err){status(err.message||'Diary action could not finish.');}
  },{signal});
  root.addEventListener('change',async ev=>{
   const el=ev.target;try{
    if(el.closest('[data-book-illumination]')){updateIlluminationPreview(el.closest('form'),el);return;}
    if(el.closest('[data-book-prefs]')&&el.matches('[name=title],[name=coverName],[name=coverInk],[name=coverFont],[name=paper],[name=rule],[name=ribbon],[name=font],[name=size],[name=spacing],[name=ink],[name=penTool],[name=penInk],[name=penSize],[name=prompts]')){updateLettering(el.closest('form'));return await saveLettering();}
    if(el.matches('[data-book-writing-pref]')){updateWritingPreference(el);await saveLettering();window.dispatchEvent(new Event('resize'));return;}
    if(el.matches('[data-book-page-format]')){await inkFlush?.();await flush();const e=clone(current()),property=el.dataset.bookPageFormat;if(!['paper','rule'].includes(property))return;const options=property==='paper'?papers:rules;if(!Object.hasOwn(options,el.value))return;e.pages[pageIndex][property]=el.value;await updateEntry(e,{undoable:true});refresh();return;}
    if(el.matches('[data-book-prefs] input[name=cover]')&&el.checked)return await saveCoverChoice(el.closest('form'),Number(el.value));
    if(el.matches('[data-book-unlock] [name=recovery]')){const input=el.closest('form').querySelector('[name=credential]');input.inputMode=el.checked?'text':protectionMode()==='pin'?'numeric':'text';return;}
    if(el.matches('[data-book-protection] [name=mode]')){const form=el.closest('form');form.querySelector('[data-book-new-credential]').hidden=!['pin','password'].includes(el.value);form.querySelector('[data-book-auto-lock]').hidden=el.value==='none';return;}
    if(el.matches('[data-book-date]')&&diaryDate(el.value)){await flush();await updateEntry({...current(),date:el.value},{undoable:true});refresh();}
    if(el.matches('[data-book-media-setting]')){await flush();const e=clone(current()),ref=e.pages[pageIndex].media.find(m=>m.id===el.dataset.bookMediaSetting);if(ref){ref[el.dataset.property]=el.value;await updateEntry(e,{undoable:true});refresh();}}
    if(el.matches('[data-book-attach],[data-book-cover-upload]')){await flush();const files=[...el.files],cover=el.matches('[data-book-cover-upload]');el.value='';if(cover&&files.length)personalisationFeedback('saving');try{for(const f of files)await attachFile(f,{cover});}catch(error){if(cover&&!pendingLettering){personalisationFeedback('saved');coverFeedback(rootNow?.querySelector('[data-book-prefs]'),'Photo could not be saved. Choose it again.');}throw error;}refresh();}
    if(el.matches('[data-book-relink]')){const f=el.files[0],oldId=el.dataset.bookRelink;if(!f||!confirm('Relink this missing photo from your device? The earlier reference will be preserved.'))return;const ref=await attachFile(f),e=clone(current()),p=e.pages[pageIndex],old=p.media.find(x=>x.id===oldId),replacement=p.media.find(x=>x.id===ref.id);if(old&&replacement){replacement.previous=old;p.media=p.media.filter(x=>x.id!==oldId);await updateEntry(e,{undoable:true});}refresh();}
    if(el.matches('[data-book-restore]')){const file=el.files[0];el.value='';if(!file||file.size>300*1024*1024)throw Error('Choose an encrypted backup under 300 MB.');const archive=JSON.parse(await file.text());if(key)await restoreArchive(archive,key);else{pendingArchive=archive;refresh();}}
   }catch(err){status(err.message||'Diary action could not finish.');}
  },{signal});
  let touch=null;root.addEventListener('touchstart',ev=>{if(ev.target.closest('textarea,input,select,button,canvas'))return;const t=ev.changedTouches[0];touch={x:t.clientX,y:t.clientY};},{signal,passive:true});root.addEventListener('touchend',ev=>{if(!touch)return;const t=ev.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;if(view==='write'&&Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)void turn(dx<0?1:-1).catch(()=>{});},{signal,passive:true});
 }
 window.addEventListener('online',()=>{if(key)void sync();},{signal:lifecycle.signal});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&key){void flush().catch(()=>{});if(protectedDiary()&&prefs.lockOnLeave)void lock();}},{signal:lifecycle.signal});
 return {render,bind,open,openDate,requestCopy,leave,dispose,lock,dates:()=>key?[...new Set(orderedDiaryEntries(records.values()).map(e=>e.date))]:[],hasVault:()=>!!config,isCover:()=>view==='cover'||!key};
}

// Original diary designs inspired by historical journals. Existing notebook
// cover artwork supplies the material texture; these new motifs are not
// scans, replicas or quotations from the historical authors' actual covers.
import {coverById} from './cover-library.js?v=0.4.411';

const historic=[
 {id:1001,base:40,theme:'pepys',name:'The London Chronicler',inspired:'Samuel Pepys',description:'Cognac calfskin · gilded corner tooling',tone:'dark',ribbon:'burgundy'},
 {id:1002,base:83,theme:'victoria',name:'The Royal Journal',inspired:'Queen Victoria',description:'Rich brocade · ornate oval gilding',tone:'dark',ribbon:'gold'},
 {id:1003,base:130,theme:'beagle',name:'The Voyage Journal',inspired:'Charles Darwin',description:'Antique atlas · nautical compass',tone:'light',ribbon:'navy'},
 {id:1004,base:82,theme:'potter',name:'The Garden Journal',inspired:'Beatrix Potter',description:'Natural linen · embroidered wildflowers',tone:'light',ribbon:'sage'},
 {id:1005,base:80,theme:'basho',name:'The Narrow Road',inspired:'Matsuo Bashō',description:'Indigo cloth · moon and mountain embroidery',tone:'dark',ribbon:'navy'}
];
export const heritageDiaryCovers=Object.freeze(historic.map(c=>Object.freeze({...coverById(c.base),...c})));
export const originalDiaryCovers=Object.freeze([40,46,47,80,82,83,84,86,88,112,128,135].map(coverById).filter(Boolean));
export const diaryCoverById=id=>heritageDiaryCovers.find(c=>c.id===Number(id))||originalDiaryCovers.find(c=>c.id===Number(id));
const wrap=markup=>'<svg viewBox="0 0 300 450" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" class="rb-heritage-ornament" aria-hidden="true" focusable="false">'+markup+'</svg>';
const frame=(col='#d6b275',inset=15)=>'<rect x="'+inset+'" y="'+inset+'" width="'+(300-inset*2)+'" height="'+(450-inset*2)+'" rx="8" fill="none" stroke="'+col+'" stroke-width="1.4"/>';
const curls='<path d="M0 52 Q0 0 52 0 M8 39Q12 12 39 8 M18 20Q40 31 18 48Q8 50 12 36 M20 18Q31 40 48 18Q50 8 36 12" fill="none" stroke-width="1.5"/><path d="M4 4l10 4-6 6z" fill="currentColor"/><circle cx="28" cy="28" r="3" fill="currentColor"/>';
const corners=col=>[[24,24,1,1],[276,24,-1,1],[24,426,1,-1],[276,426,-1,-1]].map(([x,y,sx,sy])=>'<g transform="translate('+x+' '+y+') scale('+sx+' '+sy+')" stroke="'+col+'" color="'+col+'">'+curls+'</g>').join('');
const rosette=(x,y,r,col)=>'<g transform="translate('+x+' '+y+')" stroke="'+col+'" fill="none"><circle r="'+r+'" stroke-width="1.2"/><circle r="'+(r*.67)+'" stroke-width=".8"/>'+Array.from({length:8},(_,i)=>'<path transform="rotate('+(i*45)+')" d="M0 -'+(r*.84)+' Q'+(r*.24)+' -'+(r*.26)+' 0 0 Q-'+(r*.24)+' -'+(r*.26)+' 0 -'+(r*.84)+'" stroke-width="1.1"/>').join('')+'</g>';
function botanicals(){
 const leaf=(x,y,a,col='#71845b')=>'<path d="M0 0C-15 -14 -18 -33 -4 -40C12 -27 13 -10 0 0Z" transform="translate('+x+' '+y+') rotate('+a+')" fill="'+col+'" stroke="#465a3e" stroke-width=".55"/>';
 const flower=(x,y,col)=>'<g transform="translate('+x+' '+y+')">'+Array.from({length:5},(_,i)=>'<ellipse cy="-8" rx="5" ry="10" transform="rotate('+(i*72)+')" fill="'+col+'" stroke="#b28e6a" stroke-width=".45"/>').join('')+'<circle r="4" fill="#c29345"/></g>';
 return '<g fill="none" stroke="#68845b" stroke-width="1.7"><path d="M23 410Q72 349 46 281Q18 213 52 144Q72 99 42 43"/><path d="M277 410Q228 349 254 281Q282 213 248 144Q228 99 258 43"/></g>'+[0,1].map(i=>'<g transform="'+(i?'translate(300 0) scale(-1 1)':'translate(0 0)')+'">'+[ [41,385,26],[51,347,-41],[38,306,128],[42,261,-62],[36,219,100],[46,177,32],[52,132,-66],[48,88,132] ].map(([x,y,a])=>leaf(x,y,a)).join('')+flower(41,62,'#c78c93')+flower(50,147,'#e1c281')+flower(39,231,'#c593af')+flower(44,333,'#d9b99a')+flower(31,403,'#c78c93')+'</g>').join('')+rosette(150,72,19,'#9b8650')+'<path d="M113 395Q150 366 187 395M119 402Q150 384 181 402" fill="none" stroke="#79885e" stroke-width="1.4"/>';
}
export function diaryCoverOrnament(cover){
 const gold='#e5c88d';
 switch(cover?.theme){
  case 'pepys':return wrap(frame(gold,15)+frame('#b98f49',20)+corners(gold)+rosette(150,98,25,gold)+rosette(150,352,25,gold)+'<path d="M20 131h14m-14 48h14m-14 92h14m-14 48h14" stroke="#c89b58" stroke-width="3" opacity=".9"/>');
  case 'victoria':return wrap(frame(gold,12)+frame('#bc8b4d',16)+corners(gold)+'<ellipse cx="150" cy="225" rx="111" ry="153" fill="#2a172b" fill-opacity=".47" stroke="#d8ba78" stroke-width="2"/><ellipse cx="150" cy="225" rx="106" ry="148" fill="none" stroke="#f0dcac" stroke-width=".8" stroke-dasharray="2 4"/>'+rosette(150,84,21,gold)+rosette(150,366,21,gold)+'<path d="M128 105Q150 132 172 105M128 345Q150 318 172 345" stroke="'+gold+'" fill="none" stroke-width="2"/>');
  case 'beagle':return wrap(frame('#69482d',12)+frame('#9e744a',17)+'<path d="M20 20h260v410H20z" fill="#a78252" opacity=".13"/><g transform="translate(150 95)" fill="none" stroke="#493b2e"><circle r="46" stroke-width="1.2"/><circle r="40" stroke-width=".8"/>'+Array.from({length:8},(_,i)=>'<path transform="rotate('+(i*45)+')" d="M0 -38L7 0 0 8 -7 0Z" fill="'+(i%2?'#b48c53':'#604e38')+'" opacity=".9"/>').join('')+'<circle r="5" fill="#c7a66b"/><path d="M-50 0h100M0 -50v100" stroke-width=".8"/></g><g transform="translate(150 362)" stroke="#6e5638" fill="none"><path d="M-75 12Q-37 -13 0 12T75 12M-65 23Q-32 6 0 23T65 23M-13 -8V-47L17 -13Z" stroke-width="1.6"/><path d="M-25 -7h54l-10 12h-33z" fill="#806044"/></g>');
  case 'potter':return wrap(frame('#9b9066',11)+frame('#b9a47a',16)+botanicals());
  case 'basho':return wrap(frame('#b9b7aa',12)+frame('#7994a5',18)+'<circle cx="213" cy="92" r="26" fill="#ecd9ae" opacity=".93"/><g stroke="#d5e1dc" fill="none"><path d="M25 145L89 76 115 108 145 65 204 145" stroke-width="1.4" opacity=".77"/><path d="M25 149L89 92 124 126 145 90 204 149" stroke-width=".8" opacity=".5"/></g><g stroke="#a9cbd0" stroke-width="1.7" fill="none" opacity=".75">'+Array.from({length:7},(_,i)=>'<path d="M20 '+(349+i*12)+'Q54 '+(329+i*12)+' 88 '+(349+i*12)+'T156 '+(349+i*12)+'T224 '+(349+i*12)+'T280 '+(349+i*12)+'"/>').join('')+'</g><path d="M28 286Q42 251 57 225M42 258l-12 -14m19 5l16 -12M249 260Q266 223 273 205M259 240l-14 -15m20 1l13 -12" stroke="#c2d5c9" stroke-width="1.7" fill="none"/>');
  default:return '';
 }
}

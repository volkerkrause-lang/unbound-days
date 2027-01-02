// A small, local-first reading catalogue; no provider credentials or audio
// bytes belong in these records. External links are opened only on user tap.
import {dateKey,addDays,eventOnDate} from './calendar.js?v=0.4.543';
export const RR_COLOURS=['forest','indigo','ruby','ochre','teal','violet','copper','navy'];
const adapter=(label,home,kind,hosts=[],inside=false)=>Object.freeze({label,home,kind,hosts,canSearch:false,canImportLibrary:false,canReadProgress:inside,canControlPlayback:inside,canOpenBook:true,canSchedule:true,canUseSleepTimer:inside,canPlayInsideRingbound:inside});
export const READING_PROVIDERS=Object.freeze({
 audible:adapter('Audible','https://www.audible.co.uk/library/titles','listen',['audible.co.uk','audible.com','audible.de','audible.fr','audible.ca','audible.com.au','adbl.co']),
 spotify:adapter('Spotify','https://open.spotify.com/','listen',['open.spotify.com','spotify.link']),
 kindle:adapter('Kindle','https://read.amazon.co.uk/','read',['read.amazon.co.uk','read.amazon.com','amazon.co.uk','amazon.com','amazon.de','amazon.fr','a.co']),
 google:adapter('Google Play Books','https://play.google.com/books','both',['play.google.com','books.google.com','books.google.co.uk']),
 apple:adapter('Apple Books','https://books.apple.com/','both',['books.apple.com']),
 libby:adapter('Libby','https://libbyapp.com/','both',['libbyapp.com','overdrive.com']),
 localAudio:adapter('My audio file',null,'listen',[],true),
 localBook:adapter('My e-book file',null,'read'),
 ringbound:adapter('Ringbound audio',null,'listen',[],true),
 other:adapter('Other / physical book',null,'both'),
});
const safeId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(s)&&!['__proto__','constructor','prototype'].includes(s);
const str=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
const finite=(val,min,max,fallback=0)=>Number.isFinite(Number(val))?Math.min(max,Math.max(min,Number(val))):fallback;
const timeOK=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t||'');
export function validReadingDay(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(+new Date(s+'T12:00'))&&dateKey(new Date(s+'T12:00'))===s;}
export function providerForLink(raw){
 try{const u=new URL(raw),host=u.hostname.toLowerCase();if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
  return Object.entries(READING_PROVIDERS).find(([,p])=>p.hosts.some(h=>host===h||host.endsWith('.'+h)))?.[0]||'other';
 }catch{return null;}
}
export function readingLink(raw,provider){
 const text=str(raw,2000);if(!text)return '';
 const found=providerForLink(text);if(!found||found!==provider&&provider!=='other')return '';
 try{
  const u=new URL(text),host=u.hostname.toLowerCase();
  if(!host.includes('.')||/^(?:\d+\.|localhost|127\.|0\.)/.test(host)||/\.(local|internal|onion)$/.test(host))return '';
  // Avoid storing provider tokens or tracking parameters. Keep only public
  // identifiers needed by official book pages; never use a private API.
  for(const k of [...u.searchParams.keys()])if(!['id','asin','chapter','volume_id','q','isbn'].includes(k.toLowerCase()))u.searchParams.delete(k);
  if(/token|session|auth|password/i.test(u.hash))u.hash='';
  return u.href;
 }catch{return '';}
}
export const RR_PROVIDER_GUIDES=Object.freeze({
 audible:{label:'Audiobooks',steps:'In Audible, open the title in your Library, tap its menu or Share, then Copy link.',help:'https://www.audible.co.uk/help/article/share-a-title'},
 spotify:{label:'Audiobooks',steps:'Open the audiobook page in Spotify. Tap ⋯, Share, then Copy link.',help:'https://support.spotify.com/authors/article/finding-audiobook-url/'},
 libby:{label:'Library loans',steps:'Open the book details in Libby. Tap the share icon beside the cover, then copy the link.',help:'https://help.libbyapp.com/en-us/6210.htm'},
 kindle:{label:'E-books',steps:'Find the book on Amazon or in your Kindle library. Open its individual book page and copy the link, not the library homepage.'},
 apple:{label:'Books & audiobooks',steps:'Open the book or audiobook in Books. Tap its More menu and choose Share Book or Share Audiobook; copy the link.',help:'https://support.apple.com/guide/books/share-book-or-audiobook-information-ibks3b8c08a0/mac'},
 google:{label:'Books & audiobooks',steps:'Open the individual title in Google Play Books or the Play Store in your browser, then copy its book-page address.'},
 localAudio:{label:'Play in Ringbound'},localBook:{label:'Read on your device'},ringbound:{label:'Ringbound recordings'},other:{label:'A physical or other book'}
});
export function pastedReadingURL(raw){
 const input=str(raw,8000);const match=input.match(/https:\/\/[^\s<>"']+/i);
 return match?match[0].replace(/[),.;!?\]}]+$/u,''):'';
}
export function providerBookURL(provider,raw){
 const input=pastedReadingURL(raw)||str(raw,2000);
 if(input.startsWith('https://'))return readingLink(input,provider);
 if(provider==='audible'&&/^[A-Z0-9]{10}$/i.test(input))return 'https://www.audible.co.uk/pd/'+input.toUpperCase();
 if(provider==='kindle'&&/^[A-Z0-9]{10}$/i.test(input))return 'https://www.amazon.co.uk/dp/'+input.toUpperCase();
 if(provider==='spotify'&&/^[A-Za-z0-9]{22}$/.test(input))return 'https://open.spotify.com/audiobook/'+input;
 if(provider==='google'&&/^[A-Za-z0-9_-]{1,100}$/.test(input))return 'https://play.google.com/store/books/details?id='+encodeURIComponent(input);
 return '';
}
export function readingDisplayTitle(raw,sharedTitle=''){
 const url=pastedReadingURL(raw),hint=str(sharedTitle,180);
 if(hint&&!/^https?:\/\//i.test(hint)&&!/^share(?: a)? (?:book|link|title)$/i.test(hint))return hint;
 const words=str(String(raw||'').replace(url,'').trim().replace(/^[‘“"']|[’”"']$/g,''),180);
 if(url&&words&&!/[\r\n]/.test(words)&&!/^(?:listen to|read this|check this out|https?:)/i.test(words))return words;
 try{
  const u=new URL(url),parts=u.pathname.split('/').filter(Boolean),provider=providerForLink(url);let slug='';
  if(provider==='audible'&&parts[0]==='pd'&&parts.length>=3)slug=parts[1].replace(/-Audiobook$/i,'');
  if(provider==='apple'&&['book','audiobook'].includes(parts[1])&&parts.length>=4)slug=parts[2];
  if(provider==='kindle'&&parts[1]==='dp'&&parts.length>=3)slug=parts[0];
  return slug?str(decodeURIComponent(slug).replace(/[-_]+/g,' '),180):'';
 }catch{return '';}
}
export function sharedReadingDraft(url,title=''){
 const provider=providerForLink(url);
 if(!provider||provider==='other')return null;
 const clean=readingLink(url,provider);if(!clean)return null;
 const u=new URL(clean),path=u.pathname.toLowerCase();
 // Only offer an explicit Reading Room destination for likely book shares.
 // Short provider links are opaque: no automatic redirect or fetch.
 const isBook=provider==='audible'&&(path.startsWith('/pd/')||u.hostname==='adbl.co')||
 provider==='spotify'&&(path.includes('/audiobook/')||u.hostname==='spotify.link')||
 provider==='libby'&&(/\/title\//.test(path)||/\/media\//.test(path))||
 provider==='kindle'&&(/\/dp\//.test(path)||path.includes('/gp/product/')||path.includes('/kp/card')&&u.searchParams.has('asin')||u.hostname==='a.co')||
 provider==='apple'&&/\/(?:book|audiobook)\//.test(path)||
 provider==='google'&&(path.includes('/books')||u.searchParams.has('id'));
 if(!isBook)return null;
 return {provider,url:clean,title:readingDisplayTitle(clean,title),kind:READING_PROVIDERS[provider].kind==='both'?(path.includes('audiobook')?'listen':'read'):READING_PROVIDERS[provider].kind};
}
export function cleanBook(input,{now=Date.now()}={}){
 if(!input||!safeId(input.id)||!READING_PROVIDERS[input.provider])return null;
 const provider=input.provider,adapt=READING_PROVIDERS[provider],kind=adapt.kind==='both'?input.kind==='read'?'read':'listen':adapt.kind;
 const title=str(input.title,180);if(!title)return null;
 const url=providerBookURL(provider,input.url||'');
 const internal=provider==='localAudio'||provider==='localBook'||provider==='ringbound';
 const chapters=(Array.isArray(input.chapters)?input.chapters:[]).filter(x=>x&&Number.isFinite(Number(x.at))&&Number(x.at)>=0).slice(0,200).map(x=>({at:finite(x.at,0,1000000),title:str(x.title,80)||'Chapter'})).sort((a,b)=>a.at-b.at);
 const duration=finite(input.duration,0,1000000),totalPages=Math.round(finite(input.totalPages,0,100000));
 return {id:input.id,title,author:str(input.author,150),narrator:str(input.narrator,150),kind,provider,url:internal?'':url,ringboundId:provider==='ringbound'&&safeId(input.ringboundId)?input.ringboundId:'',
  mediaId:internal&&safeId(input.mediaId)?input.mediaId:'',fileName:internal?str(input.fileName,200):'',fileBytes:internal?finite(input.fileBytes,0,300*1024*1024):0,
  coverId:safeId(input.coverId)?input.coverId:'',colour:RR_COLOURS.includes(input.colour)?input.colour:'forest',
  duration,position:finite(input.position,0,duration||1000000),totalPages,page:Math.round(finite(input.page,0,totalPages||100000)),chapter:str(input.chapter,100),chapters,
  notes:str(input.notes,4000),tags:str(input.tags,300),favourite:input.favourite===true,completed:input.completed===true,
  createdAt:finite(input.createdAt,0,now+86400000,now),updatedAt:finite(input.updatedAt,0,now+86400000,now),lastOpened:finite(input.lastOpened,0,now+86400000),deleted:input.deleted===true,
  speed:finite(input.speed,.5,2.5,1),sleep:['off','chapter','15','30','45','60'].includes(String(input.sleep))?String(input.sleep):'off'};
}
export const progressPercent=b=>Math.max(0,Math.min(100,Math.round(b.completed?100:b.kind==='read'&&b.totalPages?100*b.page/b.totalPages:b.duration?100*b.position/b.duration:0)));
export function progressLabel(b){if(b.completed)return 'Completed';if(b.kind==='read')return b.totalPages?b.page+' of '+b.totalPages+' pages':b.page?'Page '+b.page:b.chapter||'Ready to read';if(b.duration)return clockLabel(b.position)+' of '+clockLabel(b.duration);return b.chapter||'Position held by your listening app';}
export function clockLabel(seconds){const s=Math.max(0,Math.floor(Number(seconds)||0));return (s>=3600?Math.floor(s/3600)+':':'')+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
export function emptyReadingRoom(){return {version:1,books:[],logs:[],goal:120};}
export function cleanReadingRoom(raw,now=Date.now()){
 if(!raw||raw.version!==1||!Array.isArray(raw.books)||!Array.isArray(raw.logs)||raw.books.length>1500||raw.logs.length>10000)return null;
 const bookIds=new Set(),logIds=new Set(),books=[],logs=[];
 for(const value of raw.books){const b=cleanBook(value,{now});if(!b||bookIds.has(b.id))return null;bookIds.add(b.id);books.push(b);}
 for(const l of raw.logs){if(!l||!safeId(l.id)||!safeId(l.bookId)||logIds.has(l.id)||!validReadingDay(l.day)||!Number.isFinite(l.minutes)||!Number.isFinite(l.pages)||l.minutes<0||l.minutes>1440||l.pages<0||l.pages>10000)return null;logIds.add(l.id);logs.push({id:l.id,bookId:l.bookId,day:l.day,minutes:l.minutes,pages:l.pages,kind:l.kind==='read'?'read':'listen',createdAt:finite(l.createdAt,0,now+86400000,now),deleted:l.deleted===true});}
 return {version:1,books,logs,goal:Math.round(finite(raw.goal,5,10080,120))};
}
export function searchReadingBooks(books,{query='',filter='all',sort='recent',scheduled=new Set()}={}){
 const q=str(query,200).toLowerCase().split(/\s+/).filter(Boolean);
 return books.filter(b=>!b.deleted&&(!q.length||q.every(term=>[b.title,b.author,b.narrator,b.tags,b.notes,READING_PROVIDERS[b.provider]?.label,b.kind].join(' ').toLowerCase().includes(term)))&&(
  filter==='all'||filter==='favourites'&&b.favourite||filter==='completed'&&b.completed||filter==='active'&&!b.completed||filter==='scheduled'&&scheduled.has(b.id)||filter===b.kind||filter===b.provider
 )).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title,'en-GB'):b.lastOpened-a.lastOpened||b.createdAt-a.createdAt);
}
function validZone(zone){if(typeof zone!=='string'||!zone||zone.length>80)return false;try{new Intl.DateTimeFormat('en',{timeZone:zone});return true;}catch{return false;}}
export function makeReadingEvent(book,details,id){
 if(!safeId(id)||!book||!safeId(book.id)||!validReadingDay(details.date)||!timeOK(details.time))throw Error('Choose a valid date and start time.');
 const duration=Number(details.minutes);if(!Number.isInteger(duration)||duration<5||duration>480)throw Error('Choose 5 to 480 minutes.');
 const repeat=['none','daily','weekly','monthly','yearly'].includes(details.repeat)?details.repeat:'none';
 const until=repeat!=='none'&&details.until?details.until:'';
 if(until&&(!validReadingDay(until)||until<details.date))throw Error('Choose a repeat end date after the start.');
 const [h,m]=details.time.split(':').map(Number),end= h*60+m+duration;
 const endDate=addDays(details.date,Math.floor(end/1440)),endTime=String(Math.floor(end%1440/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0');
 const reminder=['','0','5','10','15','30','60'].includes(String(details.reminder??''))?String(details.reminder??''):'';
 const zone=validZone(details.reminderTimeZone)?details.reminderTimeZone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
 return {id,title:(book.kind==='read'?'Read · ':'Listen · ')+book.title,date:details.date,time:details.time,endDate,endTime,lastDate:endTime==='00:00'?addDays(endDate,-1):endDate,repeat,until,reminder,reminderTimeZone:zone,
  category:'personal',notes:'',source:'reading-room',readingBookId:book.id,readingKind:book.kind,readingProvider:book.provider,readingTitle:book.title,readingURL:book.url||'',readingMinutes:duration,readingRingboundId:book.ringboundId||''};
}
export function cleanReadingEvent(e){
 if(!e||e.source!=='reading-room'||!safeId(e.id)||!safeId(e.readingBookId)||!READING_PROVIDERS[e.readingProvider]||!validReadingDay(e.date)||!timeOK(e.time)||!validReadingDay(e.endDate)||!timeOK(e.endTime)||!validReadingDay(e.lastDate)||typeof e.title!=='string'||e.title.length>230||!str(e.readingTitle,180))return null;
 if(e.readingURL&&readingLink(e.readingURL,e.readingProvider)!==e.readingURL)return null;
 if(!Number.isInteger(e.readingMinutes)||e.readingMinutes<5||e.readingMinutes>480||!['none','daily','weekly','monthly','yearly'].includes(e.repeat)||e.until&&(!validReadingDay(e.until)||e.until<e.date))return null;
 if(e.exdates&&(!Array.isArray(e.exdates)||e.exdates.length>5000||!e.exdates.every(validReadingDay)))return null;
 if(+new Date(e.endDate+'T'+e.endTime)<=+new Date(e.date+'T'+e.time))return null;
 return {id:e.id,title:str(e.title,230),date:e.date,time:e.time,endDate:e.endDate,endTime:e.endTime,lastDate:e.lastDate,repeat:e.repeat,until:e.until||'',reminder:['','0','5','10','15','30','60'].includes(String(e.reminder??''))?String(e.reminder??''):'',category:'personal',notes:'',source:'reading-room',readingBookId:e.readingBookId,readingKind:e.readingKind==='read'?'read':'listen',readingProvider:e.readingProvider,readingTitle:str(e.readingTitle,180),readingURL:e.readingURL||'',readingMinutes:e.readingMinutes,readingRingboundId:safeId(e.readingRingboundId)?e.readingRingboundId:'',...(validZone(e.reminderTimeZone)?{reminderTimeZone:e.reminderTimeZone}:{}),...(e.exdates?.length?{exdates:[...new Set(e.exdates)]}:{}),...(e.deleted?{deleted:true}:{})};
}
export const validReadingEvent=e=>!!cleanReadingEvent(e);
export function readingUpcoming(events,from=dateKey(new Date()),days=31){
 const result=[];
 for(let i=0;i<days;i++){const day=addDays(from,i);
  for(const e of events||[])if(validReadingEvent(e)&&!e.deleted&&eventOnDate(e,day)&&(e.repeat&&e.repeat!=='none'||day===e.date))result.push({event:e,day});
 }
 return result.sort((a,b)=>a.day.localeCompare(b.day)||a.event.time.localeCompare(b.event.time));
}
export function readingStats(data,from=dateKey(new Date()),days=7){
 const start=addDays(from,1-days),entries=data.logs.filter(x=>!x.deleted&&x.day>=start&&x.day<=from);
 return {minutes:entries.reduce((s,x)=>s+x.minutes,0),pages:entries.reduce((s,x)=>s+x.pages,0),sessions:entries.length,days:Array.from({length:days},(_,i)=>{const day=addDays(start,i);return {day,minutes:entries.filter(x=>x.day===day).reduce((s,x)=>s+x.minutes,0)};})};
}
// Rebase a local edit over the last saved library. Do not replace the
// entire shelf from a stale tab or silently choose between conflicting edits.
export function rebaseReadingRoom(base,edited,latest){
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 base=cleanReadingRoom(base);edited=cleanReadingRoom(edited);latest=cleanReadingRoom(latest);
 if(!base||!edited||!latest)return null;
 const merged={version:1,books:[],logs:[],goal:latest.goal};
 for(const type of ['books','logs']){
  const old=new Map(base[type].map(r=>[r.id,r])),ours=new Map(edited[type].map(r=>[r.id,r])),theirs=new Map(latest[type].map(r=>[r.id,r]));
  for(const id of new Set([...theirs.keys(),...ours.keys(),...old.keys()])){
   const a=old.get(id),b=ours.get(id),c=theirs.get(id);
   // Absence of a known record is not an explicit deletion.
   if(a&&(!b||!c))return null;
   let value;
   if(equal(a,b)||equal(b,c))value=c;
   else if(c?.deleted&&!b?.deleted)return null;
   else if(equal(a,c))value=b;
   else return null;
   if(value)merged[type].push(value);
  }
 }
 if(base.goal!==edited.goal){if(base.goal!==latest.goal&&edited.goal!==latest.goal)return null;merged.goal=edited.goal;}
 return cleanReadingRoom(merged);
}
export function mergeReadingRoom(current,imported){
 const merge=(a,b,key,clock)=>{const m=new Map(a.map(x=>[x[key],x]));for(const r of b){const prior=m.get(r[key]);if(!prior||(!prior.deleted&&r.deleted)||prior.deleted===r.deleted&&clock(r)>clock(prior))m.set(r[key],r);}return [...m.values()];};
 return {version:1,books:merge(current.books,imported.books,'id',x=>x.updatedAt),logs:merge(current.logs,imported.logs,'id',x=>x.createdAt),goal:current.goal};
}

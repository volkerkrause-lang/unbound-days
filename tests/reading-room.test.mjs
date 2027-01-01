import test from 'node:test';
import assert from 'node:assert/strict';
import {READING_PROVIDERS,providerForLink,providerBookURL,readingLink,readingDisplayTitle,sharedReadingDraft,cleanBook,cleanReadingRoom,emptyReadingRoom,searchReadingBooks,makeReadingEvent,readingUpcoming,readingStats,mergeReadingRoom,rebaseReadingRoom,validReadingEvent} from '../reading-room-data.js';
import {createReadingPlayer} from '../reading-room-player.js';
import {libraryRecords,syncReadingRoom,readingRecord} from '../reading-room-cloud.js';
const book=(extra={})=>cleanBook({id:'book-1',title:'A quiet journey',author:'Sample Author',provider:'audible',url:'https://www.audible.co.uk/pd/B012345678',createdAt:1,updatedAt:2,...extra});
test('official provider adapters link only, and private audio can play inside Ringbound',()=>{
 for(const [provider,url] of [['audible','https://www.audible.co.uk/pd/B012345678'],['kindle','https://www.amazon.co.uk/dp/B012345678'],['spotify','https://open.spotify.com/audiobook/abc'],['libby','https://libbyapp.com/library/test'],['apple','https://books.apple.com/gb/audiobook/example/id1'],['google','https://play.google.com/store/books/details?id=abc']]){
  assert.equal(providerForLink(url),provider);assert.equal(readingLink(url,provider),url);assert.equal(READING_PROVIDERS[provider].canPlayInsideRingbound,false);
 }
 assert.equal(providerBookURL('audible','B012345678'),'https://www.audible.co.uk/pd/B012345678');
 assert.equal(readingLink('https://www.audible.co.uk.evil.test/pd/test','audible'),'');
 for(const url of ['javascript:alert(1)','https://user:pass@www.audible.co.uk/pd/test','http://www.audible.co.uk/pd/test','https://127.0.0.1/test'])assert.equal(readingLink(url,'audible'),'');
 assert.equal(readingLink('https://play.google.com/store/books/details?id=abc&access_token=SECRET&si=abc','google'),'https://play.google.com/store/books/details?id=abc');
 assert.equal(READING_PROVIDERS.localAudio.canControlPlayback,true);assert.equal(READING_PROVIDERS.ringbound.canReadProgress,true);
});
test('calendar series with valid overnight duration, end date, reminder and skip',()=>{
 const e=makeReadingEvent(book(),{date:'2026-12-28',time:'23:50',minutes:30,repeat:'daily',until:'2026-12-30',reminder:'10',reminderTimeZone:'Europe/London'},'event-1');
 assert.equal(e.endDate,'2026-12-29');assert.equal(e.endTime,'00:20');assert.equal(e.reminder,'10');assert.equal(e.reminderTimeZone,'Europe/London');assert.equal(e.source,'reading-room');assert.equal(e.readingBookId,'book-1');assert.ok(validReadingEvent(e));
 assert.equal(readingUpcoming([e],'2026-12-28',5).length,3);
 assert.equal(readingUpcoming([{...e,exdates:['2026-12-29']}],'2026-12-28',5).length,2);
 assert.equal(readingUpcoming([{...e,deleted:true}],'2026-12-28',5).length,0);
 assert.throws(()=>makeReadingEvent(book(),{date:'2026-02-31',time:'10:00',minutes:20},'event-1'));
 assert.throws(()=>makeReadingEvent(book(),{date:'2026-12-28',time:'09:00',minutes:900},'event-1'));
});
test('library validates exports, search, filters, explicit history, non-destructive import',()=>{
 const a=book(),b=book({id:'second',title:'The garden',kind:'read',provider:'kindle',favourite:true,url:'https://www.amazon.co.uk/dp/B012345678',page:10,totalPages:100});
 const data={...emptyReadingRoom(),books:[a,b],logs:[{id:'log',bookId:b.id,kind:'read',day:'2026-12-28',minutes:20,pages:10,createdAt:3}]};
 assert.ok(cleanReadingRoom(data));assert.equal(cleanReadingRoom({...data,books:[a,a]}),null);
 assert.deepEqual(searchReadingBooks(data.books,{query:'kindle'}).map(x=>x.id),['second']);
 assert.deepEqual(searchReadingBooks(data.books,{filter:'scheduled',scheduled:new Set(['book-1'])}).map(x=>x.id),['book-1']);
 const s=readingStats(data,'2026-12-28');assert.equal(s.minutes,20);assert.equal(s.pages,10);assert.equal(s.sessions,1);
 assert.equal(mergeReadingRoom(data,{...data,books:[{...b,title:'New title',updatedAt:4}]}).books.length,2);
});
class FakeAudio extends EventTarget{
 constructor(){super();this.paused=true;this.ended=false;this.currentTime=0;this.duration=100;this.playbackRate=1;}
 load(){if(this.src)this.dispatchEvent(new Event('loadedmetadata'));}
 async play(){this.paused=false;this.dispatchEvent(new Event('playing'));}
 pause(){this.paused=true;this.dispatchEvent(new Event('pause'));}
 removeAttribute(){this.src='';}
 step(seconds){this.currentTime+=seconds;this.dispatchEvent(new Event('timeupdate'));}
}
test('local player resumes, seeks, speed, actual elapsed log, sleep stops and records progress',async()=>{
 let audio,now=0;const progress=[],logs=[];
 const p=createReadingPlayer({makeAudio:()=>audio=new FakeAudio(),now:()=>now,onProgress:(id,v)=>progress.push(v),onLog:(id,s)=>logs.push(s)});
 await p.load(book({provider:'localAudio',position:25,duration:100,chapters:[{title:'next',at:40}]}),'blob:fixture',{autoplay:true});
 assert.equal(audio.currentTime,25);assert.equal(p.state().playing,true);p.skip(15);assert.equal(audio.currentTime,40);p.speed(1.5);
 p.setSleep('15');now=15*60000+1000;p.checkTimer();assert.equal(audio.paused,true);
 await p.play();audio.step(2);audio.step(2);p.pause();assert.ok(logs.length>0);assert.ok(progress.at(-1).position>=40);p.close();
});
test('private Drive metadata sync is incremental, retains scheduled event and avoids media transfer',async()=>{
 const a=book({provider:'localAudio',mediaId:'private-file',fileName:'mine.mp3',duration:100}),event=makeReadingEvent(a,{date:'2026-12-28',time:'12:00',minutes:20},'event-1');
 let data={...emptyReadingRoom(),books:[a]},schedule=[event],records=()=>libraryRecords(data,schedule);
 const files=[],values=new Map(),drive={namespace:'private',list:async()=>files,read:async f=>values.get(f.hash),create:async(kind,hash,data,key,parents)=>{assert.equal(kind,'record');assert.doesNotMatch(JSON.stringify(data),/base64|blob:/);const f={kind,hash,key,parents};files.push(f);values.set(hash,data);return f;}};
 const mem=()=>{const m=new Map();return {get:async k=>m.get(k),put:async(k,v)=>m.set(k,v)}};
 const cache=mem(),apply=async()=>true;
 let res=await syncReadingRoom({drive,cache,records,apply});assert.equal(res.uploaded,3);
 res=await syncReadingRoom({drive,cache,records,apply});assert.equal(res.uploaded,0);
 let remote=emptyReadingRoom(),otherSchedule=[];
 const applied=async(k,expected,value)=>{if(value.type==='book')remote.books.push(value.data);else if(value.type==='schedule')otherSchedule.push(value.data);return true;};
 res=await syncReadingRoom({drive,cache:mem(),records:()=>libraryRecords(remote,otherSchedule),apply:applied});
 assert.equal(res.conflicts,0);assert.equal(remote.books[0].mediaId,'private-file');assert.equal(otherSchedule[0].id,'event-1');assert.equal(res.uploaded,0);
});

test('private sync rejects unexpected media bytes and malformed revision fields',()=>{
 const b=book(),key='reading-room:book:'+b.id,valid={type:'book',id:b.id,data:b};
 assert.ok(readingRecord(key,JSON.stringify(valid)));
 assert.equal(readingRecord(key,JSON.stringify({...valid,data:{...b,media:'data:audio/wav;base64,fixture'}})),null);
 assert.equal(readingRecord(key,JSON.stringify({...valid,privateFile:'fixture'})),null);
 const ev=makeReadingEvent(b,{date:'2026-12-28',time:'10:00',minutes:30},'event-1'),records=libraryRecords({books:[b],logs:[],goal:120},[ev]);
 assert.equal(records.size,3);
});

test('provider share text and official short links import locally without fetching or exposing tracking parameters',()=>{
 assert.equal(providerBookURL('audible','Listen to this: https://www.audible.co.uk/pd/Quiet-Book-Audiobook/B012345678?source_code=tracking'),'https://www.audible.co.uk/pd/Quiet-Book-Audiobook/B012345678');
 assert.equal(readingDisplayTitle('https://www.audible.co.uk/pd/Quiet-Book-Audiobook/B012345678'),'Quiet Book');
 assert.equal(readingDisplayTitle('https://open.spotify.com/audiobook/a','Shared title'),'Shared title');
 assert.equal(sharedReadingDraft('https://spotify.link/fixture?si=tracking','Shared title').provider,'spotify');
 assert.equal(sharedReadingDraft('https://adbl.co/fixture','Shared title').provider,'audible');
 assert.equal(sharedReadingDraft('https://share.libbyapp.com/title/123','Library title').provider,'libby');
 assert.equal(sharedReadingDraft('https://open.spotify.com/track/fixture','Song'),null);
 assert.equal(sharedReadingDraft('https://example.test/a','Unknown'),null);
});

test('local stale shelf edits preserve unrelated books and logs; conflicting drafts never overwrite',()=>{
 const a=book(),b=book({id:'book-2'}),c=book({id:'book-3'}),base={...emptyReadingRoom(),books:[a]};
 const latest={...base,books:[a,b],logs:[{id:'log-one',bookId:b.id,day:'2027-01-01',minutes:3,pages:0,kind:'listen',createdAt:3,deleted:false}]};
 const edited={...base,books:[{...a,title:'Revised title'},c],goal:90};
 const result=rebaseReadingRoom(base,edited,latest);
 assert.deepEqual(result.books.map(x=>x.id),['book-1','book-2','book-3']);
 assert.equal(result.books[0].title,'Revised title');assert.equal(result.logs.length,1);assert.equal(result.goal,90);
 assert.equal(rebaseReadingRoom(base,edited,{...latest,books:[{...a,title:'Other title'},b]}),null);
 assert.equal(rebaseReadingRoom(base,edited,{...latest,books:[{...a,deleted:true},b]}),null);
 assert.equal(rebaseReadingRoom(base,edited,{...latest,goal:60}),null);
 assert.equal(rebaseReadingRoom(base,edited,emptyReadingRoom()),null);
 assert.equal(rebaseReadingRoom(base,emptyReadingRoom(),latest),null);
 const retired={...base,books:[{...a,deleted:true}]};
 assert.equal(rebaseReadingRoom(retired,base,retired),null);
 assert.equal(mergeReadingRoom(retired,{...base,books:[{...a,updatedAt:100}]}).books[0].deleted,true);
 assert.equal(mergeReadingRoom(base,retired).books[0].deleted,true);
});
test('private revision sync cannot revive an explicitly removed book from a stale baseline',async()=>{
 const deleted=book({deleted:true,updatedAt:3}),stale=book({updatedAt:4});
 const key='reading-room:book:book-1',tombstone={type:'book',id:deleted.id,data:deleted},old={type:'book',id:stale.id,data:stale};
 let data={...emptyReadingRoom(),books:[stale]};
 const records=()=>libraryRecords(data,[]);
 const file={kind:'record',hash:'deleted-head',key,parents:[]};
 const memory=new Map([['base:private:'+key,{hash:file.hash,data:tombstone}]]);
 const cache={get:async k=>memory.get(k),put:async(k,v)=>memory.set(k,v)};
 const writes=[];const drive={namespace:'private',list:async()=>[file],read:async()=>tombstone,create:async(kind,hash,record,key,parents)=>{writes.push({key,record});return {kind,hash,key,parents};}};
 const apply=async(k,expected,value)=>{assert.deepEqual(expected,old);data={...data,books:[value.data]};return true;};
 const result=await syncReadingRoom({drive,cache,records,apply});
 assert.equal(result.conflicts,0);assert.equal(data.books[0].deleted,true);
 assert.ok(!writes.some(w=>w.key===key&&!w.record.data.deleted));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createNotebookHistory,LOCAL_HISTORY_FORMAT} from '../storage.js';
const key='unbound-days-v1-account-a-history',otherKey='unbound-days-v1-account-b-history';
const base='2026-12-23T10:00:00Z';
const notebook=text=>({version:1,events:[],tasks:[],notes:[],settings:{},ink:{},entries:{text}});
const copy=(min,text)=>({time:new Date(Date.parse(base)+min*60000).toISOString(),data:notebook(text)});
function stores(){
 const local=new Map(),mirror=new Map(),writes=[],removes=[];
 const storage={getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v),removeItem:k=>{removes.push(k);local.delete(k);}};
 const read=async k=>structuredClone(mirror.get(k));
 const write=async(data,k,options)=>{writes.push({key:k,options});const existing=mirror.get(k);if((existing?.revision??null)!==options.expectedHistoryRevision)throw Object.assign(Error('Newer history'),{code:'newer_local_history'});mirror.set(k,structuredClone(data));};
 return {local,mirror,writes,removes,storage,read,write};
}
const envelope=(revision,records)=>({format:LOCAL_HISTORY_FORMAT,revision,records});
const titles=records=>records.map(r=>r.data.entries.text);
test('migration merges and verifies every legacy copy, dedups exact copies, preserves equal-time different content and scopes',async()=>{
 const s=stores(),a=copy(1,'A'),b=copy(2,'B'),c=copy(2,'C'),d=copy(3,'D'),other=copy(0,'Other private copy');
 s.local.set(key,JSON.stringify([a,b,c]));s.local.set(otherKey,JSON.stringify([other]));s.mirror.set(key,envelope('previous',[d,b]));
 const h=createNotebookHistory({key,...s}),records=await h.list();
 assert.deepEqual(titles(records),['D','B','C','A']);assert.deepEqual(s.mirror.get(key).records,records);
 assert.deepEqual(s.removes,[key]);assert.equal(s.local.get(otherKey),JSON.stringify([other]));
 assert.equal((await h.list()).length,4);assert.equal(s.writes.length,1,'no repeated migration writes');
});
test('queued snapshots capture before subsequent edits and keep the established five-copy retention',async()=>{
 const s=stores();let at=Date.parse(base),n=0;const h=createNotebookHistory({key,...s,now:()=>at,revision:()=>String(++n)}),data=notebook('');
 const saves=[];for(let i=0;i<7;i++){data.entries.text='writing '+i;saves.push(h.append(data));at+=60000;}
 data.entries.text='modified after capture';
 assert.deepEqual(await Promise.all(saves),Array(7).fill(true));await h.settled();assert.deepEqual(titles(await h.list()),['writing 6','writing 5','writing 4','writing 3','writing 2']);
 assert.equal(s.local.size,0,'large history is written only to IndexedDB');
});
test('a failed durable write or readback never retires the raw legacy bytes',async()=>{
 for(const failure of ['write','readback']){
  const s=stores(),record=copy(0,'legacy');const raw=JSON.stringify([record]);s.local.set(key,raw);let reads=0;
  const h=createNotebookHistory({key,...s,read:async k=>failure==='readback'&&++reads===2?undefined:s.read(k),write:failure==='write'?async()=>{throw Error('Full');}:s.write});
  assert.deepEqual(titles(await h.list()),['legacy']);assert.equal(s.local.get(key),raw);assert.equal(s.removes.length,0);
 }
});
test('legacy changed by another tab during migration is retained, then merged on next read',async()=>{
 const s=stores(),older=copy(0,'older'),newer=copy(1,'newer');
 s.local.set(key,JSON.stringify([older]));let changed=false;
 const h=createNotebookHistory({key,...s,write:async(...args)=>{await s.write(...args);if(!changed){changed=true;s.local.set(key,JSON.stringify([newer,older]));}}});
 assert.deepEqual(titles(await h.list()),['older']);assert(s.local.has(key),'not unchanged raw');
 assert.deepEqual(titles(await h.list()),['newer','older']);assert.equal(s.local.has(key),false);
});
test('newer concurrent mirror version is reconciled rather than overwritten',async()=>{
 const s=stores(),a=copy(0,'A'),b=copy(1,'B');s.local.set(key,JSON.stringify([a]));let race=true;
 const h=createNotebookHistory({key,...s,write:async(...args)=>{if(race){race=false;s.mirror.set(key,envelope('other-tab',[b]));}await s.write(...args);}});
 assert.deepEqual(titles(await h.list()),['B','A']);assert.equal(s.writes.length,2);
 assert.equal(s.local.has(key),false);
});
test('fallback reads available legacy copies; successful fallback snapshot is recoverable; unconfirmed snapshot is not presented as saved',async()=>{
 const s=stores(),a=copy(0,'legacy');s.local.set(key,JSON.stringify([a]));let fail=false;
 const h=createNotebookHistory({key,...s,read:async()=>{throw Error('Unavailable');},storage:{...s.storage,setItem:(...args)=>{if(fail)throw Error('Full');s.storage.setItem(...args);}},now:()=>Date.parse(base)+60000});
 assert.deepEqual(titles(await h.list()),['legacy']);assert.equal(await h.append(notebook('new')),true);assert.deepEqual(titles(await h.list()),['new','legacy']);
 fail=true;assert.equal(await h.append(notebook('unsaved')),false);assert.deepEqual(titles(await h.list()),['new','legacy']);
 const original=s.local.get(key);assert(original.includes('new'));assert.equal(s.removes.length,0);
});
test('malformed legacy bytes and unknown mirror versions are preserved; migration cannot overwrite either',async()=>{
 const s=stores();const raw='{"broken":';s.local.set(key,raw);s.mirror.set(key,{format:'future-history',records:[copy(0,'future')]});
 const h=createNotebookHistory({key,...s});
 assert.deepEqual(await h.list(),[]);assert.equal(await h.append(notebook('new')),false);
 assert.equal(s.local.get(key),raw);assert.equal(s.mirror.get(key).format,'future-history');assert.equal(s.writes.length,0);
});
test('migration does not prune a divergent valid legacy history merely because the mirror also contains copies',async()=>{
 const s=stores();s.local.set(key,JSON.stringify(Array.from({length:5},(_,i)=>copy(i,'local '+i))));
 s.mirror.set(key,envelope('existing',Array.from({length:5},(_,i)=>copy(i+5,'mirror '+i))));
 const h=createNotebookHistory({key,...s,now:()=>Date.parse(base)+600000});
 assert.equal((await h.list()).length,10);assert.equal(s.local.has(key),false);
 assert.equal(await h.append(notebook('fresh')),true);assert.equal((await h.list()).length,5);
});

import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
test('shared item undo and independent invitations',async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon; create role authenticated; create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');`);
 for(const n of ['202612140001_shared_notes','202612140002_shared_page_blocks','202612140003_shared_note_guests','202612140004_shared_note_delete','202612140005_shared_note_attachments','202612140006_shared_note_covers','202612150001_shared_entry_undo'])
  await db.exec(readFileSync(new URL('../supabase/migrations/'+n+'.sql',import.meta.url),'utf8'));
 const rpc=async(name,a,p)=>(await db.query('select public.unbound_shared_'+name+'($1,$2) data',[a,JSON.stringify(p)])).rows[0].data;
 const role=async(user)=>db.exec(`set role ${user?'authenticated':'anon'};set request.jwt.claim.sub='${user?'00000000-0000-0000-0000-00000000000'+user:''}';`);

 await role(1);
 const {id}=await rpc('note','create',{title:'Shared groceries'});
 const first=await rpc('note','invite',{id}),second=await rpc('note','invite',{id});
 await role(2);assert.equal((await rpc('note','join',{code:first.code,label:'First'})).id,id);
 await role(3);assert.equal((await rpc('note','join',{code:second.code,label:'Second'})).id,id);
 await assert.rejects(rpc('note','join',{code:first.code,label:'Again'}));
 const item=(await rpc('note','add',{id,kind:'text',body:'Hello'})).entry;
 const child=(await rpc('page_items','add_child',{id,parent:item,kind:'check',body:'Apples'})).entry;
 await assert.rejects(rpc('page_items','delete_entry',{id,entry:item,version:1,onlyItem:true}),{code:'40001'});
 const {receipt}=await rpc('page_items','delete_entry',{id,entry:item,version:1,withChildren:true});
 assert.equal((await rpc('note','read',{id})).entries.length,0);
 await rpc('page_items','restore_entry',{id,receipt});
 assert.equal((await rpc('note','read',{id})).entries.length,2);
 assert.equal((await rpc('page_items','details',{id})).parents[child],item);
 await assert.rejects(rpc('page_items','restore_entry',{id,receipt}));
 await assert.rejects(rpc('page_items','delete_entry',{id,entry:item,version:1,withChildren:true}),{code:'40001'});
 await role(1);const view=(await rpc('guest_link','create',{id,access:'view'})).token;
 await role(0);await assert.rejects(rpc('guest_items','delete_entry',{token:view,entry:child,version:2}),{code:'42501'});
 await role(1);const token=(await rpc('guest_link','create',{id,access:'edit'})).token;
 await role(0);
 assert.equal((await rpc('guest_items','read',{token})).entries.length,2);
 const removed=await rpc('guest_items','delete_entry',{token,entry:child,version:2});
 assert.equal((await rpc('guest_items','read',{token})).entries.length,1);
 await rpc('guest_items','restore_entry',{token,receipt:removed.receipt});
 const guestNew=await rpc('guest_items','add',{token,body:'Milk',kind:'check'});
 assert.ok(guestNew.entry);
 await assert.rejects(db.query('select * from unbound_shared.entry_undo'),{code:'42501'});
 }finally{await db.close();}
});

import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
test('cover creation is atomic, reads are access scoped, and revoked guests cannot fetch photos',async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon; create role authenticated; create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');`);
 for(const n of ['202612140001_shared_notes','202612140002_shared_page_blocks','202612140003_shared_note_guests','202612140004_shared_note_delete','202612140005_shared_note_attachments','202612140006_shared_note_covers'])
  await db.exec(readFileSync(new URL('../supabase/migrations/'+n+'.sql',import.meta.url),'utf8'));
 const rpc=async(name,a,p)=>(await db.query('select public.unbound_shared_'+name+'($1,$2) data',[a,JSON.stringify(p)])).rows[0].data;
 const role=async(user)=>db.exec(`set role ${user?'authenticated':'anon'};set request.jwt.claim.sub='${user?'00000000-0000-0000-0000-00000000000'+user:''}';`);
 const jpg='/9j/AAAAAAAAAAAA';
 await role(1);
 await assert.rejects(rpc('cover','create',{title:'Invalid cover',jpeg:'not an image'}),{code:'23514'});
 assert.equal((await rpc('note','list',{})).length,0);
 const {id}=await rpc('cover','create',{title:'Test cover',jpeg:jpg});
 const first=await rpc('cover','read',{id});assert.equal(first.jpeg,jpg);
 assert.equal((await rpc('cover','read',{id,revision:first.revision})).unchanged,true);
 const {token}=await rpc('guest_link','create',{id,access:'view'});
 await role(2);
 await assert.rejects(rpc('cover','read',{id}),{code:'42501'});
 await assert.rejects(rpc('cover','set',{id,jpeg:jpg}),{code:'42501'});
 await role(0);
 assert.equal((await rpc('cover','guest',{token})).jpeg,jpg);
 await assert.rejects(rpc('cover','remove',{id,token}),{code:'42501'});
 await assert.rejects(db.query('select * from unbound_shared.note_covers'),{code:'42501'});
 await role(1);
 await rpc('cover','remove',{id});assert.equal((await rpc('cover','read',{id})).jpeg,null);
 await rpc('cover','set',{id,jpeg:jpg});await rpc('guest_link','revoke',{id});
 await role(0);await assert.rejects(rpc('cover','guest',{token}),{code:'42501'});
 }finally{await db.close();}
});

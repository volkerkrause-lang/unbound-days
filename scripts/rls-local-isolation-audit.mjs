// Disposable, local-only SQL acceptance. No Supabase connector, hosted
// credentials, real notebook records, external requests or disk database.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
const repo=fileURLToPath(new URL('../',import.meta.url));
const migrations=path.join(repo,'supabase/migrations');
const db=new PGlite();
await db.exec(`
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role',true),'') $$;
grant usage on schema auth to anon,authenticated,service_role;
grant execute on all functions in schema auth to anon,authenticated,service_role;
grant usage on schema public to anon,authenticated,service_role;
-- Model permissive legacy Supabase default grants so migrations must explicitly remove them.
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;
`);
console.log('Postgres', (await db.query('select version()')).rows[0].version);
const migrationFiles=fs.readdirSync(migrations).filter(f=>f.endsWith('.sql')).sort();
for(const file of migrationFiles){
 try{const sql=fs.readFileSync(path.join(migrations,file),'utf8');await db.exec(sql); console.log('Applied',file,'sha256='+createHash('sha256').update(sql).digest('hex'))}catch(e){console.error('Failed migration',file,e.code||'',e.message);await db.close();process.exit(1)}
}
const rows=(await db.query("select n.nspname schema,c.relname name,c.relrowsecurity rls from pg_class c join pg_namespace n on c.relnamespace=n.oid where n.nspname in ('public','unbound_shared') and c.relkind='r' order by 1,2")).rows;
console.log('Tables',JSON.stringify(rows));


const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
let passed=0,failed=0;
async function test(name,fn){try{await fn();passed++;console.log('PASS',name)}catch(e){failed++;console.log('FAIL',name,e.code||'',e.message)}}
async function q(sql,params=[]){return (await db.query(sql,params)).rows}
async function scalar(sql,params=[]){return Object.values((await q(sql,params))[0]||{})[0]}
async function as(role,id,fn){
 await db.exec('reset role');
 await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role',$2,false)",[id||'',role]);
 await db.exec('set role '+role);
 try{return await fn()}finally{await db.exec('reset role')}
}
const aa=fn=>as('authenticated',A,fn), bb=fn=>as('authenticated',B,fn), anon=fn=>as('anon',null,fn);
const j=JSON.stringify;
async function denied(fn,code='42501'){let thrown;try{await fn()}catch(e){thrown=e}
 assert(thrown,'Expected denial but succeeded');if(code) assert.equal(thrown.code,code,thrown.message);return thrown}
async function rpc(name,action,p){return scalar('select public.'+name+'($1::text,$2::jsonb)',[action,j(p)])}
const notebook=(mark)=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'day:20261230':mark},ink:{},settings:{},trash:[],bookmarks:[]});
const questions=[{kind:'text',prompt:'Synthetic question'}],q2=[{...questions[0],required:true}];
const draft=(mark)=>({title:mark,intro:'Synthetic intro',questions:q2});
const ad=randomUUID(),bd=randomUUID();
let sa,sb,sa2,sa3,sb2,sb3,na,nb,enta,entb,pa,pb,undo,token,editToken,memberInvite;
const jpeg='/9j/AAAAAAABBBBB';
try{
 await db.query("insert into auth.users(id,email) values($1,'a@example.test'),($2,'b@example.test')",[A,B]);
 await test('All '+migrationFiles.length+' migrations applied; 20/20 expected application tables have RLS',async()=>{
   // A newly added or renamed table must receive explicit fixture, CRUD and
   // cascade tests. A coincidental matching count is not sufficient.
   const expected=['public.box_connections','public.google_connections','public.notebook_imports','public.notebook_learning_changes','public.notebooks','public.profiles','public.survey_answers','public.survey_drafts','public.surveys','unbound_shared.block_details','unbound_shared.entries','unbound_shared.entry_children','unbound_shared.entry_undo','unbound_shared.guest_links','unbound_shared.invites','unbound_shared.members','unbound_shared.note_covers','unbound_shared.notes','unbound_shared.page_settings','unbound_shared.pins'];
   assert.deepEqual(rows.map(r=>r.schema+'.'+r.name).sort(),expected.sort(),'Update access fixtures and cascade predicates when introducing an application table');
   assert(rows.every(r=>r.rls),'Row level security must be enabled on every application table');
 });
 await test('Owner-scoped notebook RPC create and import receipt',async()=>{
  const x=await aa(()=>scalar('select public.save_notebook($1::jsonb,0,$2::uuid,$3::text)',[j(notebook('A private')),randomUUID(),'a'.repeat(64)]));
  const y=await bb(()=>scalar('select public.save_notebook($1::jsonb,0,$2::uuid,$3::text)',[j(notebook('B private')),randomUUID(),'b'.repeat(64)]));assert.equal(x.revision,1);assert.equal(y.revision,1);
 });
 await test('Profile and notebook SELECT isolation in both directions',async()=>{
  for(const [f,id,marker] of [[aa,A,'A private'],[bb,B,'B private']]){
   assert.deepEqual((await f(()=>q('select id,role from public.profiles'))).map(r=>r.id),[id]);assert.equal(await f(()=>scalar('select public.has_unrestricted_access()')),false);
   const n=await f(()=>q('select user_id,data from public.notebooks'));assert.equal(n.length,1);assert.equal(n[0].user_id,id);assert.equal(n[0].data.entries['day:20261230'],marker);
  }
 });
 await test('Incremental patch/read RPC scoped to auth.uid with same record key',async()=>{
  for(const [f,mark] of [[aa,'A patch'],[bb,'B patch']]){
   assert.equal((await f(()=>scalar('select public.patch_learning_records($1::jsonb,1,$2::uuid)',[j({'day:20261230':mark}),randomUUID()]))).revision,2);
  }
  for(const [f,mark] of [[aa,'A patch'],[bb,'B patch']]){
   const changes=await f(()=>scalar('select public.read_learning_changes(1)'));assert.equal(changes.changes['day:20261230'],mark);
  }
 });
 await test('Google and Box service-role-only grants',async()=>{
  await as('service_role',null,async()=>{
    await db.query('insert into public.google_connections(user_id,google_sub,refresh_ciphertext) values($1,$2,$3),($4,$5,$6)',[A,'synthetic-a','synthetic-cipher-a',B,'synthetic-b','synthetic-cipher-b']);
    await db.query('insert into public.box_connections(user_id,refresh_ciphertext) values($1,$2),($3,$4)',[A,'synthetic-cipher-a',B,'synthetic-cipher-b']);
    assert.equal(Number(await scalar('select count(*) from public.google_connections')),2);
    assert.equal(Number(await scalar('select count(*) from public.box_connections')),2);
  });
  for(const f of [aa,bb,anon])for(const t of ['google_connections','box_connections','notebook_imports','notebook_learning_changes'])await denied(()=>f(()=>q('select * from public.'+t)));
 });
 await test('No direct INSERT UPDATE DELETE grants on all 20 tables for anon/auth roles',async()=>{
   const cols=await q("select table_schema as schema,table_name as name,column_name as col from information_schema.columns where ordinal_position=1 and table_schema in ('public','unbound_shared')");
   assert.equal(cols.length,rows.length);
   for(const r of cols){const fq=r.schema+'.'+r.name;for(const f of [aa,bb,anon]){
    await denied(()=>f(()=>q('insert into '+fq+' default values')));
    await denied(()=>f(()=>q('update '+fq+' set '+r.col+'='+r.col+' where false')));
    await denied(()=>f(()=>q('delete from '+fq+' where false')));
   }}
 });
 await test('Anonymous can neither read public tables nor any private shared schema; both auth users cannot read private schema',async()=>{
   for(const r of rows){
    const fq=r.schema+'.'+r.name;
    await denied(()=>anon(()=>q('select * from '+fq)));
    if(r.schema==='unbound_shared')for(const f of [aa,bb])await denied(()=>f(()=>q('select * from '+fq)));
   }
 });
 await test('Survey creation all three schema contracts and draft owner workspace',async()=>{
   for(const [f,mark,did] of [[aa,'A',ad],[bb,'B',bd]]){
    const id=await f(()=>scalar('select public.create_survey($1,$2,$3::jsonb)',[mark+' survey 1','Synthetic',j(questions)]));
    const id2=await f(()=>scalar('select public.create_survey_v2($1,$2,$3::jsonb)',[mark+' survey 2','Synthetic',j(q2)]));
    const id3=await f(()=>scalar('select public.create_survey_v3($1,$2,$3::jsonb,$4::jsonb,null,null,$5)',[mark+' survey 3','Synthetic',j(q2),j([null]),'Thanks']));
    if(f===aa){sa=id;sa2=id2;sa3=id3}else{sb=id;sb2=id2;sb3=id3}
    assert.equal(await f(()=>scalar('select public.save_survey_draft($1::uuid,0,$2::jsonb)',[did,j(draft(mark+' draft'))])),1);
   }
 });
 await test('Survey owner RLS restricts definitions and private drafts both directions',async()=>{
   for(const [f,ids,did,mark] of [[aa,[sa,sa2,sa3],ad,'A'],[bb,[sb,sb2,sb3],bd,'B']]){
    assert.deepEqual(new Set((await f(()=>q('select id,title,questions from public.surveys'))).map(r=>r.id)),new Set(ids));
    const drafts=await f(()=>q('select id,body from public.survey_drafts'));assert.equal(drafts.length,1);assert.equal(drafts[0].id,did);assert.equal(drafts[0].body.title,mark+' draft');
    await denied(()=>f(()=>q('select owner_id from public.surveys')));
   }
 });
 await test('Anonymous survey link may read open questions and submit (intended), never owner identity or answers',async()=>{
  for(const [suffix,id] of [['',sa],['_v2',sa2],['_v3',sa3],['',sb],['_v2',sb2],['_v3',sb3]]){
   const publicDef=await anon(()=>scalar('select public.read_shared_survey'+suffix+'($1::uuid)',[id]));assert(publicDef.questions);assert(!('owner_id'in publicDef));assert(!('answers'in publicDef));assert.equal(await anon(()=>scalar('select public.submit_survey'+suffix+'($1::uuid,$2::uuid,$3::jsonb)',[id,randomUUID(),j(['Synthetic response'])])),true);
  }
  await denied(()=>anon(()=>q('select survey_id,answers from public.survey_answers')));
 });
 await test('Survey responses visible only to owner (including through subquery RLS)',async()=>{
  for(const [f,ids] of [[aa,[sa,sa2,sa3]],[bb,[sb,sb2,sb3]]]){
   const rs=await f(()=>q('select survey_id,answers from public.survey_answers'));assert.deepEqual(new Set(rs.map(r=>r.survey_id)),new Set(ids));assert.equal(rs.length,3);
   await denied(()=>f(()=>q('select receipt from public.survey_answers')));
  }
 });
 await test('Cross-account survey close/archive/draft delete/edit are denied; own succeeds',async()=>{
  assert.equal(await bb(()=>scalar('select public.close_survey($1::uuid)',[sa])),null);
  assert.equal(await bb(()=>scalar('select public.set_survey_archived($1::uuid,true)',[sa])),null);
  assert.equal(await bb(()=>scalar('select public.delete_survey_draft($1::uuid,1)',[ad])),null);
  const err=await denied(()=>bb(()=>scalar('select public.save_survey_draft($1::uuid,1,$2::jsonb)',[ad,j(draft('B attack'))])),null);assert.match(err.message,/draft_conflict/);
  assert.equal(await aa(()=>scalar('select public.set_survey_archived($1::uuid,true)',[sa3])),true);
  assert.equal(await anon(()=>scalar('select public.read_shared_survey_v3($1::uuid)',[sa3])),null);
  const e=await denied(()=>anon(()=>scalar('select public.submit_survey_v3($1::uuid,$2::uuid,$3::jsonb)',[sa3,randomUUID(),j(['Synthetic reply'])])),null);assert.match(e.message,/survey_unavailable/);
 });
 await test('Shared note owner creation with private text/photo/child/cover for both accounts',async()=>{
  for(const [f,mark] of [[aa,'A'],[bb,'B']]){
   const n=(await f(()=>rpc('unbound_shared_note','create',{title:mark+' private note'}))).id;
   const ent=(await f(()=>rpc('unbound_shared_note','add',{id:n,body:mark+' text',kind:'text'}))).entry;
   const photo=(await f(()=>rpc('unbound_shared_page','attach',{id:n,title:mark+' photo',jpeg}))).entry;
   await f(()=>rpc('unbound_shared_page_items','add_child',{id:n,parent:ent,kind:'check',body:mark+' check'}));
   await f(()=>rpc('unbound_shared_page','settings',{id:n,mode:'note',subtitle:mark+' subtitle'}));
   await f(()=>rpc('unbound_shared_cover','set',{id:n,jpeg}));
   await f(()=>rpc('unbound_shared_note','pin',{id:n,mode:'daily'}));
   if(f===aa){na=n;enta=ent;pa=photo}else{nb=n;entb=ent;pb=photo}
  }
 });
 await test('Shared note list/read/page/photo/cover/delete/invitations unavailable to other account',async()=>{
  for(const [f,own,other,otherEnt,otherPhoto] of [[aa,na,nb,entb,pb],[bb,nb,na,enta,pa]]){
   const list=await f(()=>rpc('unbound_shared_note','list',{}));assert.deepEqual(list.map(r=>r.id),[own]);
   for(const [fn,action,p] of [
    ['unbound_shared_note','read',{id:other}],['unbound_shared_note','add',{id:other,body:'BOLA',kind:'text'}],
    ['unbound_shared_note','rename',{id:other,title:'BOLA'}],['unbound_shared_note','invite',{id:other}],
    ['unbound_shared_page','details',{id:other}],['unbound_shared_page','photo',{id:other,entry:otherPhoto}],
    ['unbound_shared_page','photo',{id:own,entry:otherPhoto}],['unbound_shared_page_items','details',{id:other}],
    ['unbound_shared_page_items','delete_entry',{id:other,entry:otherEnt,version:1}],
    ['unbound_shared_page_items','add_child',{id:own,parent:otherEnt,kind:'check',body:'BOLA'}],
    ['unbound_shared_cover','read',{id:other}],['unbound_shared_cover','set',{id:other,jpeg}],
    ['unbound_shared_guest_link','create',{id:other,access:'view'}]
   ])await denied(()=>f(()=>rpc(fn,action,p)));
   await denied(()=>f(()=>scalar('select public.unbound_shared_delete_note($1::uuid)',[other])));
  }
 });
 await test('Owner invitation grants deliberate membership only; owner-only functions stay protected',async()=>{
  memberInvite=(await aa(()=>rpc('unbound_shared_note','invite',{id:na}))).code;
  assert.equal((await bb(()=>rpc('unbound_shared_note','join',{code:memberInvite,label:'Synthetic B'}))).id,na);
  const member=await bb(()=>rpc('unbound_shared_note','read',{id:na}));assert.equal(member.owner,false);assert.equal(member.members.length,0);
  assert.equal((await bb(()=>rpc('unbound_shared_page','photo',{id:na,entry:pa}))).jpeg,jpeg);
  await denied(()=>bb(()=>rpc('unbound_shared_note','rename',{id:na,title:'BOLA'})));
  await denied(()=>bb(()=>rpc('unbound_shared_guest_link','create',{id:na,access:'edit'})));
  await denied(()=>bb(()=>rpc('unbound_shared_cover','remove',{id:na})));
  await denied(()=>bb(()=>rpc('unbound_shared_page','settings',{id:na,mode:'note',subtitle:'BOLA'})));
  await denied(()=>bb(()=>scalar('select public.unbound_shared_delete_note($1::uuid)',[na])));
  const canEdit=await bb(()=>rpc('unbound_shared_note','add',{id:na,body:'Invited edit',kind:'text'}));assert(canEdit.entry);
  await aa(()=>rpc('unbound_shared_note','removeMember',{id:na,member:B}));
  await denied(()=>bb(()=>rpc('unbound_shared_note','read',{id:na})));
  const reused=await denied(()=>bb(()=>rpc('unbound_shared_note','join',{code:memberInvite,label:'B'})),null);assert.match(reused.message,/Invalid or expired invitation/);
 });
 await test('Guest links enforce view/edit and token scope, including photos and cover; revoked links stop',async()=>{
  token=(await aa(()=>rpc('unbound_shared_guest_link','create',{id:na,access:'view'}))).token;
  assert.equal((await anon(()=>rpc('unbound_shared_guest_items','read',{token}))).title,'A private note');
  assert.equal((await anon(()=>rpc('unbound_shared_guest','photo',{token,entry:pa}))).jpeg,jpeg);
  await denied(()=>anon(()=>rpc('unbound_shared_guest','photo',{token,entry:pb})));
  await denied(()=>anon(()=>rpc('unbound_shared_guest','add',{token,kind:'text',body:'BOLA'})));
  assert.equal((await anon(()=>rpc('unbound_shared_cover','guest',{token}))).jpeg,jpeg);
  await denied(()=>anon(()=>rpc('unbound_shared_cover','set',{id:na,jpeg})));
  editToken=(await aa(()=>rpc('unbound_shared_guest_link','create',{id:na,access:'edit'}))).token;
  await denied(()=>anon(()=>rpc('unbound_shared_guest','read',{token})));
  assert((await anon(()=>rpc('unbound_shared_guest','add',{token:editToken,kind:'text',body:'Guest authorised edit'}))).saved);
  await denied(()=>anon(()=>rpc('unbound_shared_guest_items','add_child',{token:editToken,parent:entb,kind:'check',body:'BOLA'})));
  await aa(()=>rpc('unbound_shared_guest_link','revoke',{id:na}));
  await denied(()=>anon(()=>rpc('unbound_shared_guest','read',{token:editToken})));
  const exp=(await aa(()=>rpc('unbound_shared_guest_link','create',{id:na,access:'view'}))).token;
  await db.query("update unbound_shared.guest_links set expires_at=now()-interval '1 second' where note_id=$1",[na]);
  await denied(()=>anon(()=>rpc('unbound_shared_cover','guest',{token:exp})));
 });
 await test('Undo receipt scoped to note and access; cross-note restore fails',async()=>{
   const entry=(await aa(()=>rpc('unbound_shared_note','add',{id:na,kind:'text',body:'Temporary synthetic'}))).entry;
   undo=(await aa(()=>rpc('unbound_shared_page_items','delete_entry',{id:na,entry,version:1}))).receipt;
   const e=await denied(()=>bb(()=>rpc('unbound_shared_page_items','restore_entry',{id:nb,receipt:undo})),null);assert.match(e.message,/Undo is no longer available/);
   await denied(()=>bb(()=>rpc('unbound_shared_page_items','restore_entry',{id:na,receipt:undo})));
   assert.equal((await aa(()=>rpc('unbound_shared_page_items','restore_entry',{id:na,receipt:undo}))).id,na);
   const e2=await denied(()=>aa(()=>rpc('unbound_shared_page_items','restore_entry',{id:na,receipt:undo})),null);assert.match(e2.message,/Undo is no longer available/);
 });
 await test('Anonymous EXECUTE on SECURITY DEFINER functions limited to intentional shared-link endpoints',async()=>{
   const fs=await q("select p.proname name,has_function_privilege('anon',p.oid,'EXECUTE') anon from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and prosecdef order by p.proname");
   assert.deepEqual(fs.filter(r=>r.anon).map(r=>r.name),['read_shared_survey','read_shared_survey_v2','read_shared_survey_v3','submit_survey','submit_survey_v2','submit_survey_v3','unbound_shared_cover','unbound_shared_guest','unbound_shared_guest_items']);
   await denied(()=>anon(()=>scalar('select public.save_notebook($1::jsonb,0,$2::uuid)',[j(notebook('BOLA')),randomUUID()])));
 });
 await test('Delete synthetic A auth user cascades all A owned record families; B survives',async()=>{
   // Populate membership/pin in B note for A, all A dependent families including expired/unused invitations.
   const code=(await bb(()=>rpc('unbound_shared_note','invite',{id:nb}))).code;
   await aa(()=>rpc('unbound_shared_note','join',{code,label:'Synthetic A'}));
   await aa(()=>rpc('unbound_shared_note','pin',{id:nb,mode:'daily'}));
   await aa(()=>rpc('unbound_shared_note','invite',{id:na}));
   const entry=(await aa(()=>rpc('unbound_shared_note','add',{id:na,body:'Retired synthetic',kind:'text'}))).entry;
   await aa(()=>rpc('unbound_shared_page_items','delete_entry',{id:na,entry,version:1}));
   const priorMember=await db.query('select count(*) n from unbound_shared.members where user_id=$1',[A]);assert.equal(Number(priorMember.rows[0].n),1);
   await db.query('delete from auth.users where id=$1',[A]);
   for(const r of rows){
    const fq=r.schema+'.'+r.name;
    // Every table must have no A-owned or orphaned data. Check by foreign-key paths/actual identifiers.
    const predicates={
     'public.profiles':['id',A],'public.notebooks':['user_id',A],'public.notebook_imports':['user_id',A],
     'public.notebook_learning_changes':['user_id',A],'public.google_connections':['user_id',A],'public.box_connections':['user_id',A],
     'public.surveys':['owner_id',A],'public.survey_drafts':['owner_id',A],
     'public.survey_answers':['survey_id',sa],
     'unbound_shared.notes':['id',na],'unbound_shared.members':['user_id',A],'unbound_shared.pins':['user_id',A],
     'unbound_shared.entries':['note_id',na],'unbound_shared.invites':['note_id',na],'unbound_shared.guest_links':['note_id',na],
     'unbound_shared.page_settings':['note_id',na],'unbound_shared.note_covers':['note_id',na],'unbound_shared.entry_undo':['note_id',na],
     'unbound_shared.block_details':['entry_id',pa],'unbound_shared.entry_children':['parent_id',enta]
    };
    const [col,val]=predicates[fq];assert.equal(Number(await scalar('select count(*) from '+fq+' where '+col+'=$1',[val])),0,fq);
   }
   assert.equal(await bb(()=>scalar('select count(*) from public.notebooks')).then(Number),1);
   assert.equal(await bb(()=>scalar('select count(id) from public.surveys')).then(Number),3);
   assert.equal(await bb(()=>scalar('select count(survey_id) from public.survey_answers')).then(Number),3);
   assert.equal((await bb(()=>rpc('unbound_shared_note','list',{})))[0].id,nb);
   assert.equal((await bb(()=>rpc('unbound_shared_page','photo',{id:nb,entry:pb}))).jpeg,jpeg);
 });
 await test('Simulated stale A JWT after deletion cannot read A data / B shared note or recreate notebook',async()=>{
   assert.equal((await aa(()=>q('select id from public.profiles'))).length,0);
   assert.equal((await aa(()=>q('select user_id from public.notebooks'))).length,0);
   assert.equal(await aa(()=>scalar('select public.read_learning_changes(1)')),null);
   assert.deepEqual(await aa(()=>rpc('unbound_shared_note','list',{})),[]);
   await denied(()=>aa(()=>rpc('unbound_shared_note','read',{id:nb})));
   assert.equal((await denied(()=>aa(()=>scalar('select public.save_notebook($1::jsonb,0,$2::uuid)',[j(notebook('Stale A')),randomUUID()])),null)).code,'23503');
 });
 console.log('TOTAL',passed,'pass',failed,'fail');
 if(failed) process.exitCode=1;
}finally{await db.close()}

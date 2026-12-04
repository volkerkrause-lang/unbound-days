import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('archive and restore preserve replies, and timestamps apply only to new submissions',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;`);
  const owner='00000000-0000-4000-8000-000000000011',other='00000000-0000-4000-8000-000000000012';
  const assume=async(role,id='')=>{await db.exec('reset role;set role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);};
  const migrate=async name=>{await db.exec('reset role');await db.exec(await readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'));};
  const rows=(sql,args=[])=>db.query(sql,args).then(r=>r.rows);
  const val=async(sql,args=[])=>Object.values((await rows(sql,args))[0])[0];
  await db.query('insert into auth.users values ($1),($2)',[owner,other]);
  for(const name of ['202612040001_surveys.sql','202612040002_survey_drafts.sql','202612040003_survey_questions_v2.sql','202612040004_survey_routing.sql'])await migrate(name);
  await assume('authenticated',owner);
  const id=await val(`select public.create_survey('Archive test','', '[{"kind":"text","prompt":"Question"}]')`);
  const submit=(reply,n)=>val('select public.submit_survey($1,$2,$3)',[id,'00000000-0000-4000-8000-0000000000'+n,JSON.stringify([reply])]);
  await assume('anon');assert.equal(await submit('Before',31),true);
  await migrate('202612040005_survey_management.sql');
  await assume('anon');assert.equal(await submit('After',32),true);
  const archive=bool=>val('select public.set_survey_archived($1,$2)',[id,bool]);
  await assert.rejects(archive(true),/permission denied/);
  await assert.rejects(rows('select submitted_at from public.survey_answers'),/permission denied/);
  await assume('authenticated',other);
  assert.equal(await archive(true),null);
  assert.deepEqual(await rows('select submitted_at from public.survey_answers'),[]);
  await assume('authenticated',owner);
  assert.equal(await val('select public.survey_management_capability()'),1);
  const replies=await rows('select answers,submitted_at from public.survey_answers order by submitted_at nulls first');
  assert.deepEqual(replies.map(x=>x.answers),[['Before'],['After']]);
  assert.equal(replies[0].submitted_at,null);
  assert.ok(replies[1].submitted_at instanceof Date);
  assert.equal(await archive(true),true);
  const closed=await rows('select open,archived_at,responses from public.surveys where id=$1',[id]);
  assert.equal(closed[0].open,false);
  assert.equal(closed[0].responses,2);
  assert.ok(closed[0].archived_at instanceof Date);
  await assume('anon');
  assert.equal(await val('select public.read_shared_survey($1)',[id]),null);
  await assert.rejects(submit('Unavailable',33),/survey_unavailable/);
  assert.equal(await submit('Replayed',32),true,'retrying a prior receipt must not add a reply');
  await assume('authenticated',owner);
  assert.equal(await archive(false),true);
  assert.deepEqual(await rows('select open,archived_at,responses from public.surveys where id=$1',[id]),[{open:false,archived_at:null,responses:2}]);
  assert.deepEqual(await rows('select answers,submitted_at from public.survey_answers order by submitted_at nulls first'),replies);
 }finally{await db.close();}
});

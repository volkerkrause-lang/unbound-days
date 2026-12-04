import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('one setup bundle is reproducible, repeatable and preserves existing replies',async()=>{
 const bundled=await readFile(new URL('../docs/unbound-surveys-development-setup.sql',import.meta.url),'utf8');
 assert.equal(bundled,execFileSync(process.execPath,[new URL('../scripts/build-survey-setup.mjs',import.meta.url).pathname],{encoding:'utf8'}));
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;`);
  await assert.rejects(db.exec(bundled),/Original Unbound Surveys schema missing/);
  await db.exec('rollback');
  await db.exec(await readFile(new URL('../supabase/migrations/202612040001_surveys.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../supabase/migrations/202612040002_survey_drafts.sql',import.meta.url),'utf8'));
  const user='00000000-0000-4000-8000-000000000041';
  await db.query('insert into auth.users values ($1)',[user]);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);
  const {rows:[{id}]}=await db.query(`select public.create_survey('Existing survey','', '[{"kind":"text","prompt":"Existing question"}]') as id`);
  await db.query(`select public.submit_survey($1,'00000000-0000-4000-8000-000000000042','["Existing reply"]')`,[id]);
  await db.exec(bundled);
  await db.exec(bundled);
  assert.equal((await db.query('select public.survey_definition_contract() as contract')).rows[0].contract,3);
  assert.deepEqual((await db.query('select answers from public.survey_answers')).rows,[{answers:['Existing reply']}]);
  assert.equal((await db.query('select contract from public.surveys where id=$1',[id])).rows[0].contract,1);
 }finally{await db.close();}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('Surveys validate public submissions and isolate owner results and notebook identity',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$; grant usage on schema auth to authenticated,anon;`);
  const a='00000000-0000-4000-8000-000000000001',b='00000000-0000-4000-8000-000000000002';
  await db.query('insert into auth.users values ($1),($2)',[a,b]);
  await db.exec(await readFile(new URL('../supabase/migrations/202612040001_surveys.sql',import.meta.url),'utf8'));
  const assume=async(role,id='')=>{await db.exec('reset role; set role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);};
  await assume('authenticated',a);
  const q=[{kind:'choice',prompt:'Which?',options:['Red','Blue']},{kind:'rating',prompt:'Rate'},{kind:'text',prompt:'Why?'}];
  const create=(qs=q)=>db.query("select public.create_survey('Lunch survey','Pick one',$1) as id",[JSON.stringify(qs)]);
  await assert.rejects(create([{kind:'choice',prompt:'Which?',options:['Red','red']}]),/duplicate_options/);
  await assert.rejects(create([{kind:'rating',prompt:'Rate',private:'not public'}]),/invalid_question/);
  const id=(await create()).rows[0].id;
  const read=()=>db.query('select public.read_shared_survey($1) as data',[id]).then(r=>r.rows[0].data);
  const receipt='00000000-0000-4000-8000-000000000003',later='00000000-0000-4000-8000-000000000004';
  const submit=(answers,key=receipt)=>db.query('select public.submit_survey($1,$2,$3) as ok',[id,key,JSON.stringify(answers)]).then(r=>r.rows[0].ok);
  await assume('anon');
  await assert.rejects(create(),/permission denied/);
  assert.deepEqual(await read(),{title:'Lunch survey',intro:'Pick one',questions:q});
  await assert.rejects(db.query('select id from public.surveys'),/permission denied/);
  await assert.rejects(db.query('select answers from public.survey_answers'),/permission denied/);
  await assert.rejects(submit([2,5,'Correct type']),/invalid_answers/);
  await assert.rejects(submit([0,0,'Correct type']),/invalid_answers/);
  await assert.rejects(submit([0,5,'  ']),/invalid_answers/);
  assert.equal(await submit([0,5,'Nice']),true);
  assert.equal(await submit([0,5,'Nice']),true);
  await assume('authenticated',b);
  assert.equal((await db.query('select id from public.surveys')).rows.length,0);
  assert.equal((await db.query('select answers from public.survey_answers')).rows.length,0);
  assert.equal((await db.query('select public.close_survey($1) as ok',[id])).rows[0].ok,null);
  await assume('authenticated',a);
  assert.equal((await db.query('select responses from public.surveys')).rows[0].responses,1);
  assert.deepEqual((await db.query('select answers from public.survey_answers')).rows,[{answers:[0,5,'Nice']}]);
  assert.equal((await db.query('select public.close_survey($1) as ok',[id])).rows[0].ok,true);
  await assume('anon');
  assert.equal(await read(),null);
  await assert.rejects(submit([0,5,'Late'],later),/survey_unavailable/);
  assert.equal(await submit([0,5,'Nice']),true);
 }finally{await db.close();}
});

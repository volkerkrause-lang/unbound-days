import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('typed survey v2 validates input, keeps v1 submissions working and hides owner responses',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;`);
  const a='00000000-0000-4000-8000-000000000011',b='00000000-0000-4000-8000-000000000012',receipt='00000000-0000-4000-8000-000000000013';
  const val=async(sql,args=[])=>Object.values((await db.query(sql,args)).rows[0])[0];
  const assume=async(role,id='')=>{await db.exec('reset role;set role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);};
  const migrate=async name=>{await db.exec('reset role');await db.exec(await readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'));};
  await db.query('insert into auth.users values ($1),($2)',[a,b]);
  await migrate('202612040001_surveys.sql');
  await assume('authenticated',a);
  const legacy=await val(`select public.create_survey('Old','', '[{"kind":"text","prompt":"Why?"}]')`);
  await migrate('202612040002_survey_drafts.sql');
  await migrate('202612040003_survey_questions_v2.sql');
  await assume('authenticated',a);
  const qs=[
   {prompt:'Choose',kind:'multi',options:['A','B'],required:true},
   {prompt:'When?',kind:'date',required:false},
   {prompt:'How many?',kind:'number',required:false},
   {prompt:'Anything else?',kind:'short',required:false},
   {prompt:'Which?',kind:'select',options:['C','D'],required:true}
  ];
  const create=(data=qs)=>val("select public.create_survey_v2('Typed','Hello',$1)",[JSON.stringify(data)]);
  assert.equal(await val('select public.survey_definition_contract()'),2);
  await assert.rejects(create([{kind:'number',prompt:'broken',required:'false'}]),/invalid_question/);
  await assert.rejects(create([{kind:'short',prompt:'no',required:true,private:'not exposed'}]),/invalid_question/);
  const id=await create();
  assert.equal(await val('select contract from public.surveys where id=$1',[legacy]),1);
  await assume('anon');
  await assert.rejects(create(),/permission denied/);
  assert.equal(await val('select public.read_shared_survey($1)',[id]),null);
  assert.equal(await val('select public.read_shared_survey_v2($1)',[legacy]),null);
  assert.deepEqual(await val('select public.read_shared_survey_v2($1)',[id]),{title:'Typed',intro:'Hello',questions:qs,contract:2});
  const submit=(answers,s=id,fn='submit_survey_v2')=>val(`select public.${fn}($1,$2,$3)`,[s,receipt,JSON.stringify(answers)]);
  for(const bad of [[null,null,null,null,0],[[0,0],null,null,null,0],[[2],null,null,null,0],[[1],'2026-02-30',null,null,0],[[0],null,1e12,null,0],[[0],null,null,' ',0],[[0],null,null,null,2]])await assert.rejects(submit(bad),/invalid_answers/);
  await assert.rejects(submit(['Bad route'],id,'submit_survey'),/survey_unavailable/);
  await assert.rejects(submit(['Not public function'],legacy,'submit_survey_legacy_private'),/permission denied/);
  assert.equal(await submit(['v1 still works'],legacy,'submit_survey'),true);
  const good=[[1,0],null,0,'Typed reply',0];
  assert.equal(await submit(good),true);
  assert.equal(await submit(good),true);
  await assert.rejects(db.query('select answers from public.survey_answers'),/permission denied/);
  await assume('authenticated',b);
  assert.equal((await db.query('select answers from public.survey_answers')).rows.length,0);
  assert.equal(await val('select public.close_survey($1)',[id]),null);
  await assume('authenticated',a);
  assert.deepEqual(await val('select answers from public.survey_answers where survey_id=$1',[id]),good);
  assert.equal(await val('select responses from public.surveys where id=$1',[id]),1);
  assert.equal(await val('select public.close_survey($1)',[id]),true);
  await assume('anon');
  assert.equal(await val('select public.read_shared_survey_v2($1)',[id]),null);
 }finally{await db.close();}
});

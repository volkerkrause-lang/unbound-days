import {readFile} from 'node:fs/promises';
const root=new URL('../supabase/migrations/',import.meta.url);
const units=[
 ['202612040002_survey_drafts.sql',"to_regclass('public.survey_drafts') IS NULL"],
 ['202612040003_survey_questions_v2.sql',"to_regprocedure('public.create_survey_v2(text,text,jsonb)') IS NULL"],
 ['202612040004_survey_routing.sql',"to_regprocedure('public.create_survey_v3(text,text,jsonb,jsonb,timestamp with time zone,timestamp with time zone,text)') IS NULL"]
];
const out=[];
for(const [i,[name,missing]] of units.entries()){
 const sql=(await readFile(new URL(name,root),'utf8')).trim()
   .replace(/^begin;\s*/i,'').replace(/\s*commit;$/i,'');
 const dollar='\$part_'+i+'\$';
 if(sql.includes(dollar))throw Error('Bundle delimiter conflict: '+name);
 out.push('  -- '+name+'\n  if '+missing+' then\n    execute '+dollar+'\n'+sql+'\n'+dollar+';\n  end if;');
}
process.stdout.write(`-- Unbound Development only. Requires the original Surveys migration.
-- Adds private drafts, typed/optional questions, conditional logic and scheduling.
-- Does not delete surveys, answers or notebook content. Safe to re-run.
begin;
set local lock_timeout = '8s';
do $survey_setup$
begin
  if to_regclass('public.surveys') is null or to_regclass('public.survey_answers') is null
    or to_regprocedure('public.read_shared_survey(uuid)') is null then
    raise exception 'Original Unbound Surveys schema missing; stop and verify the selected project';
  end if;
${out.join('\n\n')}
end;
$survey_setup$;
commit;

-- Verification only. Expect contract 3 and drafts_ready true.
select public.survey_definition_contract() as survey_contract,
       to_regclass('public.survey_drafts') is not null as drafts_ready;
`);

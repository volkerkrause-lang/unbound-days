begin;

-- Definition contracts are fixed when published. This column defaults to the
-- legacy contract for existing rows and for the original create RPC.
alter table public.surveys
 add column contract smallint not null default 1 check(contract in (1,2));
grant select(contract) on public.surveys to authenticated;

alter function public.submit_survey(uuid,uuid,jsonb) rename to submit_survey_legacy_private;
revoke all on function public.submit_survey_legacy_private(uuid,uuid,jsonb) from public,anon,authenticated;
create function public.submit_survey(p_id uuid,p_receipt uuid,p_answers jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.surveys where id=p_id and contract=1) then raise exception 'survey_unavailable'; end if;
 return public.submit_survey_legacy_private(p_id,p_receipt,p_answers);
end;$$;

create or replace function public.read_shared_survey(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('title',title,'intro',intro,'questions',questions)
 from public.surveys where id=p_id and contract=1 and open and responses<250;
$$;

create function public.survey_definition_contract() returns integer
language sql stable set search_path='' as $$select 2;$$;

create function public.create_survey_v2(p_title text,p_intro text,p_questions jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); q jsonb; opt jsonb; k text; sid uuid;
begin
 if uid is null then raise exception 'authentication_required'; end if;
 if p_title is null or length(trim(p_title)) not between 1 and 120 or p_intro is null or length(p_intro)>600
  or jsonb_typeof(p_questions) is distinct from 'array' or octet_length(p_questions::text)>14000 then raise exception 'invalid_survey'; end if;
 if jsonb_array_length(p_questions) not between 1 and 12 then raise exception 'invalid_survey'; end if;
 for q in select value from jsonb_array_elements(p_questions) loop
  k:=q->>'kind';
  if jsonb_typeof(q) is distinct from 'object' or (q-'kind'-'prompt'-'options'-'required')<>'{}'::jsonb
   or jsonb_typeof(q->'kind') is distinct from 'string'
   or jsonb_typeof(q->'required') is distinct from 'boolean'
   or jsonb_typeof(q->'prompt') is distinct from 'string' or length(trim(q->>'prompt')) not between 1 and 180
   or k not in ('choice','select','multi','rating','text','short','number','date') then raise exception 'invalid_question'; end if;
  if k in ('choice','select','multi') then
   if jsonb_typeof(q->'options') is distinct from 'array' then raise exception 'invalid_options'; end if;
   if jsonb_array_length(q->'options') not between 2 and 6 then raise exception 'invalid_options'; end if;
   for opt in select value from jsonb_array_elements(q->'options') loop
    if jsonb_typeof(opt) is distinct from 'string' or length(trim(opt#>>'{}')) not between 1 and 60 then raise exception 'invalid_options'; end if;
   end loop;
   if (select count(distinct lower(trim(value))) from jsonb_array_elements_text(q->'options'))<>jsonb_array_length(q->'options') then raise exception 'duplicate_options'; end if;
  elsif q ? 'options' then raise exception 'invalid_options';
  end if;
 end loop;
 perform pg_advisory_xact_lock(hashtextextended('survey:'||uid::text,0));
 if (select count(*) from public.surveys where owner_id=uid)>=20 then raise exception 'survey_limit'; end if;
 insert into public.surveys(owner_id,title,intro,questions,contract) values(uid,trim(p_title),trim(p_intro),p_questions,2) returning id into sid;
 return sid;
end;$$;

create function public.read_shared_survey_v2(p_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('title',title,'intro',intro,'questions',questions,'contract',2)
 from public.surveys where id=p_id and contract=2 and open and responses<250;
$$;

create function public.submit_survey_v2(p_id uuid,p_receipt uuid,p_answers jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare s public.surveys%rowtype; i int; q jsonb; a jsonb; choice jsonb; k text; n int; raw text; seen int[];
begin
 if p_receipt is null or jsonb_typeof(p_answers) is distinct from 'array' or octet_length(p_answers::text)>9000 then raise exception 'invalid_answers'; end if;
 select * into s from public.surveys where id=p_id and contract=2 for update;
 if not found then raise exception 'survey_unavailable'; end if;
 if exists(select 1 from public.survey_answers where survey_id=p_id and receipt=p_receipt) then return true; end if;
 if not s.open or s.responses>=250 then raise exception 'survey_unavailable'; end if;
 if jsonb_array_length(s.questions)<>jsonb_array_length(p_answers) then raise exception 'invalid_answers'; end if;
 for i in 0..(jsonb_array_length(s.questions)-1) loop
  q:=s.questions->i; a:=p_answers->i; k:=q->>'kind'; raw:=a#>>'{}';
  if a='null'::jsonb then
   if (q->>'required')::boolean then raise exception 'invalid_answers'; end if;
   continue;
  end if;
  if k in ('text','short') then
   if jsonb_typeof(a) is distinct from 'string' or length(trim(raw)) not between 1 and (case when k='short' then 120 else 500 end) then raise exception 'invalid_answers'; end if;
  elsif k='date' then
   if jsonb_typeof(a) is distinct from 'string' or raw !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'invalid_answers'; end if;
   begin
    if to_char(raw::date,'YYYY-MM-DD')<>raw then raise exception 'invalid_answers'; end if;
   exception when invalid_datetime_format or datetime_field_overflow then raise exception 'invalid_answers';
   end;
  elsif k='number' then
   if jsonb_typeof(a) is distinct from 'number' then raise exception 'invalid_answers'; end if;
   if abs(raw::numeric)>1000000000 then raise exception 'invalid_answers'; end if;
  elsif k='multi' then
   if jsonb_typeof(a) is distinct from 'array' then raise exception 'invalid_answers'; end if;
   if jsonb_array_length(a) not between 1 and jsonb_array_length(q->'options') then raise exception 'invalid_answers'; end if;
   seen:='{}';
   for choice in select value from jsonb_array_elements(a) loop
    if jsonb_typeof(choice) is distinct from 'number' or (choice#>>'{}') !~ '^[0-5]$' then raise exception 'invalid_answers'; end if;
    n:=(choice#>>'{}')::int;
    if n>=jsonb_array_length(q->'options') or n=any(seen) then raise exception 'invalid_answers'; end if;
    seen:=array_append(seen,n);
   end loop;
  else
   if jsonb_typeof(a) is distinct from 'number' or raw !~ '^[0-5]$' then raise exception 'invalid_answers'; end if;
   n:=raw::int;
   if (k in ('choice','select') and n>=jsonb_array_length(q->'options')) or (k='rating' and n not between 1 and 5) then raise exception 'invalid_answers'; end if;
  end if;
 end loop;
 insert into public.survey_answers(survey_id,receipt,answers) values(p_id,p_receipt,p_answers);
 update public.surveys set responses=responses+1 where id=p_id;
 return true;
end;$$;

revoke all on function public.submit_survey(uuid,uuid,jsonb),public.survey_definition_contract(),public.create_survey_v2(text,text,jsonb),public.read_shared_survey_v2(uuid),public.submit_survey_v2(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.survey_definition_contract(),public.create_survey_v2(text,text,jsonb) to authenticated;
grant execute on function public.submit_survey(uuid,uuid,jsonb),public.read_shared_survey_v2(uuid),public.submit_survey_v2(uuid,uuid,jsonb) to anon,authenticated;
commit;

begin;
-- Separate from notebooks. Anonymous callers have no table privileges and can
-- only read an open questionnaire or submit a bounded response via its link.
create table public.surveys (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check (length(title) between 1 and 120),
 intro text not null check (length(intro)<=600),
 questions jsonb not null,
 open boolean not null default true,
 responses integer not null default 0 check(responses between 0 and 250),
 created_at timestamptz not null default now()
);
create index surveys_owner_created on public.surveys(owner_id,created_at desc);
create table public.survey_answers (
 survey_id uuid not null references public.surveys(id) on delete cascade,
 receipt uuid not null,
 answers jsonb not null,
 primary key(survey_id,receipt)
);
alter table public.surveys enable row level security;
alter table public.survey_answers enable row level security;
revoke all on public.surveys,public.survey_answers from public,anon,authenticated;
grant select(id,title,intro,questions,open,responses,created_at) on public.surveys to authenticated;
grant select(survey_id,answers) on public.survey_answers to authenticated;
create policy own_surveys on public.surveys for select to authenticated using(owner_id=(select auth.uid()));
create policy own_survey_answers on public.survey_answers for select to authenticated
 using(exists(select 1 from public.surveys s where s.id=survey_id));
create function public.create_survey(p_title text,p_intro text,p_questions jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); q jsonb; opt jsonb; qkind text; sid uuid;
begin
 if uid is null then raise exception 'authentication_required'; end if;
 if p_title is null or length(trim(p_title)) not between 1 and 120 or p_intro is null or length(p_intro)>600
  or jsonb_typeof(p_questions) is distinct from 'array' or octet_length(p_questions::text)>12000 then raise exception 'invalid_survey'; end if;
 if jsonb_array_length(p_questions) not between 1 and 12 then raise exception 'invalid_survey'; end if;
 for q in select value from jsonb_array_elements(p_questions) loop
  qkind:=q->>'kind';
  if jsonb_typeof(q) is distinct from 'object' or (q-'kind'-'prompt'-'options')<>'{}'::jsonb
   or jsonb_typeof(q->'prompt') is distinct from 'string' or length(trim(q->>'prompt')) not between 1 and 180
   or qkind is null or qkind not in ('choice','rating','text') then raise exception 'invalid_question'; end if;
  if qkind='choice' then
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
 insert into public.surveys(owner_id,title,intro,questions) values(uid,trim(p_title),trim(p_intro),p_questions) returning id into sid;
 return sid;
end;$$;
create function public.read_shared_survey(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('title',title,'intro',intro,'questions',questions)
 from public.surveys where id=p_id and open and responses<250;
$$;
create function public.submit_survey(p_id uuid,p_receipt uuid,p_answers jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare s public.surveys%rowtype; i int; q jsonb; a jsonb; k text; n int;
begin
 if p_receipt is null or jsonb_typeof(p_answers) is distinct from 'array' or octet_length(p_answers::text)>9000 then raise exception 'invalid_answers'; end if;
 select * into s from public.surveys where id=p_id for update;
 if not found then raise exception 'survey_unavailable'; end if;
 if exists(select 1 from public.survey_answers where survey_id=p_id and receipt=p_receipt) then return true; end if;
 if not s.open or s.responses>=250 then raise exception 'survey_unavailable'; end if;
 if jsonb_array_length(s.questions)<>jsonb_array_length(p_answers) then raise exception 'invalid_answers'; end if;
 for i in 0..(jsonb_array_length(s.questions)-1) loop
  q:=s.questions->i; a:=p_answers->i; k:=q->>'kind';
  if k='text' then
   if jsonb_typeof(a) is distinct from 'string' or length(trim(a#>>'{}')) not between 1 and 500 then raise exception 'invalid_answers'; end if;
  else
   if jsonb_typeof(a) is distinct from 'number' or (a#>>'{}') !~ '^[0-5]$' then raise exception 'invalid_answers'; end if;
   n:=(a#>>'{}')::int;
   if (k='choice' and n>=jsonb_array_length(q->'options')) or (k='rating' and n not between 1 and 5) then raise exception 'invalid_answers'; end if;
  end if;
 end loop;
 insert into public.survey_answers values(p_id,p_receipt,p_answers);
 update public.surveys set responses=responses+1 where id=p_id;
 return true;
end;$$;
create function public.close_survey(p_id uuid) returns boolean language sql security definer set search_path='' as $$
 update public.surveys set open=false where id=p_id and owner_id=auth.uid() returning true;
$$;
revoke all on function public.create_survey(text,text,jsonb),public.read_shared_survey(uuid),public.submit_survey(uuid,uuid,jsonb),public.close_survey(uuid) from public,anon,authenticated;
grant execute on function public.create_survey(text,text,jsonb),public.close_survey(uuid) to authenticated;
grant execute on function public.read_shared_survey(uuid),public.submit_survey(uuid,uuid,jsonb) to anon,authenticated;
commit;

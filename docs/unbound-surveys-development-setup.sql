-- Unbound Development only. Requires the original Surveys migration.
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
  -- 202612040002_survey_drafts.sql
  if to_regclass('public.survey_drafts') IS NULL then
    execute $part_0$
-- Additive owner workspace. Public links and response tables are unchanged.
create table public.survey_drafts (
 id uuid primary key,
 owner_id uuid not null references auth.users(id) on delete cascade,
 body jsonb not null check (jsonb_typeof(body)='object' and octet_length(body::text)<=16000),
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default now()
);
create index survey_drafts_owner_changed on public.survey_drafts(owner_id,updated_at desc);
alter table public.survey_drafts enable row level security;
revoke all on public.survey_drafts from public,anon,authenticated;
grant select(id,body,revision,updated_at) on public.survey_drafts to authenticated;
create policy own_survey_drafts on public.survey_drafts for select to authenticated using(owner_id=(select auth.uid()));

create function public.save_survey_draft(p_id uuid,p_expected integer,p_body jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); v integer;
begin
 if u is null then raise exception 'authentication_required'; end if;
 if p_id is null or p_expected is null or p_expected<0 or jsonb_typeof(p_body) is distinct from 'object' or octet_length(p_body::text)>16000
 or jsonb_typeof(p_body->'title') is distinct from 'string' or length(p_body->>'title')>120
 or jsonb_typeof(p_body->'intro') is distinct from 'string' or length(p_body->>'intro')>600
 or jsonb_typeof(p_body->'questions') is distinct from 'array'
 then raise exception 'invalid_draft'; end if;
 if jsonb_array_length(p_body->'questions') not between 1 and 12 then raise exception 'invalid_draft'; end if;
 if p_expected=0 then
   perform pg_advisory_xact_lock(hashtextextended('survey-draft:'||u::text,0));
   if (select count(*) from public.survey_drafts where owner_id=u)>=20 then raise exception 'draft_limit'; end if;
   insert into public.survey_drafts(id,owner_id,body) values(p_id,u,p_body)
    on conflict(id) do nothing returning revision into v;
 else
   update public.survey_drafts set body=p_body,revision=revision+1,updated_at=now()
    where id=p_id and owner_id=u and revision=p_expected returning revision into v;
 end if;
 if v is null then
   -- A lost HTTP confirmation can be retried without making another revision.
   select revision into v from public.survey_drafts where id=p_id and owner_id=u and revision=p_expected+1 and body=p_body;
   if v is null then raise exception 'draft_conflict'; end if;
 end if;
 return v;
end;$$;
create function public.delete_survey_draft(p_id uuid,p_expected integer)
returns boolean language sql security definer set search_path='' as $$
 delete from public.survey_drafts where id=p_id and owner_id=auth.uid() and revision=p_expected returning true;
$$;
revoke all on function public.save_survey_draft(uuid,integer,jsonb),public.delete_survey_draft(uuid,integer) from public,anon,authenticated;
grant execute on function public.save_survey_draft(uuid,integer,jsonb),public.delete_survey_draft(uuid,integer) to authenticated;
$part_0$;
  end if;

  -- 202612040003_survey_questions_v2.sql
  if to_regprocedure('public.create_survey_v2(text,text,jsonb)') IS NULL then
    execute $part_1$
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
$part_1$;
  end if;

  -- 202612040004_survey_routing.sql
  if to_regprocedure('public.create_survey_v3(text,text,jsonb,jsonb,timestamp with time zone,timestamp with time zone,text)') IS NULL then
    execute $part_2$
alter table public.surveys drop constraint surveys_contract_check;
alter table public.surveys
 add constraint surveys_contract_check check(contract in (1,2,3)),
 add column routing jsonb not null default '[]',
 add column opens_at timestamptz,
 add column closes_at timestamptz,
 add column thank_you text not null default '';
grant select(routing,opens_at,closes_at,thank_you) on public.surveys to authenticated;
create or replace function public.survey_definition_contract() returns integer
language sql stable set search_path='' as $$select 3;$$;

create function public.create_survey_v3(
 p_title text,p_intro text,p_questions jsonb,p_routing jsonb,
 p_opens_at timestamptz,p_closes_at timestamptz,p_thank_you text
) returns uuid language plpgsql security definer set search_path='' as $$
declare sid uuid; gate jsonb; i int; src int; opt int;
begin
 if auth.uid() is null then raise exception 'authentication_required'; end if;
 if p_thank_you is null or length(p_thank_you)>280 then raise exception 'invalid_survey_settings'; end if;
 if (p_opens_at is not null and not isfinite(p_opens_at)) or (p_closes_at is not null and not isfinite(p_closes_at))
 or (p_opens_at is not null and p_closes_at is not null and p_opens_at>=p_closes_at) then raise exception 'invalid_survey_dates'; end if;
 if jsonb_typeof(p_routing) is distinct from 'array' or octet_length(p_routing::text)>640 then raise exception 'invalid_routing'; end if;
 -- Validate the base questions and reserve the shared owner quota using v2.
 -- This insertion is private within the transaction, and rolls back on failure.
 sid:=public.create_survey_v2(p_title,p_intro,p_questions);
 if jsonb_array_length(p_routing)<>jsonb_array_length(p_questions) then raise exception 'invalid_routing'; end if;
 for i in 0..(jsonb_array_length(p_routing)-1) loop
  gate:=p_routing->i;
  if gate='null'::jsonb then continue; end if;
  if jsonb_typeof(gate) is distinct from 'object' or (gate-'source'-'option')<>'{}'::jsonb
   or jsonb_typeof(gate->'source') is distinct from 'number' or jsonb_typeof(gate->'option') is distinct from 'number'
   or (gate->>'source') !~ '^(0|[1-9]|1[01])$' or (gate->>'option') !~ '^[0-5]$' then raise exception 'invalid_routing'; end if;
  src:=(gate->>'source')::int; opt:=(gate->>'option')::int;
  if src>=i or (p_questions->src->>'kind') not in ('choice','select') or opt>=jsonb_array_length(p_questions->src->'options')
   then raise exception 'invalid_routing'; end if;
 end loop;
 update public.surveys set contract=3,routing=p_routing,opens_at=p_opens_at,closes_at=p_closes_at,thank_you=trim(p_thank_you) where id=sid and owner_id=auth.uid();
 return sid;
end;$$;

create function public.read_shared_survey_v3(p_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('title',title,'intro',intro,'questions',questions,'routing',routing,'thankYou',thank_you,'contract',3)
 from public.surveys where id=p_id and contract=3 and open and responses<250
  and (opens_at is null or now()>=opens_at) and (closes_at is null or now()<closes_at);
$$;

create function public.submit_survey_v3(p_id uuid,p_receipt uuid,p_answers jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare s public.surveys%rowtype; i int; q jsonb; a jsonb; choice jsonb; k text; n int; raw text; seen int[]; rule jsonb;
begin
 if p_receipt is null or jsonb_typeof(p_answers) is distinct from 'array' or octet_length(p_answers::text)>9000 then raise exception 'invalid_answers'; end if;
 select * into s from public.surveys where id=p_id and contract=3 for update;
 if not found then raise exception 'survey_unavailable'; end if;
 if exists(select 1 from public.survey_answers where survey_id=p_id and receipt=p_receipt) then return true; end if;
 if not s.open or s.responses>=250 or (s.opens_at is not null and now()<s.opens_at) or (s.closes_at is not null and now()>=s.closes_at) then raise exception 'survey_unavailable'; end if;
 if jsonb_array_length(s.questions)<>jsonb_array_length(p_answers) then raise exception 'invalid_answers'; end if;
 for i in 0..(jsonb_array_length(s.questions)-1) loop
  q:=s.questions->i; a:=p_answers->i; k:=q->>'kind'; raw:=a#>>'{}'; rule:=s.routing->i;
  if rule<>'null'::jsonb and (p_answers->((rule->>'source')::int)) is distinct from rule->'option' then
   if a is distinct from 'null'::jsonb then raise exception 'invalid_answers'; end if;
   continue;
  end if;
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

revoke all on function public.create_survey_v3(text,text,jsonb,jsonb,timestamptz,timestamptz,text),public.read_shared_survey_v3(uuid),public.submit_survey_v3(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.create_survey_v3(text,text,jsonb,jsonb,timestamptz,timestamptz,text) to authenticated;
grant execute on function public.read_shared_survey_v3(uuid),public.submit_survey_v3(uuid,uuid,jsonb) to anon,authenticated;
$part_2$;
  end if;
end;
$survey_setup$;
commit;

-- Verification only. Expect contract 3 and drafts_ready true.
select public.survey_definition_contract() as survey_contract,
       to_regclass('public.survey_drafts') is not null as drafts_ready;

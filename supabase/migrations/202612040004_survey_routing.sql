begin;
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
commit;

begin;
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
commit;

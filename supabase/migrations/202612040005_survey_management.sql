begin;

-- Reversible organisation only. There is no RPC for deleting published surveys
-- or their replies. Archiving closes the public link; restoring keeps it closed.
alter table public.surveys add column archived_at timestamptz;
alter table public.survey_answers add column submitted_at timestamptz;
-- Set the default separately so pre-upgrade rows remain explicitly undated.
alter table public.survey_answers alter column submitted_at set default statement_timestamp();
grant select(archived_at) on public.surveys to authenticated;
grant select(submitted_at) on public.survey_answers to authenticated;

create function public.survey_management_capability() returns integer
language sql stable set search_path='' as $$select 1;$$;

create function public.set_survey_archived(p_id uuid,p_archived boolean) returns boolean
language sql security definer set search_path='' as $$
 update public.surveys
 set archived_at=case when p_archived then coalesce(archived_at,now()) else null end,open=false
 where id=p_id and owner_id=auth.uid() and p_archived is not null
 returning true;
$$;

revoke all on function public.survey_management_capability(),public.set_survey_archived(uuid,boolean) from public,anon,authenticated;
grant execute on function public.survey_management_capability(),public.set_survey_archived(uuid,boolean) to authenticated;
commit;

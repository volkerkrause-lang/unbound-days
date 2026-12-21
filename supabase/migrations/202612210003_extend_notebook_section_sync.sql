begin;
-- Extend the same revision transport to exact changed notebook sections. No stored data migration.
create or replace function public.patch_learning_records(p_changes jsonb,p_expected_revision bigint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); n public.notebooks%rowtype; k text; v jsonb; next_data jsonb; change_keys text[]; entry_changes jsonb:='{}'::jsonb;
begin
 if uid is null then raise exception 'authentication_required'; end if;
 if p_request_id is null or p_expected_revision is null or p_expected_revision<1
    or jsonb_typeof(p_changes) is distinct from 'object' then raise exception 'invalid_learning_patch'; end if;
 if octet_length(p_changes::text)>10485760 then raise exception 'invalid_learning_patch'; end if;
 select array_agg(key order by key) into change_keys from jsonb_object_keys(p_changes) as key;
 if coalesce(cardinality(change_keys),0) not between 1 and 1000 then raise exception 'invalid_learning_patch'; end if;
 foreach k in array change_keys loop
  v:=p_changes->k;
  if k in ('$section:tasks','$section:events','$section:notes','$section:habits','$section:collections','$section:trash','$section:bookmarks')
     and jsonb_typeof(v)='array' then continue; end if;
  if k in ('$section:travel','$section:ink','$section:settings') and jsonb_typeof(v)='object' then continue; end if;
  if k ~ '^(?:(?:day|week|month|year|note|idea|form|shopping|savings|diy-workshop):[A-Za-z0-9_.:-]{1,250}|meal-planner:data)$'
     and jsonb_typeof(v)='string' then
   entry_changes:=entry_changes||jsonb_build_object(k,v); continue;
  end if;
  if k !~ '^learning:(deck|card|review):[A-Za-z0-9_-]{1,100}$'
     or jsonb_typeof(v) is distinct from 'object' or jsonb_typeof(v->'id') is distinct from 'string'
     or v->>'id' is distinct from split_part(k,':',3)
     or (v ? 'deleted' and jsonb_typeof(v->'deleted') is distinct from 'boolean') then
    raise exception 'invalid_learning_patch';
  end if;
  if k like 'learning:deck:%' and jsonb_typeof(v->'title') is distinct from 'string' then raise exception 'invalid_learning_patch'; end if;
  if k like 'learning:card:%' then
   if jsonb_typeof(v->'deck') is distinct from 'string' or coalesce(v->>'deck','') !~ '^[A-Za-z0-9_-]{1,100}$'
      or jsonb_typeof(v->'sides') is distinct from 'array' then raise exception 'invalid_learning_patch'; end if;
   if exists(select 1 from jsonb_array_elements(v->'sides') item where jsonb_typeof(item)<>'string') then raise exception 'invalid_learning_patch'; end if;
  end if;
  if k like 'learning:review:%' and (jsonb_typeof(v->'card') is distinct from 'string' or coalesce(v->>'card','') !~ '^[A-Za-z0-9_-]{1,100}$'
     or jsonb_typeof(v->'created') is distinct from 'number'
     or coalesce(v->>'rating','') not in ('again','hard','good','easy')) then raise exception 'invalid_learning_patch'; end if;
  entry_changes:=entry_changes||jsonb_build_object(k,v);
 end loop;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 select * into n from public.notebooks where user_id=uid for update;
 if n.user_id is null then raise exception 'revision_conflict'; end if;
 if n.last_request=p_request_id and exists(select 1 from public.notebook_learning_changes j where j.user_id=uid and j.revision=n.revision) then
   return jsonb_build_object('revision',n.revision);
 end if;
 if n.revision<>p_expected_revision or n.last_request=p_request_id then raise exception 'revision_conflict'; end if;
 -- JSON object concatenation changes only the listed stable record keys.
 next_data:=jsonb_set(n.data,array['entries'],(n.data->'entries')||entry_changes,false);
 foreach k in array change_keys loop
  if left(k,9)='$section:' then next_data:=jsonb_set(next_data,array[substring(k from 10)],p_changes->k,true);end if;
 end loop;
 if not public.valid_notebook(next_data) then raise exception 'invalid_notebook'; end if;
 update public.notebooks set data=next_data,revision=n.revision+1,last_request=p_request_id,updated_at=now()
  where user_id=uid returning revision into n.revision;
 insert into public.notebook_learning_changes(user_id,revision,keys) values(uid,n.revision,change_keys);
 -- This is a bounded cache of revision *keys*, not a deletion/tombstone history.
 -- A device older than the retained range must fetch the current full snapshot.
 delete from public.notebook_learning_changes j where j.user_id=uid and j.revision<=n.revision-256;
 return jsonb_build_object('revision',n.revision);
end;$$;
revoke all on function public.patch_learning_records(jsonb,bigint,uuid) from public,anon;
grant execute on function public.patch_learning_records(jsonb,bigint,uuid) to authenticated;

create or replace function public.read_learning_changes(p_base_revision bigint)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=auth.uid(); n public.notebooks%rowtype; journal_count bigint; changed jsonb;
begin
 if uid is null then raise exception 'authentication_required'; end if;
 if p_base_revision is null or p_base_revision<1 then return null; end if;
 -- STABLE uses one statement snapshot, so journal and notebook agree atomically.
 select * into n from public.notebooks where user_id=uid;
 if n.user_id is null or n.revision<=p_base_revision or n.revision-p_base_revision>256 then return null; end if;
 select count(*) into journal_count from public.notebook_learning_changes j
  where j.user_id=uid and j.revision>p_base_revision and j.revision<=n.revision;
 -- An older application or any non-pilot write creates a revision gap.
 if journal_count<>n.revision-p_base_revision then return null; end if;
 select jsonb_object_agg(k,case when left(k,9)='$section:' then n.data->substring(k from 10) else n.data->'entries'->k end) into changed
 from (select distinct unnest(j.keys) as k from public.notebook_learning_changes j
  where j.user_id=uid and j.revision>p_base_revision and j.revision<=n.revision) keys;
 if changed is null then return null; end if;
 -- Never return an unbounded "incremental" payload or missing record.
 if octet_length(changed::text)>10485760 or exists(select 1 from jsonb_each(changed) item where jsonb_typeof(item.value) not in ('object','string','array')) then return null; end if;
 return jsonb_build_object('base_revision',p_base_revision,'revision',n.revision,'changes',changed);
end;$$;
revoke all on function public.read_learning_changes(bigint) from public,anon;
grant execute on function public.read_learning_changes(bigint) to authenticated;
commit;

begin;
create table unbound_shared.guest_links (
 note_id uuid primary key references unbound_shared.notes(id) on delete cascade,
 token_hash bytea unique not null,
 access text not null check (access in ('view','edit')),
 expires_at timestamptz not null
);
alter table unbound_shared.guest_links enable row level security;
revoke all on unbound_shared.guest_links from public, anon, authenticated;

create function public.unbound_shared_guest_link(a text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare n uuid:=(p->>'id')::uuid; token text; link unbound_shared.guest_links;
begin
 if auth.uid() is null then raise exception 'Owner access required' using errcode='42501'; end if;
 perform 1 from unbound_shared.notes where id=n and owner_id=auth.uid() for update;
 if not found then raise exception 'Owner access required' using errcode='42501'; end if;
 if a='create' then
  token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  insert into unbound_shared.guest_links values(n,sha256(convert_to(token,'UTF8')),p->>'access',now()+interval '30 days')
   on conflict(note_id) do update set token_hash=excluded.token_hash,access=excluded.access,expires_at=excluded.expires_at
   returning * into link;
 elsif a='revoke' then
  delete from unbound_shared.guest_links where note_id=n;
 elsif a='status' then
  select * into link from unbound_shared.guest_links where note_id=n and expires_at>now();
 else raise exception 'Unknown link action';
 end if;
 return jsonb_build_object('access',link.access,'expires',link.expires_at,'token',token);
end;
$$;

create function public.unbound_shared_guest(a text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare h bytea; n uuid; permission text; eid uuid; affected int; val text;
begin
 if coalesce(p->>'token','') !~ '^[a-f0-9]{64}$' then
  raise exception 'This guest link is unavailable or has expired.' using errcode='42501';
 end if;
 h:=sha256(convert_to(p->>'token','UTF8'));
 select note_id,access into n,permission from unbound_shared.guest_links where token_hash=h and expires_at>now();
 if n is null then raise exception 'This guest link is unavailable or has expired.' using errcode='42501'; end if;
 if a in ('read','photo') then
  if a='photo' then
   select d.jpeg into val from unbound_shared.block_details d join unbound_shared.entries e on e.id=d.entry_id
    where e.note_id=n and d.entry_id=(p->>'entry')::uuid and d.block_type='photo';
   if not found then raise exception 'Photo not available.' using errcode='42501'; end if;
   return jsonb_build_object('jpeg',val);
  end if;
  return (select jsonb_build_object('title',s.title,'subtitle',coalesce(cfg.subtitle,''),'mode',coalesce(cfg.display_mode,'note'),
   'access',permission,'entries',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'body',e.body,'kind',e.kind,'done',e.done,'version',e.version,'block',d.block_type) order by e.created_at,e.id)
     from unbound_shared.entries e left join unbound_shared.block_details d on d.entry_id=e.id where e.note_id=n),'[]'::jsonb))
   from unbound_shared.notes s left join unbound_shared.page_settings cfg on cfg.note_id=s.id where s.id=n);
 end if;
 if a not in ('add','heading','attach','tick','edit') or a is null or permission<>'edit' then
  raise exception 'This link does not allow that action.' using errcode='42501';
 end if;
 perform 1 from unbound_shared.notes where id=n for update;
 perform 1 from unbound_shared.guest_links where note_id=n and token_hash=h and access='edit' and expires_at>clock_timestamp();
 if not found then raise exception 'This guest link is unavailable or has expired.' using errcode='42501'; end if;
 if a in ('add','heading','attach') then
  if (select count(*) from unbound_shared.entries where note_id=n)>=500 then raise exception 'This page has reached 500 entries.'; end if;
  if a='attach' and (select count(*) from unbound_shared.block_details d join unbound_shared.entries e on e.id=d.entry_id where e.note_id=n and d.block_type='photo')>=16 then
   raise exception 'This page has reached 16 photos.';
  end if;
  val:=btrim(case when a='add' then p->>'body' when a='attach' then coalesce(nullif(btrim(p->>'title'),''),'Photo') else p->>'title' end);
  if val is null or length(val) not between 1 and (case when a='add' then 2000 else 240 end) then raise exception 'Please enter a shorter, non-empty entry.'; end if;
  if a='add' and (p->>'kind' is null or p->>'kind' not in ('text','check')) then raise exception 'Choose note or checklist.'; end if;
  insert into unbound_shared.entries(note_id,body,kind) values(n,val,case when a='add' then p->>'kind' else 'text' end) returning id into eid;
  if a<>'add' then
   insert into unbound_shared.block_details values(eid,case when a='heading' then 'heading' else 'photo' end,case when a='attach' then p->>'jpeg' end);
  end if;
 elsif a='tick' then
  update unbound_shared.entries set done=(p->>'done')::boolean,version=version+1
   where note_id=n and id=(p->>'entry')::uuid and kind='check' and version=(p->>'version')::int;
  get diagnostics affected=row_count;
 elsif a='edit' then
  update unbound_shared.entries e set body=btrim(p->>'body'),version=e.version+1
   where e.note_id=n and e.id=(p->>'entry')::uuid and e.version=(p->>'version')::int
    and not exists(select 1 from unbound_shared.block_details d where d.entry_id=e.id);
  get diagnostics affected=row_count;
 end if;
 if a in ('edit','tick') and affected<>1 then raise exception 'This entry changed elsewhere. Please try again.' using errcode='40001'; end if;
 update unbound_shared.notes set updated_at=now() where id=n;
 return jsonb_build_object('saved',true);
end;
$$;
revoke all on function public.unbound_shared_guest_link(text,jsonb),public.unbound_shared_guest(text,jsonb) from public,anon,authenticated;
grant execute on function public.unbound_shared_guest_link(text,jsonb) to authenticated;
grant execute on function public.unbound_shared_guest(text,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
commit;

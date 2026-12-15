begin;
alter table unbound_shared.invites drop constraint invites_pkey;
alter table unbound_shared.invites add primary key (note_id,code_hash);
-- A short-lived, private undo receipt. Existing reads never return deleted entries.
create table unbound_shared.entry_undo (
 note_id uuid references unbound_shared.notes(id) on delete cascade,
 key_hash bytea primary key,
 expires_at timestamptz not null,
 snapshot jsonb not null
);
create index entry_undo_note on unbound_shared.entry_undo(note_id,expires_at);
alter table unbound_shared.entry_undo enable row level security;
revoke all on unbound_shared.entry_undo from public,anon,authenticated;

create function unbound_shared.change_entry(n uuid,a text,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare target uuid; ids uuid[]; receipt text; saved jsonb; parent uuid;
begin
 -- Both public callers have already authorised editing and hold the note lock.
 delete from unbound_shared.entry_undo where note_id=n and expires_at<=clock_timestamp();
 if a='delete_entry' then
  target:=(p->>'entry')::uuid;
  if not exists(select 1 from unbound_shared.entries where note_id=n and id=target and version=(p->>'version')::int) then
   raise exception 'This entry changed elsewhere. Refresh before removing it.' using errcode='40001';
  end if;
  select array_agg(e.id) into ids from unbound_shared.entries e where e.note_id=n and
    (e.id=target or exists(select 1 from unbound_shared.entry_children c where c.entry_id=e.id and c.parent_id=target));
  if coalesce((p->>'onlyItem')::boolean,false) and cardinality(ids)>1 then
   raise exception 'Someone added to this entry. It was not removed.' using errcode='40001';
  end if;
  if cardinality(ids)>1 and not coalesce((p->>'withChildren')::boolean,false) then
   raise exception 'This entry has attachments or checklist items. Review them before removing it.' using errcode='40001';
  end if;
  saved:=jsonb_build_object('entries',(select jsonb_agg(to_jsonb(e)) from unbound_shared.entries e where e.id=any(ids)),
   'blocks',coalesce((select jsonb_agg(to_jsonb(b)) from unbound_shared.block_details b where b.entry_id=any(ids)),'[]'),
   'children',coalesce((select jsonb_agg(to_jsonb(c)) from unbound_shared.entry_children c where c.entry_id=any(ids)),'[]'));
  receipt:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  delete from unbound_shared.entry_undo where key_hash in
   (select key_hash from unbound_shared.entry_undo where note_id=n order by expires_at desc offset 7);
  insert into unbound_shared.entry_undo values(n,sha256(convert_to(receipt,'UTF8')),clock_timestamp()+interval '5 minutes',saved);
  delete from unbound_shared.entries where note_id=n and id=any(ids);
 elsif a='restore_entry' then
  receipt:=p->>'receipt';
  if coalesce(receipt,'') !~ '^[a-f0-9]{64}$' then raise exception 'Undo is no longer available.'; end if;
  delete from unbound_shared.entry_undo where note_id=n and key_hash=sha256(convert_to(receipt,'UTF8')) and expires_at>clock_timestamp() returning snapshot into saved;
  if saved is null then raise exception 'Undo is no longer available.'; end if;
  if (select count(*) from unbound_shared.entries where note_id=n)+jsonb_array_length(saved->'entries')>500 or
   (select count(*) from unbound_shared.entries e join unbound_shared.block_details b on e.id=b.entry_id where e.note_id=n and b.block_type='photo')+
   (select count(*) from jsonb_array_elements(saved->'blocks') b where b->>'block_type'='photo')>16 then
   raise exception 'There is not enough room on this page to undo that removal.';
  end if;
  for parent in select (c->>'parent_id')::uuid from jsonb_array_elements(saved->'children') c loop
   if not exists(select 1 from unbound_shared.entries e where e.note_id=n and e.id=parent) and
      not exists(select 1 from jsonb_array_elements(saved->'entries') e where (e->>'id')::uuid=parent) then
    raise exception 'Restore the parent note before restoring its checklist item.' using errcode='40001';
   end if;
  end loop;
  insert into unbound_shared.entries(id,note_id,body,kind,done,version,created_at)
   select x.id,n,x.body,x.kind,x.done,x.version+1,x.created_at from jsonb_populate_recordset(null::unbound_shared.entries,saved->'entries') x;
  insert into unbound_shared.block_details select * from jsonb_populate_recordset(null::unbound_shared.block_details,saved->'blocks');
  insert into unbound_shared.entry_children select * from jsonb_populate_recordset(null::unbound_shared.entry_children,saved->'children');
 else raise exception 'Unknown entry action';
 end if;
 update unbound_shared.notes set updated_at=now() where id=n;
 return jsonb_build_object('id',n,'receipt',case when a='delete_entry' then receipt end);
end;
$$;
revoke all on function unbound_shared.change_entry(uuid,text,jsonb) from public,anon,authenticated;

create or replace function public.unbound_shared_note(a text,p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 u uuid := auth.uid();
 n uuid;
 own boolean;
 token text;
 change_count int; eid uuid;
 begin
 if u is null then raise exception 'Sign in to use shared notes' using errcode='42501'; end if;
 if a='list' then
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.updated_at desc, x.id) from
   (select s.id,s.title,s.updated_at,(s.owner_id=u) as owner,pin.mode,pin.day
    from unbound_shared.notes s left join unbound_shared.pins pin on pin.note_id=s.id and pin.user_id=u
    where s.owner_id=u or exists(select 1 from unbound_shared.members m where m.note_id=s.id and m.user_id=u)
    order by s.updated_at desc, s.id limit 250) x),'[]'::jsonb);
 end if;
 if a='create' then
  if (select count(*) from unbound_shared.notes s where s.owner_id=u)>=100 then raise exception 'You can own up to 100 shared notes'; end if;
  insert into unbound_shared.notes(owner_id,title) values(u,btrim(p->>'title')) returning id into n;
  return jsonb_build_object('id',n);
 end if;
 if a='join' then
  if coalesce(p->>'code','') !~ '^[a-f0-9]{64}$' then raise exception 'Invalid or expired invitation'; end if;
  select i.note_id into n from unbound_shared.invites i where i.code_hash=sha256(convert_to(p->>'code','UTF8')) and i.expires_at>now();
  if n is null then raise exception 'Invalid or expired invitation'; end if;
  perform 1 from unbound_shared.notes s where s.id=n for update;
  delete from unbound_shared.invites i where i.note_id=n and i.code_hash=sha256(convert_to(p->>'code','UTF8')) and i.expires_at>now() returning i.note_id into n;
  if n is null then raise exception 'Invalid or expired invitation'; end if;
  if not exists(select 1 from unbound_shared.notes s where s.id=n and s.owner_id=u) then
   insert into unbound_shared.members(note_id,user_id,label) values(n,u,btrim(p->>'label')) on conflict do nothing;
  end if;
  return jsonb_build_object('id',n);
 end if;
 n := (p->>'id')::uuid;
 -- A note row lock orders writes with access revocation for that note.
 select (s.owner_id=u) into own from unbound_shared.notes s
 where s.id=n and (s.owner_id=u or exists(select 1 from unbound_shared.members m where m.note_id=n and m.user_id=u))
 for update;
 if not found or (not own and not exists(select 1 from unbound_shared.members m where m.note_id=n and m.user_id=u)) then
  raise exception 'Shared note not available' using errcode='42501';
 end if;
 if a='read' then
  return (select jsonb_build_object('id',s.id,'title',s.title,'owner',own,
    'entries',coalesce((select jsonb_agg(to_jsonb(e) order by e.created_at,e.id) from unbound_shared.entries e where e.note_id=n),'[]'::jsonb),
    'members',case when own then coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'label',m.label) order by m.label) from unbound_shared.members m where m.note_id=n),'[]'::jsonb) else '[]'::jsonb end,
    'mode',pin.mode,'day',pin.day)
   from unbound_shared.notes s left join unbound_shared.pins pin on pin.note_id=s.id and pin.user_id=u where s.id=n);
 elsif a='add' then
  if (select count(*) from unbound_shared.entries e where e.note_id=n)>=500 then raise exception 'This note has reached 500 entries'; end if;
  insert into unbound_shared.entries(note_id,body,kind) values(n,btrim(p->>'body'),p->>'kind') returning id into eid;
 elsif a in ('edit','tick') then
  if a='edit' then
   update unbound_shared.entries e set body=btrim(p->>'body'),version=e.version+1 where e.note_id=n and e.id=(p->>'entry')::uuid and e.version=(p->>'version')::int;
  else
   update unbound_shared.entries e set done=(p->>'done')::boolean,version=e.version+1 where e.note_id=n and e.kind='check' and e.id=(p->>'entry')::uuid and e.version=(p->>'version')::int;
  end if;
  get diagnostics change_count=row_count;
  if change_count<>1 then raise exception 'This entry changed elsewhere. Refresh before editing again.' using errcode='40001'; end if;
 elsif a='pin' then
  if p->>'mode'='none' then delete from unbound_shared.pins pin where pin.note_id=n and pin.user_id=u;
  else insert into unbound_shared.pins(note_id,user_id,mode,day) values(n,u,p->>'mode',(p->>'day')::date)
   on conflict(note_id,user_id) do update set mode=excluded.mode,day=excluded.day;
  end if;
 elsif a in ('invite','cancelInvite','removeMember','rename') then
  if not own then raise exception 'Only the owner can do that' using errcode='42501'; end if;
  if a='invite' then
   token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
   delete from unbound_shared.invites i where i.note_id=n and i.expires_at<=clock_timestamp();
   if (select count(*) from unbound_shared.invites i where i.note_id=n)>=50 then raise exception 'Cancel unused invitations before creating more.'; end if;
   insert into unbound_shared.invites(note_id,code_hash,expires_at) values(n,sha256(convert_to(token,'UTF8')),now()+interval '7 days');
   return jsonb_build_object('code',token);
  elsif a='cancelInvite' then delete from unbound_shared.invites i where i.note_id=n;
  elsif a='removeMember' then
   delete from unbound_shared.members m where m.note_id=n and m.user_id=(p->>'member')::uuid;
   delete from unbound_shared.pins pin where pin.note_id=n and pin.user_id=(p->>'member')::uuid;
  else update unbound_shared.notes s set title=btrim(p->>'title') where s.id=n;
  end if;
 else raise exception 'Unknown shared note action';
 end if;
 if a in ('add','edit','tick','rename') then update unbound_shared.notes s set updated_at=now() where s.id=n; end if;
 return jsonb_build_object('id',n,'entry',eid);
end;
$$;
create or replace function public.unbound_shared_guest(a text,p jsonb) returns jsonb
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
 return jsonb_build_object('saved',true,'entry',eid);
end;
$$;
create or replace function public.unbound_shared_page_items(a text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare n uuid:=(p->>'id')::uuid; detail jsonb;
begin
 -- This existing RPC checks membership and locks the note before writing.
 detail:=public.unbound_shared_page('details',p);
 if a='details' then return detail||jsonb_build_object('parents',unbound_shared.child_map(n)); end if;
 if a in ('delete_entry','restore_entry') then return unbound_shared.change_entry(n,a,p); end if;
 if a='add_child' then return unbound_shared.add_child(n,p); end if;
 raise exception 'Unknown page item action';
end;
$$;
create or replace function public.unbound_shared_guest_items(a text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare n uuid; h bytea; v jsonb;
begin
 if a='read' then
  v:=public.unbound_shared_guest(a,p);
  select note_id into n from unbound_shared.guest_links where token_hash=sha256(convert_to(p->>'token','UTF8')) and expires_at>now();
  if n is null then raise exception 'This guest link is unavailable or has expired.' using errcode='42501'; end if;
  return v||jsonb_build_object('parents',unbound_shared.child_map(n));
 end if;
 if a not in ('add_child','delete_entry','restore_entry') then return public.unbound_shared_guest(a,p); end if;
 if coalesce(p->>'token','') !~ '^[a-f0-9]{64}$' then raise exception 'This guest link is unavailable or has expired.' using errcode='42501'; end if;
 h:=sha256(convert_to(p->>'token','UTF8'));
 select note_id into n from unbound_shared.guest_links where token_hash=h and access='edit' and expires_at>now();
 if n is null then raise exception 'This link does not allow editing.' using errcode='42501'; end if;
 perform 1 from unbound_shared.notes where id=n for update;
 perform 1 from unbound_shared.guest_links where note_id=n and token_hash=h and access='edit' and expires_at>clock_timestamp();
 if not found then raise exception 'This guest link is unavailable or has expired.' using errcode='42501'; end if;
 if a in ('delete_entry','restore_entry') then return unbound_shared.change_entry(n,a,p); end if;
 return unbound_shared.add_child(n,p);
end;
$$;
notify pgrst,'reload schema';
commit;

begin;
create table unbound_shared.entry_children (
 entry_id uuid primary key references unbound_shared.entries(id) on delete cascade,
 parent_id uuid not null references unbound_shared.entries(id) on delete cascade,
 check(entry_id<>parent_id)
);
create index entry_children_parent on unbound_shared.entry_children(parent_id);
alter table unbound_shared.entry_children enable row level security;
revoke all on unbound_shared.entry_children from public,anon,authenticated;
create function unbound_shared.child_map(n uuid) returns jsonb
language sql stable set search_path='' as $$
 select coalesce(jsonb_object_agg(c.entry_id,c.parent_id),'{}'::jsonb)
 from unbound_shared.entry_children c join unbound_shared.entries e on e.id=c.entry_id where e.note_id=n
$$;
create function unbound_shared.add_child(n uuid,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare parent uuid:=(p->>'parent')::uuid; child uuid; kind text:=p->>'kind'; val text;
begin
 if not exists(select 1 from unbound_shared.entries e where e.note_id=n and e.id=parent and e.kind='text'
  and not exists(select 1 from unbound_shared.block_details b where b.entry_id=e.id)
  and not exists(select 1 from unbound_shared.entry_children c where c.entry_id=e.id)) then
  raise exception 'Add attachments to a written note on this page.' using errcode='42501';
 end if;
 if (select count(*) from unbound_shared.entries where note_id=n)>=500 then raise exception 'This page has reached 500 entries.'; end if;
 if kind='photo' then
  if (select count(*) from unbound_shared.block_details d join unbound_shared.entries e on e.id=d.entry_id where e.note_id=n and d.block_type='photo')>=16 then
   raise exception 'This page has reached 16 photos.';
  end if;
  val:=coalesce(nullif(btrim(p->>'title'),''),'Photo');
  if length(val)>240 then raise exception 'Keep the caption within 240 characters.'; end if;
  insert into unbound_shared.entries(note_id,body,kind) values(n,val,'text') returning id into child;
  insert into unbound_shared.block_details values(child,'photo',p->>'jpeg');
 elsif kind='check' then
  val:=btrim(p->>'body');
  if val is null or length(val) not between 1 and 2000 then raise exception 'Enter a checklist item between 1 and 2,000 characters.'; end if;
  insert into unbound_shared.entries(note_id,body,kind) values(n,val,'check') returning id into child;
 else raise exception 'Choose a photo or a checklist item.';
 end if;
 insert into unbound_shared.entry_children values(child,parent);
 update unbound_shared.notes set updated_at=now() where id=n;
 return jsonb_build_object('id',n,'entry',child);
end;
$$;
revoke all on function unbound_shared.child_map(uuid),unbound_shared.add_child(uuid,jsonb) from public,anon,authenticated;
create function public.unbound_shared_page_items(a text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare n uuid:=(p->>'id')::uuid; detail jsonb;
begin
 -- This existing RPC checks membership and locks the note before writing.
 detail:=public.unbound_shared_page('details',p);
 if a='details' then return detail||jsonb_build_object('parents',unbound_shared.child_map(n)); end if;
 if a='add_child' then return unbound_shared.add_child(n,p); end if;
 raise exception 'Unknown page item action';
end;
$$;
create function public.unbound_shared_guest_items(a text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare n uuid; h bytea; v jsonb;
begin
 if a='read' then
  v:=public.unbound_shared_guest(a,p);
  select note_id into n from unbound_shared.guest_links where token_hash=sha256(convert_to(p->>'token','UTF8')) and expires_at>now();
  if n is null then raise exception 'This guest link is unavailable or has expired.' using errcode='42501'; end if;
  return v||jsonb_build_object('parents',unbound_shared.child_map(n));
 end if;
 if a<>'add_child' then return public.unbound_shared_guest(a,p); end if;
 if coalesce(p->>'token','') !~ '^[a-f0-9]{64}$' then raise exception 'This guest link is unavailable or has expired.' using errcode='42501'; end if;
 h:=sha256(convert_to(p->>'token','UTF8'));
 select note_id into n from unbound_shared.guest_links where token_hash=h and access='edit' and expires_at>now();
 if n is null then raise exception 'This link does not allow editing.' using errcode='42501'; end if;
 perform 1 from unbound_shared.notes where id=n for update;
 perform 1 from unbound_shared.guest_links where note_id=n and token_hash=h and access='edit' and expires_at>clock_timestamp();
 if not found then raise exception 'This guest link is unavailable or has expired.' using errcode='42501'; end if;
 return unbound_shared.add_child(n,p);
end;
$$;
revoke all on function public.unbound_shared_page_items(text,jsonb),public.unbound_shared_guest_items(text,jsonb) from public,anon,authenticated;
grant execute on function public.unbound_shared_page_items(text,jsonb) to authenticated;
grant execute on function public.unbound_shared_guest_items(text,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
commit;

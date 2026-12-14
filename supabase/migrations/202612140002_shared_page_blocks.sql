-- Add blocks and per-page display preferences without replacing shared notes.
create table unbound_shared.page_settings (
 note_id uuid primary key references unbound_shared.notes(id) on delete cascade,
 display_mode text not null check (display_mode in ('note','wish')),
 subtitle text not null default '' check(length(subtitle)<=240)
);
create table unbound_shared.block_details (
 entry_id uuid primary key references unbound_shared.entries(id) on delete cascade,
 block_type text not null check(block_type in ('heading','photo')),
 jpeg text,
 check ((block_type='photo')=(jpeg is not null)),
 check (jpeg is null or (octet_length(jpeg)<=245760 and jpeg ~ '^/9j/[A-Za-z0-9+/]*={0,2}$'))
);
alter table unbound_shared.page_settings enable row level security;
alter table unbound_shared.block_details enable row level security;
revoke all on unbound_shared.page_settings, unbound_shared.block_details from public, anon, authenticated;
create function public.unbound_shared_page(a text,p jsonb) returns jsonb
 language plpgsql security definer set search_path = '' as $$
declare u uuid:=auth.uid(); n uuid:=(p->>'id')::uuid; own boolean; eid uuid; v text;
begin
 if u is null then raise exception 'Sign in to use shared pages' using errcode='42501'; end if;
 select s.owner_id=u into own from unbound_shared.notes s
 where s.id=n and (s.owner_id=u or exists(select 1 from unbound_shared.members m where m.note_id=n and m.user_id=u))
 for update;
 if not found or (not own and not exists(select 1 from unbound_shared.members m where m.note_id=n and m.user_id=u)) then
  raise exception 'Shared page not available' using errcode='42501';
 end if;
 if a='details' then
  return jsonb_build_object(
   'mode',coalesce((select x.display_mode from unbound_shared.page_settings x where x.note_id=n),'note'),
   'subtitle',coalesce((select x.subtitle from unbound_shared.page_settings x where x.note_id=n),''),
   'blocks',coalesce((select jsonb_object_agg(d.entry_id,d.block_type) from unbound_shared.block_details d
     join unbound_shared.entries e on e.id=d.entry_id where e.note_id=n),'{}'::jsonb)
  );
 end if;
 if a='photo' then
  select d.jpeg into v from unbound_shared.block_details d join unbound_shared.entries e on e.id=d.entry_id
   where e.note_id=n and d.entry_id=(p->>'entry')::uuid and d.block_type='photo';
  if not found then raise exception 'Photo not available' using errcode='42501'; end if;
  return jsonb_build_object('jpeg',v);
 end if;
 if a='settings' then
  if not own then raise exception 'Only the owner can change page settings' using errcode='42501'; end if;
  insert into unbound_shared.page_settings values(n,p->>'mode',btrim(coalesce(p->>'subtitle','')))
   on conflict(note_id) do update set display_mode=excluded.display_mode,subtitle=excluded.subtitle;
 elsif a in ('heading','attach') then
  if (select count(*) from unbound_shared.entries e where e.note_id=n)>=500 then raise exception 'This page has reached 500 entries'; end if;
  if a='attach' and (select count(*) from unbound_shared.block_details d join unbound_shared.entries e on e.id=d.entry_id
    where e.note_id=n and d.block_type='photo')>=16 then raise exception 'This page has reached 16 photos'; end if;
  if a='heading' then v:=btrim(p->>'title');else v:=coalesce(nullif(btrim(p->>'title'),''),'Photo');end if;
  if length(v)>240 then raise exception 'Keep the heading or photo caption within 240 characters';end if;
  insert into unbound_shared.entries(note_id,body,kind) values(n,v,'text') returning id into eid;
  insert into unbound_shared.block_details values(eid,case when a='attach' then 'photo' else 'heading' end,case when a='attach' then p->>'jpeg' end);
 else raise exception 'Unknown shared page action';
 end if;
 update unbound_shared.notes s set updated_at=now() where s.id=n;
 return jsonb_build_object('id',n,'entry',eid);
end;
$$;
revoke all on function public.unbound_shared_page(text,jsonb) from public, anon, authenticated;
grant execute on function public.unbound_shared_page(text,jsonb) to authenticated;
notify pgrst,'reload schema';

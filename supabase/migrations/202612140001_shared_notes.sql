-- Additive, isolated shared notes. The user notebook and its sync are untouched.
create schema unbound_shared;
revoke all on schema unbound_shared from public, anon, authenticated;
create table unbound_shared.notes (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check (length(btrim(title)) between 1 and 120), updated_at timestamptz not null default now()
);
create table unbound_shared.members (
 note_id uuid references unbound_shared.notes(id) on delete cascade, user_id uuid references auth.users(id) on delete cascade,
 label text not null check (length(btrim(label)) between 1 and 60), primary key(note_id,user_id)
);
create table unbound_shared.entries (
 id uuid primary key default gen_random_uuid(), note_id uuid not null references unbound_shared.notes(id) on delete cascade,
 body text not null check (length(btrim(body)) between 1 and 2000), kind text not null check(kind in ('text','check')),
 done boolean not null default false, version integer not null default 1, created_at timestamptz not null default now()
);
create table unbound_shared.invites (
 note_id uuid primary key references unbound_shared.notes(id) on delete cascade, code_hash bytea unique not null,
 expires_at timestamptz not null
);
create table unbound_shared.pins (
 note_id uuid references unbound_shared.notes(id) on delete cascade, user_id uuid references auth.users(id) on delete cascade,
 mode text not null check(mode in ('daily','date')), day date,
 check ((mode='date')=(day is not null)), primary key(note_id,user_id)
);
create index shared_note_owner on unbound_shared.notes(owner_id);
create index shared_note_member on unbound_shared.members(user_id);
create index shared_note_entry on unbound_shared.entries(note_id,created_at,id);
create index shared_note_pin on unbound_shared.pins(user_id);
alter table unbound_shared.notes enable row level security;
alter table unbound_shared.members enable row level security;
alter table unbound_shared.entries enable row level security;
alter table unbound_shared.invites enable row level security;
alter table unbound_shared.pins enable row level security;
revoke all on all tables in schema unbound_shared from public, anon, authenticated;

create function public.unbound_shared_note(a text,p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 u uuid := auth.uid();
 n uuid;
 own boolean;
 token text;
 change_count int;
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
  insert into unbound_shared.entries(note_id,body,kind) values(n,btrim(p->>'body'),p->>'kind');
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
   insert into unbound_shared.invites(note_id,code_hash,expires_at) values(n,sha256(convert_to(token,'UTF8')),now()+interval '7 days')
    on conflict(note_id) do update set code_hash=excluded.code_hash,expires_at=excluded.expires_at;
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
 return jsonb_build_object('id',n);
end;
$$;
revoke all on function public.unbound_shared_note(text,jsonb) from public, anon, authenticated;
grant execute on function public.unbound_shared_note(text,jsonb) to authenticated;

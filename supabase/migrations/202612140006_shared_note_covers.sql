begin;
create table unbound_shared.note_covers(
 note_id uuid primary key references unbound_shared.notes(id) on delete cascade,
 jpeg text not null check (length(jpeg) between 16 and 245760 and jpeg ~ '^/9j/[A-Za-z0-9+/]*={0,2}$' and mod(length(jpeg),4)=0),
 revision uuid not null default gen_random_uuid()
);
alter table unbound_shared.note_covers enable row level security;
revoke all on unbound_shared.note_covers from public,anon,authenticated;

create function public.unbound_shared_cover(a text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare n uuid; cover unbound_shared.note_covers%rowtype; j text:=p->>'jpeg'; u uuid:=auth.uid(); t text:=p->>'token';
begin
 if a='guest' then
  if coalesce(t,'') !~ '^[a-f0-9]{64}$' then raise exception 'This guest link is unavailable.' using errcode='42501'; end if;
  select l.note_id into n from unbound_shared.guest_links l where l.token_hash=sha256(convert_to(t,'UTF8')) and l.expires_at>clock_timestamp();
  if n is null then raise exception 'This guest link is unavailable.' using errcode='42501'; end if;
 elsif a='create' then
  if u is null then raise exception 'Sign in to use Shared Notes.' using errcode='42501'; end if;
  n:=(public.unbound_shared_note('create',p-'jpeg')->>'id')::uuid;
  insert into unbound_shared.note_covers(note_id,jpeg) values(n,j);
  return jsonb_build_object('id',n);
 elsif a in ('read','set','remove') then
  n:=(p->>'id')::uuid;
  if a='read' then
   if u is null or not exists(select 1 from unbound_shared.notes s where s.id=n and (s.owner_id=u or exists(select 1 from unbound_shared.members m where m.note_id=n and m.user_id=u))) then
    raise exception 'Shared note not available.' using errcode='42501';
   end if;
  else
   perform 1 from unbound_shared.notes where id=n and owner_id=u for update;
   if not found then raise exception 'Only the note owner can change its cover.' using errcode='42501'; end if;
   if a='remove' then delete from unbound_shared.note_covers where note_id=n;
   else insert into unbound_shared.note_covers(note_id,jpeg) values(n,j)
     on conflict(note_id) do update set jpeg=excluded.jpeg,revision=gen_random_uuid();
   end if;
   return jsonb_build_object('id',n);
  end if;
 else raise exception 'Unknown cover action.';
 end if;
 select * into cover from unbound_shared.note_covers where note_id=n;
 if not found then return jsonb_build_object('revision',null,'jpeg',null); end if;
 if cover.revision::text=p->>'revision' then return jsonb_build_object('unchanged',true); end if;
 return jsonb_build_object('revision',cover.revision,'jpeg',cover.jpeg);
end;
$$;
revoke all on function public.unbound_shared_cover(text,jsonb) from public,anon,authenticated;
grant execute on function public.unbound_shared_cover(text,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
commit;

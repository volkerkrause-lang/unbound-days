begin;
create function public.unbound_shared_delete_note(note_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare removed uuid;
begin
 if auth.uid() is null then
  raise exception 'Only the owner can delete this note.' using errcode='42501';
 end if;
 delete from unbound_shared.notes n where n.id=note_id and n.owner_id=auth.uid() returning n.id into removed;
 if removed is null then
  raise exception 'This note no longer exists, or you are not its owner.' using errcode='42501';
 end if;
 return jsonb_build_object('deleted',true);
end;
$$;
revoke all on function public.unbound_shared_delete_note(uuid) from public,anon,authenticated;
grant execute on function public.unbound_shared_delete_note(uuid) to authenticated;
notify pgrst,'reload schema';
commit;

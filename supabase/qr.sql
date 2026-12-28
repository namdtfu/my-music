create table may_music.invites (
  digest text primary key,
  sealed text not null check (octet_length(sealed)=96),
  expires_at timestamptz not null default (now()+interval '3 minutes')
);
alter table may_music.invites enable row level security;
revoke all on may_music.invites from public, anon, authenticated;

create function public.may_music_invite(ticket text, operation text, envelope text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  identifier text;
  content text;
begin
  if ticket is null or ticket !~ '^[a-f0-9]{64}$' then raise exception 'Invalid ticket'; end if;
  identifier:=encode(sha256(convert_to(ticket,'UTF8')),'hex');
  delete from may_music.invites where expires_at<=now();
  if operation='issue' then
    perform pg_advisory_xact_lock(815349211);
    if (select count(*) from may_music.invites)>=200 then raise exception 'Too many invitations'; end if;
    insert into may_music.invites(digest,sealed) values(identifier,envelope);
    return jsonb_build_object('ok',true);
  elsif operation='claim' or operation='cancel' then
    delete from may_music.invites where digest=identifier and expires_at>now() returning sealed into content;
    return jsonb_build_object('ok',content is not null,'payload',case when operation='claim' then content else null end);
  elsif operation='status' then
    return jsonb_build_object('ok',exists(select 1 from may_music.invites where digest=identifier and expires_at>now()));
  end if;
  raise exception 'Invalid operation';
end $$;
revoke all on function public.may_music_invite(text,text,text) from public,anon,authenticated;
grant execute on function public.may_music_invite(text,text,text) to anon;

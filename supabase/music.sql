create schema may_music;
revoke all on schema may_music from public,anon,authenticated;
create table may_music.vault (
  owner_hash text primary key,
  payload text not null check(octet_length(payload) between 40 and 524288),
  revision integer not null default 1,
  updated_at timestamptz not null default now()
);
alter table may_music.vault enable row level security;
revoke all on may_music.vault from public,anon,authenticated;
create function public.may_music_sync(token text, known integer, replacement text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  identifier text;
  doc may_music.vault%rowtype;
begin
  if token is null or token !~ '^[a-f0-9]{64}$' or known is null or known<0 then
    raise exception 'Invalid request';
  end if;
  identifier:=encode(sha256(convert_to(token,'UTF8')),'hex');
  if replacement is not null then
    if known=0 then
      perform pg_advisory_xact_lock(815349210);
      if (select count(*) from may_music.vault)>=100 then raise exception 'Capacity reached'; end if;
      insert into may_music.vault(owner_hash,payload) values(identifier,replacement)
        on conflict do nothing returning * into doc;
    else
      update may_music.vault set payload=replacement,revision=revision+1,updated_at=now()
        where owner_hash=identifier and revision=known returning * into doc;
    end if;
    if doc.revision is null then return jsonb_build_object('conflict',true); end if;
    return jsonb_build_object('revision',doc.revision);
  end if;
  select * into doc from may_music.vault where owner_hash=identifier;
  return jsonb_build_object('revision',coalesce(doc.revision,0),'payload',case when doc.revision<>known then doc.payload else null end);
end $$;
revoke all on function public.may_music_sync(text,integer,text) from public,anon,authenticated;
grant execute on function public.may_music_sync(text,integer,text) to anon;

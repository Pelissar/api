-- EXE AI: private, tenant-scoped staff profile photos.
-- Only authenticated, active corporate administrators and attendants may read.
-- A staff member may upload/remove only their own image. No public URLs.
begin;
create table luiza_private.exe_staff_avatars (
  user_id uuid primary key references public.luiza_accounts(user_id) on delete cascade,
  tenant_id text not null references public."Tenant"(id) on delete cascade,
  photo text not null check (char_length(photo) between 4 and 64000),
  updated_at timestamptz not null default now()
);
alter table luiza_private.exe_staff_avatars enable row level security;
revoke all on table luiza_private.exe_staff_avatars from public, anon, authenticated, service_role;
create index exe_staff_avatars_tenant_idx on luiza_private.exe_staff_avatars(tenant_id);

create function luiza_private.exe_staff_avatar(p_action text, p_photo text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  tid text;
  raw bytea;
begin
  if uid is null then
    raise exception 'EXE_STAFF_AVATAR_DENIED' using errcode='42501';
  end if;
  select a.tenant_id into tid
    from public.luiza_accounts a
    join auth.users u on u.id=a.user_id
    join public."Tenant" t on t.id=a.tenant_id
    where a.user_id=uid and a.active and a.role in ('admin','team')
      and t."isActive" and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until<=now())
      and not exists (select 1 from luiza_private.exe_platform_owners o where o.user_id=uid);
  if tid is null then
    raise exception 'EXE_STAFF_AVATAR_DENIED' using errcode='42501';
  end if;

  if p_action='list' then
    return coalesce((select jsonb_agg(jsonb_build_object('user_id',x.user_id,'photo',x.photo) order by x.user_id)
      from (
        select v.user_id,v.photo
        from luiza_private.exe_staff_avatars v
        join public.luiza_accounts a on a.user_id=v.user_id and a.tenant_id=v.tenant_id
        join auth.users u on u.id=a.user_id
        where v.tenant_id=tid and a.active and a.role in ('admin','team')
          and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now())
          and not exists (select 1 from luiza_private.exe_platform_owners o where o.user_id=a.user_id)
        order by v.user_id limit 16
      ) x),'[]'::jsonb);
  elsif p_action='set' then
    if p_photo is null or char_length(p_photo) not between 4 and 64000
       or mod(char_length(p_photo),4)<>0 or p_photo !~ '^[A-Za-z0-9+/]+={0,2}$' then
      raise exception 'EXE_STAFF_AVATAR_INVALID' using errcode='22023';
    end if;
    raw:=decode(p_photo,'base64');
    if octet_length(raw) not between 100 and 48000
       or substring(raw from 1 for 3)<>decode('ffd8ff','hex')
       or substring(raw from octet_length(raw)-1 for 2)<>decode('ffd9','hex')
       or replace(encode(raw,'base64'),chr(10),'')<>p_photo then
      raise exception 'EXE_STAFF_AVATAR_INVALID' using errcode='22023';
    end if;
    insert into luiza_private.exe_staff_avatars(user_id,tenant_id,photo,updated_at)
      values(uid,tid,p_photo,now())
      on conflict(user_id) do update set tenant_id=excluded.tenant_id,photo=excluded.photo,updated_at=excluded.updated_at;
    return jsonb_build_object('ok',true);
  elsif p_action='remove' then
    delete from luiza_private.exe_staff_avatars where user_id=uid and tenant_id=tid;
    return jsonb_build_object('ok',true);
  else
    raise exception 'EXE_STAFF_AVATAR_INVALID' using errcode='22023';
  end if;
end;
$$;
revoke all on function luiza_private.exe_staff_avatar(text,text) from public,anon,authenticated,service_role;
grant execute on function luiza_private.exe_staff_avatar(text,text) to authenticated;

create function public.exe_staff_avatar(p_action text,p_photo text default null)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select luiza_private.exe_staff_avatar(p_action,p_photo);
$$;
revoke all on function public.exe_staff_avatar(text,text) from public,anon,authenticated,service_role;
grant execute on function public.exe_staff_avatar(text,text) to authenticated;
notify pgrst, 'reload schema';
commit;

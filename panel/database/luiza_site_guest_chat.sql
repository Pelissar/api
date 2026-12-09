begin;
alter table public.luiza_preferences add column auto_site_enabled boolean not null default false;
grant update(auto_site_enabled) on public.luiza_preferences to authenticated;
create table luiza_private.site_config(singleton boolean primary key default true check(singleton),tenant_id text not null references public."Tenant"(id) on delete restrict);
insert into luiza_private.site_config(tenant_id) select tenant_id from public.luiza_preferences where company_name='Pelissar Software';
do $$begin if (select count(*) from luiza_private.site_config)<>1 then raise exception 'Site tenant not unique';end if;end$$;
update public.luiza_preferences p set auto_site_enabled=true where p.tenant_id=(select tenant_id from luiza_private.site_config);
create table luiza_private.site_sessions(session_hash text primary key check(session_hash~'^[a-f0-9]{64}$'),thread_id uuid not null unique references public.luiza_threads(id) on delete cascade,created_at timestamptz not null default now());
create table luiza_private.site_usage(id uuid primary key references public.luiza_messages(id) on delete cascade,ip_hash text not null check(ip_hash~'^[a-f0-9]{64}$'),session_hash text not null references luiza_private.site_sessions(session_hash) on delete cascade,created_at timestamptz not null default now());
create index site_usage_ip_time on luiza_private.site_usage(ip_hash,created_at);
create index site_usage_session_time on luiza_private.site_usage(session_hash,created_at);
create index site_usage_time on luiza_private.site_usage(created_at);
create table luiza_private.site_jobs(source_id uuid primary key references public.luiza_messages(id) on delete cascade,thread_id uuid not null references public.luiza_threads(id) on delete cascade,state text not null default 'RUNNING' check(state in ('RUNNING','DONE','FAILED','CANCELLED')),created_at timestamptz not null default now());
create index site_jobs_thread on luiza_private.site_jobs(thread_id,created_at desc);
alter table luiza_private.site_config enable row level security;
alter table luiza_private.site_sessions enable row level security;
alter table luiza_private.site_usage enable row level security;
alter table luiza_private.site_jobs enable row level security;
revoke all on luiza_private.site_config,luiza_private.site_sessions,luiza_private.site_usage,luiza_private.site_jobs from public,anon,authenticated,service_role;
create function luiza_private.site_snapshot(p_thread uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('status',t.status,'sector',t.sector,'assigned_name',case when t.assigned_to is not null then t.assigned_name else null end,'paused',t.ai_paused,
 'messages',coalesce((select jsonb_agg(row_to_json(m) order by m.created_at,m.id) from (select id,author_name,author_role,body,created_at from public.luiza_messages where thread_id=t.id and not internal order by created_at desc,id desc limit 100)m),'[]'::jsonb))
 from public.luiza_threads t where t.id=p_thread
$$;
revoke all on function luiza_private.site_snapshot(uuid) from public,anon,authenticated,service_role;
create function luiza_private.site_chat(p_action text,p_hash text,p_ip text default null,p_id uuid default null,p_body text default null,p_human boolean default false,p_sector text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s luiza_private.site_sessions%rowtype;t public.luiza_threads%rowtype;j luiza_private.site_jobs%rowtype;tenant text;auto boolean;latest uuid;msg text;
begin
 if p_hash is null or p_hash!~'^[a-f0-9]{64}$' or p_action is null or p_action not in ('send','read','finish','fail') then raise exception 'SITE_INVALID';end if;
 if p_action='read' then
  select * into s from luiza_private.site_sessions where session_hash=p_hash;
  if not found then return jsonb_build_object('state','missing');end if;
  if s.created_at<=now()-interval '24 hours' then return jsonb_build_object('state','expired');end if;
  return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(s.thread_id));
 end if;
 perform pg_advisory_xact_lock(hashtextextended('luiza-site:'||p_hash,0));
 select * into s from luiza_private.site_sessions where session_hash=p_hash;
 if found then
  if s.created_at<=now()-interval '24 hours' then return jsonb_build_object('state','expired');end if;
  select * into t from public.luiza_threads where id=s.thread_id for update;
 elsif p_action<>'send' then return jsonb_build_object('state','missing');
 end if;
 if p_action='send' then
  msg:=case when p_human is true then 'Quero falar com um atendente humano.' else btrim(p_body) end;
  if p_ip is null or p_ip!~'^[a-f0-9]{64}$' or p_id is null or p_human is null or msg is null or length(msg) not between 1 and 1600 then raise exception 'SITE_INVALID';end if;
  if exists(select 1 from public.luiza_messages where id=p_id) then
   if t.id is null or not exists(select 1 from public.luiza_messages where id=p_id and thread_id=t.id and author_role='client' and body=msg) then raise exception 'SITE_CONFLICT';end if;
   return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id),'generate',false);
  end if;
  if t.id is not null and t.status in ('RESOLVED','CLOSED') then return jsonb_build_object('state','closed','chat',luiza_private.site_snapshot(t.id));end if;
  perform pg_advisory_xact_lock(hashtextextended('luiza-site-global',0));
  delete from luiza_private.site_usage where created_at<now()-interval '1 day';
  if (select count(*) from luiza_private.site_usage where created_at>now()-interval '1 hour')>=60
   or (select count(*) from luiza_private.site_usage)>=240
   or (select count(*) from luiza_private.site_usage where ip_hash=p_ip and created_at>now()-interval '10 minutes')>=10
   or (select count(*) from luiza_private.site_usage where ip_hash=p_ip)>=40
   or (select count(*) from luiza_private.site_usage where session_hash=p_hash)>=25 then return jsonb_build_object('state','limited');end if;
  select tenant_id into tenant from luiza_private.site_config where singleton;
  if tenant is null then raise exception 'SITE_NOT_CONFIGURED';end if;
  if t.id is null then
   insert into public.luiza_threads(tenant_id,customer_name,subject,channel,sector,status,ai_paused)
   values(tenant,'Visitante do site','Site institucional · Luiza','web','ATENDIMENTO','NEW',false) returning * into t;
   insert into luiza_private.site_sessions(session_hash,thread_id) values(p_hash,t.id);
   insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,'Site','created','Atendimento iniciado no site institucional.');
  end if;
  if t.tenant_id<>tenant or t.channel<>'web' or t.customer_id is not null then raise exception 'SITE_DENIED';end if;
  insert into public.luiza_messages(id,thread_id,author_name,author_role,body,internal,created_at) values(p_id,t.id,'Visitante do site','client',msg,false,greatest(clock_timestamp(),coalesce((select max(created_at)+interval '1 microsecond' from public.luiza_messages where thread_id=t.id),clock_timestamp())));
  insert into luiza_private.site_usage(id,ip_hash,session_hash) values(p_id,p_ip,p_hash);
  auto:=exists(select 1 from public.luiza_preferences where tenant_id=tenant and ai_enabled and auto_site_enabled);
  if t.assigned_to is null and t.sector='ATENDIMENTO' and (p_human or not auto) then
   update public.luiza_threads set sector='SUPORTE',ai_paused=true,status='TRANSFERRED',updated_at=now() where id=t.id;
   insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,'Site','transfer','Atendimento humano solicitado ou IA indisponível.');
   return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id),'generate',false);
  end if;
  update public.luiza_threads set status=case when sector<>'ATENDIMENTO' and assigned_to is null then 'TRANSFERRED' else 'OPEN' end,updated_at=now() where id=t.id;
  if auto and not p_human and t.sector='ATENDIMENTO' and not t.ai_paused and t.assigned_to is null then
   insert into luiza_private.site_jobs(source_id,thread_id) values(p_id,t.id);
   return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id),'generate',true,'tenant_id',tenant,'thread_id',t.id,'source_id',p_id);
  end if;
  return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id),'generate',false);
 end if;
 -- Finalization is scoped to an existing visitor session and an exact pending message.
 select * into j from luiza_private.site_jobs where source_id=p_id and thread_id=t.id and state='RUNNING' for update;
 if not found then return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id));end if;
 select id into latest from public.luiza_messages where thread_id=t.id and not internal order by created_at desc,id desc limit 1;
 if latest is distinct from p_id or t.ai_paused or t.assigned_to is not null or t.sector<>'ATENDIMENTO' or t.status in ('RESOLVED','CLOSED') or j.created_at<now()-interval '2 minutes' then
  update luiza_private.site_jobs set state='CANCELLED' where source_id=p_id;
  return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id));
 end if;
 auto:=exists(select 1 from public.luiza_preferences where tenant_id=t.tenant_id and ai_enabled and auto_site_enabled);
 if p_action='fail' or not auto then
  update luiza_private.site_jobs set state='FAILED' where source_id=p_id;
  update public.luiza_threads set sector='SUPORTE',ai_paused=true,status='TRANSFERRED',updated_at=now() where id=t.id;
  insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,'Site','transfer','Resposta automática indisponível; encaminhado para atendimento humano.');
  return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id));
 end if;
 if p_body is null or length(btrim(p_body)) not between 1 and 3000 or (p_sector is not null and p_sector not in ('FINANCEIRO','TECNICO','SUPORTE')) then raise exception 'SITE_INVALID';end if;
 insert into public.luiza_messages(thread_id,author_name,author_sector,author_role,body,created_at) values(t.id,'Luiza','ATENDIMENTO','ai',btrim(p_body),greatest(clock_timestamp(),coalesce((select max(created_at)+interval '1 microsecond' from public.luiza_messages where thread_id=t.id),clock_timestamp())));
 update public.luiza_threads set updated_at=now(),status=case when p_sector is null then 'WAITING' else 'TRANSFERRED' end,sector=coalesce(p_sector,sector),ai_paused=(p_sector is not null) where id=t.id;
 if p_sector is not null then insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,'Luiza','transfer','ATENDIMENTO → '||p_sector);end if;
 update luiza_private.site_jobs set state='DONE' where source_id=p_id;
 return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id));
end $$;
revoke all on function luiza_private.site_chat(text,text,text,uuid,text,boolean,text) from public,anon,authenticated,service_role;
grant execute on function luiza_private.site_chat(text,text,text,uuid,text,boolean,text) to service_role;
create function public.luiza_site_chat(p_action text,p_hash text,p_ip text default null,p_id uuid default null,p_body text default null,p_human boolean default false,p_sector text default null) returns jsonb language sql security invoker set search_path='' as $$select luiza_private.site_chat(p_action,p_hash,p_ip,p_id,p_body,p_human,p_sector)$$;
revoke all on function public.luiza_site_chat(text,text,text,uuid,text,boolean,text) from public,anon,authenticated,service_role;
grant execute on function public.luiza_site_chat(text,text,text,uuid,text,boolean,text) to service_role;
commit;
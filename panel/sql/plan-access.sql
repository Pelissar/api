-- Database entitlements and upgrade requests, scoped to authenticated membership.
create function luiza_private.tier(s text) returns int language sql immutable set search_path='' as $$
 select case s when 'essencial' then 1 when 'profissional' then 2 when 'empresarial' then 3 else 0 end
$$;
create function luiza_private.plan_seats(l int) returns int language sql immutable set search_path='' as $$
 select case l when 1 then 1 when 2 then 3 when 3 then 5 else 0 end
$$;
create function luiza_private.plan_level(t text) returns int language sql stable security definer set search_path='' as $$
 select coalesce((select luiza_private.tier(p.slug) from public.exe_company_plans c join public.exe_plans p on p.id=c.plan_id join public."Tenant" x on x.id=c.tenant_id and x."isActive" where c.tenant_id=t and c.status in ('SETUP','ACTIVE')),0)
$$;
create function luiza_private.plan_allowed(t text,l int) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.luiza_accounts a where a.user_id=auth.uid() and a.active and a.tenant_id=t and luiza_private.plan_level(t)>=l)
$$;
revoke all on function luiza_private.plan_allowed(text,int) from public,anon;
grant execute on function luiza_private.plan_allowed(text,int) to authenticated;
do $$
declare tab text;
begin
 foreach tab in array array['exe_customers','exe_proposals','luiza_catalog','luiza_stock_history','luiza_sectors'] loop
  execute format('create policy plan_required on public.%I as restrictive for all to authenticated using (luiza_private.plan_allowed(tenant_id,2)) with check (luiza_private.plan_allowed(tenant_id,2))',tab);
 end loop;
end $$;
create function luiza_private.plan_preferences() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if luiza_private.plan_level(new.tenant_id)<3 and
   (new.wa_audio_limit,new.wa_pdf_limit,new.wa_search_limit) is distinct from
   (old.wa_audio_limit,old.wa_pdf_limit,old.wa_search_limit) and
   greatest(new.wa_audio_limit,new.wa_pdf_limit,new.wa_search_limit)>0 then
  raise exception 'EXE_PLAN_REQUIRED' using errcode='42501';
 end if;
 return new;
end $$;
create trigger plan_preferences before update on public.luiza_preferences for each row execute function luiza_private.plan_preferences();
create function luiza_private.plan_contract() returns trigger language plpgsql security definer set search_path='' as $$
declare lvl int;
begin
 perform pg_advisory_xact_lock(hashtextextended('exe-team-seats:'||new.tenant_id,0));
 select luiza_private.tier(slug) into lvl from public.exe_plans where id=new.plan_id;
 if new.plan_id is not null and coalesce(lvl,0)=0 then raise exception 'EXE_UNKNOWN_PLAN';end if;
 if new.status<>'PAUSED' and new.plan_id is not null then
  if (select count(*) from public.luiza_accounts where tenant_id=new.tenant_id and active and role='team')>luiza_private.plan_seats(lvl) then raise exception 'EXE_TEAM_LIMIT';end if;
  if lvl=1 and exists(select from public.luiza_accounts where tenant_id=new.tenant_id and active and role='team' and sector<>'SUPORTE') then raise exception 'EXE_TEAM_SECTOR';end if;
 end if;
 return new;
end $$;
create trigger plan_contract before insert or update on public.exe_company_plans for each row execute function luiza_private.plan_contract();
create function luiza_private.plan_catalog_lock() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.slug is distinct from new.slug and (luiza_private.tier(old.slug)>0 or exists(select from public.exe_company_plans where plan_id=old.id)) then raise exception 'EXE_PLAN_SLUG';end if;
 return new;
end $$;
create trigger plan_catalog_lock before update of slug on public.exe_plans for each row execute function luiza_private.plan_catalog_lock();
create function luiza_private.plan_usage(t text,exclude_job uuid default null) returns int language sql volatile security definer set search_path='' as $$
 with period as (select date_trunc('month',now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' as start_at)
 select ( (select count(*) from luiza_private.wa_outbox o join public.luiza_threads h on h.id=o.thread_id cross join period d
   where h.tenant_id=t and o.kind='ai' and o.id is distinct from exclude_job and
    ((o.state='ACCEPTED' and o.updated_at>=d.start_at) or (o.state='RUNNING' and o.lease_until>now())))
 + (select count(*) from public.luiza_messages m join public.luiza_threads h on h.id=m.thread_id cross join period d
   where h.tenant_id=t and h.channel='web' and m.author_role='ai' and not m.internal and m.created_at>=d.start_at))::int
$$;
create function luiza_private.plan_room(t text,exclude_job uuid default null) returns boolean language plpgsql security definer set search_path='' as $$
declare quota int;
begin
 perform pg_advisory_xact_lock(hashtextextended('exe-quota:'||t,0));
 select p.monthly_replies into quota from public.exe_company_plans c join public.exe_plans p on p.id=c.plan_id where c.tenant_id=t and c.status='ACTIVE';
 return coalesce(quota,0)>0 and luiza_private.plan_level(t)>0 and luiza_private.plan_usage(t,exclude_job)<quota;
end $$;
create function luiza_private.plan_web_reply() returns trigger language plpgsql security definer set search_path='' as $$
declare tid text;
begin
 select tenant_id into tid from public.luiza_threads where id=new.thread_id and channel='web';
 if found and not luiza_private.plan_room(tid) then raise exception 'EXE_QUOTA' using errcode='23514';end if;
 return new;
end $$;
create trigger plan_web_reply before insert on public.luiza_messages for each row when(new.author_role='ai' and not new.internal) execute function luiza_private.plan_web_reply();
create table luiza_private.plan_requests(
 id uuid primary key default gen_random_uuid(), tenant_id text not null, actor uuid not null,
 previous uuid, target uuid not null, price numeric not null, quota int not null,
 status text not null default 'pending' check(status in ('pending','approved','declined','cancelled')),
 created_at timestamptz default now() not null, decided_at timestamptz, decided_by uuid
);
alter table luiza_private.plan_requests enable row level security;
revoke all on luiza_private.plan_requests from public,anon,authenticated;
create unique index plan_one_request on luiza_private.plan_requests(tenant_id) where status='pending';
create function public.exe_subscription(action text default 'read',ref uuid default null,expected_price numeric default null,expected_quota int default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); a public.luiza_accounts; c public.exe_company_plans; p public.exe_plans; dest public.exe_plans; r luiza_private.plan_requests; lvl int; tid text; owner_ok boolean:=luiza_private.exe_owner();
begin
 if uid is null then raise exception 'EXE_DENIED' using errcode='42501';end if;
 if action in ('queue','approve','decline') then
  if owner_ok is not true then raise exception 'EXE_DENIED' using errcode='42501';end if;
  if action='queue' then
   return (select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'company',x.name,'current',b.name,'target',z.name,'price',q.price,'quota',q.quota,'created',q.created_at) order by q.created_at),'[]'::jsonb)
    from luiza_private.plan_requests q join public."Tenant" x on x.id=q.tenant_id join public.exe_plans z on z.id=q.target left join public.exe_plans b on b.id=q.previous where q.status='pending');
  end if;
  select tenant_id into tid from luiza_private.plan_requests where id=ref;
 else
  select * into a from public.luiza_accounts where user_id=uid and active;
  if not found or owner_ok or (action<>'read' and a.role<>'admin') then raise exception 'EXE_DENIED' using errcode='42501';end if;
  tid:=a.tenant_id;
 end if;
 if action<>'read' then perform pg_advisory_xact_lock(hashtextextended('exe-upgrade:'||tid,0));perform 1 from public.exe_company_plans where tenant_id=tid for update; end if;
 select * into c from public.exe_company_plans where tenant_id=tid;
 select * into p from public.exe_plans where id=c.plan_id;
 lvl:=luiza_private.plan_level(tid);
 if action='read' then
  if a.role='client' then return jsonb_build_object('level',lvl,'status',c.status,'used',0,'quota',case when luiza_private.plan_room(tid) then 1 else 0 end);end if;
  select * into r from luiza_private.plan_requests where tenant_id=tid order by created_at desc limit 1;
  return jsonb_build_object('level',lvl,'seats',luiza_private.plan_seats(lvl),'name',p.name,'status',c.status,'quota',p.monthly_replies,'used',luiza_private.plan_usage(tid),
   'price',case when a.role='admin' then p.monthly_price end,'request',case when a.role='admin' and r.id is not null then jsonb_build_object('id',r.id,'name',(select name from public.exe_plans where id=r.target),'state',r.status) end,
   'options',case when a.role='admin' and c.status='ACTIVE' and lvl>0 then
     (select jsonb_agg(jsonb_build_object('id',z.id,'name',z.name,'price',z.monthly_price,'quota',z.monthly_replies,'features',z.features) order by z.monthly_price) from public.exe_plans z where z.active and luiza_private.tier(z.slug)>lvl) end);
 elsif action='request' then
  select * into dest from public.exe_plans where id=ref and active for share;
  if lvl=0 or c.status is distinct from 'ACTIVE' or luiza_private.tier(dest.slug)<=lvl or dest.monthly_price is distinct from expected_price or dest.monthly_replies is distinct from expected_quota then raise exception 'EXE_PLAN_CHANGED';end if;
  insert into luiza_private.plan_requests(tenant_id,actor,previous,target,price,quota) values(tid,uid,p.id,dest.id,dest.monthly_price,dest.monthly_replies);
 elsif action in ('cancel','approve','decline') then
  select * into r from luiza_private.plan_requests where tenant_id=tid and id=ref and status='pending' for update;
  if not found then raise exception 'EXE_PLAN_CHANGED';end if;
  if action='approve' then
   select * into dest from public.exe_plans where id=r.target and active for share;
   if c.plan_id is distinct from r.previous or lvl=0 or c.status is distinct from 'ACTIVE' or luiza_private.tier(dest.slug)<=lvl or dest.monthly_price is distinct from r.price or dest.monthly_replies is distinct from r.quota then raise exception 'EXE_PLAN_CHANGED';end if;
   update public.exe_company_plans set plan_id=dest.id,updated_at=now() where tenant_id=tid;
  end if;
  update luiza_private.plan_requests set status=case action when 'approve' then 'approved' when 'decline' then 'declined' else 'cancelled' end,decided_at=now(),decided_by=uid where id=r.id;
 else raise exception 'EXE_INVALID';end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.exe_subscription(text,uuid,numeric,int) from public,anon;
grant execute on function public.exe_subscription(text,uuid,numeric,int) to authenticated;
-- Preserve installed routines and grants. Fail atomically on an unexpected definition.
do $guard$
declare patch record; original text; fn oid;
begin
 for patch in select * from (values
('luiza_private','exe_team_limit',$old$IF TG_OP='UPDATE'$old$,$new$IF luiza_private.plan_level(new.tenant_id)=1 AND new.sector IS DISTINCT FROM 'SUPORTE' THEN RAISE EXCEPTION 'EXE_TEAM_SECTOR';END IF;
  IF TG_OP='UPDATE'$new$),
('luiza_private','exe_team_limit',$old$)>=5 THEN$old$,$new$)>=luiza_private.plan_seats(luiza_private.plan_level(new.tenant_id)) THEN$new$),
('luiza_private','exe_manage',$old$)>=5 AND NOT EXISTS$old$,$new$)>=luiza_private.plan_seats(luiza_private.plan_level(tid)) AND NOT EXISTS$new$),
('luiza_private','exe_management_extra',$old$a.user_id<>uid)>=5$old$,$new$a.user_id<>uid)>=luiza_private.plan_seats(luiza_private.plan_level(tid))$new$),
('luiza_private','exe_customer_from_thread',$old$IF NEW.channel$old$,$new$IF luiza_private.plan_level(new.tenant_id)<2 THEN RETURN NEW;END IF;
 IF NEW.channel$new$),
('luiza_private','exe_capture_learning',$old$if tid is null then return new;$old$,$new$if tid is null or luiza_private.plan_level(tid)<3 then return new;$new$),
('luiza_private','exe_learning_review',$old$if tid is null then raise$old$,$new$if tid is null or luiza_private.plan_level(tid)<3 then raise$new$),
('luiza_private','exe_pix_registry',$old$if actor is null or$old$,$new$if (management is not true and luiza_private.plan_level(p_tenant)<3) or actor is null or$new$),
('luiza_private','ed_order',$old$if not found then raise exception 'EXE_DENIED';end if;
 select * into t$old$,$new$if not found or luiza_private.plan_level(a.tenant_id)<3 then raise exception 'EXE_DENIED';end if;
 select * into t$new$),
('luiza_private','exe_v53_reserve',$old$IF coalesce(v_limit,0)=0$old$,$new$IF luiza_private.plan_level(p_tenant)<3 OR coalesce(v_limit,0)=0$new$),
('luiza_private','route_thread',$old$IF p_sector IS NULL OR$old$,$new$IF luiza_private.plan_level(t.tenant_id)<2 OR p_sector IS NULL OR$new$),
('luiza_private','wa_claim',$old$ UPDATE luiza_private.wa_outbox SET state='RUNNING'$old$,$new$ IF (j.kind='ai' AND NOT luiza_private.plan_room(t.tenant_id,j.id)) OR (j.kind='proposal' and luiza_private.plan_level(t.tenant_id)<2) OR (j.kind in ('delivery','pix_copy') and luiza_private.plan_level(t.tenant_id)<3) THEN
 UPDATE luiza_private.wa_outbox SET state='CANCELLED',last_error='plan_limit',lease=NULL,lease_until=NULL,updated_at=now() WHERE id=j.id;
 IF j.kind='ai' THEN
 UPDATE public.luiza_threads SET ai_paused=true,status='TRANSFERRED',sector='SUPORTE',updated_at=now() WHERE id=t.id and assigned_to is null and status not in ('RESOLVED','CLOSED') and sector='ATENDIMENTO';
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,'Sistema','transfer','Limite do plano atingido ou contrato inativo. Atendimento humano disponível.');
 END IF;
 RETURN NULL;
 END IF;
 UPDATE luiza_private.wa_outbox SET state='RUNNING'$new$),
('luiza_private','wa_claim',$old$'proposal_sent',CASE$old$,$new$'plan_level',luiza_private.plan_level(t.tenant_id),'proposal_sent',CASE$new$),
('luiza_private','wa_prepare',$old$ IF valid IS DISTINCT FROM true OR$old$,$new$ IF j.kind='ai' THEN
  valid:=valid AND luiza_private.plan_room(t.tenant_id,j.id);
  IF luiza_private.plan_level(t.tenant_id)<2 AND h IS NOT NULL THEN h:='SUPORTE';END IF;
 ELSIF j.kind='proposal' THEN valid:=valid AND luiza_private.plan_level(t.tenant_id)>=2;
 ELSIF j.kind in ('pix_copy','delivery') THEN valid:=valid AND luiza_private.plan_level(t.tenant_id)>=3; END IF;
 IF valid IS DISTINCT FROM true OR$new$),
('luiza_private','wa_prepare_proposal',$old$ prepared:=luiza_private.wa_prepare$old$,$new$ IF NOT EXISTS(select from public.luiza_threads h where h.id=j.thread_id and luiza_private.plan_level(h.tenant_id)>=2) THEN RETURN luiza_private.wa_prepare(p_id,p_lease,null,null);END IF;
 prepared:=luiza_private.wa_prepare$new$),
('public','exe_pix_context',$old$if not found or not exists(select 1 from luiza_private.pix_store$old$,$new$if not found or luiza_private.plan_level(th.tenant_id)<3 or not exists(select 1 from luiza_private.pix_store$new$),
('public','exe_pix_prepare',$old$ select * into s from luiza_private.pix_steps where job_id=p_id;$old$,$new$ if luiza_private.plan_level(t.tenant_id)<3 then raise exception 'EXE_DENIED';end if;
 select * into s from luiza_private.pix_steps where job_id=p_id;$new$),
('luiza_private','ai_claim',$old$ IF src IS NULL OR$old$,$new$ IF NOT luiza_private.plan_room(t.tenant_id) OR src IS NULL OR$new$),
('luiza_private','ai_finish',$old$ INSERT INTO public.luiza_messages$old$,$new$ IF p_sector IS NOT NULL AND luiza_private.plan_level(t.tenant_id)<2 THEN p_sector:='SUPORTE';END IF;
 INSERT INTO public.luiza_messages$new$),
('luiza_private','site_chat',$old$auto:=exists(select 1 from public.luiza_preferences where tenant_id=tenant and$old$,$new$auto:=luiza_private.plan_room(tenant) and exists(select 1 from public.luiza_preferences where tenant_id=tenant and$new$),
('luiza_private','site_chat',$old$auto:=exists(select 1 from public.luiza_preferences where tenant_id=t.tenant_id and$old$,$new$if p_sector is not null and luiza_private.plan_level(t.tenant_id)<2 then p_sector:='SUPORTE';end if;
 auto:=luiza_private.plan_room(t.tenant_id) and exists(select 1 from public.luiza_preferences where tenant_id=t.tenant_id and$new$),
('luiza_private','exe_proposal_delivery_states',$old$ WHERE luiza_private.role_for(p.tenant_id)='admin' OR (luiza_private.role_for(p.tenant_id)='team' AND luiza_private.sector_for(p.tenant_id) IN ('SUPORTE','FINANCEIRO'))$old$,$new$ WHERE luiza_private.plan_level(p.tenant_id)>=2 AND (luiza_private.role_for(p.tenant_id)='admin' OR (luiza_private.role_for(p.tenant_id)='team' AND luiza_private.sector_for(p.tenant_id) IN ('SUPORTE','FINANCEIRO')))$new$)
 ) v(ns,routine,needle,replacement) loop
  select p.oid into strict fn from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname=patch.ns and p.proname=patch.routine;
  original:=pg_get_functiondef(fn);
  if array_length(string_to_array(original,patch.needle),1) is distinct from 2 then raise exception 'Guard mismatch %',patch.routine;end if;
  execute replace(original,patch.needle,patch.replacement);
 end loop;
end $guard$;
create function luiza_private.plan_channel() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.enabled then
  perform pg_advisory_xact_lock(hashtextextended('exe-channel:'||new.tenant_id,0));
  if exists(select from public.luiza_coexy_channels where tenant_id=new.tenant_id and enabled and id<>new.id) then raise exception 'EXE_CHANNEL_LIMIT';end if;
 end if;
 return new;
end $$;
create trigger plan_channel before insert or update of enabled,tenant_id on public.luiza_coexy_channels for each row execute function luiza_private.plan_channel();
revoke all on function luiza_private.plan_level(text), luiza_private.plan_seats(int),luiza_private.tier(text),luiza_private.plan_room(text,uuid),luiza_private.plan_usage(text,uuid),luiza_private.plan_web_reply(),luiza_private.plan_catalog_lock(),luiza_private.plan_contract(),luiza_private.plan_channel(),luiza_private.plan_preferences() from public, anon, authenticated;
create trigger plan_team_sector before update of sector on public.luiza_accounts for each row execute function luiza_private.exe_team_limit();
do $smoke$
declare tmp text:=gen_random_uuid()::text; s text;
begin
 if luiza_private.plan_seats(luiza_private.tier('essencial'))<>1 or luiza_private.plan_seats(luiza_private.tier('profissional'))<>3 or luiza_private.plan_seats(luiza_private.tier('empresarial'))<>5 or luiza_private.plan_level('')<>0 or luiza_private.plan_room('') then raise exception 'Plan checks failed';end if;
 if has_function_privilege('anon','public.exe_subscription(text,uuid,numeric,int)','execute') then raise exception 'Unexpected public access';end if;
 begin
  insert into public."Tenant"(id,name,slug,"updatedAt") values(tmp,'Plan validation',tmp,now());
  insert into public.exe_company_plans(tenant_id,plan_id,status) select tmp,id,'ACTIVE' from public.exe_plans where slug='essencial';
  foreach s in array array['essencial','profissional','empresarial'] loop
   update public.exe_company_plans set plan_id=(select id from public.exe_plans where slug=s) where tenant_id=tmp;
   if luiza_private.plan_level(tmp)<>luiza_private.tier(s) or not luiza_private.plan_room(tmp) then raise exception 'Invalid level %',s;end if;
  end loop;
  update public.exe_company_plans set status='PAUSED' where tenant_id=tmp;
  if luiza_private.plan_level(tmp)<>0 or luiza_private.plan_room(tmp) then raise exception 'Invalid pause';end if;
  raise exception using errcode='P9876',message='rollback fixture';
 exception when sqlstate 'P9876' then null;
 end;
end $smoke$;
notify pgrst,'reload schema';

-- EXE AI: durable conversational memory and reviewed company learning.
-- Existing messages remain the source of truth: do not duplicate conversation text.
begin;
create table if not exists luiza_private.exe_learning_examples (
 response_id uuid primary key references public.luiza_messages(id) on delete cascade,
 question_id uuid not null references public.luiza_messages(id) on delete cascade,
 thread_id uuid not null references public.luiza_threads(id) on delete cascade,
 tenant_id text not null references public."Tenant"(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 knowledge_id uuid references public.luiza_knowledge(id) on delete set null,
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid
);
alter table luiza_private.exe_learning_examples enable row level security;
revoke all on table luiza_private.exe_learning_examples from public,anon,authenticated;
create index if not exists exe_learning_pending_idx on luiza_private.exe_learning_examples(tenant_id,status,created_at desc);
-- Capture the evidence, not a copy of potentially private text. Never learn an AI
-- answer as a company fact, and never use internal notes or imported history.
create or replace function luiza_private.exe_capture_learning()
returns trigger language plpgsql security definer set search_path='' as $fn$
declare question uuid; tid text;
begin
 if new.author_role not in ('admin','team') or new.internal or new.author_id is null
  or coalesce(new.wa_origin,'live')='history' then return new;end if;
 select t.tenant_id into tid from public.luiza_threads t
 join public.luiza_accounts a on a.tenant_id=t.tenant_id and a.user_id=new.author_id and a.role in ('admin','team')
 where t.id=new.thread_id;
 if tid is null then return new;end if;
 select m.id into question from public.luiza_messages m
 where m.thread_id=new.thread_id and m.author_role='client' and not m.internal
 and coalesce(m.wa_origin,'live')<>'history' and (m.created_at,m.id)<(new.created_at,new.id)
 order by m.created_at desc,m.id desc limit 1;
 if question is not null then
  insert into luiza_private.exe_learning_examples(response_id,question_id,thread_id,tenant_id,created_at)
  values(new.id,question,new.thread_id,tid,new.created_at) on conflict(response_id) do nothing;
 end if;
 return new;
exception when others then
 -- Never interrupt message delivery if optional learning capture fails.
 raise warning 'EXE learning capture failed (%).',SQLSTATE;
 return new;
end
$fn$;
revoke all on function luiza_private.exe_capture_learning() from public,anon,authenticated,service_role;
drop trigger if exists exe_capture_learning on public.luiza_messages;
create trigger exe_capture_learning after insert or update of author_role,author_id,internal,wa_origin on public.luiza_messages
for each row execute function luiza_private.exe_capture_learning();
-- Backfill existing confirmed human replies without changing any conversations.
insert into luiza_private.exe_learning_examples(response_id,question_id,thread_id,tenant_id,created_at)
select r.id,q.id,r.thread_id,t.tenant_id,r.created_at
from public.luiza_messages r join public.luiza_threads t on t.id=r.thread_id
join public.luiza_accounts a on a.user_id=r.author_id and a.tenant_id=t.tenant_id and a.role in ('admin','team')
cross join lateral (
 select m.id from public.luiza_messages m
 where m.thread_id=r.thread_id and m.author_role='client' and not m.internal and coalesce(m.wa_origin,'live')<>'history'
 and (m.created_at,m.id)<(r.created_at,r.id)
 order by m.created_at desc,m.id desc limit 1
) q
where r.author_role in ('admin','team') and not r.internal and coalesce(r.wa_origin,'live')<>'history'
on conflict(response_id) do nothing;

-- Only the authenticated administrator of the same company may review evidence.
create or replace function luiza_private.exe_learning_review(p_action text,p_id uuid default null,p_title text default null,p_content text default null)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare tid text; item luiza_private.exe_learning_examples%rowtype; kid uuid;
begin
 select a.tenant_id into tid from public.luiza_accounts a
 join auth.users u on u.id=a.user_id
 where a.user_id=auth.uid() and a.active and a.role='admin' and u.email_confirmed_at is not null
 and (u.banned_until is null or u.banned_until<=now())
 and not exists(select 1 from luiza_private.exe_platform_owners o where o.user_id=a.user_id);
 if tid is null then raise exception 'EXE_DENIED' using errcode='42501';end if;
 if p_action='list' then
  return jsonb_build_object('pending_count',(select count(*) from luiza_private.exe_learning_examples e
    join public.luiza_messages r on r.id=e.response_id and r.thread_id=e.thread_id and not r.internal and r.author_role in ('admin','team')
    join public.luiza_messages q on q.id=e.question_id and q.thread_id=e.thread_id and not q.internal and q.author_role='client'
    where e.tenant_id=tid and e.status='pending'),
   'approved_count',(select count(*) from luiza_private.exe_learning_examples e where e.tenant_id=tid and e.status='approved'),
   'items',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (
    select e.response_id as id,e.created_at,left(q.body,1600) as question,left(r.body,2400) as answer
    from luiza_private.exe_learning_examples e
    join public.luiza_threads t on t.id=e.thread_id and t.tenant_id=tid
    join public.luiza_messages r on r.id=e.response_id and r.thread_id=t.id and not r.internal and r.author_role in ('admin','team')
    join public.luiza_messages q on q.id=e.question_id and q.thread_id=t.id and not q.internal and q.author_role='client'
    where e.tenant_id=tid and e.status='pending' and coalesce(r.wa_origin,'live')<>'history' and coalesce(q.wa_origin,'live')<>'history'
    order by e.created_at desc limit 30
   ) x),'[]'::jsonb));
 end if;
 if p_action not in ('approve','reject') or p_id is null then raise exception 'EXE_INVALID' using errcode='22023';end if;
 select e.* into item from luiza_private.exe_learning_examples e
 join public.luiza_threads t on t.id=e.thread_id and t.tenant_id=tid
 join public.luiza_messages r on r.id=e.response_id and r.thread_id=t.id and not r.internal and r.author_role in ('admin','team')
 join public.luiza_messages q on q.id=e.question_id and q.thread_id=t.id and not q.internal and q.author_role='client'
 where e.response_id=p_id and e.tenant_id=tid and e.status='pending'
 and coalesce(r.wa_origin,'live')<>'history' and coalesce(q.wa_origin,'live')<>'history' for update of e;
 if not found then raise exception 'EXE_DENIED' using errcode='42501';end if;
 if p_action='approve' then
  if p_title is null or char_length(btrim(p_title)) not between 2 and 180 or
     p_content is null or char_length(btrim(p_content)) not between 1 and 4000 then
    raise exception 'EXE_INVALID' using errcode='22023';end if;
  -- Require a separately written, reviewed general answer, not automatic transcript copying.
  if (p_title||' '||p_content) ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}' or
     (p_title||' '||p_content) ~ '[0-9]{3}\.?[0-9]{3}\.?[0-9]{3}-?[0-9]{2}' or
     (p_title||' '||p_content) ~* '(sk-[a-z0-9_-]{12,}|sb_secret_[a-z0-9_-]+|bearer[[:space:]]+[a-z0-9._-]{12,})' then
    raise exception 'EXE_PRIVATE_DATA' using errcode='22023';end if;
  insert into public.luiza_knowledge(tenant_id,title,content,active,updated_at)
  values(tid,btrim(p_title),btrim(p_content),true,now()) returning id into kid;
 end if;
 update luiza_private.exe_learning_examples e set status=case when p_action='approve' then 'approved' else 'rejected' end,
  knowledge_id=kid,reviewed_at=now(),reviewed_by=auth.uid() where e.response_id=p_id;
 return jsonb_build_object('saved',true,'knowledge_id',kid);
end
$fn$;
revoke all on function luiza_private.exe_learning_review(text,uuid,text,text) from public,anon,service_role;
grant execute on function luiza_private.exe_learning_review(text,uuid,text,text) to authenticated;
create or replace function public.exe_learning_review(p_action text,p_id uuid default null,p_title text default null,p_content text default null)
returns jsonb language sql security invoker set search_path='' as $fn$
 select luiza_private.exe_learning_review(p_action,p_id,p_title,p_content)
$fn$;
revoke all on function public.exe_learning_review(text,uuid,text,text) from public,anon,service_role;
grant execute on function public.exe_learning_review(text,uuid,text,text) to authenticated;

-- Retrieve relevant older messages from this exact conversation only.
-- WhatsApp threads persist per company, verified channel and contact.
-- The trusted worker supplies the current thread and its tenant; callers cannot choose another customer's memory.
create or replace function luiza_private.exe_recall_context(p_thread uuid,p_tenant text,p_query text,p_exclude uuid[] default '{}'::uuid[])
returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare terms text; query tsquery;
begin
 if p_thread is null or p_tenant is null or not exists(select 1 from public.luiza_threads t where t.id=p_thread and t.tenant_id=p_tenant) then
  raise exception 'EXE_DENIED' using errcode='42501';end if;
 select string_agg(quote_literal(x.term),' | ') into terms from (
  select v.term from unnest(tsvector_to_array(to_tsvector('portuguese'::regconfig,left(coalesce(p_query,''),1600)))) as v(term)
  where char_length(v.term)>=3 and v.term !~ '^[0-9]+$' limit 20
 )x;
 if terms is null then return '[]'::jsonb;end if;
 query:=to_tsquery('simple'::regconfig,terms);
 return coalesce((select jsonb_agg(jsonb_build_object('role',x.author_role,'message',x.snippet,'at',x.created_at) order by x.created_at) from (
  select m.author_role,left(m.body,700) as snippet,m.created_at,
   ts_rank(to_tsvector('portuguese'::regconfig,left(m.body,4000)),query) as rank
  from public.luiza_messages m
  where m.thread_id=p_thread and not m.internal and m.author_role in ('client','admin','team','ai')
   and coalesce(m.wa_origin,'live')<>'history' and not(m.id=any(coalesce(p_exclude,'{}'::uuid[])))
   and to_tsvector('portuguese'::regconfig,left(m.body,4000)) @@ query
   and m.body !~* '(senha|password|código de verificação|token|chave privada|api[_ -]?key|bearer|sk-[a-z0-9_-]{12,})'
   and m.body !~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}'
   and m.body !~ '[0-9]{3}\.?[0-9]{3}\.?[0-9]{3}-?[0-9]{2}'
  order by rank desc,m.created_at desc,m.id desc limit 10
 )x),'[]'::jsonb);
end
$fn$;
revoke all on function luiza_private.exe_recall_context(uuid,text,text,uuid[]) from public,anon,authenticated;
grant execute on function luiza_private.exe_recall_context(uuid,text,text,uuid[]) to service_role;
create or replace function public.exe_recall_context(p_thread uuid,p_tenant text,p_query text,p_exclude uuid[] default '{}'::uuid[])
returns jsonb language sql stable security invoker set search_path='' as $fn$
 select luiza_private.exe_recall_context(p_thread,p_tenant,p_query,p_exclude)
$fn$;
revoke all on function public.exe_recall_context(uuid,text,text,uuid[]) from public,anon,authenticated;
grant execute on function public.exe_recall_context(uuid,text,text,uuid[]) to service_role;
create index if not exists exe_message_memory_fts on public.luiza_messages using gin(to_tsvector('portuguese'::regconfig,left(body,4000)))
where not internal and author_role in ('client','admin','team','ai') and coalesce(wa_origin,'live')<>'history';
notify pgrst,'reload schema';
commit;

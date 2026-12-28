-- Separate private cases from public visitor chat and WhatsApp automation.
create table luiza_private.company_cases(
 id bigint generated always as identity primary key,
 tenant text not null references public."Tenant"(id) on delete cascade,
 requester uuid not null, contact text not null,
 category text not null check(category in ('help','bug')), area text not null, subject text not null,
 state text not null default 'open' check(state in ('open','answered','closed')),
 updated timestamptz not null default clock_timestamp(), version integer not null default 1,
 messages jsonb not null, screenshot bytea
);
create index company_case_owner on luiza_private.company_cases(tenant,requester,updated desc);
create index company_case_queue on luiza_private.company_cases(state,updated desc);
alter table luiza_private.company_cases enable row level security;
revoke all on luiza_private.company_cases from public,anon,authenticated;
create function luiza_private.company_help(op text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); manager boolean:=coalesce(luiza_private.exe_owner(),false);
 tid text; contact_name text; item luiza_private.company_cases%rowtype;
 body text:=btrim(payload->>'text'); title text:=btrim(payload->>'subject');
 section_name text:=btrim(payload->>'area'); category_name text:=payload->>'category';
 entry jsonb; result jsonb; photo bytea; skip_rows int;
begin
 if actor is null or jsonb_typeof(payload) is distinct from 'object' then raise exception 'denied' using errcode='42501';end if;
 if not manager then
  select a.tenant_id,a.display_name into tid,contact_name from public.luiza_accounts a join public."Tenant" t on t.id=a.tenant_id
   where a.user_id=actor and a.role in ('admin','team') and a.active and t."isActive";
  if tid is null then raise exception 'denied' using errcode='42501';end if;
 end if;
 if op='list' then
  skip_rows:=greatest(0,coalesce((payload->>'offset')::int,0));
  select coalesce(jsonb_agg(x),'[]'::jsonb) into result from (
   select c.id,c.subject,c.state,c.category,c.area,c.contact,t.name company,c.updated,c.version
    from luiza_private.company_cases c join public."Tenant" t on t.id=c.tenant
    where (manager or (c.tenant=tid and c.requester=actor)) and
    (coalesce(payload->>'filter','all')='all' or c.state=payload->>'filter')
    order by (c.state='closed'),c.updated desc,c.id desc limit 21 offset skip_rows
  ) x;
  return result;
 end if;
 if op in ('create','reply') then
  if body is null or length(body) not between 2 and 2500 then return '{"error":"invalid"}';end if;
  entry:=jsonb_build_object('side',case when manager then 'support' else 'company' end,'text',body,'at',clock_timestamp());
 end if;
 if op='create' and not manager then
  if title is null or length(title) not between 3 and 110 or section_name is null or length(section_name) not between 2 and 60 or category_name is null or category_name not in ('help','bug') then return '{"error":"invalid"}';end if;
  perform pg_advisory_xact_lock(hashtextextended('case:'||actor::text,0));
  if (select count(*) from luiza_private.company_cases where requester=actor and updated>now()-interval '1 hour')>=10 then return '{"error":"limit"}';end if;
  if coalesce(payload->>'photo','')<>'' then
   if length(payload->>'photo')>600000 then return '{"error":"photo"}';end if;
   photo:=decode(payload->>'photo','base64');
   if octet_length(photo) not between 128 and 450000 or substring(photo from 1 for 3)<>decode('ffd8ff','hex') then return '{"error":"photo"}';end if;
  end if;
  insert into luiza_private.company_cases(tenant,requester,contact,category,area,subject,messages,screenshot)
  values(tid,actor,coalesce(contact_name,'Equipe'),category_name,section_name,title,jsonb_build_array(entry),photo) returning * into item;
 else
  select * into item from luiza_private.company_cases c where c.id=(payload->>'id')::bigint and (manager or (c.tenant=tid and c.requester=actor)) for update;
  if not found then raise exception 'denied' using errcode='42501';end if;
  if op='photo' then return jsonb_build_object('photo',encode(item.screenshot,'base64'));end if;
  if op is distinct from 'read' then
   if item.version::text is distinct from payload->>'version' then return '{"error":"stale"}';end if;
   if op='reply' and item.state<>'closed' then
    if jsonb_array_length(item.messages)>=150 then return '{"error":"full"}';end if;
    item.messages:=item.messages||jsonb_build_array(entry);
    item.state:=case when manager then 'answered' else 'open' end;
   elsif op='close' and item.state<>'closed' then item.state:='closed';
   elsif op='reopen' and item.state='closed' then item.state:='open';
   else raise exception 'denied' using errcode='42501';end if;
   update luiza_private.company_cases set messages=item.messages,state=item.state,version=item.version+1,updated=clock_timestamp() where id=item.id returning * into item;
  end if;
 end if;
 return jsonb_build_object('id',item.id,'subject',item.subject,'state',item.state,'category',item.category,'area',item.area,
 'company',(select name from public."Tenant" where id=item.tenant),'contact',item.contact,'updated',item.updated,'version',item.version,
 'messages',item.messages,'hasPhoto',item.screenshot is not null);
end $$;
create function public.exe_company_help(op text,payload jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select luiza_private.company_help(op,payload)
$$;
revoke all on function public.exe_company_help(text,jsonb),luiza_private.company_help(text,jsonb) from public,anon;
grant execute on function public.exe_company_help(text,jsonb),luiza_private.company_help(text,jsonb) to authenticated;
select cron.schedule('exe-expire-closed-company-cases','35 6 * * *',$job$
 delete from luiza_private.company_cases where state='closed' and updated<now()-interval '720 hours'
$job$);

-- EXE AI V16: per-company conversational controls and stable WhatsApp formatting.
begin;
alter table public.luiza_preferences
 add column if not exists conversation_style text not null default 'natural' check(conversation_style in ('natural','direct','formal')),
 add column if not exists reply_emoji boolean not null default false,
 add column if not exists media_analysis_enabled boolean not null default false,
 add column if not exists signature_each_reply boolean not null default true;
grant select(conversation_style,reply_emoji,media_analysis_enabled,signature_each_reply) on public.luiza_preferences to authenticated,service_role;
grant update(conversation_style,reply_emoji,media_analysis_enabled,signature_each_reply) on public.luiza_preferences to authenticated;
-- Retain all existing tenant RLS policies and restrict media to companies that opt in.
alter table luiza_private.wa_outbox add column if not exists omit_signature boolean not null default false;
do $patch$
declare definition text; original text;
begin
 select pg_get_functiondef('luiza_private.wa_prepare(uuid,uuid,text,text)'::regprocedure) into definition;
 if position('omit_signature' in definition)=0 then
  original:=definition;
  definition:=replace(definition,'SET body=content,handoff=h,author_name=name,author_sector=sec,updated_at=now()', 'SET body=content,handoff=h,author_name=name,author_sector=sec,omit_signature=CASE WHEN j.body IS NOT NULL THEN j.omit_signature WHEN j.kind=''ai'' THEN coalesce((SELECT NOT pr.signature_each_reply FROM public.luiza_preferences pr WHERE pr.tenant_id=t.tenant_id),false) ELSE false END,updated_at=now()');
  definition:=replace(definition,'''author_sector'',sec);','''author_sector'',sec,''omit_signature'',CASE WHEN j.body IS NOT NULL THEN j.omit_signature WHEN j.kind=''ai'' THEN coalesce((SELECT NOT pr.signature_each_reply FROM public.luiza_preferences pr WHERE pr.tenant_id=t.tenant_id),false) ELSE false END);');
  if definition=original or position('''omit_signature''' in definition)=0 then raise exception 'Unexpected wa_prepare implementation';end if;
  execute definition;
 end if;
 select pg_get_functiondef('luiza_private.wa_queue_inbound()'::regprocedure) into definition;
 if position('interval ''4 seconds''' in definition)=0 then
  original:=definition;
  definition:=replace(definition,'now()+interval ''2 seconds''','now()+interval ''4 seconds''');
  if definition=original then raise exception 'Unexpected queue delay';end if;
  execute definition;
 end if;
end
$patch$;
notify pgrst,'reload schema';
commit;
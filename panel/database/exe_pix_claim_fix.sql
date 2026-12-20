-- PostgreSQL bounds counted repetitions at 255. Keep the full ID limit in length().
do $patch$
declare src text:=pg_get_functiondef('luiza_private.ed_claim()'::regprocedure);
 old_check text:=$old$m.body ~ '^[A-Za-z0-9_+=./-]{6,1150}$'$old$;
 new_check text:=$new$length(m.body) between 6 and 1150 and m.body ~ '^[A-Za-z0-9_+=./-]+$'$new$;
begin
 if strpos(src,old_check)>0 then execute replace(src,old_check,new_check);
 elsif strpos(src,new_check)=0 then raise exception 'unexpected ed_claim version';end if;
 -- A standalone Pix message is part of the original order, not another offer.
 src:=pg_get_functiondef('public.exe_pix_context(uuid,uuid)'::regprocedure);
 old_check:=$old$and o.message_id=(select m.id from public.luiza_messages m$old$;
 new_check:=$new$and (select m.id from public.luiza_messages m$new$;
 if strpos(src,old_check)>0 then
  src:=replace(src,old_check,new_check);
  old_check:=$old$order by m.created_at desc,m.id desc limit 1)$old$;
  if strpos(src,old_check)=0 then raise exception 'unexpected context order';end if;
  execute replace(src,old_check,old_check||$code$ in (o.message_id,
    (select cp.message_id from luiza_private.wa_outbox cp where cp.id=x.copy_job
      and cp.thread_id=th.id and cp.kind='pix_copy' and cp.state='ACCEPTED'))$code$);
 elsif strpos(src,'cp.id=x.copy_job')=0 then raise exception 'unexpected context version';end if;
end $patch$;

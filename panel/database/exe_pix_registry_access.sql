-- Keep privileged logic in the unexposed schema alongside the other account helpers.
alter function public.exe_pix_registry(text,text,jsonb) set schema luiza_private;
revoke all on function luiza_private.exe_pix_registry(text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function luiza_private.exe_pix_registry(text,text,jsonb) to authenticated;
create function public.exe_pix_registry(p_tenant text,p_action text,p_data jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$
 select luiza_private.exe_pix_registry(p_tenant,p_action,p_data)
$$;
revoke all on function public.exe_pix_registry(text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.exe_pix_registry(text,text,jsonb) to authenticated;
notify pgrst, 'reload schema';

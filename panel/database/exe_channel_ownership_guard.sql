-- Tenant admins may manage their assigned channel but cannot claim an arbitrary Meta ID.
DROP POLICY luiza_coexy_insert ON public.luiza_coexy_channels;
REVOKE INSERT (tenant_id,label,phone_number_id,enabled,waba_id,display_phone) ON public.luiza_coexy_channels FROM authenticated;
REVOKE UPDATE (phone_number_id,waba_id,display_phone) ON public.luiza_coexy_channels FROM authenticated;
NOTIFY pgrst,'reload schema';

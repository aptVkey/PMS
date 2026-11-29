-- O trigger de custos da manutenção não é para ser chamado pela API
-- (os triggers correm sem precisar desta permissão).
revoke execute on function public.track_maintenance_issue_timing() from public, anon, authenticated;

-- Painel Automação: InvoiceXpress como software de faturação.
create or replace function public.automation_overview()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.is_active_staff() then null else jsonb_build_object(
    'settings', (select to_jsonb(s) from public.automation_settings s),
    'app_url_ok', (select i.app_url is not null and i.app_url <> ''
                   from public.integration_settings i where i.id),
    'resend_ok', (select i.resend_key_hint is not null
                  from public.integration_settings i where i.id),
    'cron', (select coalesce(jsonb_object_agg(j.jobname, j.active), '{}'::jsonb)
             from cron.job j),
    'ical', jsonb_build_object(
      'feeds', (select count(*) from public.ical_feeds f where f.is_active),
      'errors', (select count(*) from public.ical_feeds f
                 where f.is_active and f.last_sync_status = 'error'),
      'last_synced_at', (select max(f.last_synced_at) from public.ical_feeds f)),
    'email', jsonb_build_object(
      'active_flows', (select count(*) from public.email_flows f where f.is_active),
      'sent_30d', (select count(*) from public.email_sends e
                   where e.status = 'sent'
                     and e.created_at >= now() - interval '30 days'),
      'last_sent_at', (select max(e.created_at) from public.email_sends e)),
    'cleaning_30d', (select count(*) from public.cleaning_tasks t
                     where t.source = 'checkout'
                       and t.created_at >= now() - interval '30 days'),
    'cash_30d', (select count(*) from public.cash_transactions c
                 where c.booking_id is not null
                   and c.created_at >= now() - interval '30 days'),
    'status_30d', (select coalesce(sum(r.affected), 0) from public.automation_runs r
                   where r.automation = 'booking_status'
                     and r.ran_at >= now() - interval '30 days'),
    'pending_past', (select count(*) from public.bookings b
                     where b.status = 'pendente' and b.check_in < current_date),
    'confirmed_past', (select count(*) from public.bookings b
                       where b.status in ('confirmada', 'em_curso')
                         and b.check_out < current_date),
    'invoicing', (select jsonb_build_object(
      'provider', i.invoicing_provider,
      'configured', case i.invoicing_provider
        when 'toconline' then i.toconline_client_hint is not null
        when 'moloni' then i.moloni_company_id is not null
        when 'invoicexpress' then i.invoicexpress_key_hint is not null
        else false end,
      'auto_issue', coalesce((case i.invoicing_provider
        when 'moloni' then i.moloni_settings->>'auto_issue'
        when 'invoicexpress' then i.invoicexpress_settings->>'auto_issue'
        else i.toconline_settings->>'auto_issue' end)::boolean, false),
      'issued_30d', (select count(*) from public.booking_invoices v
                     where v.status = 'issued' and v.kind = 'invoice'
                       and v.created_at >= now() - interval '30 days'),
      'errors_7d', (select count(*) from public.booking_invoices v
                    where v.status = 'error'
                      and v.created_at >= now() - interval '7 days'),
      'unbilled_30d', (select count(*) from public.bookings b
                       where b.status = 'concluida' and b.total_amount > 0
                         and b.check_out >= current_date - 30
                         and not exists (select 1 from public.booking_invoices v
                                         where v.booking_id = b.id
                                           and v.kind = 'invoice'
                                           and v.status = 'issued')))
      from public.integration_settings i where i.id)
  ) end;
$$;

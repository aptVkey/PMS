-- Separador Automação: painel de automações, estados automáticos das
-- reservas e histórico de execuções. Não destrutivo.

-- ---------- Configuração (uma só linha) ----------
create table if not exists public.automation_settings (
  id boolean primary key default true check (id),
  booking_status_enabled boolean not null default false,
  booking_status_last_run_at timestamptz,
  ical_last_run_at timestamptz,
  email_last_run_at timestamptz,
  updated_at timestamptz not null default now()
);
insert into public.automation_settings (id) values (true) on conflict do nothing;

alter table public.automation_settings enable row level security;
create policy automation_settings_select on public.automation_settings
  for select to authenticated using ((select public.is_active_staff()));
create policy automation_settings_update on public.automation_settings
  for update to authenticated
  using ((select public.has_permission('automacao')))
  with check ((select public.has_permission('automacao')));

-- ---------- Histórico ----------
create table if not exists public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation text not null
    check (automation in ('booking_status', 'ical_sync', 'email_flows')),
  ran_at timestamptz not null default now(),
  status text not null check (status in ('ok', 'erro')),
  affected integer not null default 0,
  summary text not null,
  details jsonb
);
create index if not exists automation_runs_ran_at_idx
  on public.automation_runs (ran_at desc);

alter table public.automation_runs enable row level security;
-- Só leitura pela app; quem escreve são as funções e o servidor (service role).
create policy automation_runs_select on public.automation_runs
  for select to authenticated using ((select public.is_active_staff()));

-- ---------- Estados automáticos das reservas ----------
-- Confirmada → Em curso à hora de check-in do alojamento; Confirmada/Em curso
-- → Concluída à hora de checkout (o que lança a receita na caixa e fecha a
-- estadia, pelos triggers existentes). Pendentes nunca são mexidas.
create or replace function public.run_booking_status_automation()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamp := (now() at time zone 'Europe/Lisbon');
  v_started integer[];
  v_finished integer[];
  v_total integer;
begin
  -- Chamada pela app (botão "Correr agora"): exige permissão. Pelo pg_cron
  -- não há utilizador e corre sempre.
  if (select auth.uid()) is not null
     and not public.has_permission('automacao', 'reservas') then
    raise exception 'Sem permissão.' using errcode = '42501';
  end if;

  if not (select s.booking_status_enabled from public.automation_settings s) then
    return jsonb_build_object('enabled', false);
  end if;

  with changed as (
    update public.bookings b
    set status = 'concluida'
    from public.rooms r
    left join public.properties p on p.id = r.property_id
    where b.room_id = r.id
      and b.status in ('confirmada', 'em_curso')
      and b.check_out + coalesce(p.check_out_time, time '11:00') <= v_now
    returning b.booking_number
  )
  select coalesce(array_agg(booking_number order by booking_number), '{}')
  into v_finished from changed;

  with changed as (
    update public.bookings b
    set status = 'em_curso'
    from public.rooms r
    left join public.properties p on p.id = r.property_id
    where b.room_id = r.id
      and b.status = 'confirmada'
      and b.check_in + coalesce(p.check_in_time, time '15:00') <= v_now
      and b.check_out + coalesce(p.check_out_time, time '11:00') > v_now
    returning b.booking_number
  )
  select coalesce(array_agg(booking_number order by booking_number), '{}')
  into v_started from changed;

  update public.automation_settings set booking_status_last_run_at = now()
  where id;

  v_total := cardinality(v_started) + cardinality(v_finished);
  if v_total > 0 then
    insert into public.automation_runs (automation, status, affected, summary, details)
    values (
      'booking_status', 'ok', v_total,
      concat_ws(' · ',
        case when cardinality(v_started) > 0
          then cardinality(v_started) || ' em curso' end,
        case when cardinality(v_finished) > 0
          then cardinality(v_finished) || ' concluída(s)' end),
      jsonb_build_object('em_curso', v_started, 'concluidas', v_finished)
    );
  end if;

  return jsonb_build_object(
    'enabled', true, 'em_curso', v_started, 'concluidas', v_finished);
end;
$$;
revoke all on function public.run_booking_status_automation() from public, anon;
grant execute on function public.run_booking_status_automation() to authenticated;

-- ---------- Resumo para o painel ----------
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
                         and b.check_out < current_date)
  ) end;
$$;
revoke all on function public.automation_overview() from public, anon;
grant execute on function public.automation_overview() to authenticated;

-- ---------- Agendamento ----------
select cron.schedule(
  'run-booking-status',
  '*/15 * * * *',
  'select public.run_booking_status_automation();'
);

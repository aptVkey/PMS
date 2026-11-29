-- Fluxos de email: hora fixa ("no dia do check-in às 09:00"), condição por
-- passo (estado do check-in online) e link de avaliação por alojamento.
-- Apenas acrescenta colunas e uma função nova (email_flow_candidates_v2);
-- a função antiga email_flow_candidates fica intacta.

alter table public.email_flow_steps
  add column if not exists send_at_time time,
  add column if not exists send_condition text
    check (send_condition in ('checkin_pending', 'checkin_done'));

alter table public.properties
  add column if not exists review_url text;

create or replace function public.email_flow_candidates_v2(
  p_trigger_type text,
  p_offset_reference text default null,
  p_offset_minutes integer default 0,
  p_trigger_param text default null,
  p_activated_at timestamp with time zone default null,
  p_property_id uuid default null,
  p_send_at_time time default null,
  p_day_offset integer default 0,
  p_condition text default null
)
returns table(
  booking_id uuid, guest_id uuid, guest_email text, guest_name text,
  room_id uuid, room_name text, property_id uuid, property_name text,
  check_in date, check_out date, booking_number bigint, access_code text,
  checkin_token text, num_guests integer, review_url text
)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_offset interval := make_interval(mins => coalesce(p_offset_minutes, 0));
  v_today date := (now() at time zone 'Europe/Lisbon')::date;
begin
  return query
    select b.id, g.id, g.email, g.name, r.id, r.name, p.id, p.name,
           b.check_in, b.check_out, b.booking_number, r.access_code,
           b.checkin_token,
           (coalesce(b.num_adults, 0) + coalesce(b.num_children, 0) + coalesce(b.num_infants, 0))::integer,
           p.review_url
    from public.bookings b
    join public.guests g on g.id = b.guest_id
    join public.rooms r on r.id = b.room_id
    join public.properties p on p.id = r.property_id
    where (p_property_id is null or p.id = p_property_id)
      -- Condição do passo: estado do check-in online.
      and (
        p_condition is null
        or (p_condition = 'checkin_pending' and b.checkin_completed_at is null)
        or (p_condition = 'checkin_done' and b.checkin_completed_at is not null)
      )
      and (
        (p_trigger_type = 'booking_created'
          and b.status <> 'cancelada'
          and (p_activated_at is null or b.created_at >= p_activated_at)
          and b.created_at + v_offset <= now())

        -- Relativo ao check-in / checkout. Com hora fixa: no dia (± dias) a
        -- essa hora; sem hora fixa: relativo à hora do alojamento. Janela de
        -- 24h para o cron (a cada ~10 min) não perder o momento.
        or (p_trigger_type = 'date_offset'
          and b.status <> 'cancelada'
          and (
            case
              when p_send_at_time is not null then
                ((case p_offset_reference when 'check_in' then b.check_in else b.check_out end
                  + coalesce(p_day_offset, 0))::timestamp + p_send_at_time)
                  at time zone 'Europe/Lisbon'
              when p_offset_reference = 'check_in' then
                (b.check_in::timestamp + p.check_in_time) at time zone 'Europe/Lisbon'
              else
                (b.check_out::timestamp + p.check_out_time) at time zone 'Europe/Lisbon'
            end + v_offset
          ) between now() - interval '24 hours' and now())

        or (p_trigger_type = 'cleaning_ready_on_checkin'
          and b.status <> 'cancelada'
          and b.check_in = v_today
          and exists (
            select 1 from public.cleaning_tasks ct
            where ct.room_id = r.id
              and ct.status = 'concluida'
              and ct.updated_at = (
                select max(ct2.updated_at) from public.cleaning_tasks ct2
                where ct2.room_id = r.id
              )
          ))

        or (p_trigger_type = 'cleaning_completed'
          and b.status <> 'cancelada'
          and b.check_in <= v_today + 7
          and exists (
            select 1 from public.cleaning_tasks ct
            where ct.room_id = r.id
              and ct.status = 'concluida'
              and b.check_in >= ct.task_date
              and coalesce(ct.completed_at, ct.updated_at) >= p_activated_at
              and coalesce(ct.completed_at, ct.updated_at) + v_offset <= now()
              and b.check_in = (
                select min(b2.check_in) from public.bookings b2
                where b2.room_id = r.id
                  and b2.status <> 'cancelada'
                  and b2.check_in >= ct.task_date
              )
          ))

        or (p_trigger_type = 'booking_status'
          and b.status::text = p_trigger_param
          and (p_activated_at is null or b.updated_at >= p_activated_at)
          and b.updated_at + v_offset <= now())
      );
end;
$function$;

-- Só o servidor (service_role) executa esta função — igual a antes.
revoke all on function public.email_flow_candidates_v2(text, text, integer, text, timestamp with time zone, uuid, time, integer, text) from public, anon, authenticated;
grant execute on function public.email_flow_candidates_v2(text, text, integer, text, timestamp with time zone, uuid, time, integer, text) to service_role;

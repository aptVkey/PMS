-- Integração TOC Online (faturação certificada). Não destrutivo.
--
-- - integration_settings: endereços e preferências da TOC Online (o
--   client_id e o segredo vivem cifrados no Vault, como as outras chaves).
-- - guests: NIF e morada de faturação.
-- - booking_invoices: faturas e notas de crédito emitidas por reserva.
-- - automation_runs passa a aceitar 'invoicing' (histórico da faturação
--   automática no separador Automação).

alter table public.integration_settings
  add column if not exists toconline_client_hint text,
  add column if not exists toconline_oauth_url text,
  add column if not exists toconline_api_url text,
  add column if not exists toconline_redirect_url text,
  add column if not exists toconline_settings jsonb not null default '{}'::jsonb;

alter table public.guests
  add column if not exists tax_number text,
  add column if not exists billing_address text,
  add column if not exists billing_postcode text,
  add column if not exists billing_city text,
  add column if not exists billing_country text;

create table if not exists public.booking_invoices (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  kind text not null check (kind in ('invoice', 'credit_note')),
  document_type text not null,
  toc_document_id text,
  document_no text,
  total numeric(12, 2) not null default 0,
  status text not null check (status in ('issued', 'error')),
  error text,
  -- A fatura a que uma nota de crédito se refere.
  parent_id uuid references public.booking_invoices (id),
  emailed_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists booking_invoices_booking_idx
  on public.booking_invoices (booking_id, created_at desc);
-- No máximo uma fatura emitida por reserva (as falhadas não contam).
create unique index if not exists booking_invoices_one_issued_invoice
  on public.booking_invoices (booking_id)
  where kind = 'invoice' and status = 'issued';

alter table public.booking_invoices enable row level security;
-- Escrita só pelo servidor (service role), depois de verificar permissões.
create policy booking_invoices_select on public.booking_invoices
  for select to authenticated
  using ((select public.has_permission('reservas', 'caixa', 'hospedes')));

alter table public.automation_runs
  drop constraint if exists automation_runs_automation_check;
alter table public.automation_runs
  add constraint automation_runs_automation_check
  check (automation in ('booking_status', 'ical_sync', 'email_flows', 'invoicing'));

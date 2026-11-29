-- Integração InvoiceXpress (API v3). Não destrutivo: só acrescenta colunas e
-- alarga as listas de softwares aceites. A chave de API vive no Vault.

alter table public.integration_settings
  add column if not exists invoicexpress_key_hint text,
  add column if not exists invoicexpress_settings jsonb not null default '{}'::jsonb;

alter table public.integration_settings
  drop constraint if exists integration_settings_invoicing_provider_check;
alter table public.integration_settings
  add constraint integration_settings_invoicing_provider_check
  check (invoicing_provider in ('toconline', 'moloni', 'invoicexpress'));

alter table public.booking_invoices
  drop constraint if exists booking_invoices_provider_check;
alter table public.booking_invoices
  add constraint booking_invoices_provider_check
  check (provider in ('toconline', 'moloni', 'invoicexpress'));

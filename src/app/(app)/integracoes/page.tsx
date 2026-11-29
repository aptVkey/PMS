import { createClient } from "@/lib/supabase/server";
import { appUrl } from "@/lib/stripe";
import { normalizeTocSettings } from "@/lib/toconline-config";
import { normalizeMoloniSettings } from "@/lib/moloni-config";
import { normalizeIxSettings } from "@/lib/invoicexpress-config";
import { moloniRedirectUri } from "@/lib/moloni";
import { IntegracoesClient } from "./integracoes-client";
import type { RecentInvoice } from "./toconline-card";

export default async function IntegracoesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  // A policy integration_settings_select só devolve linha a quem tem a
  // permissão 'equipas' — para os restantes os cartões ficam sem conteúdo.
  const [{ data: settings }, { data: recentInvoices }] = await Promise.all([
    supabase
      .from("integration_settings")
      .select(
        "stripe_secret_hint, stripe_webhook_set, stripe_account_label, app_url, anthropic_key_hint, gemini_key_hint, ai_provider, resend_key_hint, resend_from_email, resend_from_name, whatsapp_token_hint, whatsapp_phone_number_id, whatsapp_business_account_id, whatsapp_verified_name, paybyrd_key_hint, paybyrd_webhook_id, toconline_client_hint, toconline_oauth_url, toconline_api_url, toconline_redirect_url, toconline_settings, invoicing_provider, moloni_client_id, moloni_company_id, moloni_company_name, moloni_connected_at, moloni_settings, invoicexpress_key_hint, invoicexpress_settings",
      )
      .eq("id", true)
      .maybeSingle(),
    supabase
      .from("booking_invoices")
      .select(
        "id, provider, kind, document_no, total, status, error, created_at, booking:bookings(booking_number)",
      )
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const base = await appUrl();

  return (
    <IntegracoesClient
      settings={
        settings
          ? {
              ...settings,
              toconline_settings: normalizeTocSettings(
                settings.toconline_settings,
              ),
              moloni_settings: normalizeMoloniSettings(
                settings.moloni_settings,
              ),
              invoicexpress_settings: normalizeIxSettings(
                settings.invoicexpress_settings,
              ),
            }
          : null
      }
      recentInvoices={(recentInvoices as unknown as RecentInvoice[]) ?? []}
      appUrl={base}
      moloniRedirectUri={moloniRedirectUri(base)}
      moloniCallback={
        params.faturacao === "moloni" && (params.ligado || params.erro)
          ? {
              ok: params.ligado === "1",
              error: typeof params.erro === "string" ? params.erro : null,
            }
          : null
      }
    />
  );
}

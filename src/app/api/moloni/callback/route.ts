import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/permissions";
import { appUrl } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  connectMoloniWithCode,
  listMoloniCompanies,
  loadMoloniConfig,
  moloniRedirectUri,
} from "@/lib/moloni";

// Regresso do login no Moloni: troca o código pelos tokens (guardados
// cifrados) e, se a conta só tiver uma empresa, escolhe-a logo.
export async function GET(request: NextRequest) {
  const base = await appUrl();
  const back = (query: string) => {
    const response = NextResponse.redirect(
      `${base}/integracoes?faturacao=moloni&${query}`,
    );
    response.cookies.delete({ name: "moloni_oauth", path: "/api/moloni" });
    return response;
  };

  const denied = await requireAdmin();
  if (denied) return back("erro=permissao");
  // Só aceita o regresso de um pedido iniciado neste browser há pouco.
  if (!request.cookies.get("moloni_oauth")?.value) return back("erro=expirado");

  const code = request.nextUrl.searchParams.get("code");
  if (!code || !/^[A-Za-z0-9._-]{8,200}$/.test(code)) {
    return back("erro=recusado");
  }

  const config = await loadMoloniConfig();
  const admin = createAdminClient();
  if (!config || !admin) return back("erro=sem-dados");

  const connected = await connectMoloniWithCode({
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    redirectUri: moloniRedirectUri(base),
    code,
  });
  if (!connected.success) return back("erro=token");

  const companies = await listMoloniCompanies(config);
  const single =
    companies.success && companies.data.length === 1 ? companies.data[0] : null;
  const { data: row } = await admin
    .from("integration_settings")
    .select("invoicing_provider")
    .eq("id", true)
    .maybeSingle();
  await admin
    .from("integration_settings")
    .update({
      moloni_connected_at: new Date().toISOString(),
      ...(single
        ? { moloni_company_id: single.id, moloni_company_name: single.name }
        : {}),
      ...(single && !row?.invoicing_provider
        ? { invoicing_provider: "moloni" }
        : {}),
    })
    .eq("id", true);

  return back("ligado=1");
}

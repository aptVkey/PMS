import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/permissions";
import { appUrl } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { moloniAuthorizeUrl, moloniRedirectUri } from "@/lib/moloni";

// Início da ligação ao Moloni: leva o administrador ao login do próprio
// Moloni (a password nunca passa pela Noctiva). Um cookie de curta duração
// prova, no regresso, que foi este browser que iniciou o pedido.
export async function GET() {
  const base = await appUrl();
  const back = (query: string) =>
    NextResponse.redirect(`${base}/integracoes?faturacao=moloni&${query}`);

  const denied = await requireAdmin();
  if (denied) return back("erro=permissao");

  const admin = createAdminClient();
  const { data } = admin
    ? await admin
        .from("integration_settings")
        .select("moloni_client_id")
        .eq("id", true)
        .maybeSingle()
    : { data: null };
  if (!data?.moloni_client_id) return back("erro=sem-dados");

  const response = NextResponse.redirect(
    moloniAuthorizeUrl(data.moloni_client_id, moloniRedirectUri(base)),
  );
  response.cookies.set("moloni_oauth", randomBytes(16).toString("hex"), {
    httpOnly: true,
    secure: base.startsWith("https://"),
    sameSite: "lax",
    path: "/api/moloni",
    maxAge: 600,
  });
  return response;
}

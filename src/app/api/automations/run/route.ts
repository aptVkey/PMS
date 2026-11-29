import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { recordAutomationRun } from "@/lib/automation-log";
import { runAutoInvoicing } from "@/lib/invoicing";
import { readIntegrationSecret } from "@/lib/integrations";
import { runAutomations } from "@/lib/automations";

// Chamada periodicamente pelo pg_cron (ver migração
// email_automation_scheduling), autenticada por um segredo partilhado
// gerado nessa mesma migração — nunca exposto na interface.

// Comparação em tempo constante (não revela o segredo pelo tempo de resposta).
function sameSecret(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const expectedSecret = await readIntegrationSecret("automation_cron_secret");
  const providedSecret = request.headers.get("x-automation-secret");

  if (!expectedSecret || !sameSecret(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const summary = await runAutomations();

  // Histórico do separador Automação.
  const sent = summary.steps.reduce((total, step) => total + step.sent, 0);
  const failed = summary.steps.reduce((total, step) => total + step.failed, 0);
  await recordAutomationRun("email_flows", {
    status: failed > 0 ? "erro" : "ok",
    affected: sent,
    summary:
      [sent && `${sent} email(s) enviado(s)`, failed && `${failed} falhado(s)`]
        .filter(Boolean)
        .join(" · ") || "Sem envios",
    details: summary.steps.filter((step) => step.sent || step.failed),
  });

  // Faturação automática na TOC Online (só se estiver ligada).
  const invoicing = await runAutoInvoicing();
  if (invoicing) {
    await recordAutomationRun("invoicing", {
      status: invoicing.failed > 0 ? "erro" : "ok",
      affected: invoicing.issued + invoicing.credited,
      summary:
        [
          invoicing.issued && `${invoicing.issued} fatura(s) emitida(s)`,
          invoicing.credited && `${invoicing.credited} nota(s) de crédito`,
          invoicing.failed &&
            `${invoicing.failed} com erro: ${invoicing.errors[0] ?? ""}`,
        ]
          .filter(Boolean)
          .join(" · ") || "Sem faturas por emitir",
      details: invoicing,
    });
  }

  return NextResponse.json({ ...summary, invoicing });
}

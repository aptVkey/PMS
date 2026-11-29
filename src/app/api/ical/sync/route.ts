import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { recordAutomationRun } from "@/lib/automation-log";
import { readIntegrationSecret } from "@/lib/integrations";
import { syncAllIcalFeeds } from "@/lib/ical-sync";

// Chamada periodicamente pelo pg_cron (ver migração ical_sync_scheduling),
// autenticada pelo mesmo segredo partilhado usado pelas automações de
// email — nunca exposto na interface.
// Vários feeds lentos processados um a um podem demorar — dá mais tempo do
// que o limite por omissão da plataforma.

export const maxDuration = 60;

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

  const results = await syncAllIcalFeeds();

  // Histórico do separador Automação.
  let created = 0;
  let updated = 0;
  let cancelled = 0;
  let failed = 0;
  for (const { result } of results) {
    if (result.success) {
      created += result.created;
      updated += result.updated;
      cancelled += result.cancelled;
    } else {
      failed += 1;
    }
  }
  const parts = [
    created && `${created} nova(s)`,
    updated && `${updated} atualizada(s)`,
    cancelled && `${cancelled} cancelada(s)`,
    failed && `${failed} canal(is) com erro`,
  ].filter(Boolean);
  await recordAutomationRun("ical_sync", {
    status: failed > 0 ? "erro" : "ok",
    affected: created + updated + cancelled,
    summary: parts.join(" · ") || "Sem alterações",
    details: results,
  });

  return NextResponse.json({ ranAt: new Date().toISOString(), results });
}

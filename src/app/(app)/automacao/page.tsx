import { createClient } from "@/lib/supabase/server";
import { getCurrentStaff } from "@/lib/current-staff";
import type { AutomationOverview, AutomationRun } from "@/lib/automation";
import { AutomacaoClient } from "./automacao-client";

export const metadata = { title: "Automação" };

export default async function AutomacaoPage() {
  const supabase = await createClient();
  const me = await getCurrentStaff();

  // Um só pedido para o estado de todas as automações (função segura) e o
  // histórico mais recente.
  const [{ data: overview }, { data: runs }] = await Promise.all([
    supabase.rpc("automation_overview"),
    supabase
      .from("automation_runs")
      .select("*")
      .order("ran_at", { ascending: false })
      .limit(40),
  ]);

  return (
    <AutomacaoClient
      overview={overview as AutomationOverview | null}
      runs={(runs as AutomationRun[]) ?? []}
      canManage={me.permissions.includes("automacao")}
    />
  );
}

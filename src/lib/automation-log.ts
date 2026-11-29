import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

// Regista as execuções das tarefas agendadas no histórico do separador
// Automação. Guarda sempre a hora da última execução; só cria uma linha no
// histórico quando a execução fez alguma coisa ou deu erro (para não encher
// o histórico com corridas vazias a cada 10–15 minutos).

export type AutomationKey = "ical_sync" | "email_flows" | "invoicing";

const LAST_RUN_COLUMN: Partial<Record<AutomationKey, string>> = {
  ical_sync: "ical_last_run_at",
  email_flows: "email_last_run_at",
};

export async function recordAutomationRun(
  automation: AutomationKey,
  run: {
    status: "ok" | "erro";
    affected: number;
    summary: string;
    details?: unknown;
  },
): Promise<void> {
  const admin = createAdminClient();
  if (!admin) return;
  try {
    const column = LAST_RUN_COLUMN[automation];
    if (column) {
      await admin
        .from("automation_settings")
        .update({ [column]: new Date().toISOString() })
        .eq("id", true);
    }
    if (run.affected > 0 || run.status === "erro") {
      await admin.from("automation_runs").insert({
        automation,
        status: run.status,
        affected: run.affected,
        summary: run.summary,
        details: run.details ?? null,
      });
    }
  } catch {
    // O registo nunca pode fazer falhar a automação em si.
  }
}

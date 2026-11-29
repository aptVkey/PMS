// Tipos e textos do separador Automação.

export type AutomationOverview = {
  settings: {
    booking_status_enabled: boolean;
    booking_status_last_run_at: string | null;
    ical_last_run_at: string | null;
    email_last_run_at: string | null;
  };
  app_url_ok: boolean | null;
  resend_ok: boolean | null;
  cron: Record<string, boolean>;
  ical: { feeds: number; errors: number; last_synced_at: string | null };
  email: {
    active_flows: number;
    sent_30d: number;
    last_sent_at: string | null;
  };
  cleaning_30d: number;
  cash_30d: number;
  status_30d: number;
  pending_past: number;
  confirmed_past: number;
  invoicing?: {
    configured: boolean | null;
    auto_issue: boolean | null;
    issued_30d: number;
    errors_7d: number;
    unbilled_30d: number;
  };
};

export type AutomationKind =
  "booking_status" | "ical_sync" | "email_flows" | "invoicing";

export type AutomationRun = {
  id: string;
  automation: AutomationKind;
  ran_at: string;
  status: "ok" | "erro";
  affected: number;
  summary: string;
  details: unknown;
};

export const AUTOMATION_LABELS: Record<AutomationKind, string> = {
  booking_status: "Estados das reservas",
  ical_sync: "Sincronização de canais",
  email_flows: "Emails automáticos",
  invoicing: "Faturação TOC Online",
};

// "há 5 min", "há 3 h", "há 2 dias" — ou "nunca".
export function relativeTime(iso: string | null, now: number): string {
  if (!iso) return "nunca";
  const minutes = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "agora mesmo";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? "há 1 dia" : `há ${days} dias`;
}

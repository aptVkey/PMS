import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { getCurrentStaff } from "@/lib/current-staff";
import { loadLaborCosts } from "@/lib/sensitive-data";
import type {
  ReportingBooking,
  ReportingCleaningTask,
  ReportingMaintenanceIssue,
} from "@/lib/reporting";
import { RelatoriosClient } from "./relatorios-client";

export default async function RelatoriosPage() {
  const supabase = await createClient();
  // Já calculado pelo layout neste pedido (cache): não volta à rede.
  const me = await getCurrentStaff();

  const [
    { data: rooms },
    { data: bookings },
    { data: cleaningTasks },
    { data: maintenanceIssues },
  ] = await Promise.all([
    supabase.from("rooms").select("id, name"),
    fetchAll((from, to) =>
      supabase
        .from("bookings")
        .select(
          "id, check_in, check_out, status, total_amount, channel, guest_id, room_id, num_adults, num_children, num_infants, payments(amount), guest:guests(name, visit_count, nationality)",
        )
        .order("check_in", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      supabase
        .from("cleaning_tasks")
        .select("id, status, started_at, completed_at, assigned_to")
        .order("id")
        .range(from, to),
    ),
    supabase
      .from("maintenance_issues")
      .select("id, status, priority, started_at, completed_at, assigned_to"),
  ]);

  const isAdmin = me.permissions.includes("equipas");

  // Valor/hora e custos de manutenção por uma função segura (só chegam a
  // quem tem Equipas/Relatórios) e juntados aqui no servidor.
  const laborCosts = isAdmin
    ? await loadLaborCosts(supabase)
    : { rates: new Map<string, number>(), maintenance: new Map() };
  const withRate = <T extends { assigned_to?: string | null }>(row: T) => ({
    ...row,
    assignee: {
      hourly_rate: row.assigned_to
        ? (laborCosts.rates.get(row.assigned_to) ?? null)
        : null,
    },
  });

  const { data: cleaningResults } = isAdmin
    ? await supabase.from("cleaning_task_results").select("task_id, total_cost")
    : { data: [] };
  const resultByTask = new Map(
    (cleaningResults ?? []).map((result) => [result.task_id, result]),
  );
  const cleaningWithResults = (
    (cleaningTasks ?? []) as unknown as (ReportingCleaningTask & {
      id: string;
      assigned_to: string | null;
    })[]
  ).map((task) => ({
    ...withRate(task),
    result: resultByTask.get(task.id) ?? null,
  }));

  return (
    <RelatoriosClient
      bookings={(bookings as unknown as ReportingBooking[]) ?? []}
      rooms={(rooms as { id: string; name: string }[]) ?? []}
      cleaningTasks={isAdmin ? cleaningWithResults : []}
      maintenanceIssues={
        isAdmin
          ? (
              (maintenanceIssues ??
                []) as unknown as (ReportingMaintenanceIssue & {
                id: string;
                assigned_to: string | null;
              })[]
            ).map((issue) => ({
              ...withRate(issue),
              total_cost:
                laborCosts.maintenance.get(issue.id)?.total_cost ?? null,
            }))
          : []
      }
      isAdmin={isAdmin}
    />
  );
}

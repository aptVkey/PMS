import { createClient } from "@/lib/supabase/server";
import { getCurrentStaff } from "@/lib/current-staff";
import { loadLaborCosts } from "@/lib/sensitive-data";
import type {
  ReportingBooking,
  ReportingCleaningTask,
  ReportingMaintenanceIssue,
} from "@/lib/reporting";
import { RelatoriosClient } from "../../../relatorios/relatorios-client";

export default async function AlojamentoEstatisticasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  // Já calculado pelo layout neste pedido (cache): não volta à rede.
  const me = await getCurrentStaff();

  const { data: roomsData } = await supabase
    .from("rooms")
    .select("id, name")
    .eq("property_id", id);

  const rooms = (roomsData as { id: string; name: string }[]) ?? [];
  const roomIds = rooms.map((r) => r.id);

  const [
    { data: bookings },
    { data: cleaningTasks },
    { data: maintenanceIssues },
  ] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        "id, check_in, check_out, status, total_amount, channel, guest_id, room_id, num_adults, num_children, num_infants, payments(amount), guest:guests(name, visit_count, nationality)",
      )
      .in("room_id", roomIds)
      .order("check_in", { ascending: false }),
    supabase
      .from("cleaning_tasks")
      .select("room_id, status, started_at, completed_at, assigned_to")
      .in("room_id", roomIds),
    supabase
      .from("maintenance_issues")
      .select(
        "id, room_id, status, priority, started_at, completed_at, assigned_to",
      )
      .in("room_id", roomIds),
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

  return (
    <RelatoriosClient
      bookings={(bookings as unknown as ReportingBooking[]) ?? []}
      rooms={rooms}
      cleaningTasks={
        isAdmin
          ? (
              (cleaningTasks ?? []) as unknown as (ReportingCleaningTask & {
                assigned_to: string | null;
              })[]
            ).map(withRate)
          : []
      }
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

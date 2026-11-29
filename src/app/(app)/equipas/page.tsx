import { createClient } from "@/lib/supabase/server";
import { getCurrentStaff } from "@/lib/current-staff";
import type { StaffMember } from "@/lib/staff";
import type {
  CleaningProgress,
  CleaningTask,
  CleaningTaskResult,
} from "@/lib/cleaning";
import { addDaysISO, todayISO } from "@/lib/date-utils";
import type { MaintenanceIssue } from "@/lib/maintenance";
import {
  MAINTENANCE_PUBLIC_COLUMNS,
  STAFF_PUBLIC_COLUMNS,
  loadGuestNames,
  loadLaborCosts,
} from "@/lib/sensitive-data";
import { EquipasClient } from "./equipas-client";

export default async function EquipasPage() {
  const supabase = await createClient();
  // Já calculado pelo layout neste pedido (cache): não volta à rede.
  const me = await getCurrentStaff();

  const [
    { data: staff },
    { data: rooms },
    { data: cleaningTasks },
    { data: maintenanceIssues },
    { data: progressRows },
    laborCosts,
  ] = await Promise.all([
    supabase.from("staff").select(STAFF_PUBLIC_COLUMNS).order("created_at"),
    supabase.from("rooms").select("id, name").order("name"),
    supabase
      .from("cleaning_tasks")
      .select(
        "*, room:rooms(name), assignee:staff(name), booking:bookings(guest_id)",
      )
      // Só a janela que o ecrã usa (o histórico completo está nos
      // Relatórios): ler tudo crescia sem fim e, a partir de 1000 linhas,
      // o Supabase cortaria precisamente as tarefas mais recentes.
      .gte("task_date", addDaysISO(todayISO(), -90))
      .lte("task_date", addDaysISO(todayISO(), 180))
      .order("task_date"),
    supabase
      .from("maintenance_issues")
      .select(
        `${MAINTENANCE_PUBLIC_COLUMNS}, room:rooms(name), assignee:staff(name)`,
      )
      .order("created_at"),
    // Progresso da checklist por tarefa, numa janela à volta de hoje.
    supabase.rpc("cleaning_task_progress", {
      p_from: addDaysISO(todayISO(), -14),
      p_to: addDaysISO(todayISO(), 60),
    }),
    // Valor/hora e custos: só chegam a quem tem Equipas/Relatórios.
    loadLaborCosts(supabase),
  ]);

  const cleaningProgress: Record<string, CleaningProgress> = {};
  for (const row of (progressRows as
    { task_id: string; total: number; done: number }[] | null) ?? []) {
    cleaningProgress[row.task_id] = { done: row.done, total: row.total };
  }

  const currentUserId = me.userId ?? "";
  const staffList = ((staff ?? []) as Omit<StaffMember, "hourly_rate">[]).map(
    (member) => ({
      ...member,
      hourly_rate: laborCosts.rates.get(member.id) ?? null,
    }),
  ) as StaffMember[];
  const currentStaff = staffList.find((member) => member.id === currentUserId);
  const permissions = currentStaff?.permissions ?? [];
  const isAdmin = permissions.includes("equipas");

  // Os custos e valores à hora são sensíveis: só
  // o Administrador (permissão "equipas") os recebe. Para os restantes,
  // removemos antes de enviar para o cliente — nunca chegam ao browser.
  // O executor recebe os horários da limpeza para acompanhar o cronómetro.
  const staffForClient = isAdmin
    ? staffList
    : staffList.map((member) => ({ ...member, hourly_rate: null }));

  const { data: cleaningResults } = isAdmin
    ? await supabase.from("cleaning_task_results").select("*")
    : { data: [] };
  const resultsByTask = new Map(
    ((cleaningResults ?? []) as CleaningTaskResult[]).map((result) => [
      result.task_id,
      result,
    ]),
  );
  // Nome do hóspede da saída: só o nome, por uma função segura (a equipa
  // de limpeza não tem acesso à ficha completa dos hóspedes).
  type RawTask = Omit<CleaningTask, "assignee" | "booking"> & {
    assignee: { name: string } | null;
    booking: { guest_id: string | null } | null;
  };
  const rawTasks = (cleaningTasks as unknown as RawTask[]) ?? [];
  const guestNames = await loadGuestNames(
    supabase,
    rawTasks.map((task) => task.booking?.guest_id),
  );
  const cleaningTasksRaw: CleaningTask[] = rawTasks.map((task) => {
    const guestName = task.booking?.guest_id
      ? guestNames.get(task.booking.guest_id)
      : undefined;
    return {
      ...task,
      assignee: task.assignee
        ? {
            ...task.assignee,
            hourly_rate: task.assigned_to
              ? (laborCosts.rates.get(task.assigned_to) ?? null)
              : null,
          }
        : null,
      booking: guestName ? { guest: { name: guestName } } : null,
    } as CleaningTask;
  });
  const cleaningTasksForClient = isAdmin
    ? cleaningTasksRaw.map((task) => ({
        ...task,
        result: resultsByTask.get(task.id) ?? null,
      }))
    : cleaningTasksRaw.map((task) => ({
        ...task,
        assignee: task.assignee
          ? { ...task.assignee, hourly_rate: null }
          : null,
      }));

  type RawIssue = Omit<
    MaintenanceIssue,
    "assignee" | "hourly_rate_snapshot" | "total_cost"
  > & { assignee: { name: string } | null };
  const maintenanceIssuesRaw: MaintenanceIssue[] = (
    (maintenanceIssues as unknown as RawIssue[]) ?? []
  ).map((issue) => {
    const costs = laborCosts.maintenance.get(issue.id);
    return {
      ...issue,
      hourly_rate_snapshot: costs?.hourly_rate_snapshot ?? null,
      total_cost: costs?.total_cost ?? null,
      assignee: issue.assignee
        ? {
            ...issue.assignee,
            hourly_rate: issue.assigned_to
              ? (laborCosts.rates.get(issue.assigned_to) ?? null)
              : null,
          }
        : null,
    };
  });
  const maintenanceIssuesForClient = isAdmin
    ? maintenanceIssuesRaw
    : maintenanceIssuesRaw.map((issue) => ({
        ...issue,
        started_at: null,
        completed_at: null,
        hourly_rate_snapshot: null,
        total_cost: null,
        assignee: issue.assignee
          ? { ...issue.assignee, hourly_rate: null }
          : null,
      }));

  return (
    <EquipasClient
      staff={staffForClient}
      rooms={(rooms as { id: string; name: string }[]) ?? []}
      cleaningTasks={cleaningTasksForClient}
      cleaningProgress={cleaningProgress}
      maintenanceIssues={maintenanceIssuesForClient}
      currentUserId={currentUserId}
      permissions={permissions}
    />
  );
}

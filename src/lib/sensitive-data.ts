import "server-only";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

// Dados sensíveis lidos por funções seguras da base de dados, em vez de
// colunas abertas a toda a equipa:
// - valor/hora da equipa e custos da manutenção: só quem tem a permissão
//   Equipas ou Relatórios (labor_costs);
// - nome do hóspede: qualquer colaborador ativo, mas só o nome — documentos,
//   telefones e e-mails ficam para quem tem Hóspedes/Reservas (guest_names).

export type LaborCosts = {
  rates: Map<string, number>;
  maintenance: Map<
    string,
    { hourly_rate_snapshot: number | null; total_cost: number | null }
  >;
};

export async function loadLaborCosts(supabase: Client): Promise<LaborCosts> {
  const rates = new Map<string, number>();
  const maintenance: LaborCosts["maintenance"] = new Map();
  const { data, error } = await supabase.rpc("labor_costs");
  if (error || !data) return { rates, maintenance };

  const payload = data as {
    rates?: { id: string; hourly_rate: number | null }[];
    maintenance?: {
      id: string;
      hourly_rate_snapshot: number | null;
      total_cost: number | null;
    }[];
  };
  for (const row of payload.rates ?? []) {
    if (row.hourly_rate !== null) rates.set(row.id, Number(row.hourly_rate));
  }
  for (const row of payload.maintenance ?? []) {
    maintenance.set(row.id, {
      hourly_rate_snapshot:
        row.hourly_rate_snapshot === null
          ? null
          : Number(row.hourly_rate_snapshot),
      total_cost: row.total_cost === null ? null : Number(row.total_cost),
    });
  }
  return { rates, maintenance };
}

export async function loadGuestNames(
  supabase: Client,
  guestIds: (string | null | undefined)[],
): Promise<Map<string, string>> {
  const ids = Array.from(new Set(guestIds.filter((id): id is string => !!id)));
  const names = new Map<string, string>();
  if (ids.length === 0) return names;
  const { data } = await supabase.rpc("guest_names", { p_ids: ids });
  for (const row of (data as { id: string; name: string }[] | null) ?? []) {
    names.set(row.id, row.name);
  }
  return names;
}

// Colunas de manutenção sem os custos (os custos vêm de loadLaborCosts).
export const MAINTENANCE_PUBLIC_COLUMNS =
  "id, room_id, location_label, title, description, priority, status, assigned_to, started_at, completed_at, created_at, updated_at";

// Colunas da equipa sem o valor/hora (vem de loadLaborCosts).
export const STAFF_PUBLIC_COLUMNS =
  "id, name, email, role_label, permissions, active, created_at";

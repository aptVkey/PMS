"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/permissions";

type Result = { error: string } | { success: true; changed: number };

function refresh() {
  revalidatePath("/automacao");
  revalidatePath("/reservas");
  revalidatePath("/");
}

async function runNow(): Promise<Result> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("run_booking_status_automation");
  if (error) return { error: "Não foi possível correr a automação agora." };
  const result = data as { em_curso?: number[]; concluidas?: number[] } | null;
  refresh();
  return {
    success: true,
    changed:
      (result?.em_curso?.length ?? 0) + (result?.concluidas?.length ?? 0),
  };
}

// Liga/desliga os estados automáticos das reservas. Ao ligar, corre logo
// uma vez para pôr em dia o que já devia ter mudado.
export async function setBookingStatusAutomation(
  enabled: boolean,
): Promise<Result> {
  const denied = await requirePermission("automacao");
  if (denied) return denied;

  const supabase = await createClient();
  const { error } = await supabase
    .from("automation_settings")
    .update({
      booking_status_enabled: enabled === true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);
  if (error) return { error: "Não foi possível guardar. Tenta novamente." };

  if (enabled) return runNow();
  refresh();
  return { success: true, changed: 0 };
}

export async function runBookingStatusNow(): Promise<Result> {
  const denied = await requirePermission("automacao", "reservas");
  if (denied) return denied;
  return runNow();
}

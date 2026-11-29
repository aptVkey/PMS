"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/permissions";
import { DOCUMENT_TYPES } from "@/lib/guests";
import { isValidPortugueseNif } from "@/lib/toconline";

const GuestSchema = z.object({
  name: z.string().min(1, { error: "O nome é obrigatório." }),
  email: z
    .union([z.email({ error: "Introduz um email válido." }), z.literal("")])
    .optional(),
  phone: z.string().optional(),
  birthday: z.string().optional(),
  nationality: z.string().optional(),
  documentType: z.union([z.enum(DOCUMENT_TYPES), z.literal("")]).optional(),
  documentNumber: z.string().optional(),
  notes: z.string().optional(),
  taxNumber: z.string().trim().max(30).optional(),
  billingAddress: z.string().trim().max(200).optional(),
  billingPostcode: z.string().trim().max(20).optional(),
  billingCity: z.string().trim().max(80).optional(),
  billingCountry: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}(-[A-Z]{2})?$/)
    .optional(),
});

export type GuestFormState = { error: string } | { success: true } | undefined;

export async function saveGuest(
  _prevState: GuestFormState,
  formData: FormData,
): Promise<GuestFormState> {
  const denied = await requirePermission("hospedes");
  if (denied) return denied;

  const parsed = GuestSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
    birthday: formData.get("birthday") || undefined,
    nationality: formData.get("nationality") || undefined,
    documentType: formData.get("documentType") || undefined,
    documentNumber: formData.get("documentNumber") || undefined,
    notes: formData.get("notes") || undefined,
    taxNumber: formData.get("taxNumber") || undefined,
    billingAddress: formData.get("billingAddress") || undefined,
    billingPostcode: formData.get("billingPostcode") || undefined,
    billingCity: formData.get("billingCity") || undefined,
    billingCountry: formData.get("billingCountry") || undefined,
  });

  if (!parsed.success) {
    return { error: "Verifica os campos assinalados e tenta novamente." };
  }

  const nif = parsed.data.taxNumber?.replace(/\s/g, "") || "";
  const country = parsed.data.billingCountry || "PT";
  if (nif && country.startsWith("PT") && !isValidPortugueseNif(nif)) {
    return { error: "O NIF português não é válido." };
  }

  const supabase = await createClient();

  const payload = {
    name: parsed.data.name,
    email: parsed.data.email || null,
    phone: parsed.data.phone || null,
    birthday: parsed.data.birthday || null,
    nationality: parsed.data.nationality || null,
    document_type: parsed.data.documentType || null,
    document_number: parsed.data.documentNumber || null,
    notes: parsed.data.notes || null,
    tax_number: nif || null,
    billing_address: parsed.data.billingAddress || null,
    billing_postcode: parsed.data.billingPostcode || null,
    billing_city: parsed.data.billingCity || null,
    billing_country: parsed.data.billingCountry || null,
  };

  const id = formData.get("id");
  const { error } = id
    ? await supabase.from("guests").update(payload).eq("id", String(id))
    : await supabase.from("guests").insert(payload);

  if (error) {
    return { error: "Não foi possível guardar o hóspede. Tenta novamente." };
  }

  revalidatePath("/hospedes");
  return { success: true };
}

export async function deleteGuest(
  guestId: string,
): Promise<{ error: string } | { success: true }> {
  const denied = await requirePermission("hospedes");
  if (denied) return denied;

  const supabase = await createClient();

  const { error } = await supabase.from("guests").delete().eq("id", guestId);

  if (error) {
    return { error: "Não foi possível eliminar o hóspede. Tenta novamente." };
  }

  revalidatePath("/hospedes");
  return { success: true };
}

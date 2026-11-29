import { createClient } from "@/lib/supabase/server";
import { WebsitePreview } from "./website-preview";

export const metadata = { title: "Website" };

export default async function WebsitePage() {
  const supabase = await createClient();
  // Alojamentos que aparecem no website (com pelo menos uma unidade publicada).
  const { data } = await supabase
    .from("properties")
    .select("id, name, rooms!inner(id)")
    .eq("rooms.is_published", true)
    .order("name");

  const properties = ((data as { id: string; name: string }[]) ?? []).map(
    ({ id, name }) => ({ id, name }),
  );

  return <WebsitePreview properties={properties} />;
}

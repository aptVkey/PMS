import type { Metadata } from "next";
import { SITE } from "@/lib/site";

// As páginas públicas dos alojamentos mostram a marca do website, não a da
// plataforma de gestão (Noctiva).
export const metadata: Metadata = {
  title: { absolute: SITE.name, template: `%s · ${SITE.name}` },
};

export default function PublicPropertyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

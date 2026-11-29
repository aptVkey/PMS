import type { Metadata, Viewport } from "next";
import { brandSans, brandSerif } from "@/components/brand/fonts";
import { BRAND } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s — ${BRAND.name}` },
  description: `${BRAND.motto} ${BRAND.description}`,
  applicationName: BRAND.name,
};

export const viewport: Viewport = {
  themeColor: "#f0e9df",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt"
      className={`h-full antialiased ${brandSans.variable} ${brandSerif.variable}`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}

import { Geist, Geist_Mono } from "next/font/google";

// Tipografia da marca Noctiva: Geist para interface e títulos (geométrica,
// técnica, muito legível em tamanhos pequenos) e Geist Mono para números,
// etiquetas e dados — a "voz de terminal" da plataforma.
export const brandSans = Geist({
  subsets: ["latin"],
  variable: "--font-brand-sans",
  display: "swap",
});

export const brandMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-brand-mono",
  display: "swap",
});

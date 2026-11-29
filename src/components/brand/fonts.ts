import { Instrument_Serif, Inter_Tight } from "next/font/google";

// Tipografia Noctiva — a mesma família editorial da Estadia Direta:
// Instrument Serif para títulos (calma, de revista) e Inter Tight para a
// interface, números e etiquetas (compacta, muito legível em tamanho pequeno).
export const brandSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-brand-serif",
  display: "swap",
});

export const brandSans = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-brand-sans",
  display: "swap",
});

import { notFound } from "next/navigation";

// Qualquer URL desconhecido dentro de /site mostra o 404 do website (e não o
// 404 global da plataforma).
export default function UnknownSitePage() {
  notFound();
}

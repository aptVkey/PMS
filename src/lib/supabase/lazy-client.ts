"use client";

import type { createClient } from "./client";

type BrowserSupabase = ReturnType<typeof createClient>;

let clientPromise: Promise<BrowserSupabase> | null = null;

// O supabase-js no browser pesa ~240 KB. Só serve para tempo real e uploads,
// por isso é carregado à parte, depois de a página aparecer — e uma só vez.
export function loadBrowserSupabase(): Promise<BrowserSupabase> {
  clientPromise ??= import("./client").then((module) => module.createClient());
  return clientPromise;
}

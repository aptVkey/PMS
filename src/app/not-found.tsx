import Link from "next/link";
import { BrandLogo } from "@/components/brand/logo";
import { BRAND } from "@/lib/brand";

export default function NotFound() {
  return (
    <div className="nx-brand relative isolate flex min-h-svh flex-col bg-surface-1 px-5 text-ink">
      <div aria-hidden className="nx-ambient" />
      <header className="mx-auto w-full max-w-[1280px] py-6">
        <BrandLogo size={28} wordClassName="text-ink" />
      </header>
      <main className="nx-page mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center pb-24">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-action">
          Erro 404 · Página não encontrada
        </p>
        <h1 className="mt-6 text-[clamp(96px,22vw,280px)] font-semibold leading-[0.8] tracking-[-0.08em]">
          4<span className="nx-gradient-text">0</span>4
        </h1>
        <p className="mt-8 max-w-md text-[18px] leading-relaxed text-ink-muted">
          Esta noite não está no calendário. A página pode ter mudado de sítio
          ou nunca ter existido.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-pill bg-action px-6 py-3 text-[14px] font-semibold text-on-primary shadow-[0_0_0_1px_rgba(209,254,73,0.4),0_14px_40px_-14px_rgba(209,254,73,0.7)] hover:bg-action-hover"
          >
            Voltar à {BRAND.name} →
          </Link>
          <Link
            href="/site"
            className="rounded-pill border border-border px-6 py-3 text-[14px] font-semibold text-ink hover:border-action hover:text-action"
          >
            Ver o website
          </Link>
        </div>
      </main>
    </div>
  );
}

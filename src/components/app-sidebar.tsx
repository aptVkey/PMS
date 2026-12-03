"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Building2, ChevronRight, LogOut, X } from "lucide-react";
import { filterNavSectionsByPermissions } from "@/lib/navigation";
import { BRAND } from "@/lib/brand";
import { BrandLogo } from "@/components/brand/logo";
import type { PermissionKey } from "@/lib/staff";

export function AppSidebar({
  permissions, open, onNavigate, userEmail, logoutAction,
}: {
  permissions: PermissionKey[];
  open: boolean;
  onNavigate: () => void;
  userEmail: string;
  logoutAction: (formData: FormData) => void | Promise<void>;
}) {
  const pathname = usePathname();
  const sections = filterNavSectionsByPermissions(permissions);
  const initials = userEmail.slice(0, 2).toUpperCase() || "P";
  const sidebarRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  // Item clicado fica ativo logo, sem esperar que a página nova carregue.
  // Só vale enquanto o endereço não muda — depois manda o pathname.
  const [pending, setPending] = useState<{ href: string; from: string } | null>(null);
  const optimisticHref = pending && pending.from === pathname ? pending.href : null;
  const isActiveHref = (href: string) =>
    optimisticHref
      ? optimisticHref === href
      : href === "/" ? pathname === "/" : pathname.startsWith(href);
  const activeHref = sections.flatMap((s) => s.items).find((item) => isActiveHref(item.href))?.href ?? null;

  // Barra de seleção única que desliza até ao item ativo (em vez de uma barra
  // por item a reaparecer a cada navegação). Mexe só no estilo do elemento.
  useLayoutEffect(() => {
    const nav = navRef.current;
    const bar = barRef.current;
    if (!nav || !bar) return;
    const place = () => {
      const link = activeHref ? nav.querySelector<HTMLElement>(`[data-nav-href="${activeHref}"]`) : null;
      if (!link) {
        bar.style.opacity = "0";
        return;
      }
      bar.style.transform = `translateY(${link.offsetTop + link.offsetHeight / 2 - 9}px)`;
      bar.style.opacity = "1";
    };
    place();
    // A primeira posição não anima (sem deslizar do topo ao abrir a app).
    const frame = requestAnimationFrame(() => { bar.dataset.ready = "true"; });
    const observer = new ResizeObserver(place);
    observer.observe(nav);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [activeHref]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const sidebar = sidebarRef.current;
    const focusable = () => Array.from(sidebar?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)') ?? []);
    focusable()[0]?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const elements = focusable();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    sidebar?.addEventListener("keydown", trapFocus);
    return () => {
      sidebar?.removeEventListener("keydown", trapFocus);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open]);

  return (
    <>
      {open && <button type="button" aria-label="Fechar menu" onClick={onNavigate}
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" />}
      <aside ref={sidebarRef} id="app-navigation" aria-label="Navegação principal" role={open ? "dialog" : undefined} aria-modal={open || undefined}
        className={`fixed inset-y-0 left-0 z-50 flex h-svh w-64 shrink-0 flex-col border-r border-border bg-canvas text-ink transition-[transform,visibility] duration-base ease-standard md:sticky md:top-0 md:z-30 md:visible md:translate-x-0 ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}>
        <div className="flex h-[72px] shrink-0 items-center justify-between px-5">
          <Link href="/" onClick={onNavigate} aria-label={`${BRAND.name} — Início`} className="rounded-md">
            <BrandLogo size={30} mark={false} wordClassName="text-ink" />
          </Link>
          <button type="button" aria-label="Fechar navegação" onClick={onNavigate} className="flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-surface-2 hover:text-ink md:hidden"><X className="h-4 w-4" /></button>
        </div>

        <div className="mx-4 mb-6 flex items-center gap-3 rounded-lg border border-border bg-canvas/60 px-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-action"><Building2 className="h-4 w-4" strokeWidth={1.7} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-ink">Gestão de alojamentos</p>
            <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-subdued"><span className="nx-live !h-1.5 !w-1.5" />Operação</p>
          </div>
        </div>

        <nav ref={navRef} className="relative min-h-0 flex-1 overflow-y-auto px-3 pb-5">
          <span ref={barRef} aria-hidden className="nx-nav-indicator" />
          {sections.map((section, index) => (
            <div key={section.title ?? `section-${index}`} className="mb-6 last:mb-0">
              {section.title && <p className="mb-2 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-subdued/80">{section.title}</p>}
              <ul className="flex flex-col gap-0.5">
                {section.items.map((item) => {
                  const isActive = item.href === activeHref;
                  const Icon = item.icon;
                  return <li key={item.href}>
                    <Link href={item.href} data-nav-href={item.href} aria-current={isActive ? "page" : undefined}
                      onClick={(event) => {
                        const newTab = event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0;
                        if (!newTab && !isActive) {
                          const next = { href: item.href, from: pathname };
                          setPending(next);
                          // Se a navegação não acontecer, volta ao estado real.
                          window.setTimeout(() => setPending((p) => (p === next ? null : p)), 8000);
                        }
                        onNavigate();
                      }}
                      className={`nx-nav-link group flex min-h-10 items-center gap-3 rounded-md px-3 py-2.5 text-[13px] transition-[background-color,color] duration-base ${isActive ? "bg-surface-2 font-semibold text-ink" : "font-medium text-ink-muted hover:bg-surface-2/60 hover:text-ink"}`}>
                      <Icon className={`h-4 w-4 shrink-0 transition-[color,transform] duration-base group-hover:scale-110 ${isActive ? "text-action" : "text-ink-subdued group-hover:text-ink"}`} strokeWidth={1.7} />
                      <span className="flex-1">{item.label}</span>
                      <ChevronRight className={`h-3.5 w-3.5 transition-[opacity,transform] duration-base ${isActive ? "text-ink-subdued opacity-100" : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-60"}`} />
                    </Link>
                  </li>;
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mx-4 flex shrink-0 items-center gap-2.5 border-t border-border py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-gradient-to-br from-action to-aurora font-mono text-[11px] font-semibold text-on-primary">{initials}</span>
          <div className="min-w-0 flex-1"><p className="text-[12px] font-semibold text-ink">A tua conta</p><p className="mt-0.5 truncate text-[11px] text-ink-subdued" title={userEmail}>{userEmail}</p></div>
          <form action={logoutAction}><button type="submit" aria-label="Terminar sessão" title="Terminar sessão" className="flex h-9 w-9 items-center justify-center rounded-md text-ink-subdued hover:bg-surface-2 hover:text-error"><LogOut className="h-4 w-4" /></button></form>
        </div>
      </aside>
    </>
  );
}

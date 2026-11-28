"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu } from "lucide-react";
import { navSections } from "@/lib/navigation";
import { BRAND } from "@/lib/brand";

const clockFormat = new Intl.DateTimeFormat("pt-PT", {
  timeZone: "Europe/Lisbon",
  weekday: "short",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

// Relógio de Lisboa ao segundo, como num terminal. Só aparece depois de
// montar, para o HTML do servidor não divergir do cliente.
function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  return (
    <time
      dateTime={now?.toISOString()}
      className="hidden min-w-[190px] text-right font-mono text-[11px] tabular-nums text-ink-subdued lg:block"
    >
      {now ? clockFormat.format(now).replace(",", " ·") : " "}
    </time>
  );
}

export function AppTopbar({
  onMenuClick,
  menuOpen,
}: {
  onMenuClick: () => void;
  menuOpen: boolean;
}) {
  const pathname = usePathname();
  const current = navSections
    .flatMap((section) => section.items)
    .find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
    );
  const label = current?.label ?? "Gestão";
  const nested = current && pathname !== current.href;

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface-1/70 px-4 backdrop-blur-xl md:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Abrir menu"
          aria-expanded={menuOpen}
          aria-controls="app-navigation"
          onClick={onMenuClick}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border text-ink hover:bg-surface-2 md:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <nav
          aria-label="Localização"
          className="flex min-w-0 items-center gap-2 text-[12px]"
        >
          <Link
            href="/"
            className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-ink-subdued hover:text-action sm:inline"
          >
            {BRAND.name}
          </Link>
          <ChevronRight className="hidden h-3 w-3 shrink-0 text-ink-subdued/60 sm:block" />
          {nested ? (
            <>
              <Link
                href={current.href}
                className="truncate text-ink-muted hover:text-action"
              >
                {label}
              </Link>
              <ChevronRight className="h-3 w-3 shrink-0 text-ink-subdued/60" />
              <span className="font-medium text-ink">Detalhe</span>
            </>
          ) : (
            <span aria-current="page" className="truncate font-medium text-ink">
              {label}
            </span>
          )}
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <LiveClock />
        <div className="flex items-center gap-2 rounded-pill border border-border bg-canvas/70 px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted">
          <span className="nx-live" />
          Online
        </div>
      </div>
    </header>
  );
}

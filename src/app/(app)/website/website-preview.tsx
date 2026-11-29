"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Monitor,
  RotateCw,
  Smartphone,
  Tablet,
} from "lucide-react";

type Device = "desktop" | "tablet" | "mobile";

const DEVICES: {
  key: Device;
  label: string;
  icon: typeof Monitor;
  width: number | null;
}[] = [
  { key: "desktop", label: "Computador", icon: Monitor, width: null },
  { key: "tablet", label: "Tablet", icon: Tablet, width: 820 },
  { key: "mobile", label: "Telemóvel", icon: Smartphone, width: 390 },
];

// O website público, tal como o cliente o vê, dentro do painel. A navegação
// dentro da pré-visualização acompanha a barra de endereço.
export function WebsitePreview({
  properties,
}: {
  properties: { id: string; name: string }[];
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [path, setPath] = useState("/site");
  const [src, setSrc] = useState("/site");
  const [origin, setOrigin] = useState("");
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setOrigin(window.location.origin), 0);
    return () => window.clearTimeout(id);
  }, []);

  const pages = [
    { label: "Início", path: "/site" },
    { label: "Contactos", path: "/site/contactos" },
    ...properties.map((p) => ({ label: p.name, path: `/p/${p.id}` })),
  ];

  function go(next: string) {
    setLoading(true);
    setPath(next);
    // Mudar o src força a navegação mesmo que seja o mesmo endereço.
    setSrc(`${next}${next.includes("?") ? "&" : "?"}_=${Date.now()}`);
  }

  function onLoad() {
    setLoading(false);
    try {
      const loc = frameRef.current?.contentWindow?.location;
      if (loc) setPath(`${loc.pathname}${loc.hash}`);
    } catch {
      // Outra origem (ex.: pagamento): mantém o último endereço conhecido.
    }
  }

  function reload() {
    setLoading(true);
    try {
      frameRef.current?.contentWindow?.location.reload();
    } catch {
      go(path);
    }
  }

  const fullUrl = `${origin}${path}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sem acesso à área de transferência.
    }
  }

  const width = DEVICES.find((d) => d.key === device)?.width ?? null;
  const activePath = path.split("#")[0];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[24px] font-bold text-ink">Website</h1>
        <p className="mt-1 text-body text-ink-muted">
          O site de reservas diretas, exatamente como o cliente o vê. Navega,
          experimenta o telemóvel e partilha o link.
        </p>
      </div>

      {/* Barra de ferramentas */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-canvas p-3 shadow-card xl:flex-row xl:items-center">
        <div className="flex shrink-0 rounded-md border border-border bg-surface-1 p-0.5">
          {DEVICES.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setDevice(key)}
              aria-pressed={device === key}
              title={label}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-[13px] font-semibold transition-colors duration-fast ease-standard ${
                device === key
                  ? "bg-surface-2 text-primary"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={2} />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-surface-1 px-3">
            <span
              aria-hidden
              className={`h-2 w-2 shrink-0 rounded-full ${loading ? "animate-pulse bg-highlight" : "bg-success"}`}
            />
            <span className="truncate font-mono text-[12px] text-ink-muted">
              {fullUrl}
            </span>
          </div>
          <button
            type="button"
            onClick={reload}
            aria-label="Recarregar"
            title="Recarregar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border text-ink-muted hover:text-ink"
          >
            <RotateCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              strokeWidth={2}
            />
          </button>
          <button
            type="button"
            onClick={copy}
            title="Copiar link"
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-border px-3 text-[13px] font-semibold text-ink hover:border-action hover:text-action"
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {copied ? "Copiado" : "Copiar"}
            </span>
          </button>
          <a
            href={path}
            target="_blank"
            rel="noreferrer"
            title="Abrir numa nova janela"
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-md bg-action px-3 text-[13px] font-semibold text-on-primary hover:bg-action-hover"
          >
            <ExternalLink className="h-4 w-4" />
            <span className="hidden sm:inline">Abrir</span>
          </a>
        </div>
      </div>

      {/* Páginas */}
      <nav aria-label="Páginas do website" className="flex flex-wrap gap-1.5">
        {pages.map((p) => (
          <button
            key={p.path}
            type="button"
            onClick={() => go(p.path)}
            className={`rounded-pill border px-3 py-1 text-[12px] font-semibold transition-colors duration-fast ease-standard ${
              activePath === p.path
                ? "border-action bg-action/10 text-action"
                : "border-border text-ink-muted hover:text-ink"
            }`}
          >
            {p.label}
          </button>
        ))}
      </nav>

      {/* Pré-visualização */}
      <div className="flex justify-center rounded-lg border border-border bg-surface-1 p-3 sm:p-5">
        <div
          className={`relative w-full overflow-hidden bg-white transition-[max-width] duration-500 ease-standard ${
            width
              ? "rounded-[28px] border-[6px] border-[#2a3040] shadow-popover"
              : "rounded-md border border-border"
          }`}
          style={{ maxWidth: width ? width + 12 : "100%" }}
        >
          <iframe
            ref={frameRef}
            src={src}
            title="Pré-visualização do website"
            onLoad={onLoad}
            className="block h-[calc(100svh-330px)] min-h-[560px] w-full"
          />
        </div>
      </div>
    </div>
  );
}

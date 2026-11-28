export function BreakdownList({
  title,
  items,
  formatValue,
}: {
  title: string;
  items: { label: string; value: number; colorClass: string }[];
  formatValue?: (value: number) => string;
}) {
  const max = Math.max(1, ...items.map((item) => item.value));

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-border bg-canvas p-5 shadow-card">
      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-subdued">
        {title}
      </p>
      {items.length === 0 ? (
        <p className="text-body text-ink-subdued">Sem dados neste período.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((item, index) => (
            <div key={item.label} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[13px] text-ink-muted">
                <span>{item.label}</span>
                <span className="font-mono text-[12px] font-medium tabular-nums text-ink">
                  {formatValue ? formatValue(item.value) : item.value}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-pill bg-surface-1">
                <div
                  className={`nx-bar h-full rounded-pill ${item.colorClass}`}
                  style={{
                    width: `${(item.value / max) * 100}%`,
                    animationDelay: `${index * 70}ms`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

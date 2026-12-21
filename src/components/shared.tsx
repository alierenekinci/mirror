import type { ReactNode } from "react";
import { cn, fmt } from "@/lib/utils";

const PALETTE = [
  ["#ff9f0a", "#ff375f"],
  ["#0a84ff", "#5e5ce6"],
  ["#30d158", "#00c7be"],
  ["#bf5af2", "#ff375f"],
  ["#64d2ff", "#0a84ff"],
  ["#ffd60a", "#ff9f0a"],
  ["#ff6482", "#bf5af2"],
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const [a, b] = PALETTE[hash(name) % PALETTE.length];
  // Yalnızca harf/rakam: emoji ve süs karakterleri baş harf olmasın.
  const words = name
    .replace(/^@/, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  const initials = (words.slice(0, 2).map((w) => [...w][0]).join("") || "?").toLocaleUpperCase("tr");
  return (
    <div
      aria-hidden
      className={cn("grid size-10 shrink-0 place-items-center rounded-full text-[13px] font-semibold text-white", className)}
      style={{ backgroundImage: `linear-gradient(135deg, ${a}, ${b})` }}
    >
      {initials.slice(0, 2)}
    </div>
  );
}

export interface StatItem {
  id: string;
  label: string;
  value: number;
  hint?: string;
  tone?: string;
}

/** Tek kart içinde ince çizgilerle ayrılmış büyük sayılar; tıklanabilir. */
export function StatStrip({
  items,
  active,
  onSelect,
  className,
}: {
  items: StatItem[];
  active?: string;
  onSelect?: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid overflow-hidden rounded-3xl bg-card ring-1 ring-black/[0.04] dark:ring-white/[0.06]",
        "grid-cols-2 sm:grid-cols-3",
        items.length >= 5 ? "lg:grid-cols-5" : items.length === 4 ? "lg:grid-cols-4" : "",
        className,
      )}
    >
      {items.map((s) => {
        const isActive = s.id === active;
        const Comp = onSelect ? "button" : "div";
        return (
          <Comp
            key={s.id}
            onClick={onSelect ? () => onSelect(s.id) : undefined}
            className={cn(
              "relative flex flex-col items-start gap-1 border-b border-r border-border/70 p-5 text-left transition-colors -mb-px -mr-px",
              onSelect && "hover:bg-accent/50 cursor-pointer",
              isActive && "bg-primary/[0.06]",
            )}
          >
            <span className={cn("text-[13px] font-medium text-muted-foreground", isActive && "text-primary")}>
              {s.label}
            </span>
            <span className={cn("text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl", s.tone)}>
              {fmt(s.value)}
            </span>
            {s.hint && <span className="text-xs text-muted-foreground">{s.hint}</span>}
            {isActive && <span className="absolute inset-x-5 bottom-0 h-0.5 rounded-full bg-primary" />}
          </Comp>
        );
      })}
    </div>
  );
}

export function SectionTitle({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {description && <p className="mt-1 text-[15px] text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="py-14 text-center text-[15px] text-muted-foreground">{children}</div>;
}

/** Recharts için shadcn tarzı ipucu kutusu. */
export function ChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
  names,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string | number; value?: number; color?: string }>;
  label?: string | number;
  labelFormatter?: (l: string) => string;
  names: Record<string, string>;
}) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((p) => p.value);
  return (
    <div className="min-w-40 rounded-2xl bg-popover/95 px-3 py-2 text-xs shadow-xl ring-1 ring-black/5 backdrop-blur dark:ring-white/10">
      <div className="mb-1.5 font-medium">{labelFormatter ? labelFormatter(String(label)) : label}</div>
      {rows.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 py-0.5">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{names[String(p.dataKey)] ?? p.dataKey}</span>
          <span className="ml-auto font-medium tabular-nums">{fmt(p.value ?? 0)}</span>
        </div>
      ))}
    </div>
  );
}

const MONTHS_TR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
export function monthLabel(key: string, long = false) {
  const [y, m] = key.split("-");
  return long ? `${MONTHS_TR[+m - 1]} ${y}` : `${MONTHS_TR[+m - 1]} ’${y.slice(2)}`;
}

export function Legend({ items }: { items: Array<{ label: string; color: string }> }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

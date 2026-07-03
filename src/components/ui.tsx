import { cn } from "@/lib/cn";

/* ---------- Card ---------- */
export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface shadow-card",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  right,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 p-5 pb-3", className)}>
      <div>
        <h3 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

/* ---------- Badge / DeltaPill ---------- */
const toneMap = {
  pos: "bg-pos-50 text-pos",
  neg: "bg-neg-50 text-neg",
  neutral: "bg-paper text-muted",
  brand: "bg-brand-50 text-brand-600",
  accent: "bg-accent-50 text-accent",
  warn: "bg-warn-50 text-warn",
} as const;

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: keyof typeof toneMap;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium nums",
        toneMap[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function DeltaPill({
  value,
  suffix = "%",
  invert = false,
  className,
}: {
  value: number;
  suffix?: string;
  invert?: boolean;
  className?: string;
}) {
  const good = invert ? value <= 0 : value >= 0;
  const tone = Math.abs(value) < 0.05 ? "neutral" : good ? "pos" : "neg";
  const arrow = value > 0 ? "▲" : value < 0 ? "▼" : "▪";
  return (
    <Badge tone={tone} className={className}>
      <span className="text-[9px] leading-none">{arrow}</span>
      {value > 0 ? "+" : ""}
      {value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}
      {suffix}
    </Badge>
  );
}

/* ---------- Skeleton ---------- */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("shimmer rounded-md bg-paper", className)}
      aria-hidden
    />
  );
}

import Link from "next/link";
import { cn } from "@/lib/cn";

export function DemoMark({
  letter,
  color,
  className,
}: {
  letter: string;
  color: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-lg text-[15px] font-bold text-white",
        className,
      )}
      style={{ background: color }}
    >
      {letter}
    </span>
  );
}

export function AppHeader({
  name,
  tagline,
  color,
  letter,
  right,
}: {
  name: string;
  tagline: string;
  color: string;
  letter: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-4 px-5">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Portfolio
        </Link>
        <div className="h-5 w-px bg-border" />
        <div className="flex items-center gap-2.5">
          <DemoMark letter={letter} color={color} />
          <div className="leading-tight">
            <div className="text-[14px] font-semibold tracking-tight text-ink">{name}</div>
            <div className="text-[11px] text-muted">{tagline}</div>
          </div>
        </div>
        <div className="ml-auto">{right}</div>
      </div>
    </header>
  );
}

"use client";

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import type { WaterfallStep } from "@/lib/cockpit";
import { fmtK } from "@/lib/format";

const COLORS = { base: "#1f3a5f", total: "#b8860b", up: "#1a9d63", down: "#d64545" };

export function WaterfallChart({ steps }: { steps: WaterfallStep[] }) {
  let run = 0;
  const data = steps.map((s) => {
    if (s.type === "base" || s.type === "total") {
      if (s.type === "base") run = s.value;
      return { label: s.label, offset: 0, height: s.value, delta: s.value, color: COLORS[s.type] };
    }
    const start = run;
    const end = run + s.value;
    run = end;
    return {
      label: s.label,
      offset: Math.min(start, end),
      height: Math.abs(s.value),
      delta: s.value,
      color: s.value >= 0 ? COLORS.up : COLORS.down,
    };
  });

  const axis = { tick: { fontSize: 11, fill: "#667691" }, axisLine: false, tickLine: false } as const;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
        <CartesianGrid stroke="#eef1f5" vertical={false} />
        <XAxis dataKey="label" {...axis} interval={0} angle={-20} textAnchor="end" height={50} />
        <YAxis {...axis} tickFormatter={(v) => `${(v / 1000).toFixed(1)}M`} />
        <Tooltip
          cursor={{ fill: "rgba(31,58,95,0.05)" }}
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload;
            return (
              <div className="rounded-xl border border-border bg-surface px-3 py-2 shadow-lift">
                <div className="text-[12px] font-semibold text-ink">{label}</div>
                <div className="nums text-[12px] text-muted">{fmtK(d.delta, { sign: d.color === COLORS.up || d.color === COLORS.down })}</div>
              </div>
            );
          }}
        />
        <Bar dataKey="offset" stackId="w" fill="transparent" isAnimationActive={false} />
        <Bar dataKey="height" stackId="w" radius={[3, 3, 0, 0]} isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

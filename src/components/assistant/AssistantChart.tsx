"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";

export type ChartSpec = { type: "bar" | "line"; x: string; y: string; yLabel: string };

const NAVY = "#1f3a5f";
const GOLD = "#b8860b";
const PALETTE = ["#1f3a5f", "#2a4d78", "#5b7aa3", "#b8860b", "#d8b34d"];

function shorten(v: unknown): string {
  const s = String(v);
  const m = s.match(/^(\d{4})-(\d{2})-\d{2}$/);
  if (m) {
    const mois = ["jan", "fév", "mar", "avr", "mai", "juin", "juil", "août", "sep", "oct", "nov", "déc"];
    return `${mois[Number(m[2]) - 1]} ${m[1].slice(2)}`;
  }
  return s.length > 10 ? s.slice(0, 10) + "…" : s;
}

export function AssistantChart({
  spec,
  rows,
}: {
  spec: ChartSpec;
  rows: Record<string, number | string>[];
}) {
  const data = rows.map((r) => ({ x: shorten(r[spec.x]), y: Number(r[spec.y]) }));
  const axis = { tick: { fontSize: 11, fill: "#667691" }, axisLine: false, tickLine: false } as const;

  return (
    <div className="mt-3 rounded-xl border border-border bg-paper/40 p-2">
      <div className="px-2 pt-1 text-[11px] font-medium text-muted">{spec.yLabel}</div>
      <ResponsiveContainer width="100%" height={180}>
        {spec.type === "bar" ? (
          <BarChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
            <CartesianGrid stroke="#eef1f5" vertical={false} />
            <XAxis dataKey="x" {...axis} />
            <YAxis {...axis} />
            <Tooltip
              cursor={{ fill: "rgba(31,58,95,0.05)" }}
              contentStyle={{ borderRadius: 10, border: "1px solid #e4e9f0", fontSize: 12 }}
            />
            <Bar dataKey="y" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false}>
              {data.map((_, i) => (
                <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Bar>
          </BarChart>
        ) : (
          <LineChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
            <CartesianGrid stroke="#eef1f5" vertical={false} />
            <XAxis dataKey="x" {...axis} />
            <YAxis {...axis} />
            <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e4e9f0", fontSize: 12 }} />
            <Line type="monotone" dataKey="y" stroke={NAVY} strokeWidth={2.5} dot={{ r: 3, fill: GOLD, strokeWidth: 0 }} isAnimationActive={false} />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

"use client";

import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  LineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { fmtK } from "@/lib/format";

const C = {
  navy: "#1f3a5f",
  navySoft: "#2a4d78",
  slate: "#c9d3e0",
  gold: "#b8860b",
  grid: "#eef1f5",
  muted: "#667691",
};
const DONUT = ["#1f3a5f", "#2a4d78", "#5b7aa3", "#b8860b", "#d8b34d"];

const axis = { tick: { fontSize: 11, fill: C.muted }, axisLine: false, tickLine: false };

function Box({ label, rows }: { label?: string; rows: { name: string; value: string; color: string }[] }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 shadow-lift">
      {label && <div className="mb-1 text-[12px] font-semibold text-ink">{label}</div>}
      {rows.map((r) => (
        <div key={r.name} className="flex items-center gap-2 text-[12px] nums">
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: r.color }} />
          <span className="text-muted">{r.name}</span>
          <span className="ml-auto font-medium text-ink">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

export function CaBudgetReelChart({
  data,
}: {
  data: { label: string; caBudget: number; caReel: number | null }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="label" {...axis} interval={0} angle={-30} textAnchor="end" height={44} />
        <YAxis {...axis} tickFormatter={(v) => `${(v / 1000).toFixed(1)}M`} />
        <Tooltip
          cursor={{ fill: "rgba(31,58,95,0.05)" }}
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload;
            return (
              <Box
                label={label as string}
                rows={[
                  { name: "CA budget", value: fmtK(d.caBudget), color: C.slate },
                  { name: "CA réel", value: fmtK(d.caReel), color: C.navy },
                ]}
              />
            );
          }}
        />
        <Bar dataKey="caBudget" fill={C.slate} radius={[3, 3, 0, 0]} maxBarSize={16} isAnimationActive={false} />
        <Bar dataKey="caReel" fill={C.navy} radius={[3, 3, 0, 0]} maxBarSize={16} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function EvolutionCentreChart({
  data,
}: {
  data: { label: string; caReel: number | null; resultatReel: number | null }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="label" {...axis} interval={2} />
        <YAxis {...axis} tickFormatter={(v) => `${(v / 1000).toFixed(1)}M`} />
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload;
            return (
              <Box
                label={label as string}
                rows={[
                  { name: "CA réel", value: fmtK(d.caReel), color: C.navy },
                  { name: "Résultat", value: fmtK(d.resultatReel), color: C.gold },
                ]}
              />
            );
          }}
        />
        <Line type="monotone" dataKey="caReel" stroke={C.navy} strokeWidth={2.5} dot={false} isAnimationActive={false} />
        <Line type="monotone" dataKey="resultatReel" stroke={C.gold} strokeWidth={2.5} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DonutCharges({ data }: { data: { poste: string; montant: number }[] }) {
  const total = data.reduce((s, d) => s + d.montant, 0);
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data}
          dataKey="montant"
          nameKey="poste"
          innerRadius={52}
          outerRadius={82}
          paddingAngle={2}
          isAnimationActive={false}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={DONUT[i % DONUT.length]} stroke="none" />
          ))}
        </Pie>
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload;
            return (
              <Box
                rows={[
                  {
                    name: d.poste,
                    value: `${fmtK(d.montant)} · ${((d.montant / total) * 100).toFixed(0)}%`,
                    color: DONUT[data.findIndex((x) => x.poste === d.poste) % DONUT.length],
                  },
                ]}
              />
            );
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

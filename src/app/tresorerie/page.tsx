"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
} from "recharts";
import { AppHeader } from "@/components/AppHeader";
import { Card, CardHeader, Badge, Skeleton } from "@/components/ui";
import {
  projeter,
  bfr,
  cashLibere,
  TRESO_DEFAUT,
  LEVIERS,
  type TresoParams,
} from "@/data/tresorerie";

const NAVY = "#1f3a5f";
const TEAL = "#0f766e";
const GREY = "#94a3b8";
const RED = "#dc2626";
const HEADINGS = ["SITUATION", "LECTURE", "LEVIERS", "RECOMMANDATION"];

type Hyp = Pick<
  TresoParams,
  "treso0" | "ca0" | "growth" | "masseSalariale" | "chargesFixes" | "achatRate" | "horizon"
>;
type Lev = Pick<TresoParams, "dso" | "dpo" | "cost" | "financing">;

const HYP0: Hyp = {
  treso0: TRESO_DEFAUT.treso0,
  ca0: TRESO_DEFAUT.ca0,
  growth: TRESO_DEFAUT.growth,
  masseSalariale: TRESO_DEFAUT.masseSalariale,
  chargesFixes: TRESO_DEFAUT.chargesFixes,
  achatRate: TRESO_DEFAUT.achatRate,
  horizon: TRESO_DEFAUT.horizon,
};
const LEV0: Lev = {
  dso: TRESO_DEFAUT.dso,
  dpo: TRESO_DEFAUT.dpo,
  cost: TRESO_DEFAUT.cost,
  financing: TRESO_DEFAUT.financing,
};

const fmtK = (n: number) =>
  Math.abs(n) >= 1000
    ? `${(n / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M€`
    : `${Math.round(n).toLocaleString("fr-FR")} k€`;

export default function TresoreriePage() {
  const [hyp, setHyp] = useState<Hyp>(HYP0);
  const [lev, setLev] = useState<Lev>(LEV0);
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [note, setNote] = useState("");
  const [source, setSource] = useState<"ai" | "fallback" | null>(null);

  const base: TresoParams = useMemo(
    () => ({ ...hyp, dso: LEV0.dso, dpo: LEV0.dpo, cost: 0, financing: 0 }),
    [hyp],
  );
  const scen: TresoParams = useMemo(() => ({ ...hyp, ...lev }), [hyp, lev]);

  const B = useMemo(() => projeter(base), [base]);
  const S = useMemo(() => projeter(scen), [scen]);

  const chartData = useMemo(
    () => B.rows.map((r, i) => ({ m: r.m, base: Math.round(r.treso), scen: Math.round(S.rows[i].treso) })),
    [B, S],
  );

  const cap = (r: number | null) => (r === null ? hyp.horizon + 1 : r);
  const gain = cap(S.runway) - cap(B.runway);
  const freed = cashLibere(base, scen);
  const bfrBase = bfr(base);
  const leversActifs = lev.dso !== LEV0.dso || lev.dpo !== LEV0.dpo || lev.cost > 0 || lev.financing > 0;

  const health =
    B.runway === null ? "pos" : B.runway <= 4 ? "neg" : B.runway <= 9 ? "warn" : "pos";
  const healthTxt =
    B.runway === null ? "Sous contrôle" : B.runway <= 4 ? "Tension immédiate" : B.runway <= 9 ? "Vigilance" : "Sous contrôle";

  async function genererLecture() {
    setState("loading");
    setNote("");
    try {
      const res = await fetch("/api/tresorerie", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ base, scenario: scen }),
      });
      const data = (await res.json()) as { text: string; source: "ai" | "fallback" };
      setSource(data.source);
      setNote(data.text);
      setState("done");
    } catch {
      setState("done");
      setNote("Lecture indisponible. Réessayez.");
    }
  }

  return (
    <div className="min-h-screen">
      <AppHeader
        name="Agent Trésorerie"
        tagline="Runway, BFR & leviers de cash"
        color={NAVY}
        letter="5"
        right={<Badge tone="accent" className="hidden sm:inline-flex">IA · claude-sonnet-4-6</Badge>}
      />

      <main className="mx-auto max-w-[1240px] px-5 py-6">
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          {/* Colonne gauche : hypothèses + leviers */}
          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-[14px] font-semibold text-ink">Hypothèses</div>
                <Badge tone="neutral">situation actuelle</Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <NumField label="Tréso départ" suffix="k€" value={hyp.treso0} step={100} onChange={(v) => setHyp({ ...hyp, treso0: v })} full />
                <NumField label="CA mensuel" suffix="k€" value={hyp.ca0} step={50} onChange={(v) => setHyp({ ...hyp, ca0: v })} />
                <NumField label="Croissance" suffix="%/m" value={hyp.growth} step={0.5} onChange={(v) => setHyp({ ...hyp, growth: v })} />
                <NumField label="Masse salariale" suffix="k€" value={hyp.masseSalariale} step={20} onChange={(v) => setHyp({ ...hyp, masseSalariale: v })} />
                <NumField label="Charges fixes" suffix="k€" value={hyp.chargesFixes} step={10} onChange={(v) => setHyp({ ...hyp, chargesFixes: v })} />
                <NumField label="Achats" suffix="% CA" value={hyp.achatRate} step={1} onChange={(v) => setHyp({ ...hyp, achatRate: v })} />
                <NumField label="Horizon" suffix="mois" value={hyp.horizon} step={1} min={6} max={36} onChange={(v) => setHyp({ ...hyp, horizon: v })} />
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-[14px] font-semibold text-ink">Leviers</div>
                <button
                  onClick={() => setLev(LEV0)}
                  className="rounded-md px-2 py-1 text-[12px] font-medium text-brand transition hover:bg-brand-50"
                >
                  Réinitialiser
                </button>
              </div>
              <div className="mt-4 space-y-4">
                <RangeField label="Délai clients (DSO)" suffix="j" value={lev.dso} cfg={LEVIERS.dso} onChange={(v) => setLev({ ...lev, dso: v })} />
                <RangeField label="Délai fournisseurs (DPO)" suffix="j" value={lev.dpo} cfg={LEVIERS.dpo} onChange={(v) => setLev({ ...lev, dpo: v })} />
                <RangeField label="Économies de coûts" suffix="%" value={lev.cost} cfg={LEVIERS.cost} onChange={(v) => setLev({ ...lev, cost: v })} />
                <RangeField label="Financement injecté" suffix="k€" value={lev.financing} cfg={LEVIERS.financing} onChange={(v) => setLev({ ...lev, financing: v })} />
              </div>
            </Card>
          </div>

          {/* Colonne droite : KPI + graphe + lecture + table */}
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Kpi label="Runway actuel" value={B.runway === null ? `>${hyp.horizon}` : String(B.runway)} unit="mois" badge={<Badge tone={health}>{healthTxt}</Badge>} />
              <Kpi label="Runway scénario" value={S.runway === null ? `>${hyp.horizon}` : String(S.runway)} unit="mois" delta={gain !== 0 ? `${gain > 0 ? "+" : ""}${gain} mois` : "inchangé"} deltaGood={gain >= 0} />
              <Kpi label="Point bas scénario" value={fmtK(S.low)} negative={S.low < 0} delta={`${S.low - B.low >= 0 ? "+" : ""}${fmtK(S.low - B.low)}`} deltaGood={S.low - B.low >= 0} />
              <Kpi label="Cash libéré" value={`+${fmtK(freed)}`} positive delta={`BFR ${fmtK(bfrBase - bfr(scen))}`} deltaGood />
            </div>

            <Card className="p-0">
              <CardHeader
                title="Projection de trésorerie"
                subtitle="Position fin de mois, trajectoire actuelle vs leviers"
                right={<Badge tone="neutral">k€</Badge>}
              />
              <div className="h-[300px] px-3 pb-4">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
                    <defs>
                      <linearGradient id="tresoFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={TEAL} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={TEAL} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border, #e5e7eb)" vertical={false} />
                    <XAxis dataKey="m" tickFormatter={(m) => `M${m}`} tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={{ stroke: "#e5e7eb" }} />
                    <YAxis tickFormatter={(v) => fmtK(v)} tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} width={58} />
                    <Tooltip
                      formatter={(v, name) => [fmtK(Number(v)), name === "scen" ? "Avec leviers" : "Actuel"]}
                      labelFormatter={(m) => `Mois ${m}`}
                      contentStyle={{ fontSize: 12, borderRadius: 10, border: "1px solid #e5e7eb" }}
                    />
                    <ReferenceLine y={0} stroke={RED} strokeDasharray="4 3" strokeWidth={1} />
                    <Area type="monotone" dataKey="scen" stroke={TEAL} strokeWidth={2.4} fill="url(#tresoFill)" name="scen" dot={false} />
                    <Line type="monotone" dataKey="base" stroke={GREY} strokeWidth={1.6} strokeDasharray="5 4" dot={false} name="base" />
                    {B.runway !== null && (
                      <ReferenceDot x={B.runway} y={Math.round(B.rows[B.runway - 1].treso)} r={4} fill={GREY} stroke="#fff" strokeWidth={1.5} />
                    )}
                    {S.runway !== null && (
                      <ReferenceDot x={S.runway} y={Math.round(S.rows[S.runway - 1].treso)} r={4.5} fill={RED} stroke="#fff" strokeWidth={1.5} />
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-4 border-t border-border px-5 py-2.5 text-[11.5px] text-muted">
                <Legend color={GREY} dash label="Trajectoire actuelle" />
                <Legend color={TEAL} label="Avec leviers" />
                <Legend color={RED} dash label="Seuil de rupture" />
              </div>
            </Card>

            <Card className="p-0">
              <CardHeader
                title="Lecture de l'agent"
                subtitle="Rédigée par l'IA sur agrégats anonymes"
                right={
                  <div className="flex items-center gap-2">
                    {state === "done" && source && (
                      <Badge tone={source === "ai" ? "pos" : "accent"}>{source === "ai" ? "IA en direct" : "démo (repli)"}</Badge>
                    )}
                    <button
                      onClick={genererLecture}
                      disabled={state === "loading"}
                      className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
                      style={{ background: NAVY }}
                    >
                      {state === "loading" ? "Analyse…" : state === "done" ? "Régénérer" : "Générer la lecture"}
                    </button>
                  </div>
                }
              />
              <div className="px-6 pb-6 pt-1">
                {state === "idle" && (
                  <p className="max-w-xl py-6 text-[13.5px] leading-relaxed text-muted">
                    Règle les hypothèses et les leviers, puis lance l&apos;analyse. L&apos;agent ne
                    reçoit que les agrégats (runway, point bas, BFR, leviers), jamais une ligne
                    comptable, et restitue une lecture structurée de trésorerie.
                    {!leversActifs && " Astuce : bouge un curseur pour voir la rupture se déplacer."}
                  </p>
                )}
                {state === "loading" && (
                  <div className="space-y-3 py-3">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="space-y-2">
                        <Skeleton className="h-3.5 w-36" />
                        <Skeleton className="h-3 w-[92%]" />
                        <Skeleton className="h-3 w-[74%]" />
                      </div>
                    ))}
                  </div>
                )}
                {state === "done" && (
                  <article className="space-y-2.5">
                    {note.split("\n").filter(Boolean).map((line, i) =>
                      HEADINGS.includes(line.trim()) ? (
                        <h3 key={i} className="pt-2 text-[12px] font-bold uppercase tracking-wide text-accent-600">{line}</h3>
                      ) : (
                        <p key={i} className="text-[14px] leading-relaxed text-ink/90">{line}</p>
                      ),
                    )}
                  </article>
                )}
              </div>
            </Card>

            <Card className="p-0">
              <CardHeader title="Détail mensuel" subtitle="Scénario avec leviers" />
              <div className="overflow-x-auto px-2 pb-3">
                <table className="w-full min-w-[520px] text-[12.5px] nums">
                  <thead>
                    <tr className="text-[11px] uppercase tracking-wide text-muted">
                      <th className="px-3 py-2 text-left font-semibold">Mois</th>
                      <th className="px-3 py-2 text-right font-semibold">Encaissements</th>
                      <th className="px-3 py-2 text-right font-semibold">Décaissements</th>
                      <th className="px-3 py-2 text-right font-semibold">Flux net</th>
                      <th className="px-3 py-2 text-right font-semibold">Trésorerie</th>
                    </tr>
                  </thead>
                  <tbody>
                    {S.rows.map((r) => {
                      const rupture = S.runway === r.m;
                      return (
                        <tr key={r.m} className={rupture ? "bg-neg-50" : "border-t border-border"}>
                          <td className={`px-3 py-1.5 text-left font-medium ${rupture ? "text-neg" : "text-ink"}`}>Mois {r.m}</td>
                          <td className="px-3 py-1.5 text-right text-muted">{fmtK(r.enc)}</td>
                          <td className="px-3 py-1.5 text-right text-muted">{fmtK(r.dec)}</td>
                          <td className={`px-3 py-1.5 text-right ${r.cf < 0 ? "text-neg" : "text-pos"}`}>{r.cf >= 0 ? "+" : ""}{fmtK(r.cf)}</td>
                          <td className={`px-3 py-1.5 text-right font-medium ${r.treso < 0 ? "text-neg" : "text-ink"}`}>{fmtK(r.treso)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>

        <footer className="mt-10 border-t border-border py-6 text-center text-[12px] text-muted-2">
          Données fictives (MediGroupe Santé). Moteur de projection déterministe, lecture rédigée par l&apos;IA sur agrégats anonymes.
        </footer>
      </main>
    </div>
  );
}

function NumField({
  label, suffix, value, step, min, max, onChange, full,
}: {
  label: string; suffix: string; value: number; step: number; min?: number; max?: number;
  onChange: (v: number) => void; full?: boolean;
}) {
  return (
    <label className={`block ${full ? "col-span-2" : ""}`}>
      <span className="mb-1 flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
        <span className="text-[10px] text-muted-2">{suffix}</span>
      </span>
      <input
        type="number"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (!Number.isNaN(v)) onChange(v);
        }}
        className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink nums outline-none focus:border-brand"
      />
    </label>
  );
}

function RangeField({
  label, suffix, value, cfg, onChange,
}: {
  label: string; suffix: string; value: number;
  cfg: { min: number; max: number; step: number }; onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
        <span className="text-[13px] font-semibold text-ink nums">
          {value.toLocaleString("fr-FR")} <span className="text-[10px] font-normal text-muted-2">{suffix}</span>
        </span>
      </span>
      <input
        type="range"
        min={cfg.min}
        max={cfg.max}
        step={cfg.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-brand"
        style={{ accentColor: NAVY }}
      />
    </label>
  );
}

function Kpi({
  label, value, unit, badge, delta, deltaGood, negative, positive,
}: {
  label: string; value: string; unit?: string; badge?: React.ReactNode;
  delta?: string; deltaGood?: boolean; negative?: boolean; positive?: boolean;
}) {
  return (
    <Card className="p-4">
      <div className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">{label}</div>
      <div className={`mt-1.5 text-[21px] font-bold tracking-tight nums ${negative ? "text-neg" : positive ? "text-pos" : "text-ink"}`}>
        {value}
        {unit && <span className="ml-1 text-[12px] font-medium text-muted">{unit}</span>}
      </div>
      {badge && <div className="mt-1.5">{badge}</div>}
      {delta && (
        <div className={`mt-1 text-[11.5px] font-medium nums ${deltaGood ? "text-pos" : "text-neg"}`}>{delta}</div>
      )}
    </Card>
  );
}

function Legend({ color, label, dash }: { color: string; label: string; dash?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="inline-block h-[3px] w-4 rounded-full"
        style={dash ? { background: `repeating-linear-gradient(90deg, ${color} 0 4px, transparent 4px 7px)` } : { background: color }}
      />
      {label}
    </span>
  );
}

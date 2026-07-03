"use client";

import { useMemo, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Card, CardHeader, Badge, DeltaPill } from "@/components/ui";
import {
  CaBudgetReelChart,
  EvolutionCentreChart,
  DonutCharges,
} from "@/components/dashboard/charts";
import {
  CENTRES,
  REGIONS,
  MONTHS,
  POSTES_CHARGES,
  centreById,
  filtreCentres,
  pnl,
  somme,
  queryFinances,
  chargesParPoste,
  serieMensuelle,
  classementCentres,
  alertes,
} from "@/data/medigroupe";
import { fmtK, fmtPct } from "@/lib/format";
import { cn } from "@/lib/cn";

const NAVY = "#1f3a5f";
const YEARS = [2025, 2026];

function lastMonthNum(year: number): number {
  const ms = MONTHS.filter((m) => m.startsWith(String(year)));
  return Number(ms[ms.length - 1].slice(5, 7));
}

function kpi(year: number, uptoMM: number, region: string | null, centreId: number | null) {
  const f = {
    moisFrom: `${year}-01-01`,
    moisTo: `${year}-${String(uptoMM).padStart(2, "0")}-01`,
    region: region ?? undefined,
    centreId: centreId ?? undefined,
  };
  const r = pnl({ ...f, scenario: "reel" });
  const b = pnl({ ...f, scenario: "budget" });
  return {
    ca: r.ca,
    resultat: r.resultat,
    marge: r.ca ? (r.resultat / r.ca) * 100 : 0,
    ecartBudget: b.resultat ? ((r.resultat - b.resultat) / b.resultat) * 100 : 0,
  };
}

function toneEcart(ecart: number): "pos" | "warn" | "neg" {
  if (ecart >= -3) return "pos";
  if (ecart >= -8) return "warn";
  return "neg";
}

export default function DashboardPage() {
  const [annee, setAnnee] = useState(2026);
  const [region, setRegion] = useState<string | null>(null);
  const [centreId, setCentreId] = useState<number | null>(null);

  const uptoMM = lastMonthNum(annee);

  const cur = useMemo(() => kpi(annee, uptoMM, region, centreId), [annee, uptoMM, region, centreId]);
  const prev = useMemo(() => kpi(annee - 1, uptoMM, region, centreId), [annee, uptoMM, region, centreId]);

  const serie = useMemo(
    () => serieMensuelle({ region: region ?? undefined, centreId: centreId ?? undefined }, 18),
    [region, centreId],
  );

  const classement = useMemo(() => {
    const rows = classementCentres(annee);
    return region ? rows.filter((r) => r.centre.region === region) : rows;
  }, [annee, region]);

  const alertesList = useMemo(() => {
    const a = alertes(annee, 8);
    return region ? a.filter((x) => x.centre.region === region) : a;
  }, [annee, region]);

  const centresDispo = filtreCentres(region ?? undefined);
  const centre = centreId ? centreById(centreId) : null;

  return (
    <div className="min-h-screen">
      <AppHeader
        name="Dashboard Finance 360"
        tagline="Pilotage du réseau"
        color={NAVY}
        letter="1"
        right={<Badge tone="brand" className="hidden sm:inline-flex">MediGroupe Santé</Badge>}
      />

      <main className="mx-auto max-w-[1240px] px-5 py-6">
        {/* Filtres */}
        <div className="fade-up mb-5 flex flex-wrap items-center gap-3">
          <Select
            label="Année"
            value={String(annee)}
            onChange={(v) => setAnnee(Number(v))}
            options={YEARS.map((y) => ({ value: String(y), label: String(y) }))}
          />
          <Select
            label="Région"
            value={region ?? ""}
            onChange={(v) => {
              setRegion(v || null);
              setCentreId(null);
            }}
            options={[{ value: "", label: "Groupe entier" }, ...REGIONS.map((r) => ({ value: r, label: r }))]}
          />
          <Select
            label="Centre"
            value={centreId ? String(centreId) : ""}
            onChange={(v) => setCentreId(v ? Number(v) : null)}
            options={[
              { value: "", label: "Tous les centres" },
              ...centresDispo.map((c) => ({ value: String(c.id), label: c.nom })),
            ]}
          />
          {(region || centreId) && (
            <button
              onClick={() => {
                setRegion(null);
                setCentreId(null);
              }}
              className="text-[13px] font-medium text-muted transition hover:text-ink"
            >
              Réinitialiser
            </button>
          )}
          <span className="ml-auto text-[12px] text-muted-2">
            YTD janvier à {["", "janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."][uptoMM]} {annee}
          </span>
        </div>

        {/* Alertes */}
        {alertesList.length > 0 && (
          <div className="fade-up mb-5 rounded-2xl border border-neg/25 bg-neg-50/60 p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-neg/15 text-neg">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                </svg>
              </span>
              <span className="text-[13.5px] font-semibold text-ink">
                {alertesList.length} centre{alertesList.length > 1 ? "s" : ""} en dérive de charges
              </span>
              <span className="text-[12.5px] text-muted">écart supérieur à 8 % sur les 3 derniers mois</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {alertesList.map((a) => (
                <button
                  key={a.centre.id}
                  onClick={() => {
                    setRegion(null);
                    setCentreId(a.centre.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neg/30 bg-surface px-2.5 py-1 text-[12.5px] font-medium text-ink transition hover:border-neg/60"
                >
                  {a.centre.nom}
                  <span className="nums text-neg">{fmtPct(a.ecart, { sign: true })}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* KPI */}
        <div className="fade-up grid grid-cols-2 gap-4 lg:grid-cols-4" style={{ animationDelay: "40ms" }}>
          <Kpi label="CA cumulé (YTD)" value={fmtK(cur.ca)} delta={pct(cur.ca, prev.ca)} sub={`N-1 ${fmtK(prev.ca)}`} />
          <Kpi label="Résultat (YTD)" value={fmtK(cur.resultat)} delta={pct(cur.resultat, prev.resultat)} sub={`N-1 ${fmtK(prev.resultat)}`} />
          <Kpi label="Taux de marge" value={fmtPct(cur.marge)} delta={+(cur.marge - prev.marge).toFixed(1)} deltaSuffix=" pts" sub={`N-1 ${fmtPct(prev.marge)}`} />
          <Kpi label="Écart au budget" value={fmtPct(cur.ecartBudget, { sign: true })} tone={toneEcart(cur.ecartBudget)} sub="résultat réel vs budget" />
        </div>

        {/* CA budget vs réel */}
        <div className="fade-up mt-4" style={{ animationDelay: "80ms" }}>
          <Card>
            <CardHeader
              title="Chiffre d'affaires : budget vs réel"
              subtitle="18 derniers mois — barres claires = budget, barres marine = réel"
              right={<PerimetreTag region={region} centre={centre?.nom} />}
            />
            <div className="px-3 pb-3">
              <CaBudgetReelChart data={serie} />
            </div>
          </Card>
        </div>

        {/* Classement */}
        <div className="fade-up mt-4" style={{ animationDelay: "120ms" }}>
          <Card>
            <CardHeader
              title="Classement des centres par performance"
              subtitle="Écart du résultat réel vs budget — cliquez un centre pour le détail"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-border text-left text-[11px] font-medium uppercase tracking-wide text-muted">
                    <th className="px-5 py-2.5 font-medium">Centre</th>
                    <th className="px-3 py-2.5 font-medium">Région</th>
                    <th className="px-3 py-2.5 text-right font-medium">CA réel</th>
                    <th className="px-3 py-2.5 text-right font-medium">Marge</th>
                    <th className="px-3 py-2.5 text-right font-medium">Charges 3 mois</th>
                    <th className="px-5 py-2.5 text-right font-medium">Écart résultat</th>
                  </tr>
                </thead>
                <tbody>
                  {classement.map((r) => (
                    <tr
                      key={r.centre.id}
                      onClick={() => setCentreId(r.centre.id)}
                      className={cn(
                        "cursor-pointer border-b border-border/60 transition hover:bg-paper/70 last:border-0",
                        centreId === r.centre.id && "bg-brand-50/60",
                      )}
                    >
                      <td className="px-5 py-2.5 font-medium text-ink">{r.centre.nom}</td>
                      <td className="px-3 py-2.5 text-muted">{r.centre.region}</td>
                      <td className="px-3 py-2.5 text-right nums text-ink">{fmtK(r.caReel)}</td>
                      <td className="px-3 py-2.5 text-right nums text-muted">{fmtPct(r.margeReel)}</td>
                      <td className="px-3 py-2.5 text-right">
                        <span className={cn("nums text-[12.5px]", r.ecartChargesRecent > 8 ? "text-neg" : r.ecartChargesRecent > 3 ? "text-warn" : "text-muted")}>
                          {fmtPct(r.ecartChargesRecent, { sign: true })}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <Badge tone={toneEcart(r.ecartResultat)}>{fmtPct(r.ecartResultat, { sign: true })}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="px-5 py-3 text-[11px] text-muted-2">
              Code couleur : vert au budget ou mieux, orange écart de 3 à 8 %, rouge au-delà de 8 %.
            </p>
          </Card>
        </div>

        {/* Vue Centre */}
        {centre && (
          <div className="fade-up mt-4" style={{ animationDelay: "40ms" }}>
            <VueCentre centreId={centre.id} annee={annee} uptoMM={uptoMM} onClose={() => setCentreId(null)} />
          </div>
        )}

        <footer className="mt-10 border-t border-border py-6 text-center text-[12px] text-muted-2">
          Données fictives (MediGroupe Santé). Aucune IA dans ce module : pilotage et
          calculs purs.
        </footer>
      </main>
    </div>
  );
}

function pct(a: number, b: number): number {
  return b ? +(((a - b) / Math.abs(b)) * 100).toFixed(1) : 0;
}

function Kpi({
  label,
  value,
  delta,
  deltaSuffix = "%",
  tone,
  sub,
}: {
  label: string;
  value: string;
  delta?: number;
  deltaSuffix?: string;
  tone?: "pos" | "warn" | "neg";
  sub: string;
}) {
  return (
    <Card className="p-4">
      <div className="text-[12px] font-medium text-muted">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="nums text-[24px] font-semibold tracking-tight text-ink">{value}</span>
        {delta != null && <DeltaPill value={delta} suffix={deltaSuffix} />}
        {tone && <Badge tone={tone}>écart</Badge>}
      </div>
      <div className="mt-1 text-[12px] text-muted-2">{sub}</div>
    </Card>
  );
}

function PerimetreTag({ region, centre }: { region: string | null; centre?: string }) {
  const label = centre ?? region ?? "Groupe entier";
  return <Badge tone="neutral">{label}</Badge>;
}

function VueCentre({
  centreId,
  annee,
  uptoMM,
  onClose,
}: {
  centreId: number;
  annee: number;
  uptoMM: number;
  onClose: () => void;
}) {
  const centre = centreById(centreId);
  const f = {
    centreId,
    moisFrom: `${annee}-01-01`,
    moisTo: `${annee}-${String(uptoMM).padStart(2, "0")}-01`,
  };
  const rowsPoste = ["CA", ...POSTES_CHARGES].map((poste) => {
    const b = somme(queryFinances({ ...f, scenario: "budget", poste: poste as never }));
    const r = somme(queryFinances({ ...f, scenario: "reel", poste: poste as never }));
    return { poste, budget: b, reel: r, ecart: r - b, ecartPct: b ? ((r - b) / b) * 100 : 0 };
  });
  const caB = rowsPoste[0].budget;
  const caR = rowsPoste[0].reel;
  const resB = caB - rowsPoste.slice(1).reduce((s, x) => s + x.budget, 0);
  const resR = caR - rowsPoste.slice(1).reduce((s, x) => s + x.reel, 0);

  const serie = serieMensuelle({ centreId }, 18);
  const donut = chargesParPoste({ ...f, scenario: "reel" });

  return (
    <Card>
      <CardHeader
        title={`Vue centre — ${centre.nom}`}
        subtitle={`${centre.region} · ${centre.capacite} lits · exercice ${annee} (YTD)`}
        right={
          <button onClick={onClose} className="rounded-lg px-2 py-1 text-[12px] font-medium text-muted transition hover:bg-paper hover:text-ink">
            Fermer ✕
          </button>
        }
      />
      <div className="grid gap-5 p-5 pt-0 lg:grid-cols-[1.1fr_0.9fr]">
        {/* P&L */}
        <div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-border text-left text-[11px] font-medium uppercase tracking-wide text-muted">
                <th className="py-2 font-medium">Poste</th>
                <th className="py-2 text-right font-medium">Budget</th>
                <th className="py-2 text-right font-medium">Réel</th>
                <th className="py-2 text-right font-medium">Écart</th>
              </tr>
            </thead>
            <tbody>
              {rowsPoste.map((r) => {
                const isCA = r.poste === "CA";
                const favorable = isCA ? r.ecart >= 0 : r.ecart <= 0;
                return (
                  <tr key={r.poste} className="border-b border-border/60">
                    <td className="py-2.5 text-ink">{r.poste}</td>
                    <td className="py-2.5 text-right nums text-muted">{fmtK(r.budget)}</td>
                    <td className="py-2.5 text-right nums text-ink">{fmtK(r.reel)}</td>
                    <td className={cn("py-2.5 text-right nums", Math.abs(r.ecart) < 1 ? "text-muted" : favorable ? "text-pos" : "text-neg")}>
                      {fmtPct(r.ecartPct, { sign: true })}
                    </td>
                  </tr>
                );
              })}
              <tr className="font-semibold">
                <td className="py-2.5 text-ink">Résultat</td>
                <td className="py-2.5 text-right nums text-muted">{fmtK(resB)}</td>
                <td className="py-2.5 text-right nums text-ink">{fmtK(resR)}</td>
                <td className={cn("py-2.5 text-right nums", resR >= resB ? "text-pos" : "text-neg")}>
                  {fmtPct(resB ? ((resR - resB) / resB) * 100 : 0, { sign: true })}
                </td>
              </tr>
            </tbody>
          </table>
          <div className="mt-4">
            <div className="mb-1 text-[12px] font-medium text-muted">Évolution (18 mois)</div>
            <EvolutionCentreChart data={serie} />
          </div>
        </div>
        {/* Donut */}
        <div>
          <div className="mb-1 text-[12px] font-medium text-muted">Décomposition des charges (réel YTD)</div>
          <DonutCharges data={donut} />
          <div className="mt-2 space-y-1">
            {donut.map((d, i) => (
              <div key={d.poste} className="flex items-center gap-2 text-[12px]">
                <span className="inline-block h-2 w-2 rounded-full" style={{ background: ["#1f3a5f", "#2a4d78", "#5b7aa3", "#b8860b", "#d8b34d"][i] }} />
                <span className="text-muted">{d.poste}</span>
                <span className="ml-auto nums font-medium text-ink">{fmtK(d.montant)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="text-[12px] font-medium text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink outline-none transition hover:border-border-strong focus:border-brand"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

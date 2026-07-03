"use client";

import { useMemo, useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Card, CardHeader, Badge, DeltaPill } from "@/components/ui";
import { WaterfallChart } from "@/components/cockpit/WaterfallChart";
import { REGIONS, POSTES, POSTES_CHARGES, filtreCentres, type Poste } from "@/data/medigroupe";
import {
  computeCockpit,
  COCKPIT_BASE,
  type CockpitInputs,
  type ImportedReel,
} from "@/lib/cockpit";
import { fmtK, fmtPct } from "@/lib/format";
import { cn } from "@/lib/cn";

const NAVY = "#1f3a5f";

const SLIDERS: { key: keyof CockpitInputs; label: string; min: number; max: number }[] = [
  { key: "caGrowth", label: "Évolution CA (mois restants)", min: -15, max: 15 },
  { key: "persoChange", label: "Charges de personnel", min: -10, max: 15 },
  { key: "medChange", label: "Charges médicales", min: -10, max: 15 },
];

type Saved = { name: string; inputs: CockpitInputs; atterrResultat: number; atterrCA: number };

export default function CockpitPage() {
  const [region, setRegion] = useState<string | null>(null);
  const [centreId, setCentreId] = useState<number | null>(null);
  const [inputs, setInputs] = useState<CockpitInputs>({ ...COCKPIT_BASE });
  const [imported, setImported] = useState<ImportedReel | null>(null);
  const [importInfo, setImportInfo] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const scope = { region: region ?? undefined, centreId: centreId ?? undefined };
  const res = useMemo(
    () => computeCockpit(scope, inputs, imported ?? undefined),
    [region, centreId, inputs, imported],
  );

  const byPoste = (p: Poste) => res.suivi.find((r) => r.poste === p)!;
  const resultatBudgetYTD = byPoste("CA").budgetYTD - POSTES_CHARGES.reduce((s, p) => s + byPoste(p).budgetYTD, 0);
  const resultatReelYTD = byPoste("CA").reelYTD - POSTES_CHARGES.reduce((s, p) => s + byPoste(p).reelYTD, 0);
  const atterrDelta = res.budgetResultat ? ((res.atterrResultat - res.budgetResultat) / Math.abs(res.budgetResultat)) * 100 : 0;
  const isBase = inputs.caGrowth === 0 && inputs.persoChange === 0 && inputs.medChange === 0;

  function saveScenario() {
    if (saved.length >= 3) return;
    setSaved((s) => [...s, { name: `Scénario ${s.length + 1}`, inputs: { ...inputs }, atterrResultat: res.atterrResultat, atterrCA: res.atterrCA }]);
  }

  function downloadTemplate() {
    const lines = ["poste;montant_ytd_kEUR", ...POSTES.map((p) => `${p};${Math.round(byPoste(p).reelYTD)}`)];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modele_reel_ytd.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result);
        const map: ImportedReel = {};
        let n = 0;
        for (const raw of text.split(/\r?\n/).slice(1)) {
          const [poste, montant] = raw.split(/[;,]/).map((x) => x?.trim());
          if (POSTES.includes(poste as Poste) && montant && !isNaN(Number(montant))) {
            map[poste as Poste] = Number(montant);
            n++;
          }
        }
        if (n === 0) throw new Error("aucune ligne valide");
        setImported(map);
        setImportInfo(`${n} poste(s) importé(s), traités dans le navigateur.`);
      } catch {
        setImportInfo("Fichier invalide. Utilisez le modèle fourni.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <div className="min-h-screen">
      <AppHeader
        name="Performance Cockpit"
        tagline="Suivi & atterrissage"
        color={NAVY}
        letter="4"
        right={<Badge tone="brand" className="hidden sm:inline-flex">Exercice 2026</Badge>}
      />

      <main className="mx-auto max-w-[1240px] px-5 py-6">
        {/* Filtres */}
        <div className="fade-up mb-5 flex flex-wrap items-center gap-3">
          <Sel label="Région" value={region ?? ""} onChange={(v) => { setRegion(v || null); setCentreId(null); }}
            options={[{ v: "", l: "Groupe entier" }, ...REGIONS.map((r) => ({ v: r, l: r }))]} />
          <Sel label="Centre" value={centreId ? String(centreId) : ""} onChange={(v) => setCentreId(v ? Number(v) : null)}
            options={[{ v: "", l: "Tous les centres" }, ...filtreCentres(region ?? undefined).map((c) => ({ v: String(c.id), l: c.nom }))]} />
          {imported && (
            <button onClick={() => { setImported(null); setImportInfo(null); }} className="text-[12px] font-medium text-neg transition hover:underline">
              Retirer l&apos;import CSV
            </button>
          )}
          <span className="ml-auto text-[12px] text-muted-2">Réel YTD janvier à juin, projection sur juillet à décembre</span>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {/* Suivi budgétaire */}
          <Card className="lg:col-span-2">
            <CardHeader title="Suivi budgétaire (YTD)" subtitle="Budget vs réel, poste par poste" right={imported ? <Badge tone="warn">réel importé</Badge> : undefined} />
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-border text-left text-[11px] font-medium uppercase tracking-wide text-muted">
                    <th className="px-5 py-2.5 font-medium">Poste</th>
                    <th className="px-3 py-2.5 text-right font-medium">Budget YTD</th>
                    <th className="px-3 py-2.5 text-right font-medium">Réel YTD</th>
                    <th className="px-3 py-2.5 text-right font-medium">Écart</th>
                    <th className="px-5 py-2.5 text-right font-medium">Écart %</th>
                  </tr>
                </thead>
                <tbody>
                  {res.suivi.map((r) => {
                    const favorable = r.poste === "CA" ? r.ecart >= 0 : r.ecart <= 0;
                    return (
                      <tr key={r.poste} className="border-b border-border/60">
                        <td className="px-5 py-2.5 text-ink">{r.poste}</td>
                        <td className="px-3 py-2.5 text-right nums text-muted">{fmtK(r.budgetYTD)}</td>
                        <td className="px-3 py-2.5 text-right nums text-ink">{fmtK(r.reelYTD)}</td>
                        <td className={cn("px-3 py-2.5 text-right nums", Math.abs(r.ecart) < 1 ? "text-muted" : favorable ? "text-pos" : "text-neg")}>
                          {r.ecart > 0 ? "+" : ""}{fmtK(r.ecart)}
                        </td>
                        <td className="px-5 py-2.5 text-right"><DeltaPill value={+r.ecartPct.toFixed(1)} invert={r.poste !== "CA"} /></td>
                      </tr>
                    );
                  })}
                  <tr className="font-semibold">
                    <td className="px-5 py-2.5 text-ink">Résultat</td>
                    <td className="px-3 py-2.5 text-right nums text-muted">{fmtK(resultatBudgetYTD)}</td>
                    <td className="px-3 py-2.5 text-right nums text-ink">{fmtK(resultatReelYTD)}</td>
                    <td className={cn("px-3 py-2.5 text-right nums", resultatReelYTD >= resultatBudgetYTD ? "text-pos" : "text-neg")}>
                      {resultatReelYTD - resultatBudgetYTD > 0 ? "+" : ""}{fmtK(resultatReelYTD - resultatBudgetYTD)}
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <DeltaPill value={+(resultatBudgetYTD ? ((resultatReelYTD - resultatBudgetYTD) / Math.abs(resultatBudgetYTD)) * 100 : 0).toFixed(1)} />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Import CSV */}
            <div className="flex flex-wrap items-center gap-3 border-t border-border px-5 py-3">
              <button onClick={downloadTemplate} className="text-[12px] font-medium text-brand transition hover:underline">
                Télécharger le modèle CSV
              </button>
              <button onClick={() => fileRef.current?.click()} className="rounded-lg border border-border px-2.5 py-1 text-[12px] font-medium text-ink transition hover:bg-paper">
                Importer un réel (CSV)
              </button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onImport} className="hidden" />
              {importInfo && <span className="text-[11.5px] text-muted">{importInfo}</span>}
              <span className="ml-auto text-[11px] text-muted-2">Le fichier est traité dans le navigateur, jamais envoyé au serveur.</span>
            </div>
          </Card>

          {/* Reprévision */}
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div className="text-[14px] font-semibold text-ink">Reprévision</div>
              {!isBase && (
                <button onClick={() => setInputs({ ...COCKPIT_BASE })} className="text-[12px] font-medium text-muted transition hover:text-ink">
                  Réinitialiser
                </button>
              )}
            </div>
            <p className="mt-1 text-[12px] text-muted">Hypothèses appliquées aux mois restants.</p>
            <div className="mt-4 space-y-4">
              {SLIDERS.map((s) => (
                <div key={s.key}>
                  <div className="mb-1 flex items-baseline justify-between">
                    <label className="text-[12.5px] font-medium text-ink">{s.label}</label>
                    <span className="nums text-[12.5px] font-semibold text-brand-600">
                      {inputs[s.key] > 0 ? "+" : ""}{inputs[s.key]} %
                    </span>
                  </div>
                  <input type="range" min={s.min} max={s.max} step={1} value={inputs[s.key]}
                    onChange={(e) => setInputs((p) => ({ ...p, [s.key]: Number(e.target.value) }))}
                    className="w-full accent-brand" />
                </div>
              ))}
            </div>
            <button onClick={saveScenario} disabled={saved.length >= 3}
              className="mt-5 w-full rounded-lg bg-ink px-3 py-2 text-[13px] font-semibold text-white transition hover:bg-ink-2 disabled:opacity-50">
              {saved.length >= 3 ? "3 scénarios enregistrés" : "Sauvegarder ce scénario"}
            </button>
          </Card>
        </div>

        {/* Atterrissage */}
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader title="Projection d'atterrissage" subtitle="Du résultat budgété au résultat projeté fin d'année" />
            <div className="px-3 pb-3">
              <WaterfallChart steps={res.waterfall} />
            </div>
          </Card>
          <div className="space-y-4">
            <Card className="p-5">
              <div className="text-[12px] font-medium text-muted">Résultat budgété (annuel)</div>
              <div className="mt-1 nums text-[24px] font-semibold text-ink">{fmtK(res.budgetResultat)}</div>
              <div className="mt-4 text-[12px] font-medium text-muted">Atterrissage projeté</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className={cn("nums text-[26px] font-semibold", res.atterrResultat >= res.budgetResultat ? "text-pos" : "text-neg")}>
                  {fmtK(res.atterrResultat)}
                </span>
                <DeltaPill value={+atterrDelta.toFixed(1)} />
              </div>
              <div className="mt-3 text-[12px] text-muted-2">CA projeté {fmtK(res.atterrCA)} · marge {fmtPct(res.atterrCA ? (res.atterrResultat / res.atterrCA) * 100 : 0)}</div>
            </Card>

            {/* Comparaison scénarios */}
            {saved.length > 0 && (
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <div className="text-[13px] font-semibold text-ink">Comparaison</div>
                  <button onClick={() => setSaved([])} className="text-[11px] text-muted transition hover:text-ink">Vider</button>
                </div>
                <div className="mt-3 space-y-2">
                  {saved.map((s, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg bg-paper/60 px-3 py-2 text-[12px]">
                      <span className="font-medium text-ink">{s.name}</span>
                      <span className="nums text-muted">
                        {[s.inputs.caGrowth, s.inputs.persoChange, s.inputs.medChange].map((v) => `${v > 0 ? "+" : ""}${v}`).join(" / ")}
                      </span>
                      <span className="nums font-semibold text-ink">{fmtK(s.atterrResultat)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between rounded-lg border border-brand/30 bg-brand-50/50 px-3 py-2 text-[12px]">
                    <span className="font-medium text-brand-600">Actuel</span>
                    <span className="nums text-muted">
                      {[inputs.caGrowth, inputs.persoChange, inputs.medChange].map((v) => `${v > 0 ? "+" : ""}${v}`).join(" / ")}
                    </span>
                    <span className="nums font-semibold text-ink">{fmtK(res.atterrResultat)}</span>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>

        <footer className="mt-10 border-t border-border py-6 text-center text-[12px] text-muted-2">
          Données fictives (MediGroupe Santé). Aucune IA : rigueur métier et calculs d&apos;atterrissage.
        </footer>
      </main>
    </div>
  );
}

function Sel({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { v: string; l: string }[] }) {
  return (
    <label className="flex items-center gap-2">
      <span className="text-[12px] font-medium text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink outline-none transition hover:border-border-strong focus:border-brand">
        {options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </label>
  );
}

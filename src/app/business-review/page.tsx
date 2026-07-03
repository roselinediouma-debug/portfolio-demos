"use client";

import { useMemo, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Card, CardHeader, Badge, Skeleton } from "@/components/ui";
import {
  MONTHS,
  REGIONS,
  filtreCentres,
  labelMois,
  reviewAggregats,
} from "@/data/medigroupe";

const GOLD = "#b8860b";
const HEADINGS = ["FAITS MARQUANTS", "ANALYSE DES ÉCARTS", "POINTS DE VIGILANCE", "RECOMMANDATIONS"];

export default function BusinessReviewPage() {
  const [mois, setMois] = useState(MONTHS[MONTHS.length - 1]);
  const [region, setRegion] = useState<string | null>(null);
  const [centreId, setCentreId] = useState<number | null>(null);

  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [note, setNote] = useState("");
  const [source, setSource] = useState<"ai" | "fallback" | null>(null);

  const scope = { region: region ?? undefined, centreId: centreId ?? undefined };
  const aggr = useMemo(() => reviewAggregats(mois, scope), [mois, region, centreId]);

  async function generate() {
    setState("loading");
    setNote("");
    try {
      const res = await fetch("/api/business-review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mois, region, centreId }),
      });
      const data = (await res.json()) as { text: string; source: "ai" | "fallback" };
      setSource(data.source);
      setNote(data.text);
      setState("done");
    } catch {
      setState("done");
      setNote("Génération indisponible. Réessayez.");
    }
  }

  return (
    <div className="min-h-screen">
      <AppHeader
        name="Business Review Generator"
        tagline="Note de synthèse mensuelle"
        color={GOLD}
        letter="2"
        right={<Badge tone="accent" className="hidden sm:inline-flex">IA · claude-sonnet-4-6</Badge>}
      />

      <main className="mx-auto max-w-[1080px] px-5 py-6">
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          {/* Colonne gauche : paramètres + préparation données */}
          <div className="space-y-4 print:hidden">
            <Card className="p-5">
              <div className="text-[14px] font-semibold text-ink">1 · Périmètre & période</div>
              <div className="mt-3 space-y-3">
                <Field label="Mois">
                  <select
                    value={mois}
                    onChange={(e) => setMois(e.target.value)}
                    className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink outline-none focus:border-brand"
                  >
                    {[...MONTHS].reverse().map((m) => (
                      <option key={m} value={m}>{labelMois(m)}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Région">
                  <select
                    value={region ?? ""}
                    onChange={(e) => {
                      setRegion(e.target.value || null);
                      setCentreId(null);
                    }}
                    className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink outline-none focus:border-brand"
                  >
                    <option value="">Groupe entier</option>
                    {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </Field>
                <Field label="Centre">
                  <select
                    value={centreId ? String(centreId) : ""}
                    onChange={(e) => setCentreId(e.target.value ? Number(e.target.value) : null)}
                    className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink outline-none focus:border-brand"
                  >
                    <option value="">Tous les centres</option>
                    {filtreCentres(region ?? undefined).map((c) => (
                      <option key={c.id} value={c.id}>{c.nom}</option>
                    ))}
                  </select>
                </Field>
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-[14px] font-semibold text-ink">2 · Préparation des données</div>
                <Badge tone="pos">agrégats only</Badge>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-muted">
                Seuls ces agrégats anonymes sont transmis à l&apos;IA. Aucune donnée
                individuelle (patient, soignant, ligne comptable) ne quitte le serveur.
              </p>
              <pre className="mt-3 max-h-[280px] overflow-auto rounded-lg border border-border bg-ink p-3 text-[11px] leading-relaxed text-white/85 nums">
{JSON.stringify(aggr, null, 2)}
              </pre>
            </Card>

            <button
              onClick={generate}
              disabled={state === "loading"}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[14px] font-semibold text-white shadow-sm transition hover:brightness-105 disabled:opacity-60"
              style={{ background: GOLD }}
            >
              {state === "loading" ? "Rédaction en cours…" : "3 · Générer la note"}
            </button>
          </div>

          {/* Colonne droite : note */}
          <Card className="p-0">
            <CardHeader
              className="print:hidden"
              title="Note de synthèse"
              subtitle={`${aggr.perimetre} · ${aggr.periode}`}
              right={
                state === "done" ? (
                  <div className="flex items-center gap-2">
                    {source && <Badge tone={source === "ai" ? "pos" : "accent"}>{source === "ai" ? "IA en direct" : "démo (repli)"}</Badge>}
                    <button onClick={() => navigator.clipboard?.writeText(note)} className="rounded-lg border border-border px-2.5 py-1 text-[12px] font-medium text-ink transition hover:bg-paper">
                      Copier
                    </button>
                    <button onClick={() => window.print()} className="rounded-lg border border-border px-2.5 py-1 text-[12px] font-medium text-ink transition hover:bg-paper">
                      Exporter PDF
                    </button>
                  </div>
                ) : null
              }
            />
            <div className="px-6 pb-6 pt-2">
              {state === "idle" && (
                <div className="flex h-[360px] flex-col items-center justify-center gap-3 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
                    <DocIcon />
                  </div>
                  <p className="max-w-sm text-[13.5px] text-muted">
                    Choisissez un mois et un périmètre, vérifiez les agrégats, puis lancez
                    la génération. L&apos;IA rédige la note comme un contrôleur de gestion,
                    en quelques secondes.
                  </p>
                  <div className="text-[12px] text-muted-2">Temps estimé économisé : environ 2h30 de rédaction</div>
                </div>
              )}
              {state === "loading" && (
                <div className="space-y-3 py-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3.5 w-[92%]" />
                      <Skeleton className="h-3.5 w-[78%]" />
                    </div>
                  ))}
                </div>
              )}
              {state === "done" && (
                <div>
                  <div className="mb-4 hidden border-b border-border pb-3 print:block">
                    <div className="text-[16px] font-semibold text-ink">MediGroupe Santé — Note de synthèse</div>
                    <div className="text-[12px] text-muted">{aggr.perimetre} · {aggr.periode}</div>
                  </div>
                  <article className="space-y-3">
                    {note.split("\n").filter(Boolean).map((line, i) => {
                      const isHeading = HEADINGS.includes(line.trim());
                      return isHeading ? (
                        <h3 key={i} className="pt-2 text-[12px] font-bold uppercase tracking-wide text-accent-600">
                          {line}
                        </h3>
                      ) : (
                        <p key={i} className="text-[14px] leading-relaxed text-ink/90">{line}</p>
                      );
                    })}
                  </article>
                  <div className="mt-6 rounded-lg bg-pos-50 px-3 py-2 text-[12px] font-medium text-pos print:hidden">
                    ⏱ Temps estimé économisé : environ 2h30 de rédaction manuelle.
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        <footer className="mt-10 border-t border-border py-6 text-center text-[12px] text-muted-2 print:hidden">
          Données fictives (MediGroupe Santé). L&apos;IA ne reçoit que des agrégats anonymes.
        </footer>
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

function DocIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 3v4a1 1 0 0 0 1 1h4" />
      <path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z" />
      <path d="M9 13h6M9 17h4" />
    </svg>
  );
}

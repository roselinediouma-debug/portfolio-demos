import {
  POSTES,
  POSTES_CHARGES,
  filtreCentres,
  centreById,
  queryFinances,
  somme,
  budgetPoste,
  MONTHS_2026,
  type Poste,
} from "@/data/medigroupe";

export type CockpitScope = { region?: string; centreId?: number };
export type CockpitInputs = { caGrowth: number; persoChange: number; medChange: number };
export const COCKPIT_BASE: CockpitInputs = { caGrowth: 0, persoChange: 0, medChange: 0 };

/** Réel YTD importé (override du mock), par poste. */
export type ImportedReel = Partial<Record<Poste, number>>;

const YTD_FROM = "2026-01-01";
const YTD_TO = "2026-06-01";
const T3_FROM = "2026-04-01";
const REST_MONTHS = MONTHS_2026.slice(6, 12); // juil.-déc.

function centresInScope(scope: CockpitScope) {
  if (scope.centreId) return [centreById(scope.centreId)];
  return filtreCentres(scope.region);
}

function sliderFor(poste: Poste, inp: CockpitInputs): number {
  if (poste === "CA") return inp.caGrowth;
  if (poste === "Charges personnel") return inp.persoChange;
  if (poste === "Charges médicales") return inp.medChange;
  return 0;
}

export type SuiviRow = {
  poste: Poste;
  budgetYTD: number;
  reelYTD: number;
  ecart: number;
  ecartPct: number;
  budgetAnnuel: number;
  atterrissage: number;
};

export type WaterfallStep = { label: string; value: number; type: "base" | "up" | "down" | "total" };

export type CockpitResult = {
  suivi: SuiviRow[];
  budgetResultat: number;
  atterrResultat: number;
  budgetCA: number;
  atterrCA: number;
  waterfall: WaterfallStep[];
};

export function computeCockpit(
  scope: CockpitScope,
  inp: CockpitInputs,
  imported?: ImportedReel,
): CockpitResult {
  const centres = centresInScope(scope);
  const f = { region: scope.region, centreId: scope.centreId };

  const suivi: SuiviRow[] = POSTES.map((poste) => {
    const budgetYTD = somme(queryFinances({ ...f, scenario: "budget", poste, moisFrom: YTD_FROM, moisTo: YTD_TO }));
    const reelYTD = imported?.[poste] ?? somme(queryFinances({ ...f, scenario: "reel", poste, moisFrom: YTD_FROM, moisTo: YTD_TO }));

    // Tendance des 3 derniers mois réels vs budget
    const budget3 = somme(queryFinances({ ...f, scenario: "budget", poste, moisFrom: T3_FROM, moisTo: YTD_TO }));
    const reel3 = somme(queryFinances({ ...f, scenario: "reel", poste, moisFrom: T3_FROM, moisTo: YTD_TO }));
    const tendance = budget3 ? reel3 / budget3 : 1;

    // Budget des mois restants (théorique juil.-déc.)
    let budgetRestant = 0;
    for (const iso of REST_MONTHS) {
      for (const c of centres) budgetRestant += budgetPoste(c.id, iso, poste);
    }
    const budgetAnnuel = budgetYTD + budgetRestant;

    // Atterrissage = réel YTD + budget restant ajusté (tendance + reprévision)
    const flex = 1 + sliderFor(poste, inp) / 100;
    const atterrissage = reelYTD + budgetRestant * tendance * flex;

    return {
      poste,
      budgetYTD,
      reelYTD,
      ecart: reelYTD - budgetYTD,
      ecartPct: budgetYTD ? ((reelYTD - budgetYTD) / budgetYTD) * 100 : 0,
      budgetAnnuel,
      atterrissage,
    };
  });

  const byPoste = (p: Poste) => suivi.find((r) => r.poste === p)!;
  const chargesSum = (key: "budgetAnnuel" | "atterrissage") =>
    POSTES_CHARGES.reduce((s, p) => s + byPoste(p)[key], 0);

  const budgetCA = byPoste("CA").budgetAnnuel;
  const atterrCA = byPoste("CA").atterrissage;
  const budgetResultat = budgetCA - chargesSum("budgetAnnuel");
  const atterrResultat = atterrCA - chargesSum("atterrissage");

  // Waterfall : budget résultat -> effet CA -> effets charges -> atterrissage
  const waterfall: WaterfallStep[] = [{ label: "Budget annuel", value: budgetResultat, type: "base" }];
  const caEffect = atterrCA - budgetCA;
  waterfall.push({ label: "CA", value: caEffect, type: caEffect >= 0 ? "up" : "down" });
  for (const p of POSTES_CHARGES) {
    const effect = -(byPoste(p).atterrissage - byPoste(p).budgetAnnuel); // charge en hausse = résultat en baisse
    waterfall.push({ label: p.replace("Charges ", "Ch. "), value: effect, type: effect >= 0 ? "up" : "down" });
  }
  waterfall.push({ label: "Atterrissage", value: atterrResultat, type: "total" });

  return { suivi, budgetResultat, atterrResultat, budgetCA, atterrCA, waterfall };
}

/**
 * Base de données partagée "MediGroupe Santé" (données fictives générées
 * synthétiquement). Reproduit en mémoire le schéma Supabase du kit :
 *   centres(id, nom, region, capacite)
 *   finances(centre_id, mois, poste, scenario, montant)   -- format long
 *
 * Génération 100 % déterministe (PRNG à graine) : mêmes chiffres au rendu
 * serveur et client (pas de mismatch d'hydratation), et démo fiable hors-ligne.
 * Le branchement Supabase se fera plus tard sans changer l'API de ce module.
 *
 * Montants en k€. Période : janvier 2024 -> juin 2026 (30 mois).
 */

export type Centre = {
  id: number;
  nom: string;
  region: string;
  capacite: number;
};

export const CENTRES: Centre[] = [
  { id: 1, nom: "Paris-Sud", region: "Île-de-France", capacite: 55 },
  { id: 2, nom: "Créteil", region: "Île-de-France", capacite: 40 },
  { id: 3, nom: "Versailles", region: "Île-de-France", capacite: 34 },
  { id: 4, nom: "Lyon-Est", region: "Auvergne-Rhône-Alpes", capacite: 60 },
  { id: 5, nom: "Grenoble", region: "Auvergne-Rhône-Alpes", capacite: 45 },
  { id: 6, nom: "Annecy", region: "Auvergne-Rhône-Alpes", capacite: 30 },
  { id: 7, nom: "Bordeaux", region: "Nouvelle-Aquitaine", capacite: 50 },
  { id: 8, nom: "Limoges", region: "Nouvelle-Aquitaine", capacite: 28 },
  { id: 9, nom: "La Rochelle", region: "Nouvelle-Aquitaine", capacite: 32 },
  { id: 10, nom: "Toulouse", region: "Occitanie", capacite: 52 },
  { id: 11, nom: "Montpellier", region: "Occitanie", capacite: 44 },
  { id: 12, nom: "Nîmes", region: "Occitanie", capacite: 26 },
];

export const REGIONS = [
  "Île-de-France",
  "Auvergne-Rhône-Alpes",
  "Nouvelle-Aquitaine",
  "Occitanie",
] as const;

export const POSTES = [
  "CA",
  "Charges personnel",
  "Charges médicales",
  "Charges externes",
  "Autres charges",
] as const;
export type Poste = (typeof POSTES)[number];
export const POSTES_CHARGES = POSTES.filter((p) => p !== "CA");

export type Scenario = "budget" | "reel";

// --- Période : 30 mois, jan 2024 -> juin 2026 ---
export const MONTHS: string[] = (() => {
  const out: string[] = [];
  for (let y = 2024; y <= 2026; y++) {
    const last = y === 2026 ? 6 : 12;
    for (let m = 1; m <= last; m++) {
      out.push(`${y}-${String(m).padStart(2, "0")}-01`);
    }
  }
  return out;
})();

export const MOIS_COURTS = ["jan", "fév", "mar", "avr", "mai", "juin", "juil", "août", "sep", "oct", "nov", "déc"];

export function labelMois(iso: string, withYear = true): string {
  const [y, m] = iso.split("-").map(Number);
  return withYear ? `${MOIS_COURTS[m - 1]} ${String(y).slice(2)}` : MOIS_COURTS[m - 1];
}

// --- PRNG déterministe (mulberry32) ---
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function noise(centreId: number, monthIdx: number, posteIdx: number): number {
  // ~ [-1, 1]
  const r = mulberry32(centreId * 100003 + monthIdx * 811 + posteIdx * 17)();
  return r * 2 - 1;
}

// --- Profils par centre (ratios de charges + histoires cachées) ---
type Profil = {
  personnel: number; // part du CA
  medicales: number;
  externes: number;
  autres: number;
  story?: "derive_charges" | "croissance" | "decrochage_ca";
};

const PROFILS: Record<number, Profil> = {
  1: { personnel: 0.5, medicales: 0.17, externes: 0.1, autres: 0.04 },
  2: { personnel: 0.52, medicales: 0.16, externes: 0.11, autres: 0.04 },
  3: { personnel: 0.49, medicales: 0.18, externes: 0.1, autres: 0.05 },
  4: { personnel: 0.48, medicales: 0.17, externes: 0.09, autres: 0.04 },
  5: { personnel: 0.51, medicales: 0.17, externes: 0.1, autres: 0.04, story: "derive_charges" },
  6: { personnel: 0.5, medicales: 0.18, externes: 0.1, autres: 0.05 },
  7: { personnel: 0.47, medicales: 0.16, externes: 0.09, autres: 0.04 },
  8: { personnel: 0.53, medicales: 0.18, externes: 0.11, autres: 0.05 },
  9: { personnel: 0.5, medicales: 0.17, externes: 0.1, autres: 0.04, story: "decrochage_ca" },
  10: { personnel: 0.48, medicales: 0.16, externes: 0.09, autres: 0.04, story: "croissance" },
  11: { personnel: 0.5, medicales: 0.17, externes: 0.1, autres: 0.04 },
  12: { personnel: 0.52, medicales: 0.18, externes: 0.11, autres: 0.05, story: "derive_charges" },
};

// Saisonnalité mensuelle (creux en août = index 7)
const SAISON = [1.0, 0.99, 1.03, 1.01, 1.02, 1.0, 0.97, 0.9, 1.02, 1.04, 1.03, 1.05];

/** CA budget de référence (k€) pour un centre à un mois donné. */
function caBudget(centre: Centre, iso: string): number {
  const [y, m] = iso.split("-").map(Number);
  const base = centre.capacite * 15; // ~15 k€ / lit / mois
  // Croissance annuelle douce du budget
  const growth = 1 + (y - 2024) * 0.03;
  return base * growth * SAISON[m - 1];
}

// --- Table finances (format long, comme Supabase) ---
export type Finance = {
  centre_id: number;
  mois: string;
  poste: Poste;
  scenario: Scenario;
  montant: number;
};

function build(): Finance[] {
  const rows: Finance[] = [];
  for (const centre of CENTRES) {
    const prof = PROFILS[centre.id];
    MONTHS.forEach((iso, mi) => {
      const [y, m] = iso.split("-").map(Number);
      const isY2026 = y === 2026;
      const isT2_2026 = isY2026 && m >= 4 && m <= 6;
      const moisDerive2026 = isY2026 ? m : 0; // 1..6 en 2026, 0 sinon

      const caB = caBudget(centre, iso);

      // --- CA réel ---
      let caFactor = 1 + noise(centre.id, mi, 0) * 0.05;
      if (prof.story === "croissance") {
        // surperformance croissante sur toute la période
        caFactor += 0.03 + mi * 0.0025;
      }
      if (prof.story === "decrochage_ca" && isT2_2026) {
        caFactor -= 0.1 + (m - 4) * 0.02; // -10 % à -14 % au T2 2026
      }
      const caR = caB * caFactor;

      // --- Postes de charges ---
      const posteRatios: [Poste, number][] = [
        ["Charges personnel", prof.personnel],
        ["Charges médicales", prof.medicales],
        ["Charges externes", prof.externes],
        ["Autres charges", prof.autres],
      ];

      // CA
      rows.push({ centre_id: centre.id, mois: iso, poste: "CA", scenario: "budget", montant: round(caB) });
      rows.push({ centre_id: centre.id, mois: iso, poste: "CA", scenario: "reel", montant: round(caR) });

      posteRatios.forEach(([poste, ratio], pi) => {
        const budget = caB * ratio;
        let factor = 1 + noise(centre.id, mi, pi + 1) * 0.045;

        // Dérive de charges depuis début 2026 sur personnel + médicales
        if (
          prof.story === "derive_charges" &&
          moisDerive2026 > 0 &&
          (poste === "Charges personnel" || poste === "Charges médicales")
        ) {
          factor += 0.05 + moisDerive2026 * 0.015; // +6,5 % à +14 %, croissant
        }
        const reel = budget * factor;
        rows.push({ centre_id: centre.id, mois: iso, poste, scenario: "budget", montant: round(budget) });
        rows.push({ centre_id: centre.id, mois: iso, poste, scenario: "reel", montant: round(reel) });
      });
    });
  }
  return rows;
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

export const FINANCES: Finance[] = build();

// ------------------------------------------------------------------
//  Helpers d'agrégation (l'équivalent des requêtes SQL du kit)
// ------------------------------------------------------------------

export const centreById = (id: number) => CENTRES.find((c) => c.id === id)!;

export function filtreCentres(region?: string): Centre[] {
  return region ? CENTRES.filter((c) => c.region === region) : CENTRES;
}

type FinanceFilter = {
  centreId?: number;
  region?: string;
  year?: number;
  scenario?: Scenario;
  poste?: Poste;
  moisFrom?: string;
  moisTo?: string;
};

export function queryFinances(f: FinanceFilter): Finance[] {
  const centreIds = f.region
    ? new Set(filtreCentres(f.region).map((c) => c.id))
    : null;
  return FINANCES.filter((r) => {
    if (f.centreId && r.centre_id !== f.centreId) return false;
    if (centreIds && !centreIds.has(r.centre_id)) return false;
    if (f.scenario && r.scenario !== f.scenario) return false;
    if (f.poste && r.poste !== f.poste) return false;
    if (f.year && Number(r.mois.slice(0, 4)) !== f.year) return false;
    if (f.moisFrom && r.mois < f.moisFrom) return false;
    if (f.moisTo && r.mois > f.moisTo) return false;
    return true;
  });
}

export function somme(rows: Finance[]): number {
  return rows.reduce((s, r) => s + r.montant, 0);
}

/** P&L agrégé (CA, charges, résultat) sur un périmètre + scénario. */
export function pnl(f: FinanceFilter & { scenario: Scenario }) {
  const rows = queryFinances(f);
  const ca = somme(rows.filter((r) => r.poste === "CA"));
  const charges = somme(rows.filter((r) => r.poste !== "CA"));
  return { ca, charges, resultat: ca - charges };
}

/** Décomposition des charges par poste (pour donut). */
export function chargesParPoste(f: FinanceFilter & { scenario: Scenario }) {
  return POSTES_CHARGES.map((poste) => ({
    poste,
    montant: somme(queryFinances({ ...f, poste })),
  }));
}

export type MoisPoint = {
  mois: string;
  label: string;
  caBudget: number;
  caReel: number | null;
  resultatBudget: number;
  resultatReel: number | null;
};

/** Série mensuelle budget vs réel sur les N derniers mois disponibles. */
export function serieMensuelle(f: { centreId?: number; region?: string }, nbMois = 18): MoisPoint[] {
  const mois = MONTHS.slice(-nbMois);
  return mois.map((iso) => {
    const b = pnl({ ...f, moisFrom: iso, moisTo: iso, scenario: "budget" });
    const r = pnl({ ...f, moisFrom: iso, moisTo: iso, scenario: "reel" });
    return {
      mois: iso,
      label: labelMois(iso),
      caBudget: b.ca,
      caReel: r.ca,
      resultatBudget: b.resultat,
      resultatReel: r.resultat,
    };
  });
}

export const DERNIER_MOIS = MONTHS[MONTHS.length - 1];
export const ANNEE_COURANTE = Number(DERNIER_MOIS.slice(0, 4));

/** Écart budgétaire (%) d'un centre sur une année (base charges, YTD). */
export function ecartCharges(centreId: number, year: number, derniersMois?: number): number {
  let moisFilt: { moisFrom?: string } = {};
  if (derniersMois) {
    const mois = MONTHS.filter((m) => Number(m.slice(0, 4)) === year);
    const from = mois.slice(-derniersMois)[0];
    moisFilt = { moisFrom: from };
  }
  const b = somme(
    queryFinances({ centreId, year, scenario: "budget", ...moisFilt }).filter((r) => r.poste !== "CA"),
  );
  const r = somme(
    queryFinances({ centreId, year, scenario: "reel", ...moisFilt }).filter((r) => r.poste !== "CA"),
  );
  return b === 0 ? 0 : ((r - b) / b) * 100;
}

/** Classement des centres par écart budgétaire (résultat réel vs budget), année. */
export function classementCentres(year: number) {
  return CENTRES.map((c) => {
    const b = pnl({ centreId: c.id, year, scenario: "budget" });
    const r = pnl({ centreId: c.id, year, scenario: "reel" });
    const ecartResultat = b.resultat === 0 ? 0 : ((r.resultat - b.resultat) / b.resultat) * 100;
    const ecartCa = b.ca === 0 ? 0 : ((r.ca - b.ca) / b.ca) * 100;
    return {
      centre: c,
      caReel: r.ca,
      resultatReel: r.resultat,
      margeReel: r.ca === 0 ? 0 : (r.resultat / r.ca) * 100,
      ecartResultat,
      ecartCa,
      ecartChargesRecent: ecartCharges(c.id, year, 3),
    };
  }).sort((a, b) => a.ecartResultat - b.ecartResultat);
}

/** Alertes : centres dont l'écart de charges dépasse le seuil sur les 3 derniers mois. */
export function alertes(year = ANNEE_COURANTE, seuil = 8) {
  return CENTRES.map((c) => ({ centre: c, ecart: ecartCharges(c.id, year, 3) }))
    .filter((a) => a.ecart > seuil)
    .sort((a, b) => b.ecart - a.ecart);
}

// ------------------------------------------------------------------
//  Business Review : agrégats anonymes (jamais de données brutes envoyées à l'IA)
// ------------------------------------------------------------------

export type ReviewScope = { region?: string; centreId?: number };

function ecartPct(reel: number, budget: number) {
  return budget ? +(((reel - budget) / budget) * 100).toFixed(1) : 0;
}

export function perimetreLabel(scope: ReviewScope): string {
  if (scope.centreId) return `Centre de ${centreById(scope.centreId).nom}`;
  if (scope.region) return `Région ${scope.region}`;
  return "Groupe entier";
}

/** Agrégats d'un mois pour un périmètre. Aucune donnée ligne à ligne. */
export function reviewAggregats(mois: string, scope: ReviewScope) {
  const f = { moisFrom: mois, moisTo: mois, ...scope };
  const r = pnl({ ...f, scenario: "reel" });
  const b = pnl({ ...f, scenario: "budget" });

  const postes = POSTES_CHARGES.map((poste) => {
    const rb = somme(queryFinances({ ...f, scenario: "budget", poste }));
    const rr = somme(queryFinances({ ...f, scenario: "reel", poste }));
    return { poste, budget_kEUR: Math.round(rb), reel_kEUR: Math.round(rr), ecart_pct: ecartPct(rr, rb) };
  });

  // Évolution : 3 derniers mois jusqu'au mois choisi
  const idx = MONTHS.indexOf(mois);
  const window = MONTHS.slice(Math.max(0, idx - 2), idx + 1);
  const evolution = window.map((m) => {
    const pr = pnl({ moisFrom: m, moisTo: m, ...scope, scenario: "reel" });
    return { mois: labelMois(m), ca_kEUR: Math.round(pr.ca), resultat_kEUR: Math.round(pr.resultat) };
  });

  // Centres en dérive dans le périmètre (hors vue centre unique)
  const year = Number(mois.slice(0, 4));
  let derive: { centre: string; ecart_charges_pct: number }[] = [];
  if (!scope.centreId) {
    derive = alertes(year, 8)
      .filter((a) => !scope.region || a.centre.region === scope.region)
      .map((a) => ({ centre: a.centre.nom, ecart_charges_pct: +a.ecart.toFixed(1) }));
  }

  return {
    periode: labelMois(mois),
    perimetre: perimetreLabel(scope),
    ca: { budget_kEUR: Math.round(b.ca), reel_kEUR: Math.round(r.ca), ecart_pct: ecartPct(r.ca, b.ca) },
    resultat: { budget_kEUR: Math.round(b.resultat), reel_kEUR: Math.round(r.resultat), ecart_pct: ecartPct(r.resultat, b.resultat) },
    marge: {
      budget_pct: b.ca ? +((b.resultat / b.ca) * 100).toFixed(1) : 0,
      reel_pct: r.ca ? +((r.resultat / r.ca) * 100).toFixed(1) : 0,
    },
    charges_par_poste: postes,
    evolution_3_mois: evolution,
    centres_en_derive: derive,
  };
}

export type ReviewAggregats = ReturnType<typeof reviewAggregats>;

// ------------------------------------------------------------------
//  Budget théorique pleine année (pour la projection d'atterrissage)
//  Les mois juil.-déc. 2026 ne sont pas dans les données réelles ; on
//  reconstruit leur BUDGET avec la même formule que la génération.
// ------------------------------------------------------------------

const RATIO_POSTE: Record<string, keyof Profil> = {
  "Charges personnel": "personnel",
  "Charges médicales": "medicales",
  "Charges externes": "externes",
  "Autres charges": "autres",
};

/** Budget théorique d'un poste pour un centre à un mois donné (k€). */
export function budgetPoste(centreId: number, iso: string, poste: Poste): number {
  const centre = centreById(centreId);
  const caB = caBudget(centre, iso);
  if (poste === "CA") return round(caB);
  const ratio = PROFILS[centreId][RATIO_POSTE[poste]] as number;
  return round(caB * ratio);
}

/** Les 12 mois de l'exercice 2026 (au-delà des données réelles). */
export const MONTHS_2026: string[] = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}-01`);

/** Dernier mois réel disponible en 2026 (indice 1..12). */
export const DERNIER_MOIS_REEL_2026 = 6;

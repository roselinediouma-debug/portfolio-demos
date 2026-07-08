/**
 * Moteur de trésorerie (déterministe) + scénario fictif MediGroupe Santé.
 * Sert la 5e démo "Agent Trésorerie" : projection de cash, BFR, leviers.
 * L'IA ne reçoit que les agrégats produits par `tresoAggregats`, jamais de ligne brute.
 */

export type TresoParams = {
  treso0: number; // position de trésorerie de départ (k€)
  ca0: number; // produits mensuels encaissables (k€)
  growth: number; // croissance des produits (% / mois)
  masseSalariale: number; // k€ / mois
  chargesFixes: number; // k€ / mois
  achatRate: number; // achats en % du CA
  dso: number; // délai clients (jours)
  dpo: number; // délai fournisseurs (jours)
  cost: number; // économies simulées sur charges fixes + achats (%)
  financing: number; // financement injecté au départ (k€)
  horizon: number; // nombre de mois projetés
};

export type TresoRow = {
  m: number;
  enc: number; // encaissements
  dec: number; // décaissements
  cf: number; // flux net
  treso: number; // position fin de mois
};

export type TresoResult = {
  rows: TresoRow[];
  low: number; // point bas de trésorerie
  lowM: number; // mois du point bas
  runway: number | null; // 1er mois de trésorerie negative, sinon null
};

/** Scénario par défaut : MediGroupe ouvre de nouveaux centres, la tréso se tend. */
export const TRESO_DEFAUT: TresoParams = {
  treso0: 2400,
  ca0: 1850,
  growth: 1.5,
  masseSalariale: 1180,
  chargesFixes: 520,
  achatRate: 24,
  dso: 65,
  dpo: 40,
  cost: 0,
  financing: 0,
  horizon: 18,
};

/** Bornes des leviers (curseurs de la démo). */
export const LEVIERS = {
  dso: { min: 20, max: 90, step: 5 },
  dpo: { min: 20, max: 90, step: 5 },
  cost: { min: 0, max: 25, step: 1 },
  financing: { min: 0, max: 4000, step: 100 },
} as const;

/** CA facturé à l'index de mois i (i fractionnaire/négatif accepté). */
function billed(p: TresoParams, i: number): number {
  if (i <= 0) return p.ca0; // historique plat avant le mois 1
  return p.ca0 * Math.pow(1 + p.growth / 100, i);
}

export function projeter(p: TresoParams): TresoResult {
  const rows: TresoRow[] = [];
  const dsoM = p.dso / 30;
  const dpoM = p.dpo / 30;
  let treso = p.treso0 + p.financing;
  let low = treso;
  let lowM = 0;
  let runway: number | null = null;

  for (let m = 1; m <= p.horizon; m++) {
    const enc = billed(p, m - dsoM);
    const achats = (p.achatRate / 100) * billed(p, m - dpoM);
    const opex = (p.chargesFixes + achats) * (1 - p.cost / 100);
    const dec = p.masseSalariale + opex;
    const cf = enc - dec;
    treso += cf;
    if (treso < low) {
      low = treso;
      lowM = m;
    }
    if (runway === null && treso < 0) runway = m;
    rows.push({ m, enc, dec, cf, treso });
  }
  return { rows, low, lowM, runway };
}

/** BFR simplifié (créances clients moins dettes fournisseurs), en k€. */
export function bfr(p: TresoParams): number {
  const achats0 = (p.achatRate / 100) * p.ca0;
  const creances = p.ca0 * (p.dso / 30);
  const dettes = achats0 * (p.dpo / 30);
  return creances - dettes;
}

/** Cash libéré par les leviers scénario vs base (BFR + financement), en k€. */
export function cashLibere(base: TresoParams, scen: TresoParams): number {
  return bfr(base) - bfr(scen) + scen.financing;
}

export type TresoAggregats = {
  perimetre: string;
  horizon_mois: number;
  position_depart_kEUR: number;
  base: {
    dso_jours: number;
    dpo_jours: number;
    runway_mois: number | null;
    point_bas_kEUR: number;
    burn_mensuel_kEUR: number;
    bfr_kEUR: number;
    bfr_jours: number;
  };
  scenario: {
    dso_jours: number;
    dpo_jours: number;
    economies_pct: number;
    financement_kEUR: number;
    runway_mois: number | null;
    point_bas_kEUR: number;
    cash_libere_kEUR: number;
    gain_runway_mois: number;
  };
  poste_sortie_dominant: string;
};

/** Agrégats anonymes transmis à l'IA (aucune donnée individuelle). */
export function tresoAggregats(
  base: TresoParams,
  scen: TresoParams,
  perimetre = "le groupe MediGroupe Santé",
): TresoAggregats {
  const B = projeter(base);
  const S = projeter(scen);
  const burn =
    base.masseSalariale +
    base.chargesFixes +
    (base.achatRate / 100) * base.ca0 -
    base.ca0;
  const runwayCap = (r: number | null) => (r === null ? base.horizon + 1 : r);
  const gain = runwayCap(S.runway) - runwayCap(B.runway);
  return {
    perimetre,
    horizon_mois: base.horizon,
    position_depart_kEUR: Math.round(base.treso0),
    base: {
      dso_jours: base.dso,
      dpo_jours: base.dpo,
      runway_mois: B.runway,
      point_bas_kEUR: Math.round(B.low),
      burn_mensuel_kEUR: Math.round(burn),
      bfr_kEUR: Math.round(bfr(base)),
      bfr_jours: Math.round((bfr(base) / base.ca0) * 30),
    },
    scenario: {
      dso_jours: scen.dso,
      dpo_jours: scen.dpo,
      economies_pct: scen.cost,
      financement_kEUR: scen.financing,
      runway_mois: S.runway,
      point_bas_kEUR: Math.round(S.low),
      cash_libere_kEUR: Math.round(cashLibere(base, scen)),
      gain_runway_mois: gain,
    },
    poste_sortie_dominant:
      base.masseSalariale >= (base.achatRate / 100) * base.ca0
        ? "masse salariale"
        : "achats fournisseurs",
  };
}

/** Reco déterministe (repli hors IA), même structure que la sortie Claude. */
export function fallbackReco(a: TresoAggregats): string {
  const f = (n: number) => Math.round(n).toLocaleString("fr-FR");
  const rupt = a.base.runway_mois
    ? `passe sous zéro au mois ${a.base.runway_mois}`
    : `tient sur tout l'horizon de ${a.horizon_mois} mois`;
  const scenTxt = a.scenario.runway_mois
    ? `repoussée au mois ${a.scenario.runway_mois}`
    : `évitée sur l'horizon`;
  const leviers: string[] = [];
  if (a.scenario.dso_jours !== a.base.dso_jours) leviers.push(`DSO ${a.base.dso_jours} j vers ${a.scenario.dso_jours} j`);
  if (a.scenario.dpo_jours !== a.base.dpo_jours) leviers.push(`DPO ${a.base.dpo_jours} j vers ${a.scenario.dpo_jours} j`);
  if (a.scenario.economies_pct > 0) leviers.push(`${a.scenario.economies_pct} % d'économies de coûts`);
  if (a.scenario.financement_kEUR > 0) leviers.push(`${f(a.scenario.financement_kEUR)} k€ de financement`);

  return `SITUATION
Sur ${a.perimetre}, la trésorerie de départ est de ${f(a.position_depart_kEUR)} k€. À trajectoire actuelle, elle ${rupt}, avec un point bas de ${f(a.base.point_bas_kEUR)} k€. Le burn mensuel ressort à ${f(a.base.burn_mensuel_kEUR)} k€.

LECTURE
Le poste de sortie dominant est la ${a.poste_sortie_dominant}. Le BFR immobilise ${f(a.base.bfr_kEUR)} k€, soit ${a.base.bfr_jours} jours de CA. C'est le premier gisement de cash actionnable sans dilution ni coupe.

LEVIERS
${leviers.length ? `En activant ${leviers.join(", ")}, ${f(a.scenario.cash_libere_kEUR)} k€ de cash sont libérés et la rupture est ${scenTxt}.` : `Aucun levier activé. Le levier BFR (délai clients) est le plus rentable à ce stade.`}

RECOMMANDATION
Séquencer les actions : sécuriser le DSO en premier, négocier le DPO ensuite, garder le financement comme accélérateur et non comme pansement. Gain de runway visé : ${a.scenario.gain_runway_mois > 0 ? `+${a.scenario.gain_runway_mois} mois` : "à consolider par la maîtrise des charges"}.`;
}

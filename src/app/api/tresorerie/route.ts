import { NextResponse } from "next/server";
import { generate } from "@/lib/ai";
import {
  projeter,
  tresoAggregats,
  fallbackReco,
  TRESO_DEFAUT,
  type TresoParams,
} from "@/data/tresorerie";

export const runtime = "nodejs";

const SYSTEM = `Tu es directeur financier / trésorier senior. Tu rédiges une lecture de trésorerie destinée à la direction, à partir d'agrégats.
Style : professionnel, factuel, orienté action. Français impeccable. JAMAIS de tiret long (em-dash) : virgules, points ou parenthèses uniquement.
Tu ne reçois que des agrégats anonymes (positions, runway, BFR, leviers), jamais de ligne comptable individuelle.
Structure OBLIGATOIRE avec ces quatre intertitres exacts, chacun sur sa propre ligne suivi d'un paragraphe :
SITUATION
LECTURE
LEVIERS
RECOMMANDATION
Chiffre systématiquement tes constats (k€, jours, mois). Explique le "pourquoi" et hiérarchise les leviers (BFR avant financement). 320 mots maximum.`;

function sanitize(raw: unknown): TresoParams {
  const b = (raw ?? {}) as Partial<TresoParams>;
  const num = (v: unknown, d: number) => (typeof v === "number" && isFinite(v) ? v : d);
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  return {
    treso0: clamp(num(b.treso0, TRESO_DEFAUT.treso0), 0, 1_000_000),
    ca0: clamp(num(b.ca0, TRESO_DEFAUT.ca0), 1, 1_000_000),
    growth: clamp(num(b.growth, TRESO_DEFAUT.growth), -50, 50),
    masseSalariale: clamp(num(b.masseSalariale, TRESO_DEFAUT.masseSalariale), 0, 1_000_000),
    chargesFixes: clamp(num(b.chargesFixes, TRESO_DEFAUT.chargesFixes), 0, 1_000_000),
    achatRate: clamp(num(b.achatRate, TRESO_DEFAUT.achatRate), 0, 100),
    dso: clamp(num(b.dso, TRESO_DEFAUT.dso), 0, 180),
    dpo: clamp(num(b.dpo, TRESO_DEFAUT.dpo), 0, 180),
    cost: clamp(num(b.cost, TRESO_DEFAUT.cost), 0, 90),
    financing: clamp(num(b.financing, TRESO_DEFAUT.financing), 0, 1_000_000),
    horizon: clamp(Math.round(num(b.horizon, TRESO_DEFAUT.horizon)), 6, 36),
  };
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    base?: Partial<TresoParams>;
    scenario?: Partial<TresoParams>;
  };
  const base = sanitize(body.base);
  // Le scénario partage les hypothèses de base, seuls les leviers changent.
  const scen = sanitize({ ...base, ...body.scenario });
  const aggr = tresoAggregats(base, scen);
  const user = `Rédige la lecture de trésorerie à partir de ces agrégats anonymes.\n\n${JSON.stringify(aggr, null, 2)}`;
  const result = await generate(SYSTEM, user, () => fallbackReco(aggr));
  return NextResponse.json({
    ...result,
    aggregats: aggr,
    rows: projeter(scen).rows,
  });
}

import { NextResponse } from "next/server";
import { generate } from "@/lib/ai";
import { reviewAggregats, type ReviewScope, type ReviewAggregats } from "@/data/medigroupe";

export const runtime = "nodejs";

const SYSTEM = `Tu es contrôleur de gestion senior d'un réseau de santé. Tu rédiges la note de synthèse mensuelle de performance destinée à la direction.
Style : professionnel, factuel, orienté action. Français impeccable. JAMAIS de tiret long (em-dash) : virgules, points ou parenthèses uniquement.
Tu ne reçois que des agrégats anonymes (totaux, écarts, évolutions), jamais de données individuelles.
Structure OBLIGATOIRE avec ces quatre intertitres exacts, chacun sur sa propre ligne suivi d'un paragraphe :
FAITS MARQUANTS
ANALYSE DES ÉCARTS
POINTS DE VIGILANCE
RECOMMANDATIONS
Chiffre systématiquement tes constats (k€, %). Explique le "pourquoi" derrière les écarts. 400 mots maximum, phrases claires.`;

function fmtK(n: number): string {
  if (Math.abs(n) >= 1000) return `${(n / 1000).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M€`;
  return `${Math.round(n).toLocaleString("fr-FR")} k€`;
}
const sgn = (n: number) => (n > 0 ? "+" : "");
const pf = (n: number) =>
  n.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pct = (n: number) => `${sgn(n)}${pf(n)} %`;

function fallbackReview(a: ReviewAggregats): string {
  const worstPoste = [...a.charges_par_poste].sort((x, y) => y.ecart_pct - x.ecart_pct)[0];
  const deriveTxt =
    a.centres_en_derive.length > 0
      ? `Les centres suivants sont en dérive de charges : ${a.centres_en_derive.map((c) => `${c.centre} (${pct(c.ecart_charges_pct)})`).join(", ")}.`
      : "Aucun centre ne dépasse le seuil d'alerte de charges sur la période.";

  return `FAITS MARQUANTS
Sur ${a.periode}, le périmètre ${a.perimetre.toLowerCase()} réalise un chiffre d'affaires de ${fmtK(a.ca.reel_kEUR)} (${pct(a.ca.ecart_pct)} vs budget) pour un résultat de ${fmtK(a.resultat.reel_kEUR)} (${pct(a.resultat.ecart_pct)} vs budget). Le taux de marge ressort à ${pf(a.marge.reel_pct)} %, contre ${pf(a.marge.budget_pct)} % prévus.

ANALYSE DES ÉCARTS
L'activité est ${a.ca.ecart_pct >= 0 ? "conforme, voire supérieure" : "légèrement en retrait"} au budget, mais la rentabilité est tirée vers le bas par les charges. Le poste le plus défavorable est ${worstPoste.poste.toLowerCase()} (${pct(worstPoste.ecart_pct)} vs budget). ${deriveTxt}

POINTS DE VIGILANCE
L'écart de résultat de ${pct(a.resultat.ecart_pct)} traduit une compression de marge de ${pf(a.marge.budget_pct - a.marge.reel_pct)} points. Si la tendance des charges se poursuit, l'atterrissage annuel sera dégradé.

RECOMMANDATIONS
Prioriser un plan d'action sur ${worstPoste.poste.toLowerCase()} : audit des causes, renégociation des contrats et gel des dépenses non engagées. ${a.centres_en_derive.length > 0 ? `Concentrer l'effort sur ${a.centres_en_derive[0].centre}, où la dérive est la plus forte. ` : ""}Objectif : sécuriser un point de marge avant la clôture.`;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    mois?: string;
    region?: string;
    centreId?: number;
  };
  if (!body.mois) {
    return NextResponse.json({ error: "mois requis" }, { status: 400 });
  }
  const scope: ReviewScope = { region: body.region, centreId: body.centreId };
  const aggr = reviewAggregats(body.mois, scope);
  const user = `Rédige la note de synthèse mensuelle à partir de ces agrégats anonymes.\n\n${JSON.stringify(aggr, null, 2)}`;
  const result = await generate(SYSTEM, user, () => fallbackReview(aggr));
  return NextResponse.json({ ...result, aggregats: aggr });
}

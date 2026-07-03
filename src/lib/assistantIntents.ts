/**
 * Bibliothèque d'intentions pour le repli de l'AI Financial Assistant.
 * Chaque intention a une VRAIE requête SQL (exécutée par alasql) et construit
 * la réponse à partir des résultats réels. Les chiffres ne sont donc jamais
 * codés en dur, même sans clé API.
 */

export type ChartSpec = { type: "bar" | "line"; x: string; y: string; yLabel: string } | null;

export type Intent = {
  id: string;
  question: string;
  suggested: boolean;
  matchers: RegExp[];
  sql: string;
  chart: ChartSpec;
  answer: (rows: Record<string, number | string>[]) => string;
};

const nf = (n: number, d = 0) =>
  Number(n).toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const pf = (n: number) => `${Number(n) > 0 ? "+" : ""}${nf(Number(n), 1)} %`;

export const INTENTS: Intent[] = [
  {
    id: "derive_charges",
    question: "Quel centre a la plus forte dérive de charges en 2026 ?",
    suggested: true,
    matchers: [/d[ée]rive/i, /charges.*(fort|plus|dépass)/i],
    sql: `SELECT c.nom AS centre, ROUND((r.ch - b.ch) / b.ch * 100, 1) AS ecart_charges_pct
FROM (SELECT centre_id, SUM(charge) AS ch FROM finances WHERE scenario = 'reel' AND mois LIKE '2026-%' GROUP BY centre_id) r
JOIN (SELECT centre_id, SUM(charge) AS ch FROM finances WHERE scenario = 'budget' AND mois LIKE '2026-%' GROUP BY centre_id) b ON r.centre_id = b.centre_id
JOIN centres c ON c.id = r.centre_id
ORDER BY ecart_charges_pct DESC
LIMIT 5`,
    chart: { type: "bar", x: "centre", y: "ecart_charges_pct", yLabel: "Écart charges %" },
    answer: (rows) => {
      const top = rows[0];
      const second = rows[1];
      return `Le centre de ${top.centre} présente la plus forte dérive de charges en 2026, avec un dépassement de ${pf(top.ecart_charges_pct as number)} par rapport au budget. Vient ensuite ${second.centre} (${pf(second.ecart_charges_pct as number)}). Ces deux centres concentrent le risque et méritent un audit prioritaire des charges de personnel et médicales.`;
    },
  },
  {
    id: "ca_regions_s1",
    question: "Compare le CA des régions au premier semestre 2026",
    suggested: true,
    matchers: [/compare.*r[ée]gion/i, /r[ée]gion.*ca/i, /ca.*r[ée]gion/i],
    sql: `SELECT c.region AS region, ROUND(SUM(f.montant) / 1000, 2) AS ca_MEUR
FROM finances f JOIN centres c ON f.centre_id = c.id
WHERE f.poste = 'CA' AND f.scenario = 'reel' AND f.mois >= '2026-01-01' AND f.mois <= '2026-06-01'
GROUP BY c.region
ORDER BY ca_MEUR DESC`,
    chart: { type: "bar", x: "region", y: "ca_MEUR", yLabel: "CA (M€)" },
    answer: (rows) => {
      const list = rows.map((r) => `${r.region} (${nf(r.ca_MEUR as number, 2)} M€)`).join(", ");
      return `Au premier semestre 2026, le chiffre d'affaires réel par région se répartit ainsi : ${list}. ${rows[0].region} est la première contributrice, ${rows[rows.length - 1].region} la dernière.`;
    },
  },
  {
    id: "marge_mai",
    question: "Quelle est la marge du groupe en mai 2026 ?",
    suggested: true,
    matchers: [/marge.*(mai|groupe)/i, /(mai).*marge/i],
    sql: `SELECT ROUND(SUM(signe), 0) AS resultat_kEUR, ROUND(SUM(ca), 0) AS ca_kEUR
FROM finances
WHERE scenario = 'reel' AND mois = '2026-05-01'`,
    chart: null,
    answer: (rows) => {
      const r = rows[0];
      const marge = ((r.resultat_kEUR as number) / (r.ca_kEUR as number)) * 100;
      return `En mai 2026, le groupe réalise un chiffre d'affaires de ${nf(r.ca_kEUR as number)} k€ pour un résultat de ${nf(r.resultat_kEUR as number)} k€, soit un taux de marge de ${nf(marge, 1)} %.`;
    },
  },
  {
    id: "top_rentables_2025",
    question: "Quels sont les 3 centres les plus rentables en 2025 ?",
    suggested: true,
    matchers: [/plus rentab/i, /meilleure.*marge/i, /top.*centre/i],
    sql: `SELECT c.nom AS centre, ROUND(SUM(f.signe) / SUM(f.ca) * 100, 1) AS marge_pct
FROM finances f JOIN centres c ON f.centre_id = c.id
WHERE f.scenario = 'reel' AND f.mois LIKE '2025-%'
GROUP BY c.nom
ORDER BY marge_pct DESC
LIMIT 3`,
    chart: { type: "bar", x: "centre", y: "marge_pct", yLabel: "Marge %" },
    answer: (rows) => {
      const list = rows.map((r, i) => `${i + 1}. ${r.centre} (${nf(r.marge_pct as number, 1)} %)`).join(", ");
      return `Les trois centres les plus rentables en 2025 sont : ${list}. Ce sont les établissements dont le taux de marge réel est le plus élevé.`;
    },
  },
  {
    id: "evolution_larochelle",
    question: "Comment évolue le CA de La Rochelle sur 2026 ?",
    suggested: true,
    matchers: [/[ée]volu.*(ca|chiffre)/i, /la rochelle/i],
    sql: `SELECT f.mois AS mois, ROUND(f.montant, 0) AS ca_kEUR
FROM finances f JOIN centres c ON f.centre_id = c.id
WHERE c.nom = 'La Rochelle' AND f.poste = 'CA' AND f.scenario = 'reel' AND f.mois LIKE '2026-%'
ORDER BY f.mois`,
    chart: { type: "line", x: "mois", y: "ca_kEUR", yLabel: "CA (k€)" },
    answer: (rows) => {
      const first = rows[0].ca_kEUR as number;
      const last = rows[rows.length - 1].ca_kEUR as number;
      const min = Math.min(...rows.map((r) => r.ca_kEUR as number));
      return `Le CA de La Rochelle passe de ${nf(first)} k€ en janvier à ${nf(last)} k€ en juin 2026, avec un point bas à ${nf(min)} k€. On observe un décrochage net au second trimestre : l'activité se contracte, ce qui appelle une analyse commerciale plutôt qu'un plan sur les charges.`;
    },
  },
  {
    id: "region_resultat",
    question: "Quelle région pèse le plus dans le résultat du groupe en 2026 ?",
    suggested: true,
    matchers: [/r[ée]gion.*(p[èe]se|r[ée]sultat|contribu)/i, /r[ée]sultat.*r[ée]gion/i],
    sql: `SELECT c.region AS region, ROUND(SUM(f.signe) / 1000, 2) AS resultat_MEUR
FROM finances f JOIN centres c ON f.centre_id = c.id
WHERE f.scenario = 'reel' AND f.mois LIKE '2026-%'
GROUP BY c.region
ORDER BY resultat_MEUR DESC`,
    chart: { type: "bar", x: "region", y: "resultat_MEUR", yLabel: "Résultat (M€)" },
    answer: (rows) => {
      const top = rows[0];
      return `En 2026, ${top.region} pèse le plus dans le résultat du groupe avec ${nf(top.resultat_MEUR as number, 2)} M€. La répartition complète : ${rows.map((r) => `${r.region} (${nf(r.resultat_MEUR as number, 2)} M€)`).join(", ")}.`;
    },
  },
];

export const SUGGESTED = INTENTS.filter((i) => i.suggested).map((i) => i.question);

/** Trouve l'intention correspondant à une question libre (repli). */
export function matchIntent(question: string): Intent | null {
  const q = question.toLowerCase();
  for (const intent of INTENTS) {
    if (intent.question.toLowerCase() === q) return intent;
    if (intent.matchers.some((re) => re.test(question))) return intent;
  }
  return null;
}

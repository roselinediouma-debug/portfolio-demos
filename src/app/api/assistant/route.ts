import { NextResponse } from "next/server";
import { generate, hasAiKey } from "@/lib/ai";
import { runSelect, validateSql, SqlError, SCHEMA_DESCRIPTION } from "@/lib/sql";
import { matchIntent, type ChartSpec } from "@/lib/assistantIntents";

export const runtime = "nodejs";

const SQL_SYSTEM = `Tu traduis une question métier en une requête SQL SELECT pour un entrepôt financier.
Tu ne reçois QUE le schéma, jamais les données. Réponds UNIQUEMENT par une requête SQL SELECT valide, sans texte, sans commentaire, sans balise de code. Ajoute toujours une clause LIMIT raisonnable. N'utilise que les tables centres et finances.`;

const ANSWER_SYSTEM = `Tu es un analyste financier. À partir d'une question et du résultat d'une requête SQL (JSON), tu rédiges une réponse en français, 2 à 3 phrases, factuelle, chiffres formatés à la française (espace milliers, k€ / M€). JAMAIS de tiret long.`;

function inferChart(rows: Record<string, unknown>[]): ChartSpec {
  if (rows.length < 2 || rows.length > 14) return null;
  const keys = Object.keys(rows[0] ?? {});
  const xKey = keys.find((k) => typeof rows[0][k] === "string");
  const yKey = keys.find((k) => typeof rows[0][k] === "number");
  if (!xKey || !yKey) return null;
  const isDate = /^\d{4}-\d{2}/.test(String(rows[0][xKey]));
  return { type: isDate ? "line" : "bar", x: xKey, y: yKey, yLabel: yKey };
}

export async function POST(req: Request) {
  const { question } = (await req.json().catch(() => ({}))) as { question?: string };
  if (!question) return NextResponse.json({ error: "question requise" }, { status: 400 });

  // --- Mode IA (si clé présente) ---
  if (hasAiKey()) {
    try {
      const sqlRes = await generate(
        SQL_SYSTEM,
        `Schéma:\n${SCHEMA_DESCRIPTION}\n\nQuestion: ${question}`,
        () => "",
      );
      const sqlRaw = sqlRes.text.replace(/```sql|```/g, "").trim();
      validateSql(sqlRaw); // lève si invalide
      const { sql, rows } = runSelect(sqlRaw);
      const ansRes = await generate(
        ANSWER_SYSTEM,
        `Question: ${question}\n\nRésultat SQL (JSON):\n${JSON.stringify(rows).slice(0, 4000)}`,
        () => `${rows.length} ligne(s) trouvée(s).`,
      );
      return NextResponse.json({
        source: "ai",
        answer: ansRes.text || `${rows.length} ligne(s) trouvée(s).`,
        sql,
        rows: rows.slice(0, 50),
        chart: inferChart(rows),
      });
    } catch (e) {
      if (!(e instanceof SqlError)) console.error("[assistant] IA échouée, repli:", e);
      // bascule sur le repli
    }
  }

  // --- Repli par intentions (SQL réel exécuté) ---
  const intent = matchIntent(question);
  if (!intent) {
    return NextResponse.json({
      source: "fallback",
      answer:
        "Je ne couvre que les indicateurs financiers de MediGroupe Santé : chiffre d'affaires, charges, résultat et marge, par centre, région ou mois. Reformulez votre question ou choisissez une des suggestions.",
      sql: null,
      rows: [],
      chart: null,
    });
  }
  try {
    const { sql, rows } = runSelect(intent.sql);
    return NextResponse.json({
      source: "fallback",
      answer: intent.answer(rows as Record<string, number | string>[]),
      sql,
      rows: rows.slice(0, 50),
      chart: intent.chart,
    });
  } catch (e) {
    return NextResponse.json({
      source: "fallback",
      answer: "Une erreur est survenue lors de l'exécution de la requête.",
      sql: intent.sql,
      rows: [],
      chart: null,
      error: String(e),
    });
  }
}

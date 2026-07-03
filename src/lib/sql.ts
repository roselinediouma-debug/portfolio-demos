import alasql from "alasql";
import { CENTRES, FINANCES } from "@/data/medigroupe";

/**
 * Couche SQL sécurisée pour l'AI Financial Assistant.
 * Base en mémoire (alasql) reproduisant les tables Supabase. L'IA génère une
 * requête, on la VALIDE strictement (SELECT seul, tables autorisées, LIMIT
 * imposé, rejet de tout mot-clé dangereux) avant exécution. Jamais l'IA ne voit
 * les données brutes : elle ne reçoit que le schéma.
 */

export const SCHEMA_DESCRIPTION = `Table centres(id INT, nom TEXT, region TEXT, capacite INT)
Table finances(centre_id INT, mois TEXT 'YYYY-MM-01', poste TEXT, scenario TEXT, montant NUMBER en k€, ca NUMBER, charge NUMBER, signe NUMBER)
  poste ∈ 'CA', 'Charges personnel', 'Charges médicales', 'Charges externes', 'Autres charges'
  scenario ∈ 'budget', 'reel'
  Colonnes précalculées (à privilégier pour éviter les CASE) :
    ca     = montant si poste = 'CA', sinon 0
    charge = montant si poste est une charge, sinon 0
    signe  = montant si poste = 'CA', sinon -montant  (donc SUM(signe) = résultat)
Le résultat = SUM(signe). La marge = SUM(signe) / SUM(ca). Le CA = SUM(ca).
IMPORTANT : n'utilise jamais deux SUM(CASE ...) dans un même SELECT, sers-toi des colonnes ca / charge / signe.
Filtrer une année avec mois LIKE '2026-%'. Joindre finances.centre_id = centres.id.`;

const ALLOWED_TABLES = ["centres", "finances"];
const FORBIDDEN =
  /\b(insert|update|delete|drop|alter|create|attach|pragma|truncate|replace|merge|grant|revoke|into)\b/i;

let ready = false;
function init() {
  if (ready) return;
  alasql("CREATE TABLE IF NOT EXISTS centres (id INT, nom STRING, region STRING, capacite INT)");
  alasql(
    "CREATE TABLE IF NOT EXISTS finances (centre_id INT, mois STRING, poste STRING, scenario STRING, montant NUMBER, ca NUMBER, charge NUMBER, signe NUMBER)",
  );
  const db = alasql as unknown as { tables: Record<string, { data: unknown[] }> };
  db.tables.centres.data = CENTRES;
  // Colonnes signées précalculées : évite les CASE dans les agrégats (bug alasql
  // quand deux SUM(CASE) coexistent dans un même SELECT).
  db.tables.finances.data = FINANCES.map((r) => ({
    ...r,
    ca: r.poste === "CA" ? r.montant : 0,
    charge: r.poste === "CA" ? 0 : r.montant,
    signe: r.poste === "CA" ? r.montant : -r.montant,
  }));
  ready = true;
}

export class SqlError extends Error {}

/** Valide et normalise une requête. Renvoie la requête sûre (avec LIMIT). */
export function validateSql(raw: string): string {
  let sql = raw.trim().replace(/;+\s*$/, "");
  if (sql.includes(";")) throw new SqlError("Une seule instruction est autorisée.");
  if (!/^select\b/i.test(sql)) throw new SqlError("Seules les requêtes SELECT sont autorisées.");
  if (FORBIDDEN.test(sql)) throw new SqlError("Mot-clé interdit détecté.");

  // Tables référencées après FROM / JOIN
  const refs = [...sql.matchAll(/\b(?:from|join)\s+([a-zA-Z_][a-zA-Z0-9_]*)/gi)].map((m) =>
    m[1].toLowerCase(),
  );
  for (const t of refs) {
    if (!ALLOWED_TABLES.includes(t)) throw new SqlError(`Table non autorisée : ${t}.`);
  }

  if (!/\blimit\b/i.test(sql)) sql += " LIMIT 200";
  return sql;
}

export type QueryResult = { sql: string; rows: Record<string, unknown>[] };

/** Valide puis exécute une requête SELECT sur la base en mémoire. */
export function runSelect(raw: string): QueryResult {
  init();
  const sql = validateSql(raw);
  try {
    const rows = alasql(sql) as Record<string, unknown>[];
    return { sql, rows: Array.isArray(rows) ? rows.slice(0, 200) : [] };
  } catch (e) {
    throw new SqlError(`Erreur d'exécution : ${(e as Error).message}`);
  }
}

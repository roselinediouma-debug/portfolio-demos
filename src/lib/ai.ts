import Anthropic from "@anthropic-ai/sdk";

/**
 * Wrapper IA côté serveur.
 * - Appelle réellement Claude (claude-opus-4-8) si ANTHROPIC_API_KEY est présent.
 * - Repli élégant sur une génération scénarisée sinon (ou en cas d'erreur/refus),
 *   pour que la démo tourne à 100 % même hors-ligne.
 */

export type AiResult = {
  text: string;
  source: "ai" | "fallback";
};

// Modèle spécifié par le kit MediGroupe.
const MODEL = "claude-sonnet-4-6";

export function hasAiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (!_client) _client = new Anthropic();
  return _client;
}

/**
 * Génère du texte à partir d'un system prompt + user prompt.
 * @param fallback fonction produisant le texte de repli déterministe.
 */
export async function generate(
  system: string,
  user: string,
  fallback: () => string,
): Promise<AiResult> {
  if (!hasAiKey()) {
    return { text: fallback(), source: "fallback" };
  }
  try {
    const res = await client().messages.create({
      model: MODEL,
      max_tokens: 1600,
      thinking: { type: "adaptive" },
      system,
      messages: [{ role: "user", content: user }],
    });

    // Un refus renvoie stop_reason "refusal" avec un content vide/partiel.
    if (res.stop_reason === "refusal") {
      return { text: fallback(), source: "fallback" };
    }

    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();

    if (!text) return { text: fallback(), source: "fallback" };
    return { text, source: "ai" };
  } catch (err) {
    console.error("[ai] génération échouée, repli:", err);
    return { text: fallback(), source: "fallback" };
  }
}

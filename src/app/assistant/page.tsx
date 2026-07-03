"use client";

import { useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Badge } from "@/components/ui";
import { AssistantChart, type ChartSpec } from "@/components/assistant/AssistantChart";
import { SUGGESTED } from "@/lib/assistantIntents";
import { cn } from "@/lib/cn";

const GOLD = "#b8860b";

type Msg = {
  role: "user" | "assistant";
  text: string;
  sql?: string | null;
  rows?: Record<string, number | string>[];
  chart?: ChartSpec | null;
  source?: "ai" | "fallback";
};

export default function AssistantPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  async function ask(question: string) {
    if (!question.trim() || loading) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: question }]);
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const d = await res.json();
      setMessages((m) => [
        ...m,
        { role: "assistant", text: d.answer, sql: d.sql, rows: d.rows, chart: d.chart, source: d.source },
      ]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: "Une erreur est survenue." }]);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: 9e9, behavior: "smooth" }));
    }
  }

  const empty = messages.length === 0;

  return (
    <div className="flex h-screen flex-col">
      <AppHeader
        name="AI Financial Assistant"
        tagline="Interrogez vos données"
        color={GOLD}
        letter="3"
        right={<Badge tone="accent" className="hidden sm:inline-flex">text-to-SQL · sécurisé</Badge>}
      />

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[820px] px-5 py-6">
          {empty ? (
            <div className="fade-up pt-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-50 text-accent-600">
                <ChatIcon />
              </div>
              <h1 className="mt-4 text-[22px] font-semibold tracking-tight text-ink">
                Posez une question sur la performance du réseau
              </h1>
              <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-muted">
                L&apos;assistant traduit votre question en requête SQL, la valide et
                l&apos;exécute sur la base MediGroupe. Il ne voit jamais les données
                brutes, et vous pouvez inspecter la requête générée.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {SUGGESTED.map((q) => (
                  <button
                    key={q}
                    onClick={() => ask(q)}
                    className="rounded-xl border border-border bg-surface px-4 py-3 text-left text-[13px] font-medium text-ink transition hover:border-accent/50 hover:bg-accent-50/40"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((m, i) => (
                <Bubble key={i} msg={m} />
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-[13px] text-muted">
                  <Spinner /> Génération et exécution de la requête…
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-border bg-surface/80 backdrop-blur-md">
        <div className="mx-auto max-w-[820px] px-5 py-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ex : quelle est la marge du groupe en mai 2026 ?"
              className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-[14px] text-ink outline-none transition focus:border-accent"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-white transition hover:brightness-105 disabled:opacity-50"
              style={{ background: GOLD }}
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
          <p className="mt-1.5 text-center text-[11px] text-muted-2">
            L&apos;IA génère du SQL SELECT validé côté serveur (tables autorisées, LIMIT imposé). Données fictives.
          </p>
        </div>
      </div>
    </div>
  );
}

function Bubble({ msg }: { msg: Msg }) {
  if (msg.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[14px] text-white">
          {msg.text}
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
        <ChatIcon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-ink">Assistant</span>
          {msg.source && <Badge tone={msg.source === "ai" ? "pos" : "accent"}>{msg.source === "ai" ? "IA en direct" : "démo (repli)"}</Badge>}
        </div>
        <p className="mt-1 text-[14px] leading-relaxed text-ink/90">{msg.text}</p>
        {msg.chart && msg.rows && msg.rows.length > 0 && <AssistantChart spec={msg.chart} rows={msg.rows} />}
        {msg.sql && <SqlPanel sql={msg.sql} rows={msg.rows ?? []} />}
      </div>
    </div>
  );
}

function SqlPanel({ sql, rows }: { sql: string; rows: Record<string, number | string>[] }) {
  const [open, setOpen] = useState(false);
  const cols = rows[0] ? Object.keys(rows[0]) : [];
  return (
    <div className="mt-3">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted transition hover:text-ink"
      >
        <svg className={cn("h-3.5 w-3.5 transition", open && "rotate-90")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 6l6 6-6 6" />
        </svg>
        Voir la requête SQL générée
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          <pre className="overflow-x-auto rounded-lg border border-border bg-ink p-3 text-[11.5px] leading-relaxed text-white/90">
{sql}
          </pre>
          {rows.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="border-b border-border bg-paper/60 text-left text-muted">
                    {cols.map((c) => <th key={c} className="px-3 py-1.5 font-medium">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 8).map((r, i) => (
                    <tr key={i} className="border-b border-border/50 last:border-0">
                      {cols.map((c) => (
                        <td key={c} className="px-3 py-1.5 nums text-ink">{String(r[c])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ChatIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <path d="M8 9h8M8 13h5" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin text-accent" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.4 0 0 5.4 0 12h4z" />
    </svg>
  );
}

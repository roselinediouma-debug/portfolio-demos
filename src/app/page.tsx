import Link from "next/link";
import { DemoMark } from "@/components/AppHeader";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { CENTRES, REGIONS, MONTHS } from "@/data/medigroupe";

type App = {
  letter: string;
  color: string;
  name: string;
  tag: string;
  ia: boolean;
  pitch: string;
  bullets: string[];
  href?: string;
  status: "live" | "soon";
};

const NAVY = "#1f3a5f";
const GOLD = "#b8860b";

const APPS: App[] = [
  {
    letter: "1",
    color: NAVY,
    name: "Dashboard Finance 360",
    tag: "Pilotage",
    ia: false,
    pitch:
      "Le tableau de bord de pilotage du réseau : KPI groupe, budget vs réel sur 18 mois, classement des 12 centres par écart, drill-down par centre et alertes automatiques sur les dérives de charges.",
    bullets: ["KPI groupe", "Budget vs réel", "Classement centres", "Drill-down", "Alertes"],
    href: "/dashboard",
    status: "live",
  },
  {
    letter: "2",
    color: GOLD,
    name: "Business Review Generator",
    tag: "Génération IA",
    ia: true,
    pitch:
      "La note de synthèse mensuelle rédigée automatiquement : l'IA ne reçoit que des agrégats anonymes, jamais les données brutes, et produit une note structurée de contrôleur de gestion.",
    bullets: ["Agrégats only", "Note structurée", "Copier / PDF", "Périmètre au choix"],
    href: "/business-review",
    status: "live",
  },
  {
    letter: "3",
    color: GOLD,
    name: "AI Financial Assistant",
    tag: "Assistant IA",
    ia: true,
    pitch:
      "Un chat pour interroger les indicateurs en langage naturel. L'IA génère une requête SQL validée côté serveur (SELECT uniquement), jamais les données brutes ne transitent. Requête visible pour la transparence.",
    bullets: ["Langage naturel", "SQL généré + validé", "Mini graphiques", "Requête visible"],
    href: "/assistant",
    status: "live",
  },
  {
    letter: "4",
    color: NAVY,
    name: "Performance Cockpit",
    tag: "Atterrissage",
    ia: false,
    pitch:
      "Suivi budgétaire et projection d'atterrissage : tableau croisé YTD, waterfall des effets, reprévision interactive par curseurs et comparaison de scénarios. Rigueur métier, sans IA.",
    bullets: ["Suivi YTD", "Waterfall", "Reprévision", "Scénarios", "Import CSV"],
    href: "/cockpit",
    status: "live",
  },
  {
    letter: "5",
    color: NAVY,
    name: "Agent Trésorerie",
    tag: "Trésorerie × IA",
    ia: true,
    pitch:
      "Un agent de pilotage de trésorerie : projection du cash mois par mois, runway et point de rupture, leviers de BFR (DSO, DPO), économies et financement. L'IA rédige la lecture de trésorerie à partir d'agrégats anonymes.",
    bullets: ["Runway & rupture", "Leviers BFR", "Simulation live", "Lecture IA"],
    href: "/tresorerie",
    status: "live",
  },
];

const ROLES = ["Contrôle de gestion", "Finance Business Partner", "Data Analyst", "IA appliquée"];

export default function Home() {
  const periodeLabel = `${MONTHS.length} mois · ${CENTRES.length} centres · ${REGIONS.length} régions`;

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface/70 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1080px] items-center justify-between px-5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-[13px] font-bold text-white">
              R
            </span>
            <span className="text-[14px] font-semibold tracking-tight">Roseline Ngom</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/a-propos" className="text-[13px] font-medium text-muted transition hover:text-ink">
              À propos
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-ink px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-ink-2"
            >
              Ouvrir le dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(620px 320px at 15% 0%, rgba(31,58,95,0.10), transparent), radial-gradient(520px 300px at 92% 15%, rgba(184,134,11,0.10), transparent)",
          }}
        />
        <div className="relative mx-auto max-w-[1080px] px-5 py-16 sm:py-20">
          <div className="fade-up flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <Badge key={r} tone="neutral" className="border border-border bg-surface">
                {r}
              </Badge>
            ))}
          </div>
          <h1 className="fade-up mt-5 max-w-3xl text-[34px] font-semibold leading-[1.1] tracking-tight text-ink sm:text-[46px]" style={{ animationDelay: "40ms" }}>
            Piloter la performance d&apos;un réseau de santé,{" "}
            <span className="text-accent-600">de la donnée à la décision.</span>
          </h1>
          <p className="fade-up mt-5 max-w-2xl text-[16px] leading-relaxed text-muted" style={{ animationDelay: "80ms" }}>
            Cinq applications de contrôle de gestion sur un réseau fictif de soins,
            MediGroupe Santé. Elles partagent une seule base de données et racontent la
            même histoire : détecter les centres qui dérivent, expliquer les écarts,
            projeter l&apos;atterrissage et piloter la trésorerie. Trois d&apos;entre elles s&apos;appuient sur l&apos;IA,
            avec une architecture de sécurité pensée pour la donnée sensible.
          </p>
          <div className="fade-up mt-7 flex flex-wrap items-center gap-3" style={{ animationDelay: "120ms" }}>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-[14px] font-semibold text-white shadow-sm transition hover:bg-brand-600"
            >
              Explorer le dashboard
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <span className="text-[13px] text-muted-2">{periodeLabel}</span>
          </div>
        </div>
      </section>

      {/* À propos de moi */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1080px] px-5 py-12">
          <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ink text-[22px] font-bold text-white">RN</div>
            <div>
              <h2 className="text-[20px] font-semibold tracking-tight text-ink">À propos de moi</h2>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
                Je m&apos;appelle <strong className="text-ink">Roseline Ngom</strong>. Contrôleuse de gestion et
                Finance Business Partner avec près de 10 ans d&apos;expérience en groupes internationaux, j&apos;ai
                choisi d&apos;aller plus loin en développant des outils d&apos;aide à la décision qui automatisent le
                reporting et intègrent l&apos;intelligence artificielle.
              </p>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
                <strong className="text-ink">L&apos;objectif de ces démos</strong> : montrer concrètement, et pas
                seulement sur un CV, comment je pilote la performance financière et comment j&apos;utilise l&apos;IA
                pour moderniser la fonction Finance. Les cinq applications ci-dessous sont pleinement
                interactives et reposent sur des données 100 % fictives.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-[13px]">
                {["Contrôle de gestion", "FP&A / Business partnering", "IA appliquée à la finance", "Automatisation des reportings"].map((t) => (
                  <span key={t} className="rounded-lg bg-paper px-3 py-1 font-medium text-ink/70">{t}</span>
                ))}
              </div>
              <a href="mailto:roselinediouma@gmail.com" className="mt-4 inline-block text-[13px] font-medium text-brand hover:underline">
                roselinediouma@gmail.com
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Apps */}
      <section className="mx-auto max-w-[1080px] px-5 py-14">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="text-[20px] font-semibold tracking-tight">Les applications</h2>
          <span className="text-[13px] text-muted">Une base commune, cinq usages</span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {APPS.map((a, i) => (
            <AppCard key={a.name} app={a} delay={i * 60} />
          ))}
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-[1080px] px-5 py-8 text-[12px] text-muted-2">
          Portfolio de démonstration · Données 100 % fictives · Conçu et développé par
          Roseline Ngom ·{" "}
          <Link href="/a-propos" className="underline decoration-dotted hover:text-ink">
            À propos & sécurité
          </Link>
        </div>
      </footer>
    </div>
  );
}

function AppCard({ app, delay }: { app: App; delay: number }) {
  const live = app.status === "live";
  const inner = (
    <div
      className={cn(
        "fade-up group relative flex h-full flex-col rounded-2xl border border-border bg-surface p-6 shadow-card transition",
        live ? "hover:-translate-y-0.5 hover:shadow-lift" : "opacity-80",
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <DemoMark letter={app.letter} color={app.color} className="h-10 w-10 text-[16px]" />
          <div>
            <div className="text-[16px] font-semibold tracking-tight text-ink">{app.name}</div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="text-[12px] font-medium" style={{ color: app.color }}>{app.tag}</span>
              {app.ia && <Badge tone="accent" className="px-1.5 py-0 text-[10px]">IA</Badge>}
            </div>
          </div>
        </div>
        {live ? <Badge tone="pos">● En ligne</Badge> : <Badge tone="neutral">Bientôt</Badge>}
      </div>

      <p className="mt-4 text-[13px] leading-relaxed text-muted">{app.pitch}</p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {app.bullets.map((b) => (
          <span key={b} className="rounded-md bg-paper px-2 py-1 text-[11px] font-medium text-ink/70">
            {b}
          </span>
        ))}
      </div>

      <div className="mt-5 flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: live ? app.color : "var(--color-muted-2)" }}>
        {live ? (
          <>
            Ouvrir l&apos;application
            <svg className="h-4 w-4 transition group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </>
        ) : (
          "En construction"
        )}
      </div>
    </div>
  );

  return live && app.href ? <Link href={app.href}>{inner}</Link> : inner;
}

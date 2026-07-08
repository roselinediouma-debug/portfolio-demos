import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui";
import { CENTRES, REGIONS, MONTHS } from "@/data/medigroupe";

export const metadata: Metadata = {
  title: "À propos & sécurité — Portfolio Finance & IA",
  description:
    "Problème métier, solution, stack technique et principes de sécurité des démos MediGroupe Santé.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-[17px] font-semibold tracking-tight text-ink">{title}</h2>
      <div className="mt-3 space-y-3 text-[14px] leading-relaxed text-muted">{children}</div>
    </section>
  );
}

export default function AProposPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[820px] items-center gap-4 px-5">
          <Link href="/" className="flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            Portfolio
          </Link>
          <div className="h-5 w-px bg-border" />
          <span className="text-[14px] font-semibold tracking-tight">À propos & sécurité</span>
        </div>
      </header>

      <main className="mx-auto max-w-[820px] px-5 py-10">
        <h1 className="text-[28px] font-semibold tracking-tight text-ink">
          MediGroupe Santé, un terrain de jeu réaliste
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Ces cinq applications démontrent le pilotage financier d&apos;un réseau de
          soins multi-sites. Elles partagent une seule base de données et une même
          histoire, pour montrer une chaîne complète : de la donnée brute jusqu&apos;à la
          décision.
        </p>

        <Section title="Le problème métier">
          <p>
            Un groupe de santé qui exploite plusieurs établissements pilote une
            performance dispersée : chaque centre a son budget, ses charges de personnel,
            ses charges médicales. Les directions financières passent un temps
            considérable à consolider les chiffres, repérer les centres qui dérivent et
            rédiger les notes de synthèse. Les écarts se voient souvent trop tard.
          </p>
        </Section>

        <Section title="La solution">
          <p>
            Cinq outils complémentaires sur une base commune de{" "}
            <strong className="text-ink">{CENTRES.length} centres</strong> répartis sur{" "}
            <strong className="text-ink">{REGIONS.length} régions</strong>, avec{" "}
            <strong className="text-ink">{MONTHS.length} mois</strong> de données budget
            et réel :
          </p>
          <ul className="ml-4 list-disc space-y-1.5">
            <li><strong className="text-ink">Dashboard Finance 360</strong> : le pilotage visuel, avec alertes automatiques sur les dérives.</li>
            <li><strong className="text-ink">Business Review Generator</strong> : la note de synthèse mensuelle rédigée par l&apos;IA.</li>
            <li><strong className="text-ink">AI Financial Assistant</strong> : interroger les indicateurs en langage naturel.</li>
            <li><strong className="text-ink">Performance Cockpit</strong> : suivi budgétaire et projection d&apos;atterrissage.</li>
            <li><strong className="text-ink">Agent Trésorerie</strong> : projection du cash, runway et leviers de BFR, avec lecture rédigée par l&apos;IA.</li>
          </ul>
        </Section>

        <Section title="La stack technique">
          <p>
            React (Next.js) et Tailwind pour l&apos;interface, Recharts pour la
            data-visualisation, et l&apos;API Claude appelée exclusivement depuis des
            fonctions serverless. Le jeu de données reproduit exactement le schéma d&apos;une
            base Supabase (tables <code className="rounded bg-paper px-1 text-[12px]">centres</code> et{" "}
            <code className="rounded bg-paper px-1 text-[12px]">finances</code> en format long), pour un
            branchement direct sur une vraie base sans réécrire la logique.
          </p>
        </Section>

        <Card className="mt-8 border-accent/25 bg-accent-50/40 p-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent-600">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l7 4v5c0 4.4-3 8-7 9-4-1-7-4.6-7-9V7z" />
                <path d="M9.5 12l1.8 1.8 3.5-3.6" />
              </svg>
            </div>
            <h2 className="text-[16px] font-semibold tracking-tight text-ink">Sécurité & confidentialité</h2>
          </div>
          <div className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-ink/80">
            <p>
              <strong>Données 100 % fictives.</strong> Tous les chiffres sont générés
              synthétiquement. Aucune donnée réelle de patient, de soignant ou
              d&apos;établissement n&apos;est utilisée.
            </p>
            <p>
              <strong>L&apos;IA ne voit jamais les données brutes.</strong> Le Business
              Review Generator ne transmet à l&apos;IA que des agrégats (totaux par poste,
              écarts, évolutions). L&apos;AI Financial Assistant fait générer une requête
              SQL par l&apos;IA, puis la valide côté serveur (SELECT uniquement, tables
              autorisées, LIMIT imposé, rejet de tout mot-clé dangereux) avant exécution.
            </p>
            <p>
              <strong>Clés serveur uniquement.</strong> La clé API et les accès à la base
              ne quittent jamais le serveur. Rien de sensible n&apos;est exposé au navigateur.
            </p>
            <p>
              <strong>Lecture seule.</strong> Aucune application ne modifie la base. En
              production, les policies RLS restreindraient le rôle public à la lecture.
            </p>
          </div>
        </Card>

        <div className="mt-10 border-t border-border pt-6">
          <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-brand-600">
            Explorer les démos
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </main>
    </div>
  );
}

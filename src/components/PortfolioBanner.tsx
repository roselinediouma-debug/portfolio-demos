import Link from "next/link";

/** Bandeau permanent discret (règle portfolio du kit). */
export function PortfolioBanner() {
  return (
    <div className="w-full border-b border-accent/20 bg-accent-50/70 px-5 py-1.5 text-center text-[11.5px] text-ink/70">
      <span className="font-medium text-accent-600">Démo portfolio</span>
      {" · "}
      données fictives générées synthétiquement · aucune donnée réelle de patient
      ou d&apos;établissement.{" "}
      <Link href="/a-propos" className="font-medium text-brand underline decoration-dotted underline-offset-2 hover:text-accent-600">
        À propos & sécurité
      </Link>
    </div>
  );
}

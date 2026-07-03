# Portfolio Finance & IA — MediGroupe Santé

Quatre applications de pilotage financier pour un réseau de santé **fictif** de 12 centres de soins, réparties sur 4 régions. Elles partagent une seule base de données et racontent la même histoire : détecter les centres qui dérivent, expliquer les écarts, projeter l'atterrissage.

**Démo en ligne : https://portfolio-demos-navy.vercel.app**

> Portfolio de démonstration. Toutes les données sont générées synthétiquement. Aucune donnée réelle de patient, de soignant ou d'établissement.

## Les 4 applications

| Application | IA | Ce qu'elle montre |
|---|:---:|---|
| **Dashboard Finance 360** | — | KPI groupe avec comparaison N-1, budget vs réel sur 18 mois, classement des 12 centres par écart, drill-down par centre (P&L, donut des charges, évolution) et alertes automatiques de dérive. |
| **Business Review Generator** | ✅ | Note de synthèse mensuelle rédigée automatiquement. L'IA ne reçoit que des agrégats anonymes, jamais les données brutes. Export PDF. |
| **AI Financial Assistant** | ✅ | Chat en langage naturel. L'IA génère une requête SQL, validée côté serveur (SELECT uniquement, tables autorisées, LIMIT imposé) puis exécutée. La requête générée est visible pour la transparence. |
| **Performance Cockpit** | — | Suivi budgétaire YTD, projection d'atterrissage (waterfall), reprévision interactive par curseurs, comparaison de scénarios et import CSV traité côté navigateur. |

## Histoires cachées dans les données

Le jeu de données contient des situations réalistes à détecter, comme en entretien :
- deux centres en dérive de charges depuis début 2026 ;
- un centre en forte croissance ;
- un centre dont le chiffre d'affaires décroche au second trimestre (problème commercial, pas de charges).

## Stack

- **Next.js** (App Router) + **TypeScript** + **Tailwind CSS**
- **Recharts** pour la data-visualisation
- **alasql** (base SQL en mémoire) pour l'exécution des requêtes du chat
- **API Claude** (`claude-sonnet-4-6`) appelée exclusivement depuis des fonctions serverless, avec repli scénarisé si aucune clé n'est configurée
- Déploiement **Vercel**

Le jeu de données mock reproduit exactement le schéma d'une base **Supabase** (tables `centres` et `finances` en format long), pour un branchement direct sur une vraie base sans réécrire la logique métier.

## Sécurité & confidentialité

- Données 100 % fictives.
- L'IA ne voit jamais les données brutes : agrégats anonymes pour la note de synthèse, requête SQL validée côté serveur pour l'assistant.
- Clé API et accès base côté serveur uniquement.
- Lecture seule.

## Développement

```bash
npm install
npm run dev        # http://localhost:3000
```

Pour activer l'IA en direct, définir `ANTHROPIC_API_KEY` (voir `.env.example`). Sans clé, les fonctionnalités IA utilisent un repli scénarisé pleinement fonctionnel.

---

Conçu et développé par **Roseline Ngom**.

# SOLFA AI V1

Prototype fonctionnel de l’application Web qui transforme une mélodie chantée en notation Tonic Sol-fa.

## Démarrer

```bash
npm install
docker compose up -d postgres redis
copy api/.env.example api/.env
npm run db:generate
npm run db:migrate
npm run api:dev
npm run dev
```

L’interface charge désormais les projets via l’API NestJS. Si l’API n’est pas démarrée, le Dashboard conserve les données de démonstration pour permettre la visualisation de l’UI.

Le service API écoute sur `http://localhost:4000/api`. Il expose les projets, l’upload audio et les jobs BullMQ d’analyse. Au Jalon 5, le worker transmet l’audio à FastAPI, persiste la tonalité, le tempo, la mesure et les événements Sol-fa dans PostgreSQL, puis l’éditeur recharge ces résultats.

## Parcours livré dans le prototype

Dashboard → Nouveau projet → Audio (micro/import) → Analyse IA → Validation musicale → Éditeur Sol-fa.

Le Dashboard présente les projets récents, les indicateurs d’usage et l’appel à l’action principal. L’éditeur inclut la notation Sol-fa, les paroles facultatives, un lecteur synthétique simulé et l’export PDF comme action prête à brancher.

## Structure

```text
app/
  globals.css       # Design system et responsive UI
  layout.tsx        # Métadonnées et layout Next.js
  page.tsx          # Point d’entrée
components/
  SolfaApp.tsx      # Shell, Dashboard et parcours de transcription
docs/
  architecture.md   # Architecture cible, modèles, API et plan par phases
```

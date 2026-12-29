# SOLFA AI V1 — architecture de référence

## 1. Découpage des applications

```text
Navigateur
   │ HTTPS / REST
   ▼
Next.js (Web) ───────────────► NestJS API
   │                             │
   │ upload direct signé         ├── PostgreSQL (utilisateurs, projets, transcriptions)
   ▼                             ├── Stockage objet (audio source, PDF)
Stockage audio                  └── Redis / BullMQ
                                      │
                                      ▼
                                 Worker audio
                                      │ HTTP interne
                                      ▼
                              FastAPI IA (Python)
                               CREPE / pYIN
```

Le navigateur ne parle jamais directement au service IA. NestJS orchestre les droits, les projets et les jobs ; le service FastAPI ne fait que l’analyse musicale et retourne un résultat versionné.

## 2. Modules backend proposés

```text
apps/
  web/                         # Next.js
  api/                         # NestJS
  ai-service/                  # FastAPI + pitch extraction
packages/
  music-domain/               # Types partagés et règles Sol-fa
  api-client/                 # Client REST typé pour le Web
  ui/                         # Composants UI réutilisables
infra/
  docker-compose.yml          # PostgreSQL, Redis, MinIO en local
  migrations/
```

## 3. Modèle de données minimal

```text
User
  id, email, displayName, createdAt

Project
  id, userId, title, status, sourceAudioUrl, sourceDurationMs
  tonic, keySignature, tempoBpm, timeSignature
  createdAt, updatedAt

AnalysisJob
  id, projectId, status, progress, errorCode, startedAt, completedAt

DetectedEvent
  id, projectId, measure, beat, midiNote, solfaDegree
  durationBeats, isRest, confidence

LyricSyllable
  id, projectId, eventId, text, position

Export
  id, projectId, format, fileUrl, status, createdAt
```

Les notes détectées et la transcription éditée doivent être séparées : cela permet de comparer la proposition IA à l’état corrigé par l’utilisateur et de relancer la lecture synthétique depuis l’état édité.

## 4. Contrats REST principaux

```text
POST   /auth/register
POST   /auth/login
GET    /projects
POST   /projects
POST   /projects/:id/audio              # métadonnées + upload signé
POST   /projects/:id/analysis           # crée un job BullMQ
GET    /projects/:id/analysis           # statut + proposition IA
PATCH  /projects/:id/music-settings     # tonique, tonalité, tempo, mesure
POST   /projects/:id/transcription      # génère le document Sol-fa
PATCH  /projects/:id/transcription      # corrections, paroles, version
POST   /projects/:id/playback           # génération MIDI/WAV synthétique
POST   /projects/:id/export/pdf
```

## 4.1. Implémentation actuelle

Le premier backend est disponible dans [`api/`](../api) :

- Prisma décrit les modèles PostgreSQL dans [`api/prisma/schema.prisma`](../api/prisma/schema.prisma).
- `ProjectsModule` gère la création, la liste, le détail et les paramètres musicaux.
- `UploadsModule` accepte WAV, MP3 et M4A, limite la taille et applique la limite de 180 secondes lorsque la durée est fournie.
- `AnalysisModule` crée les jobs BullMQ, persiste leur progression et met à jour l’état du projet.
- Le worker analyseur est volontairement déterministe pour valider le flux complet avant le branchement du service FastAPI.

## 5. États métier

```text
DRAFT → AUDIO_READY → ANALYZING → REVIEW_REQUIRED
     → TRANSCRIBED → EDITING → COMPLETED

Tout état peut passer à ERROR avec errorCode et retryable.
```

Les validations V1 sont obligatoires côté API : WAV/MP3/M4A, une durée ≤ 180 secondes, une taille configurée côté serveur et un seul canal mélodique accepté par le moteur.

## 6. Phases de développement

1. Socle UI (livré ici) : Dashboard, parcours guidé, design responsive.
2. Domaine musical : durée, mesure, degrés Sol-fa, subdivisions, silences et prolongations.
3. NestJS : authentification, projets, upload signé et persistance PostgreSQL.
4. Worker : jobs Redis/BullMQ, nettoyage et orchestration FastAPI.
5. Prototype IA : pYIN/CREPE, confiance par événement, tempo et tonalité.
6. Générateur Sol-fa : conversion structurée et tests sur corpus annoté.
7. Éditeur : commandes undo/redo, édition événementielle et paroles.
8. Lecture : synthèse depuis la transcription, contrôle tempo et relecture.
9. PDF : rendu lisible, paramètres, paroles et export sécurisé.
10. QA : tests unitaires, intégration, E2E du parcours complet et tests audio.

## 7. Progression réelle

Le Jalon 1 est implémenté dans [`ai-service/`](../ai-service) :

- lecture de WAV PCM 8/16/24/32 bits et conversion mono ;
- détection fondamentale par autocorrélation avec interpolation sub-échantillon ;
- confiance de voisement par trame ;
- regroupement des trames en événements de notes ;
- test A440 automatisé.

Le seuil de précision et la robustesse sur voix réelles seront définis au moment du corpus annoté. Le baseline est volontairement simple pour rendre chaque erreur mesurable avant l’introduction de CREPE ou pYIN.

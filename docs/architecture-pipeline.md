# Capture pipeline — architecture complète de SOLFA AI

![Architecture pipeline SOLFA AI](./architecture-pipeline.svg)

Cette capture représente l’architecture V1 et le flux de traitement complet :

1. Le navigateur utilise l’interface Next.js.
2. NestJS gère les projets, les uploads et les droits.
3. PostgreSQL conserve les projets, jobs, événements Sol-fa et paroles.
4. Redis/BullMQ orchestre l’analyse asynchrone.
5. Le worker audio appelle le service FastAPI.
6. FastAPI détecte le pitch, les notes, la tonalité, le tempo et les degrés Sol-fa.
7. Les résultats sont persistés puis transmis à la validation et à l’éditeur.
8. L’éditeur prépare la lecture synthétique et l’export PDF.

## Déploiement

- Web et API : application locale ou hébergement applicatif.
- Service IA : Space Docker Hugging Face configuré dans [`ai-service/`](../ai-service/).
- Données : PostgreSQL.
- Jobs : Redis et BullMQ.

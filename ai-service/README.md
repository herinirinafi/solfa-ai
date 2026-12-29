---
title: SOLFA AI - Musical Transcription Demo
colorFrom: purple
colorTo: indigo
sdk: docker
app_port: 7860
fullWidth: true
---

# SOLFA AI — Jalon 4

Ce service prouve la première chaîne musicale : un fichier WAV PCM entre dans Python et ressort sous forme de trames de pitch et d’événements de notes.

## Installation

```powershell
& ..\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

## Test

```powershell
& ..\.venv\Scripts\python.exe -m pytest
```

## CLI

```powershell
& ..\.venv\Scripts\python.exe -m solfa_ai.cli .\samples\melody.wav --output .\out\analysis.json
```

La sortie contient :

- `frames` : temps, fréquence fondamentale, note MIDI et confiance par trame ;
- `notes` : événements regroupés avec début, fin, durée, fréquence et note MIDI.

Le détecteur actuel est un baseline autocorrélationnel déterministe. Au Jalon 2, les événements seront convertis en degrés Sol-fa et complétés par l’estimation de tonique, tonalité, tempo et mesure. Au Jalon 3, cette fonction sera exposée via FastAPI.

## État des jalons

- [x] Jalon 1 — WAV → fréquences, notes MIDI, confiance et événements regroupés.
- [x] Jalon 2 — conversion Sol-fa et paramètres musicaux.
- [x] Jalon 3 — API FastAPI.
- [x] Jalon 4 — déploiement Hugging Face + interface de démonstration.
- [ ] Jalon 5 — branchement NestJS/BullMQ vers le service IA.
- [ ] Jalon 5 â€” branchement NestJS/BullMQ vers le service IA.

## Jalon 2 - moteur musical

Le module `solfa_ai.music` transforme les evenements de notes en une analyse musicale structuree :

- proposition de tonique et de mode majeur ou mineur par histogramme pondere et profils de Krumhansl-Schmuckler ;
- conversion en degres Tonic Sol-fa (`d r m f s l t`) avec diezes et bemols chromatiques ;
- estimation du tempo a partir des durees medianes et quantification sur une grille de temps ;
- decoupage en mesures et generation du texte Sol-fa.

Pour produire l'analyse complete depuis un WAV :

```powershell
& ..\\.venv\\Scripts\\python.exe -m solfa_ai.cli .\\samples\\melody.wav --musical
```

Le jalon est couvert par `tests/test_music.py`, notamment avec une gamme de Do majeur a 120 BPM qui produit `d r m f || s l t d ||`.

## Jalon 3 - API FastAPI

Le service expose maintenant :

- `GET /health` pour la supervision ;
- `POST /v1/analyze` avec un champ multipart `file` pour analyser un WAV PCM ;
- une réponse JSON regroupant les trames de pitch, les notes, la tonalité, le tempo, la mesure et le texte Sol-fa.

Lancer le serveur localement :

```powershell
& ..\\.venv\\Scripts\\python.exe -m uvicorn solfa_ai.api:app --app-dir src --reload --port 8001
```

Le fichier est limité à 180 secondes et les erreurs de format, de corruption et de dépassement de durée retournent un code HTTP explicite.

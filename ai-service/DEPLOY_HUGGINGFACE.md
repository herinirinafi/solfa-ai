# Déployer SOLFA AI sur Hugging Face Spaces

Le dossier `ai-service` est préparé comme un Space Hugging Face Docker autonome.

## 1. Créer le Space

Dans Hugging Face :

1. Créer un nouveau Space.
2. Choisir `Docker` comme SDK.
3. Choisir un Space public ou privé selon le besoin.
4. Ne pas ajouter de modèle : le moteur actuel est embarqué dans l'image.

## 2. Publier le contenu

Le contenu de ce dossier doit être placé à la racine du dépôt du Space, notamment :

```text
README.md
Dockerfile
requirements.txt
src/solfa_ai/
```

Avec le dépôt du Space déjà créé :

```powershell
git clone https://huggingface.co/spaces/<organisation-ou-utilisateur>/<nom-du-space>
Copy-Item -Recurse -Force .\ai-service\* .\<nom-du-space>\
Set-Location .\<nom-du-space>
git add .
git commit -m "Prepare SOLFA AI demo Space"
git push
```

Le `README.md` contient déjà les métadonnées `sdk: docker` et `app_port: 7860`. Hugging Face construira ensuite l'image avec le `Dockerfile` et lancera Uvicorn sur le port attendu.

## 3. Vérifier le Space

La page d'accueil doit afficher le formulaire d'analyse. L'API est disponible sur :

```text
GET  /health
POST /v1/analyze
```

Le formulaire de démonstration accepte actuellement les fichiers WAV PCM de trois minutes maximum. Le support MP3/M4A sera ajouté lors de l'intégration d'un décodeur audio côté service.

## 4. Variables et sécurité

Le Space ne nécessite aucune clé secrète pour le prototype. Les futurs secrets devront être ajoutés dans les Settings du Space, jamais dans le dépôt source.

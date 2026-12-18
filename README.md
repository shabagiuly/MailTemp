# ClairAlias — Gestion par lots « Masquer mon e-mail » (iCloud+)

Application web 100 % locale permettant de trier, filtrer, désactiver et supprimer par lots vos adresses **Masquer mon e-mail** iCloud+, sans jamais transmettre votre mot de passe Apple ID ni vos cookies de session.

## Déploiement sur GitHub Pages (recommandé pour Safari iOS)

1. Envoyez ce dépôt sur GitHub (branche `main`).
2. Dans GitHub, ouvrez **Settings > Pages**.
3. Dans **Build and deployment > Source**, choisissez **GitHub Actions**.
4. Le workflow `.github/workflows/deploy-pages.yml` compile automatiquement la version statique (`dist/`) et publie votre site à l'adresse `https://<votre-pseudo>.github.io/<nom-du-depot>/`.

> **Confidentialité :** Les adresses importées via le favori Safari (`#import=`) et les actions en attente restent uniquement dans votre navigateur (`localStorage`). Le fragment d'URL après `#` n'est jamais envoyé aux serveurs de GitHub.

## Utilisation sur iPhone / Safari

1. Ouvrez votre URL GitHub Pages dans Safari sur iPhone.
2. Allez dans **Connexion Safari & iOS > Favori Safari iOS** et créez le premier favori (import).
3. Rendez-vous sur `icloud.com/icloudplus/` (section *Masquer mon e-mail*) et touchez le premier favori : vos adresses s'ouvrent automatiquement dans ClairAlias.
4. Cochez les adresses à désactiver ou supprimer, générez le **second favori** (en mode Simulation ou Exécution réelle), remplacez son URL dans Safari et touchez-le depuis votre onglet `icloud.com`.

## Assistant IA optionnel

Sur GitHub Pages (hébergement statique), toutes les fonctions de gestion, de tri, de favoris Safari et d'import/export JSON/CSV fonctionnent intégralement. Seul l'assistant IA optionnel (`/api/chat`) nécessite un serveur Node.js avec `GEMINI_API_KEY`.

## Développement local

```bash
npm install
npm run build
npm run preview
```

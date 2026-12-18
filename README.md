# PHP-SHIELD RDC

Plateforme proposée pour l'inventaire et le suivi de la sécurité des applications PHP. Projet technique en cours d'évaluation : aucune approbation ni mise en production institutionnelle n'est revendiquée.

## État

L’interface React/Vite permet d’explorer des données simulées et de produire des rapports PDF et Excel. L’API FastAPI utilise SQLAlchemy, Alembic, PostgreSQL et Redis. Le raccordement de l’inventaire et des moteurs d’audit reste à réaliser.

L’emblème d’origine se trouve dans `frontend/public/assets/drc-government-emblem.png`. Le seul filigrane de l’interface apparaît dans le bandeau de chaque rubrique. La connexion, le menu et les fenêtres utilisent chacun un emblème en tête. Les documents conservent leur propre mise en page.

Les polices latines variables DM Sans et Manrope sont intégrées à la PWA pour rester disponibles hors connexion. Les fichiers WOFF2 proviennent de Fontsource (`@fontsource-variable/dm-sans` 5.3.1 et `@fontsource-variable/manrope` 5.3.2). Les licences SIL OFL 1.1 figurent dans `frontend/public/licenses/`.

## Documentation publique

La présentation du projet et le manuel d’utilisation sont téléchargeables en PDF depuis l’écran de connexion de l’[aperçu public](https://propheticpowerfulman.github.io/php-shield-DRC/). Les fichiers servis par l’application se trouvent dans `frontend/public/documents/`.

Le manuel illustré présente la connexion, la vue d’ensemble, l’infrastructure et les rapports. Pour le régénérer sous Windows avec ReportLab, enregistrez les captures de ces quatre écrans dans `tmp/pdfs/screenshots/` sous les noms `01-login.png`, `02-overview.png`, `03-module.png` et `04-reports.png`. Exécutez ensuite `python tools/generate_project_documents.py --document manual --require-screenshots`.

## Prérequis

Docker et Docker Compose, ou Python 3.11+ avec PostgreSQL/Redis et Node.js 20+.

## Lancement Docker

1. Copier `.env.example` en `.env` et remplacer chaque secret.
2. `docker compose up --build`
3. API et OpenAPI : http://localhost:8000/docs ; UI : http://localhost:8080.

Créer le premier administrateur après le démarrage : `docker compose exec api python -m app.bootstrap_admin`. Le mot de passe est saisi de façon interactive; aucun compte par défaut ni inscription publique n'existe. La session utilise un cookie HTTP-only, `SameSite=Lax` et une expiration de huit heures.

Ne l'exposez pas comme service de production avant d'avoir achevé les permissions métier, le MFA, la limitation distribuée des tentatives et la revue de sécurité. GitHub Pages héberge uniquement l'aperçu frontend; l'API d'authentification doit être déployée séparément.

## Développement local

API : `cd backend; python -m venv .venv; .venv\Scripts\activate; pip install -e .; alembic upgrade head; uvicorn app.main:app --reload`

Interface : `cd frontend; npm install; npm run dev`.

## Vérifications

Le cycle de mise à jour PWA est vérifié par `cd frontend; node --test tests/service-worker.test.mjs`. Chaque build produit un service worker et une empreinte de version associés au même ensemble de fichiers. Une nouvelle version est proposée dans une fenêtre obligatoire une fois ses fichiers téléchargés. Le bouton active la version et recharge l’onglet. Les autres onglets demandent ensuite leur rechargement.

Backend : `cd backend; pytest`. Frontend : `cd frontend; npm run build`.

## Phases

1. Fondation et shell institutionnel.
2. Registre, inventaire et audits PHP/Composer/risk.
3. Adaptateurs d'analyse isolés, remédiation et alertes.
4. Rapports, gouvernance et audit trail.
5. Essais de bout en bout, validation sécurité et préparation pilote.

Ne lancez d'audits que sur des actifs explicitement autorisés. GitHub Actions publie l’interface statique sur GitHub Pages. L’API et les données nécessitent un hébergement séparé.

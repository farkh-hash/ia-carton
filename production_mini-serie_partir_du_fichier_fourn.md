Tu es Claude Code, ingénieur senior en automatisation IA.

Objectif :
Créer un projet complet d’automatisation pour produire une mini-série vidéo IA “SAPHIR VS PIOUPIOU” à partir d’un fichier Markdown contenant les épisodes, scènes, prompts image, narration, effets et décors.

Contexte :
Le projet source décrit une mini-série de 5 épisodes de 30 secondes, chaque épisode composé de 5 scènes de 6 secondes.
Le style visuel est cartoon 3D cinématographique, humour TikTok, slapstick, personnages Saphir le chat et Pioupiou le pigeon.

Mission :
Construire un pipeline local qui transforme le Markdown en données structurées puis génère :
1. un fichier JSON propre par épisode ;
2. un storyboard HTML interactif ;
3. des prompts image optimisés ;
4. des prompts vidéo optimisés ;
5. des prompts narration/voix-off ;
6. un dossier export prêt pour Runway, Pika, Luma, ComfyUI ou Blender ;
7. une interface web locale simple pour visualiser les épisodes et copier les prompts.

Contraintes :
- Prioriser une solution rentable, locale, simple à exécuter.
- Ne pas appeler d’API payante par défaut.
- Prévoir des adaptateurs optionnels pour OpenAI, Gemini, ElevenLabs, Runway, Pika, Luma.
- Respecter la sécurité : aucune clé API dans le code, utiliser .env.example.
- Code propre, modulaire, testé.
- Compatible Windows PowerShell.
- Documentation claire en français.

Stack souhaitée :
- Node.js + TypeScript
- Vite ou Next.js léger pour l’interface
- Scripts CLI en TypeScript
- JSON comme format pivot
- Tests avec Vitest

Architecture attendue :
- /src/parser : parser Markdown vers JSON
- /src/prompts : amélioration et normalisation des prompts
- /src/exporters : export JSON, HTML, CSV, TXT
- /src/ui : interface web locale
- /data/input : fichier Markdown source
- /data/output : exports générés
- /docs : documentation
- /tests : tests unitaires

Fonctionnalités :
1. Lire le fichier Markdown source.
2. Détecter automatiquement :
   - titre de série
   - saison
   - épisodes
   - scènes
   - timestamps
   - prompt image
   - narration
   - effets
   - décors
   - style global
   - identité personnages
   - style audio
3. Générer un fichier :
   - series.json
   - episode-01.json à episode-05.json
   - prompts-image.txt
   - prompts-video.txt
   - narration.txt
   - storyboard.html
   - production-plan.md
4. Créer une interface web avec :
   - liste des épisodes
   - détail des scènes
   - bouton copier prompt image
   - bouton copier prompt vidéo
   - bouton copier narration
   - filtre par épisode
   - affichage durée totale
5. Ajouter une commande :
   npm run parse
   npm run export
   npm run dev
   npm test

Qualité attendue :
- TypeScript strict
- Gestion d’erreurs claire
- Tests sur au moins :
  - détection des épisodes
  - détection des scènes
  - extraction des prompts
  - export JSON valide
- README complet avec installation, lancement, structure, exemples.
- CHANGELOG.md initial.
- .env.example sans secrets.

Livrables :
- Code complet prêt à exécuter.
- README.md professionnel.
- Exemple de sortie générée dans /data/output.
- Tests verts.

Commence par analyser le Markdown, puis crée l’architecture du projet, ensuite implémente étape par étape.
À la fin, donne :
- fichiers créés/modifiés
- commandes à lancer
- résultats attendus
- prochaines améliorations possibles.
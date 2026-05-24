Tu es Claude Code, ingénieur senior IA vidéo + automatisation FFmpeg.



Contexte :

Le projet SAPHIR VS PIOUPIOU possède déjà :

\- pipeline Markdown → JSON

\- Prompt Lab

\- Dashboard production

\- providers image / voix / vidéo

\- queue système

\- assets manager

\- thumbnails

\- commandes render:images, render:voice, render:videos, auto:produce

\- 143/143 tests verts



Mission Phase 4 :

Transformer les assets générés en épisodes vidéo complets prêts à publier.



Objectifs :



1\. Montage automatique FFmpeg

Créer src/editing/

Fonctions :

\- buildEpisodeTimeline()

\- mergeSceneVideos()

\- attachVoiceover()

\- addSubtitles()

\- addIntroOutro()

\- normalizeAudio()

\- exportEpisode()



2\. Exports vidéo

Créer data/final/

Formats :

\- YouTube 16:9 — 1920x1080

\- TikTok/Reels/Shorts 9:16 — 1080x1920

\- Storyboard preview 1:1 — 1080x1080



Commandes :

npm run edit:episode -- --episode 1

npm run edit:all

npm run export:shorts

npm run export:youtube



3\. Sous-titres automatiques

Créer src/subtitles/

Fonctions :

\- generateSrt()

\- generateVtt()

\- burnSubtitles()

\- exportCaptions()



4\. Générique intro/outro

Créer src/branding/

Fonctions :

\- generateIntroCard()

\- generateOutroCard()

\- addLogoPlaceholder()

\- addEpisodeTitleCard()



5\. Templates vidéo

Créer src/templates/

Presets :

\- youtube

\- tiktok

\- reels

\- shorts

\- square



6\. Interface React

Ajouter onglet “Final Cut”

Fonctions :

\- sélectionner épisode

\- choisir format

\- lancer export

\- preview du résultat

\- état FFmpeg

\- liens vers fichiers générés



7\. Logs et rapports

Créer :

\- edit-report.json

\- final-assets.json

\- publishing-checklist.md



8\. Validation qualité

Vérifier :

\- durée épisode ≈ 30s

\- 5 scènes présentes

\- audio présent

\- sous-titres présents

\- résolution correcte

\- fichier final non vide



9\. Tests

Ajouter tests :

\- timeline

\- subtitles

\- templates

\- export config

\- validation finale

\- mock FFmpeg



Objectif :

180+ tests verts.



Contraintes :

\- compatible Windows PowerShell

\- FFmpeg détecté automatiquement

\- mode mock si FFmpeg absent

\- aucune API payante obligatoire

\- documentation française

\- sécurité .env inchangée



Livrables :

\- montage automatique complet

\- exports multi-formats

\- sous-titres SRT/VTT

\- onglet Final Cut

\- README mis à jour

\- CHANGELOG v4.0.0

\- tests verts



À la fin, afficher :

\- fichiers créés/modifiés

\- commandes exécutées

\- nombre total de tests

\- chemins des vidéos finales

\- prochaines phases recommandées


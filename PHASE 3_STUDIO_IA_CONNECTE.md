Tu es Claude Code, architecte IA senior spécialisé en pipelines multimédia génératifs.



Contexte :

Le projet SAPHIR VS PIOUPIOU possède déjà :

\- parser Markdown → JSON

\- exports prompts

\- storyboard HTML

\- dashboard React

\- Prompt Lab

\- validation qualité

\- exports CSV/ZIP

\- 72 tests verts



Mission :

Transformer le projet en AI Production Studio connecté.



Objectifs Phase 3 :



1\. Génération d’images IA locale et cloud

Ajouter une couche providers :

\- OpenAI Images

\- Replicate

\- Stability AI

\- ComfyUI local

\- Automatic1111



Créer :

src/providers/images/



Fonctions :

\- generateImage()

\- generateBatchImages()

\- saveMetadata()



2\. Génération voix-off

Ajouter providers :

\- ElevenLabs

\- XTTS local

\- Bark local



Créer :

src/providers/voice/



Fonctions :

\- generateVoice()

\- mergeNarration()



3\. Génération vidéo

Créer providers :

\- RunwayML

\- Pika

\- Luma

\- Stable Video Diffusion



Créer :

src/providers/video/



Fonctions :

\- generateVideo()

\- batchGenerateVideos()



4\. File Queue système

Créer :

src/queue/



Fonctions :

\- pending

\- processing

\- completed

\- failed

\- retry



5\. Interface Studio IA

Ajouter dans React :

\- onglet “Assets”

\- onglet “Render Queue”

\- preview images

\- preview vidéos

\- lecteur audio narration

\- drag \& drop assets



6\. Asset Management

Créer :

data/assets/

\- images/

\- videos/

\- audio/

\- thumbnails/

\- temp/



7\. Pipeline automatique

Commande :

npm run auto:produce



Pipeline :

Markdown

→ prompts

→ images

→ narration

→ vidéos

→ exports finals



8\. Génération de thumbnails YouTube

Créer :

src/thumbnails/



Fonctions :

\- generateThumbnail()

\- addEpisodeTitle()

\- addMemeText()



9\. Sécurité

\- .env obligatoire

\- validation clés API

\- mode offline si aucune clé

\- logs propres

\- retry intelligent



10\. Monitoring

Créer :

production.log

render-report.json

failed-renders.json



11\. Tests

Ajouter :

\- mocks providers

\- tests queue

\- tests providers

\- tests render pipeline



Objectif minimum :

100+ tests verts.



Commandes attendues :

npm run auto:produce

npm run render:images

npm run render:voice

npm run render:videos

npm run queue

npm test



Livrables :

\- Studio IA complet

\- Providers modulaires

\- Queue système

\- Asset manager

\- Génération automatique

\- README v3

\- CHANGELOG v3



À la fin :

\- afficher architecture complète

\- fichiers créés

\- commandes testées

\- nombre total de tests

\- prochaines améliorations possibles


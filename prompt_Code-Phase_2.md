Tu es Claude Code, ingénieur senior full-stack IA.

Projet existant :
SAPHIR VS PIOUPIOU — pipeline Markdown → JSON → prompts → storyboard HTML → interface React.
Les tests sont verts : 25/25.

Mission Phase 2 :
Améliorer le projet pour devenir un mini “AI Video Production Studio”.

Objectifs :
1. Ajouter un dashboard de production par épisode.
2. Ajouter le suivi d’état des scènes :
   - draft
   - prompt_ready
   - image_generated
   - video_generated
   - voice_ready
   - final_ready
3. Ajouter un export CSV de suivi production.
4. Ajouter un export ZIP complet.
5. Ajouter une page “Prompt Lab” pour éditer/améliorer les prompts.
6. Ajouter un système de presets :
   - Runway
   - Pika
   - Luma
   - Midjourney
   - ComfyUI
7. Ajouter une validation qualité par scène :
   - durée correcte 6s
   - prompt image présent
   - prompt vidéo présent
   - narration présente
   - effets présents
   - décor présent
8. Ajouter tests unitaires pour toutes les nouvelles fonctions.

Contraintes :
- TypeScript strict
- pas de clés API dans le code
- fonctionnement local par défaut
- compatible Windows PowerShell
- documentation en français
- conserver les commandes existantes

Commandes attendues :
npm run validate
npm run export:csv
npm run export:zip
npm run dev
npm test

Livrables :
- dashboard React amélioré
- production-status.json
- production-tracker.csv
- export ZIP dans data/output/
- README mis à jour
- CHANGELOG mis à jour
- tests verts

À la fin, donne :
- fichiers créés/modifiés
- commandes exécutées
- nombre total de tests
- prochaines phases recommandées.
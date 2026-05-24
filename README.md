# 🎬 SAPHIR VS PIOUPIOU — Pipeline IA v6

> Plateforme autonome de production IA multi-réseaux. Parser → 12 Providers IA → Queue → Montage FFmpeg → Export multi-formats → Publication automatique → Analytics → Agents IA → Scoring cinématique → Musique/SFX → Lip-sync.

---

## Description

Ce projet automatise la production de la mini-série **"SAPHIR VS PIOUPIOU"** (Saison 1 — "Le Territoire Impossible") :

- **5 épisodes × 30 secondes**, chaque épisode composé de **5 scènes × 6 secondes**
- Style : Pixar + DreamWorks + Anime cartoon, humour TikTok, slapstick cinématographique
- Personnages : **Saphir** (chat roux dramatique) et **Pioupiou** (pigeon troll)

---

## Installation

**Prérequis :** Node.js 18+ (LTS recommandé)

```powershell
# 1. Installer les dépendances
npm install

# 2. Configurer l'environnement (optionnel)
Copy-Item .env.example .env
```

---

## Utilisation

### Commandes disponibles

| Commande | Description |
|----------|-------------|
| `npm run parse` | Parse le Markdown source et affiche un résumé |
| `npm run export` | Génère tous les fichiers dans `data/output/` |
| `npm run dev` | Lance l'interface web locale (port 5173) |
| `npm test` | Exécute la suite de tests Vitest (487+) |
| `npm run typecheck` | Vérifie les types TypeScript |
| **Phase 3 — Rendu IA** | |
| `npm run render:images` | Génère les images (5 providers, fallback SVG) |
| `npm run render:voice` | Génère les voix-off (ElevenLabs/XTTS/Bark, fallback txt) |
| `npm run render:videos` | Génère les clips vidéo (Runway/Pika/Luma, fallback HTML) |
| `npm run auto:produce` | Pipeline complet images → voix → vidéos → thumbnails |
| `npm run queue` | Gestion de la file de rendu |
| **Phase 4 — Montage** | |
| `npm run edit:episode -- --episode 1` | Monte l'épisode 1 (tous formats) |
| `npm run edit:all` | Monte tous les épisodes |
| `npm run export:youtube` | Export YouTube 16:9 (1920×1080) |
| `npm run export:shorts` | Export TikTok/Reels/Shorts 9:16 |
| **Phase 5 — Publication** | |
| `npm run publish` | Publie sur les plateformes configurées (mock si pas de token) |
| `npm run publish:scheduled` | Programme la publication au meilleur créneau |
| `npm run analytics` | Génère le rapport analytics (`data/analytics/`) |
| `npm run live` | Affiche le monitoring en temps réel |
| `npm run season:build` | Crée/affiche la config d'une saison |
| **Phase 6 — Agents & finition créative** | |
| `npm run agents:analyze` | Analyse les épisodes avec les agents modulaires |
| `npm run agents:improve` | Exporte les améliorations automatiques de scènes |
| `npm run cinematic:score` | Génère les rapports de scoring cinématique |
| `npm run music:plan` | Génère cue sheets musicales et listes de bruitages |
| `npm run lipsync:plan` | Prépare les plans lip-sync SadTalker/Wav2Lip/MuseTalk |

### Démarrage rapide

```powershell
# Étape 1 : Parser le fichier Markdown source
npm run parse

# Étape 2 : Générer tous les exports
npm run export

# Étape 3 : Lancer l'interface web
npm run dev
# → Ouvre http://localhost:5173 dans le navigateur
# → Chargez data/output/series.json dans l'interface
```

---

## Architecture

```
IA_CARTON/
├── src/
│   ├── parser/          # Parser Markdown → JSON
│   │   ├── index.ts     # Logique de parsing
│   │   └── types.ts     # Types TypeScript
│   ├── prompts/         # Optimisation et normalisation des prompts
│   │   └── index.ts
│   ├── exporters/       # Modules d'export
│   │   ├── json.ts      # Export JSON
│   │   ├── html.ts      # Storyboard HTML interactif
│   │   ├── txt.ts       # Prompts en texte brut
│   │   └── markdown.ts  # Plan de production
│   ├── ui/              # Interface web React + Vite
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── index.css
│   │   └── components/
│   │       ├── LoadView.tsx      # Chargement du fichier JSON
│   │       ├── EpisodeList.tsx   # Liste des épisodes (sidebar)
│   │       ├── EpisodeDetail.tsx # Détail d'un épisode
│   │       ├── SceneCard.tsx     # Carte de scène avec prompts
│   │       └── CopyButton.tsx    # Bouton copier
│   └── cli/             # Scripts CLI
│       ├── parse.ts     # npm run parse
│       └── export.ts    # npm run export
├── data/
│   ├── input/           # Fichier Markdown source
│   └── output/          # Fichiers générés
├── tests/               # Tests Vitest
│   ├── parser.test.ts
│   └── exporter.test.ts
├── docs/                # Documentation
└── index.html           # Point d'entrée Vite
```

---

## Fichiers générés (`data/output/`)

| Fichier | Description |
|---------|-------------|
| `series.json` | Métadonnées globales de la série |
| `episode-01.json` … `episode-05.json` | Données structurées par épisode |
| `prompts-image.txt` | Prompts image optimisés (Midjourney, DALL-E, ComfyUI) |
| `prompts-video.txt` | Prompts vidéo (Runway ML, Pika Labs, Luma AI) |
| `narration.txt` | Scripts voix-off (ElevenLabs, Coqui TTS) |
| `storyboard.html` | Storyboard interactif — ouvrir directement dans le navigateur |
| `production-plan.md` | Plan de production complet |

## Fichiers générés Phase 6

| Dossier | Description |
|---------|-------------|
| `data/agents/` | Rapports JSON des agents et scènes améliorées |
| `data/cinematic/` | Scores cinématiques par épisode, pacing, transitions, continuité |
| `data/music/` | Cue sheets Markdown et listes JSON de bruitages |
| `data/lipsync/` | Plans JSON lip-sync par épisode |

---

## Interface web

L'interface web (`npm run dev`) permet de :

- **Visualiser** les épisodes et leurs scènes
- **Copier** les prompts image, vidéo et narration en un clic
- **Filtrer** par épisode
- **Voir** la durée totale et les statistiques

Chargez `data/output/series.json` dans l'interface pour commencer.

---

## Outils IA recommandés

### Génération image
- [Midjourney](https://midjourney.com) — qualité Pixar exceptionnelle
- [DALL-E 3](https://openai.com/dall-e-3) — via API OpenAI
- [ComfyUI](https://github.com/comfyanonymous/ComfyUI) — solution locale

### Génération vidéo (prompts dans `prompts-video.txt`)
- [Runway ML Gen-3](https://runwayml.com) — meilleure cohérence personnage
- [Pika Labs](https://pika.art) — effets cartoon rapides
- [Luma AI Dream Machine](https://lumalabs.ai) — mouvements fluides

### Voix-off (scripts dans `narration.txt`)
- [ElevenLabs](https://elevenlabs.io) — voix françaises HD
- [Coqui TTS](https://coqui.ai) — open-source local

---

## Adaptateurs API (optionnels)

Copiez `.env.example` en `.env` et ajoutez vos clés :

```ini
OPENAI_API_KEY=sk-...       # Amélioration automatique des prompts
ELEVENLABS_API_KEY=...       # Génération voix-off
RUNWAY_API_KEY=...           # Génération vidéo
```

> **Sécurité :** Ne commitez jamais le fichier `.env`. Il est dans `.gitignore`.

---

## Tests

```powershell
# Lancer tous les tests
npm test

# Mode watch
npm run test:watch

# Coverage
npm run test:coverage
```

Les tests couvrent :
- Détection des épisodes (format détaillé et résumé)
- Détection des scènes et timestamps
- Extraction des prompts image, vidéo et narration
- Export JSON valide
- Génération du storyboard HTML
- Agents IA modulaires, scoring cinématique, musique/SFX et lip-sync

---

## Personnages

### SAPHIR
- Chat roux ultra dramatique
- Persuadé d'être un prédateur légendaire
- Énergie anime excessive, échoue systématiquement
- Accessoires rouges guerriers

### PIOUPIOU
- Pigeon troll génial, calme absolu
- Humour passif agressif
- Influenceur viral, lunettes pixel noires

---

## Format technique

- **Vidéo :** 4K, 24 FPS
- **Formats :** 9:16 vertical TikTok + 16:9 YouTube

---

*Généré par saphir-pipeline — 2026*

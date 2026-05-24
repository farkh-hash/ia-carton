# Changelog

Toutes les modifications notables de ce projet sont documentées ici.

Format basé sur [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/).

---

## [6.0.0] — 2026-05-24

### Ajouté — Phase 6 "Agents IA, finition cinématique, musique et lip-sync"

#### Agents IA modulaires (`src/agents/`)
- 6 agents : `DirectorAgent`, `ScriptDoctorAgent`, `ContinuityAgent`, `SoundDesignerAgent`, `EditorAgent`, `SocialMediaAgent`
- Analyse épisode + scène avec scores, suggestions, niveaux d'impact et confiance
- `runAllAgents()` agrège les analyses et top issues par épisode
- `buildImprovedScenes()` applique les suggestions haute confiance sur prompts/narration
- Exports JSON : `data/agents/agents-report-epXX.json` et `data/agents/improved-scenes-epXX.json`
- Commandes : `npm run agents:analyze`, `npm run agents:improve`

#### Scoring cinématique (`src/cinematic/`)
- Score par scène : richesse visuelle, clarté narrative, impact émotionnel, qualité technique
- Recommandations de caméra, transitions, pacing et continuité visuelle
- Export JSON : `data/cinematic/cinematic-report-epXX.json`
- Commande : `npm run cinematic:score`

#### Musique, bruitages et lip-sync
- `generateMusicPrompt()` et cue sheets Markdown par épisode
- `createSoundEffectList()` pour ambience/foley/sfx/impact avec timecodes
- Plans lip-sync Wav2Lip, SadTalker et MuseTalk avec validation des assets
- Exports : `data/music/`, `data/lipsync/`
- Commandes : `npm run music:plan`, `npm run lipsync:plan`

#### Qualité TypeScript et tests
- Scripts Phase 6 ajoutés dans `package.json`
- Version package mise à `6.0.0`
- Déclaration CSS Modules/Vite ajoutée pour le typecheck
- Compatibilité des types `Scene`, `Episode` et `SceneValidation` avec les phases existantes
- Correction de l'import obsolète `loadFinalAssets` dans le CLI publication
- Fallbacks de prompts sécurisés dans les CLI de rendu
- `tests/phase6.test.ts` ajouté : 146 tests agents/cinematic/music/lipsync
- Total validé : **487 tests verts**

---

## [5.0.0] — 2026-05-24

### Ajouté — Phase 5 "Plateforme autonome de publication IA multi-réseaux"

#### Publication automatique (`src/publishing/`)
- 5 providers : `YouTubeProvider`, `TikTokProvider`, `InstagramProvider`, `TwitterProvider`, `FacebookProvider`
- Chaque provider : `isAvailable()` / `publishVideo()` / `schedulePublication()` / `uploadThumbnail()` / `uploadCaptions()`
- Mode mock (aucun token) : écrit les métadonnées en JSON dans `data/publishing/{platform}/`
- Mode réel : appels API officiels (YouTube Data API v3, TikTok Content Posting API, Meta Graph API v18.0, X API v2)
- `publishToAll()` — publie simultanément sur N plateformes
- `createPublishSession()` / `savePublishSession()` — persiste les sessions
- Commande : `npm run publish` / `npm run publish:scheduled`

#### Scheduler automatique (`src/scheduler/`)
- `bestPostingTime()` — table des créneaux optimaux par plateforme (empirique)
- `nextBestDate()` — prochain créneau idéal à partir d'une date donnée
- `dailyPostingPlan()` — plan complet épisode × plateformes avec horaires
- `queueAutoPublish()` — persiste le plan dans `data/scheduler/`
- `recurringSeasons()` — plans récurrents sur N épisodes avec espacement configurable

#### Analytics Dashboard (`src/analytics/`)
- `generateMockMetrics()` — métriques réalistes simulées (views, likes, rétention, CTR)
- `buildAnalyticsReport()` — agrège métriques → KPIs globaux + meilleur épisode/plateforme
- `exportAnalyticsJson()` → `data/analytics/analytics-report.json`
- `exportAnalyticsCsv()` → `data/analytics/analytics-report.csv` (BOM UTF-8)
- `generateGrowthReport()` — projection croissance abonnés par plateforme
- `exportGrowthCsv()` → `data/analytics/growth-report.csv`
- `calculateRetention()` — pourcentage de rétention plafonné à 100%
- Commande : `npm run analytics`

#### SEO automatique (`src/seo/`)
- `generateYoutubeTitle()` / `generateShortsTitle()` — titres avec émojis et numéro EP
- `generateYoutubeDescription()` — description longue avec TIMESTAMPS générés automatiquement
- `generateShortsDescription()` — description courte pour TikTok/Reels
- `generateHashtags()` — hashtags par plateforme (limite : 5 pour Twitter, 30 pour YouTube)
- `detectTrendingKeywords()` — mots-clés extraits du titre et thème
- `generateAllSeo()` — contenu SEO complet pour les 5 plateformes

#### Sécurité (`src/security/`)
- `RateLimiter` — token bucket avec refill configurable
- `auditLog()` — journal d'audit JSON en append (`data/logs/audit.log`)
- `validateApiKey()` — validation par regex selon le provider (YouTube, OpenAI, ElevenLabs…)
- `sanitizeInput()` — strip HTML + limite 2000 chars (protection XSS)
- `sanitizeFilePath()` — supprime `../` et caractères interdits
- `validatePlatformConfig()` — vérifie les champs requis par plateforme

#### Memory Engine — continuité personnages (`src/memory/`)
- `CharacterState` / `CharacterMemory` — état complet par personnage par scène
- `persistCharacterState()` — ajoute un état à l'historique JSON
- `getLatestState()` — état le plus récent (filtre optionnel par épisode)
- `emotionalStateTracking()` / `propTracking()` — suivi émotions et accessoires
- `continuityValidation()` — détecte les sauts de localisation et accessoires disparus
- `clearCharacterMemory()` — réinitialise l'historique
- Personnages par défaut : `saphir`, `pioupiou`

#### Live Monitoring (`src/live/`)
- `liveEmitter` — singleton EventEmitter pour écouter les événements en temps réel
- `emitLiveEvent()` — émet et persiste dans `data/live/status.json`
- `renderProgress()` / `uploadProgress()` / `publishProgress()` — helpers de progression
- `loadLiveStatus()` / `resetLiveStatus()` — lecture/reset du statut
- Commande : `npm run live`

#### Multi-saisons (`src/seasons/`)
- `createSeason()` — génère la config et les dossiers d'une saison
- `registerSeason()` / `loadSeasonConfig()` — persistance `data/seasons/config.json`
- `updateSeasonStatus()` — transitions : `draft → production → completed`
- `listSeasons()` — liste toutes les saisons enregistrées
- Commande : `npm run season:build`

#### Interface React Phase 5 (10 onglets)
- **Publication** (`Publishing`) : 5 cartes plateformes sélectionnables, sélecteur épisode, boutons Publier/Programmer avec hint CLI
- **Analytics** (`Analytics`) : KPI grid (vues, likes, rétention, CTR, abonnés, best platform), bar charts vues par plateforme et par épisode, mock auto si pas de données
- **Continuité** (`Continuity`) : onglets par personnage, état actuel (location, émotion, apparence, accessoires), graphe émotions, liste issues, historique des scènes

#### CI/CD — GitHub Actions (`.github/workflows/`)
- `tests.yml` — matrice Node 18.x + 20.x, typecheck + tests + upload coverage
- `build.yml` — build React UI + upload artifact dist
- `release.yml` — packaging ZIP déclenché sur tag `v*`, release GitHub automatique
- `nightly.yml` — cron 02h00 : tests + parse + validate + upload rapport

#### Docker
- `Dockerfile` — multi-stage (builder + runtime alpine, FFmpeg inclus)
- `docker-compose.yml` — services : `app`, `worker` (queue), `redis:7`, `nginx`
- `.dockerignore` — exclut `node_modules`, `data/`, `.env`

#### Tests Phase 5 (126 nouveaux tests — total : **341**)
- `tests/publishing.test.ts` — 20 tests : providers, mock mode, publishToAll, sessions
- `tests/seo.test.ts` — 17 tests : titres, descriptions, hashtags, limites par plateforme
- `tests/analytics.test.ts` — 18 tests : métriques, rapport, CSV, croissance, rétention
- `tests/scheduler.test.ts` — 12 tests : créneaux, plans, récurrents, persistance
- `tests/memory.test.ts` — 16 tests : persistance, historique, continuité, props
- `tests/security.test.ts` — 10 tests : RateLimiter, validation clé, sanitize, config
- `tests/live.test.ts` — 9 tests : EventEmitter, progress, reset
- `tests/seasons.test.ts` — 9 tests : création, register, status, listSeasons

---

## [4.0.0] — 2026-05-24

### Ajouté — Phase 4 "Montage automatique & packaging vidéo final"

#### Moteur de montage FFmpeg (`src/editing/`)
- `buildEpisodeTimeline()` — construit une timeline en liant les assets générés aux scènes
- `mergeSceneVideos()` — concatène les clips vidéo avec FFmpeg (mode mock : HTML animatic)
- `attachVoiceover()` — mixe piste audio avec la vidéo (`-filter_complex volume`)
- `normalizeAudio()` — normalisation loudness cible −14 LUFS (`ffmpeg loudnorm`)
- `mixAudioTracks()` — voix-off + musique de fond avec volumes séparés
- `exportEpisode()` — encode vers le template cible ; génère un HTML preview si FFmpeg absent
- `saveEditReport()`, `saveFinalAssets()`, `generatePublishingChecklist()`
- `validateEpisodeExport()` — vérifie durée ≈ 30s, 5 scènes, audio, fichiers

#### Détection FFmpeg (`src/editing/ffmpeg.ts`)
- `isFFmpegAvailable()` — détection automatique avec cache
- `runFFmpeg()` — exécution sécurisée avec timeout 5 min
- `getFFmpegVersion()` — lit la version installée
- Mode mock transparent si FFmpeg absent : tous les exports ont un fallback HTML

#### Templates d'export (`src/templates/`)
- 5 presets : `youtube` (1920×1080 30fps CRF18), `tiktok` (1080×1920 60fps), `reels` (1080×1920 30fps), `shorts` (1080×1920 60fps), `square` (1080×1080 30fps)
- `buildFFmpegArgs()` — génère la commande FFmpeg complète avec scale+pad, libx264, AAC, faststart

#### Sous-titres (`src/subtitles/`)
- `generateSrt()` — format SRT avec timestamps `HH:MM:SS,mmm`
- `generateVtt()` — format WebVTT avec timestamps `HH:MM:SS.mmm`
- `buildSubtitleEntries()` — extrait les entrées depuis une timeline
- `exportCaptions()` — écrit `.srt` + `.vtt` dans `data/final/epXX/subtitles/`
- `burnSubtitlesCmd()` — génère la commande FFmpeg pour graver les sous-titres

#### Cartes branding (`src/branding/`)
- `generateIntroCard()` — générique intro HTML (3s, logo animé, titre série)
- `generateOutroCard()` — générique outro HTML (5s, CTA like/abonnement)
- `addEpisodeTitleCard()` — carte titre par épisode (numéro géant, titre propre)
- `addLogoPlaceholder()` — placeholder logo 300×300 (2s)

#### Nouvelles commandes CLI
- `npm run edit:episode -- --episode N` — pipeline complet 6 étapes pour un épisode
- `npm run edit:all` — monte tous les épisodes en séquence
- `npm run export:youtube` — export 16:9 + sous-titres + checklist publication
- `npm run export:shorts` — export TikTok + Reels + Shorts (3 formats verticaux)

#### Fichiers générés (`data/final/`)
- `edit-report-epXX.json` — rapport détaillé par épisode
- `final-assets.json` — index de tous les exports finaux
- `publishing-checklist-epXX.md` — checklist publication (YouTube, Shorts, qualité)

#### Interface React Phase 4 (7 onglets)
- **Final Cut** (`FinalCut`) : sélection épisode + formats (5 presets), lancement export CLI, liste des exports avec badges mock/réel, liens vers previews HTML

#### Tests Phase 4 (72 nouveaux tests — total : **215**)
- `tests/templates.test.ts` — 12 tests : presets, dimensions, FFmpeg args
- `tests/editing-timeline.test.ts` — 10 tests : startTime cumulatifs, durations, clips
- `tests/subtitles.test.ts` — 17 tests : SRT, VTT, timestamps, export fichiers
- `tests/branding.test.ts` — 13 tests : intro, outro, titlecard, logo, escaping XSS
- `tests/editing-exporter.test.ts` — 9 tests : mock export HTML, rapport, checklist
- `tests/editing-validation.test.ts` — 11 tests : durée, scènes, audio, FFmpeg detect

---

## [3.0.0] — 2026-05-24

### Ajouté — Phase 3 "Studio IA Connecté"

#### 12 providers IA (offline-first)

**Images (5 providers)**
- `OpenAIImageProvider` — DALL-E 3, fallback SVG placeholder
- `ReplicateImageProvider` — Flux / SDXL via API Predictions
- `StabilityImageProvider` — multipart POST, retourne PNG
- `ComfyUIProvider` — workflow JSON vers serveur ComfyUI local
- `Auto1111Provider` — txt2img AUTOMATIC1111, base64 PNG

**Voix (3 providers)**
- `ElevenLabsProvider` — MP3 multilingue (eleven_multilingual_v2)
- `XTTSProvider` — XTTS v2 local, WAV
- `BarkProvider` — Suno Bark local, WAV

**Vidéo (4 providers)**
- `RunwayProvider` — Gen-3 Alpha image_to_video
- `PikaProvider` — API beta Pika Labs
- `LumaProvider` — Dream Machine v1
- `StableVideoProvider` — Stable Video Diffusion (stub offline)

Chaque provider : `isAvailable()` → vraie API ou placeholder (SVG/texte/HTML).

#### Queue de rendu (`src/queue/`)
- `QueueManager` — persistance fichier `data/queue/queue.json`
- Statuts : `pending → processing → completed | failed`
- Retry automatique (`maxRetries` configurable)
- Récupération crash : jobs `processing` → `pending` au redémarrage
- Méthodes : `addJob`, `getNextPending`, `markProcessing`, `completeJob`, `failJob`, `retry`, `retryAll`, `clearCompleted`, `clearAll`, `getStats`

#### Gestion des assets (`src/assets/`)
- Répertoires : `data/assets/{images,videos,audio,thumbnails,temp}/`
- Index JSON `data/assets/index.json` — upsert par ID
- Requêtes : `getAssetsByEpisode`, `getAssetsByScene`, `getAssetsByType`
- Stats disque : `computeAssetStats()` avec tailles réelles

#### Génération thumbnails (`src/thumbnails/`)
- HTML stylé pour YouTube (1280×720) et TikTok (1080×1920)
- Gradient par épisode, badge EP, meme text contextuel
- `generateAllThumbnails()` → 2 fichiers × 5 épisodes = 10 thumbnails

#### Monitoring (`src/monitoring/`, `src/logger/`)
- Logger 5 niveaux (INFO/WARN/ERROR/SUCCESS/DEBUG) + fichier `data/logs/production.log`
- Sessions de rendu : `render-report.json` dans `data/output/`
- Suivi des échecs : `failed-renders.json` avec retries

#### Commandes CLI Phase 3
- `npm run render:images` — génère les images de toutes les scènes
- `npm run render:voice` — génère les voix-off
- `npm run render:videos` — génère les clips vidéo
- `npm run auto:produce` — pipeline complet (images → voix → vidéos → thumbnails)
- `npm run queue [status|retry|clear|clear-all|failed|list]` — gestion queue

#### Interface React Phase 3 (6 onglets)
- **Assets** (`AssetsView`) : grille filtrée par type, stats, previews SVG/vidéo/image, lecteur audio intégré
- **Queue** (`RenderQueue`) : tableau des jobs avec statuts, filtres cliquables, refresh
- `AudioPlayer` : lecture MP3/WAV avec barre de progression, fallback placeholder

#### Tests Phase 3 (71 nouveaux tests — total : 143)
- `tests/queue.test.ts` — 16 tests : CRUD, retry, persistance, crash-recovery
- `tests/providers-image.test.ts` — 15 tests : registry, SVG, placeholder, batch
- `tests/providers-voice.test.ts` — 11 tests : registry, offline, contenu fichier
- `tests/providers-video.test.ts` — 12 tests : registry, HTML placeholder, batch
- `tests/thumbnail.test.ts` — 11 tests : HTML, dimensions, escaping, meme text
- `tests/logger.test.ts` — 6 tests : méthodes, readLastLogs

#### Configuration
- `.env.example` mis à jour avec tous les providers Phase 3
- Variables : `COMFYUI_ENABLED/URL`, `AUTO1111_ENABLED/URL`, `XTTS_ENABLED/URL`, `BARK_ENABLED`, `RETRY_ATTEMPTS`, `REQUEST_TIMEOUT`, `DEBUG`

---

## [2.0.0] — 2026-05-24

### Ajouté — Phase 2 "AI Video Production Studio"

#### Suivi d'état de production
- Type `SceneStatus` : `draft | prompt_ready | image_generated | video_generated | voice_ready | final_ready`
- Module `src/production/status.ts` : init, lecture, mise à jour, sauvegarde du statut par scène
- Export `production-status.json` dans `data/output/`
- Fusion automatique des statuts existants au re-parsing

#### Validation qualité (`npm run validate`)
- Module `src/production/validator.ts` : validation par scène (6 critères)
- Critères : durée exacte 6s, prompt image ≥15 chars, prompt vidéo ≥15 chars, narration, effets, décor
- Score 0-100 par scène et par épisode
- Rapport JSON `validation-report.json` + rapport texte `validation-report.txt`
- Score actuel : **25/25 scènes valides, 100/100**

#### Export CSV (`npm run export:csv`)
- Module `src/exporters/csv.ts` : export `production-tracker.csv`
- 16 colonnes : Episode ID/Title/Format, Scene ID/Title, Timestamps, Status, Longueurs prompts, Narration, Effets, Décors, Notes
- BOM UTF-8 pour compatibilité Excel
- Reflète les statuts mis à jour en temps réel

#### Export ZIP (`npm run export:zip`)
- Script `src/cli/exportZip.ts` : utilise PowerShell `Compress-Archive` (sans dépendances)
- Archive `saphir-pipeline-export.zip` dans `data/output/` (~30 Ko)
- Inclut tous les fichiers générés (16 fichiers)

#### Système de presets IA (`src/presets/index.ts`)
- 5 presets : **Runway Gen-3 Alpha**, **Pika Labs 1.5**, **Luma AI Dream Machine**, **Midjourney v6**, **ComfyUI + Pixar 3D LoRA**
- Fonctions : `applyPresetToImagePrompt()`, `applyPresetToVideoPrompt()`
- Troncature automatique selon `maxPromptLength` par outil
- Flags de compatibilité `supportsVideo` / `supportsImage`

#### Interface React Phase 2
- Navigation à 4 onglets : **Épisodes**, **Dashboard**, **Prompt Lab**, **Qualité**
- **Dashboard** : statuts par scène avec select, progress bar par épisode, stats globales, anneau de progression, export status.json
- **Prompt Lab** : édition des prompts par scène, preset selector par outil, aperçu formaté, copie en 1 clic
- **Rapport Qualité** : score global + par scène, barres de progression colorées, liste erreurs/warnings
- Composant `StatusBadge` avec 6 couleurs sémantiques

#### Tests Phase 2 (47 nouveaux tests)
- `tests/validator.test.ts` — 16 tests : durée, prompts, narration, effets, décor, score
- `tests/status.test.ts` — 10 tests : init, update, stats, immutabilité
- `tests/presets.test.ts` — 15 tests : structure, application, troncature
- `tests/csv.test.ts` — 6 tests : génération, headers, lignes, statuts
- Correction bug parser : séparateurs `---` exclus des listes à puces

---

## [1.0.0] — 2026-05-24

### Ajouté

#### Parser Markdown
- Parsing complet du fichier source `MINI-SERIE_SAPHIR_VS_PIOUPIOU.md`
- Gestion de deux formats : **détaillé** (Épisode 1 avec scènes complètes) et **résumé** (Épisodes 2-5 avec moments clés)
- Détection automatique : titre série, saison, style, format, structure, rendu
- Extraction : scènes, timestamps (⏱ Xs → Ys), prompt image, narration, effets, décors
- Parsing des personnages (SAPHIR, PIOUPIOU) avec leurs traits
- Parsing du style audio (musique, sound design)
- Parsing du format technique (vidéo, outils recommandés)
- Gestion des caractères échappés (`\#`, `\*`, etc.)
- Synthèse automatique de scènes pour les épisodes en format résumé

#### Génération de prompts
- Amélioration automatique des prompts image avec style Pixar et contexte personnages
- Génération de prompts vidéo optimisés (Runway ML, Pika Labs, Luma AI)
- Génération de scripts narration/voix-off (ElevenLabs)

#### Exporteurs
- `series.json` — métadonnées globales de la série
- `episode-01.json` à `episode-05.json` — données par épisode
- `prompts-image.txt` — prompts image optimisés
- `prompts-video.txt` — prompts vidéo optimisés
- `narration.txt` — scripts voix-off
- `storyboard.html` — storyboard interactif avec :
  - Vue par épisode et scène
  - Bouton copier pour chaque prompt
  - Filtre par épisode
  - Statistiques (épisodes, scènes, durée totale)
  - Design dark mode responsive
- `production-plan.md` — plan de production complet avec tableau de scènes

#### Interface web (React + Vite)
- Vue de chargement avec drag & drop du fichier `series.json`
- Sidebar avec liste des épisodes et sélection
- Détail d'épisode avec grid de cartes de scènes
- Carte de scène avec onglets (Image / Vidéo / Narration) et bouton copier
- Design dark mode cohérent avec le storyboard HTML
- Responsive mobile

#### CLI
- `npm run parse` — parse et résumé du fichier source
- `npm run export` — génération complète de tous les fichiers

#### Tests (Vitest)
- 15 tests couvrant :
  - Détection des épisodes (format détaillé et résumé)
  - Détection des scènes et timestamps
  - Extraction des prompts et narrations
  - Export JSON valide et cohérent
  - Génération HTML storyboard
  - Génération plan de production
  - Génération des fichiers prompts

#### Infrastructure
- TypeScript strict
- CSS Modules
- `.env.example` sans secrets
- `.gitignore` configuré
- README complet

---

## Améliorations prévues

- [ ] Adaptateur OpenAI pour amélioration automatique des prompts
- [ ] Adaptateur ElevenLabs pour génération voix-off automatique
- [ ] Adaptateur Runway ML pour génération vidéo batch
- [ ] Export CSV pour import dans des outils de production
- [ ] Drag & drop du fichier Markdown directement dans l'interface web
- [ ] Prévisualisation des images générées dans l'interface
- [ ] Support multi-saisons
- [ ] Export pour Blender (script de génération de scènes 3D)

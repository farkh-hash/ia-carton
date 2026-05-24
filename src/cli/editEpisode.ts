#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import {
  buildEpisodeTimeline,
  mergeSceneVideos,
  attachVoiceover,
  normalizeAudio,
  exportEpisode,
  saveEditReport,
  saveFinalAssets,
  generatePublishingChecklist,
  validateEpisodeExport,
  isFFmpegAvailable,
  getFFmpegVersion,
  FINAL_DIR,
} from '../editing/index.js';
import { exportCaptions } from '../subtitles/index.js';
import { generateIntroCard, generateOutroCard, addEpisodeTitleCard } from '../branding/index.js';
import { createLogger } from '../logger/index.js';
import { resolve, join } from 'path';
import type { PlatformId } from '../templates/types.js';

const log = createLogger('edit:episode');
const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';

// Parse --episode N from argv
const epArg = process.argv.findIndex(a => a === '--episode');
const episodeId = epArg >= 0 ? parseInt(process.argv[epArg + 1] ?? '1', 10) : 1;
const platforms = (process.env['PLATFORMS'] ?? 'youtube,tiktok').split(',') as PlatformId[];

console.log(`\n🎬 saphir-pipeline — Montage Épisode ${episodeId}`);
console.log('=============================================');
console.log(`  FFmpeg : ${isFFmpegAvailable() ? `✅ v${getFFmpegVersion()}` : '⚠️  Non disponible (mode mock)'}`);
console.log(`  Formats : ${platforms.join(', ')}\n`);

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const result = parseMarkdown(inputPath);

if (result.errors.length > 0) {
  result.errors.forEach(e => log.error(e));
  process.exit(1);
}

const episode = result.series.episodes.find(ep => ep.id === episodeId);
if (!episode) {
  log.error(`Épisode ${episodeId} introuvable.`);
  process.exit(1);
}

const epDir = join(FINAL_DIR, `episode-${String(episodeId).padStart(2, '0')}`);
const startedAt = new Date().toISOString();

// 1. Timeline
log.info('Étape 1/6 — Construction timeline...');
const timeline = buildEpisodeTimeline(episode);
log.info(`  ${timeline.clips.length} scènes · ${timeline.totalDuration}s · vidéos réelles: ${timeline.clips.filter(c => !c.isVideoPlaceholder).length}`);

// 2. Sous-titres
log.info('Étape 2/6 — Génération sous-titres...');
const captions = exportCaptions(timeline, join(epDir, 'subtitles'));
log.success(`  SRT : ${captions.srtPath}`);
log.success(`  VTT : ${captions.vttPath}`);

// 3. Branding cards
log.info('Étape 3/6 — Génération cartes branding...');
const brandingDir = join(epDir, 'branding');
generateIntroCard(brandingDir, result.series.title);
addEpisodeTitleCard(brandingDir, episode.id, episode.title);
generateOutroCard(brandingDir, result.series.title);
log.success('  Intro + TitleCard + Outro générés');

// 4. Merge scènes
log.info('Étape 4/6 — Fusion scènes...');
const mergeResult = mergeSceneVideos(timeline, epDir);
log.info(`  ${mergeResult.mock ? '[mock]' : '[réel]'} → ${mergeResult.outputPath}`);

// 5. Voix-off (si vidéo réelle)
let finalVideoPath = mergeResult.outputPath;
if (!mergeResult.mock && timeline.hasAllAudio) {
  log.info('Étape 5/6 — Attachement voix-off...');
  const firstAudio = timeline.clips.find(c => c.audioPath)?.audioPath;
  if (firstAudio) {
    const voPath = join(epDir, `episode-${String(episodeId).padStart(2,'0')}-with-audio.mp4`);
    const voResult = attachVoiceover(finalVideoPath, firstAudio, voPath);
    if (voResult.success) {
      finalVideoPath = voResult.outputPath;
      log.success('  Voix-off attachée');
    }
  }
} else {
  log.warn('Étape 5/6 — Voix-off ignorée (mode mock ou audio manquant)');
}

// 6. Exports multi-formats
log.info(`Étape 6/6 — Export ${platforms.length} format(s)...`);
const exports = [];
for (const platform of platforms) {
  const exportResult = exportEpisode(finalVideoPath, timeline, platform, join(epDir, platform));
  exports.push(exportResult);
  log.info(`  ${platform.padEnd(8)} ${exportResult.mock ? '[mock]' : '[réel]'} → ${exportResult.outputPath}`);
}

// Rapport
const errors = validateEpisodeExport(timeline, exports);
const report = {
  episodeId,
  title: episode.title,
  startedAt,
  completedAt: new Date().toISOString(),
  exports,
  totalDuration: timeline.totalDuration,
  sceneCount: timeline.clips.length,
  hasSubtitles: true,
  hasIntroOutro: true,
  allMock: exports.every(e => e.mock),
};

const reportPath = saveEditReport(report);
const assetsPath = saveFinalAssets(exports);
const checklistPath = generatePublishingChecklist(timeline, exports, FINAL_DIR);

console.log('\n══════════════════════════════════════════');
console.log(`✅ Épisode ${episodeId} — Montage terminé !`);
if (errors.length > 0) {
  console.log('\n⚠️  Avertissements :');
  errors.forEach(e => console.log(`   • ${e}`));
}
console.log(`\n📄 Rapport      : ${reportPath}`);
console.log(`📦 Assets       : ${assetsPath}`);
console.log(`📋 Checklist    : ${checklistPath}`);
console.log(`🎬 Fichiers finaux :`);
exports.forEach(e => console.log(`   [${e.platform}] ${e.outputPath}`));
console.log('══════════════════════════════════════════\n');

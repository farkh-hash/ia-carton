#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import {
  buildEpisodeTimeline,
  mergeSceneVideos,
  exportEpisode,
  saveEditReport,
  saveFinalAssets,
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

const log = createLogger('edit:all');
const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';
const platforms = (process.env['PLATFORMS'] ?? 'youtube,tiktok').split(',') as PlatformId[];

console.log('\n🎬 saphir-pipeline — Montage Tous Épisodes');
console.log('==========================================');
console.log(`  FFmpeg : ${isFFmpegAvailable() ? `✅ v${getFFmpegVersion()}` : '⚠️  Mode mock'}`);
console.log(`  Formats : ${platforms.join(', ')}\n`);

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const result = parseMarkdown(inputPath);

if (result.errors.length > 0) {
  result.errors.forEach(e => log.error(e));
  process.exit(1);
}

const allExports = [];
let totalErrors = 0;

for (const episode of result.series.episodes) {
  console.log(`\n── Épisode ${episode.id} : ${episode.title} ──`);
  const epDir = join(FINAL_DIR, `episode-${String(episode.id).padStart(2, '0')}`);
  const startedAt = new Date().toISOString();

  const timeline = buildEpisodeTimeline(episode);
  const captions = exportCaptions(timeline, join(epDir, 'subtitles'));
  const brandingDir = join(epDir, 'branding');
  generateIntroCard(brandingDir, result.series.title);
  addEpisodeTitleCard(brandingDir, episode.id, episode.title);
  generateOutroCard(brandingDir, result.series.title);

  const mergeResult = mergeSceneVideos(timeline, epDir);
  const exports = [];
  for (const platform of platforms) {
    const exportResult = exportEpisode(mergeResult.outputPath, timeline, platform, join(epDir, platform));
    exports.push(exportResult);
    allExports.push(exportResult);
  }

  const errors = validateEpisodeExport(timeline, exports);
  totalErrors += errors.length;

  const report = {
    episodeId: episode.id,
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

  saveEditReport(report);
  const mockCount = exports.filter(e => e.mock).length;
  log.success(`EP${episode.id} — ${exports.length - mockCount} réels, ${mockCount} mocks | ${errors.length} avertissement(s)`);
}

saveFinalAssets(allExports);

console.log('\n══════════════════════════════════════════');
console.log(`🎉 Montage complet — ${result.series.episodes.length} épisodes`);
console.log(`   Exports : ${allExports.length} fichiers`);
console.log(`   Réels   : ${allExports.filter(e => !e.mock).length}`);
console.log(`   Mocks   : ${allExports.filter(e => e.mock).length}`);
if (totalErrors > 0) console.log(`   ⚠️  ${totalErrors} avertissement(s) de validation`);
console.log(`\nFichiers dans : ${FINAL_DIR}/`);
console.log('══════════════════════════════════════════\n');

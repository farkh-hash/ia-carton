#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import {
  buildEpisodeTimeline,
  mergeSceneVideos,
  exportEpisode,
  saveFinalAssets,
  FINAL_DIR,
} from '../editing/index.js';
import { createLogger } from '../logger/index.js';
import { resolve, join } from 'path';

const log = createLogger('export:shorts');
const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';
const EPISODE_FILTER = process.env['EPISODE'] ? parseInt(process.env['EPISODE'], 10) : undefined;

console.log('\n📱 saphir-pipeline — Export Shorts (9:16)');
console.log('==========================================');

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const result = parseMarkdown(inputPath);

if (result.errors.length > 0) {
  result.errors.forEach(e => log.error(e));
  process.exit(1);
}

const episodes = EPISODE_FILTER
  ? result.series.episodes.filter(ep => ep.id === EPISODE_FILTER)
  : result.series.episodes;

const allExports = [];

for (const episode of episodes) {
  const epDir = join(FINAL_DIR, `episode-${String(episode.id).padStart(2, '0')}`);
  const timeline = buildEpisodeTimeline(episode);
  const mergeResult = mergeSceneVideos(timeline, epDir);

  for (const platform of ['tiktok', 'shorts', 'reels'] as const) {
    const exportResult = exportEpisode(mergeResult.outputPath, timeline, platform, join(epDir, platform));
    allExports.push(exportResult);
    log.success(`EP${episode.id} [${platform}] → ${exportResult.outputPath}`);
  }
}

saveFinalAssets(allExports);
console.log(`\n✅ ${allExports.length} exports Shorts générés dans ${FINAL_DIR}/\n`);

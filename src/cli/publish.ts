#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { publishToAll, loadPublishingConfig, createPublishSession, savePublishSession, PUBLISHING_PROVIDERS } from '../publishing/index.js';
import { generateAllSeo } from '../seo/index.js';
import { createLogger } from '../logger/index.js';
import { emitLiveEvent, publishProgress } from '../live/index.js';
import { resolve } from 'path';
import type { Platform } from '../publishing/types.js';

import { readFileSync, existsSync } from 'fs';
import type { ExportResult } from '../editing/exporter.js';

function readFinalAssets(): ExportResult[] {
  try {
    const p = 'data/final/final-assets.json';
    if (!existsSync(p)) return [];
    return JSON.parse(readFileSync(p, 'utf-8')) as ExportResult[];
  } catch { return []; }
}

const log = createLogger('publish');
const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';
const EPISODE_FILTER = process.env['EPISODE'] ? parseInt(process.env['EPISODE'], 10) : undefined;
const PLATFORMS = (process.env['PLATFORMS'] ?? 'youtube,tiktok').split(',') as Platform[];
const DRY_RUN = process.env['DRY_RUN'] === 'true';

console.log('\n🚀 saphir-pipeline — Publication multi-réseaux');
console.log('===============================================');

const configs = loadPublishingConfig();
const available = PUBLISHING_PROVIDERS.filter(p => p.isAvailable(configs[p.id]));
console.log(`  Providers actifs : ${available.length > 0 ? available.map(p => p.name).join(', ') : 'mode mock (aucun token)'}`);
console.log(`  Plateformes      : ${PLATFORMS.join(', ')}`);
console.log(`  Mode             : ${DRY_RUN ? 'DRY RUN' : 'production'}\n`);

if (DRY_RUN) {
  console.log('✅ Dry run terminé — aucune publication effectuée.\n');
  process.exit(0);
}

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const result = parseMarkdown(inputPath);
if (result.errors.length > 0) { result.errors.forEach(e => log.error(e)); process.exit(1); }

const finalAssets = readFinalAssets();
const episodes = EPISODE_FILTER
  ? result.series.episodes.filter(ep => ep.id === EPISODE_FILTER)
  : result.series.episodes;

for (const episode of episodes) {
  const seo = generateAllSeo(episode, result.series);
  const youtubeAsset = finalAssets.find(a => a.episodeId === episode.id && a.platform === 'youtube');
  const videoPath = youtubeAsset?.outputPath ?? `data/final/episode-${String(episode.id).padStart(2,'0')}-youtube-preview.html`;

  log.info(`EP${episode.id} — Publication sur ${PLATFORMS.length} plateforme(s)...`);
  emitLiveEvent({ type: 'publish:start', episodeId: episode.id, message: `EP${episode.id} → ${PLATFORMS.join(', ')}` });

  const publishResults = await publishToAll(
    {
      videoPath,
      title: seo.youtube.title,
      description: seo.youtube.description,
      hashtags: seo.youtube.hashtags,
      episodeId: episode.id,
    },
    PLATFORMS,
    configs
  );

  publishResults.forEach((r, i) => {
    publishProgress(episode.id, r.platform, i + 1, publishResults.length);
    const icon = r.mock ? '📋' : '✅';
    log.info(`  ${icon} [${r.platform}] ${r.mock ? 'mock' : r.url}`);
  });

  const session = createPublishSession(episode.id, publishResults);
  const sessionPath = savePublishSession(session);
  log.success(`EP${episode.id} — Session sauvegardée : ${sessionPath}`);
  emitLiveEvent({ type: 'publish:done', episodeId: episode.id, progress: 100 });
}

console.log('\n✅ Publication terminée.\n');

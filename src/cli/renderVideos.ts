#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { loadStudioConfig, validateConfig } from '../providers/config.js';
import { getVideoProvider } from '../providers/video/index.js';
import { initAssetDirs, saveAssetToIndex, getAssetDir, getAssetsByScene } from '../assets/index.js';
import { createSession, saveRenderReport, appendFailedRender } from '../monitoring/index.js';
import { createLogger } from '../logger/index.js';
import { resolve } from 'path';

const log = createLogger('render:videos');
const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';
const EPISODE_FILTER = process.env['EPISODE'] ? parseInt(process.env['EPISODE'], 10) : undefined;

console.log('\n🎬 saphir-pipeline — Rendu Vidéos');
console.log('=====================================');

const config = loadStudioConfig();
const warnings = validateConfig(config);
warnings.forEach(w => log.warn(w));

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const result = parseMarkdown(inputPath);

if (result.errors.length > 0) {
  result.errors.forEach(e => log.error(e));
  process.exit(1);
}

initAssetDirs();
const outputDir = getAssetDir('video');
const provider = getVideoProvider(config.video.provider);

const episodes = EPISODE_FILTER
  ? result.series.episodes.filter(ep => ep.id === EPISODE_FILTER)
  : result.series.episodes;

const allJobs = episodes.flatMap(ep => ep.scenes.map(sc => ({ ep, sc })));
const session = createSession('video', config.video.provider, allJobs.length);

log.info(`Provider : ${config.video.provider} | Jobs : ${allJobs.length}`);

let completed = 0;
let failed = 0;

for (const { ep, sc } of allJobs) {
  const prompt = sc.videoPrompt ?? sc.promptVideo ?? sc.imagePrompt ?? sc.promptImage ?? sc.description ?? sc.title;
  // Use previously generated image as reference if available
  const existingImages = getAssetsByScene(ep.id, sc.id).filter(a => a.type === 'image');
  const imageUrl = existingImages[0]?.remoteUrl ?? existingImages[0]?.localPath;

  try {
    const asset = await provider.generate(
      {
        promptVideo: prompt,
        imagePath: imageUrl,
        duration: sc.duration ?? 6,
        aspectRatio: '16:9',
        episodeId: ep.id,
        sceneId: sc.id,
        outputDir,
      },
      config.video.config
    );
    saveAssetToIndex(asset);
    session.assets.push(asset);
    session.completedJobs++;
    completed++;
    log.success(`EP${ep.id} SC${sc.id} → ${asset.isPlaceholder ? '[preview HTML]' : asset.localPath}`);
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    session.failedJobs++;
    session.errors.push(error);
    failed++;
    log.error(`EP${ep.id} SC${sc.id} : ${error}`);
    appendFailedRender({
      jobId: `ep${ep.id}-sc${sc.id}-video`,
      type: 'video',
      episodeId: ep.id,
      sceneId: sc.id,
      provider: config.video.provider,
      error,
      failedAt: new Date().toISOString(),
      retries: 0,
    });
  }
}

const reportPath = saveRenderReport(session);
console.log(`\n✅ Vidéos : ${completed} générées | ❌ Échecs : ${failed}`);
console.log(`📄 Rapport : ${reportPath}\n`);

if (failed > 0) process.exit(1);

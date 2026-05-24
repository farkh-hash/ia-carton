#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { loadStudioConfig, validateConfig } from '../providers/config.js';
import { getVoiceProvider } from '../providers/voice/index.js';
import { initAssetDirs, saveAssetToIndex, getAssetDir } from '../assets/index.js';
import { createSession, saveRenderReport, appendFailedRender } from '../monitoring/index.js';
import { createLogger } from '../logger/index.js';
import { resolve } from 'path';

const log = createLogger('render:voice');
const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';
const EPISODE_FILTER = process.env['EPISODE'] ? parseInt(process.env['EPISODE'], 10) : undefined;

console.log('\n🎙️  saphir-pipeline — Rendu Voix');
console.log('==================================');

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
const outputDir = getAssetDir('voice');
const provider = getVoiceProvider(config.voice.provider);

const episodes = EPISODE_FILTER
  ? result.series.episodes.filter(ep => ep.id === EPISODE_FILTER)
  : result.series.episodes;

const allJobs = episodes.flatMap(ep => ep.scenes.map(sc => ({ ep, sc })));
const session = createSession('voice', config.voice.provider, allJobs.length);

log.info(`Provider : ${config.voice.provider} | Jobs : ${allJobs.length}`);

let completed = 0;
let failed = 0;

for (const { ep, sc } of allJobs) {
  const text = sc.narration ?? sc.dialogue ?? sc.description;
  try {
    const asset = await provider.generate(
      { text, episodeId: ep.id, sceneId: sc.id, language: 'fr', outputDir },
      config.voice.config
    );
    saveAssetToIndex(asset);
    session.assets.push(asset);
    session.completedJobs++;
    completed++;
    log.success(`EP${ep.id} SC${sc.id} → ${asset.isPlaceholder ? '[script texte]' : asset.localPath}`);
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    session.failedJobs++;
    session.errors.push(error);
    failed++;
    log.error(`EP${ep.id} SC${sc.id} : ${error}`);
    appendFailedRender({
      jobId: `ep${ep.id}-sc${sc.id}-voice`,
      type: 'voice',
      episodeId: ep.id,
      sceneId: sc.id,
      provider: config.voice.provider,
      error,
      failedAt: new Date().toISOString(),
      retries: 0,
    });
  }
}

const reportPath = saveRenderReport(session);
console.log(`\n✅ Voix : ${completed} générées | ❌ Échecs : ${failed}`);
console.log(`📄 Rapport : ${reportPath}\n`);

if (failed > 0) process.exit(1);

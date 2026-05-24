#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { loadStudioConfig, validateConfig } from '../providers/config.js';
import { getImageProvider } from '../providers/images/index.js';
import { getVoiceProvider } from '../providers/voice/index.js';
import { getVideoProvider } from '../providers/video/index.js';
import { initAssetDirs, saveAssetToIndex, getAssetDir } from '../assets/index.js';
import { generateAllThumbnails } from '../thumbnails/index.js';
import { createSession, saveRenderReport, appendFailedRender } from '../monitoring/index.js';
import { createLogger } from '../logger/index.js';
import { QueueManager } from '../queue/index.js';
import { resolve } from 'path';

const log = createLogger('auto:produce');
const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';
const SKIP_IMAGES = process.env['SKIP_IMAGES'] === 'true';
const SKIP_VOICE  = process.env['SKIP_VOICE']  === 'true';
const SKIP_VIDEO  = process.env['SKIP_VIDEO']  === 'true';

console.log('\n🚀 saphir-pipeline — Production Automatique Complète');
console.log('======================================================');

const config = loadStudioConfig();
const warnings = validateConfig(config);
if (warnings.length > 0) {
  console.log('\n⚠️  Mode offline détecté :');
  warnings.forEach(w => console.log(`   • ${w}`));
}

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const result = parseMarkdown(inputPath);

if (result.errors.length > 0) {
  result.errors.forEach(e => log.error(e));
  process.exit(1);
}

initAssetDirs();
const { series } = result;
const allScenes = series.episodes.flatMap(ep => ep.scenes.map(sc => ({ ep, sc })));
const queue = new QueueManager();

// Enqueue all jobs
for (const { ep, sc } of allScenes) {
  if (!SKIP_IMAGES) queue.addJob('image', { episodeId: ep.id, sceneId: sc.id, prompt: sc.imagePrompt ?? sc.promptImage ?? sc.description ?? sc.title });
  if (!SKIP_VOICE)  queue.addJob('voice', { episodeId: ep.id, sceneId: sc.id, text: sc.narration ?? sc.dialogue ?? sc.description ?? sc.title });
  if (!SKIP_VIDEO)  queue.addJob('video', { episodeId: ep.id, sceneId: sc.id, prompt: sc.videoPrompt ?? sc.promptVideo ?? sc.description ?? sc.title });
}

log.info(`Queue : ${queue.getStats().total} jobs enfilés`);
console.log();

// ── Phase 1 : Images ──────────────────────────────────────────────────────
if (!SKIP_IMAGES) {
  console.log('── Phase 1/3 : Images ──');
  const imageProvider = getImageProvider(config.image.provider);
  const imageDir = getAssetDir('image');
  const imageSession = createSession('image', config.image.provider, allScenes.length);

  for (const { ep, sc } of allScenes) {
    const prompt = sc.imagePrompt ?? sc.promptImage ?? `${sc.description ?? sc.title} — ${sc.atmosphere ?? ''}`;
    try {
      const asset = await imageProvider.generate(
        { prompt, episodeId: ep.id, sceneId: sc.id, width: 1920, height: 1080, outputDir: imageDir },
        config.image.config
      );
      saveAssetToIndex(asset);
      imageSession.assets.push(asset);
      imageSession.completedJobs++;
      log.success(`[image] EP${ep.id} SC${sc.id} ✓`);
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      imageSession.failedJobs++;
      imageSession.errors.push(error);
      log.error(`[image] EP${ep.id} SC${sc.id} : ${error}`);
      appendFailedRender({ jobId: `ep${ep.id}-sc${sc.id}-image`, type: 'image', episodeId: ep.id, sceneId: sc.id, provider: config.image.provider, error, failedAt: new Date().toISOString(), retries: 0 });
    }
  }
  saveRenderReport(imageSession);
  console.log(`   ✅ ${imageSession.completedJobs}/${allScenes.length} images\n`);
}

// ── Phase 2 : Voix ────────────────────────────────────────────────────────
if (!SKIP_VOICE) {
  console.log('── Phase 2/3 : Voix ──');
  const voiceProvider = getVoiceProvider(config.voice.provider);
  const voiceDir = getAssetDir('voice');
  const voiceSession = createSession('voice', config.voice.provider, allScenes.length);

  for (const { ep, sc } of allScenes) {
    const text = sc.narration ?? sc.dialogue ?? sc.description ?? sc.title;
    try {
      const asset = await voiceProvider.generate(
        { text, episodeId: ep.id, sceneId: sc.id, language: 'fr', outputDir: voiceDir },
        config.voice.config
      );
      saveAssetToIndex(asset);
      voiceSession.assets.push(asset);
      voiceSession.completedJobs++;
      log.success(`[voice] EP${ep.id} SC${sc.id} ✓`);
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      voiceSession.failedJobs++;
      voiceSession.errors.push(error);
      log.error(`[voice] EP${ep.id} SC${sc.id} : ${error}`);
      appendFailedRender({ jobId: `ep${ep.id}-sc${sc.id}-voice`, type: 'voice', episodeId: ep.id, sceneId: sc.id, provider: config.voice.provider, error, failedAt: new Date().toISOString(), retries: 0 });
    }
  }
  saveRenderReport(voiceSession);
  console.log(`   ✅ ${voiceSession.completedJobs}/${allScenes.length} voix\n`);
}

// ── Phase 3 : Vidéos ──────────────────────────────────────────────────────
if (!SKIP_VIDEO) {
  console.log('── Phase 3/3 : Vidéos ──');
  const videoProvider = getVideoProvider(config.video.provider);
  const videoDir = getAssetDir('video');
  const videoSession = createSession('video', config.video.provider, allScenes.length);

  for (const { ep, sc } of allScenes) {
    const prompt = sc.videoPrompt ?? sc.promptVideo ?? sc.imagePrompt ?? sc.promptImage ?? sc.description ?? sc.title;
    try {
      const asset = await videoProvider.generate(
        { promptVideo: prompt, duration: sc.duration ?? 6, aspectRatio: '16:9', episodeId: ep.id, sceneId: sc.id, outputDir: videoDir },
        config.video.config
      );
      saveAssetToIndex(asset);
      videoSession.assets.push(asset);
      videoSession.completedJobs++;
      log.success(`[video] EP${ep.id} SC${sc.id} ✓`);
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      videoSession.failedJobs++;
      videoSession.errors.push(error);
      log.error(`[video] EP${ep.id} SC${sc.id} : ${error}`);
      appendFailedRender({ jobId: `ep${ep.id}-sc${sc.id}-video`, type: 'video', episodeId: ep.id, sceneId: sc.id, provider: config.video.provider, error, failedAt: new Date().toISOString(), retries: 0 });
    }
  }
  saveRenderReport(videoSession);
  console.log(`   ✅ ${videoSession.completedJobs}/${allScenes.length} vidéos\n`);
}

// ── Thumbnails ────────────────────────────────────────────────────────────
console.log('── Thumbnails ──');
const thumbDir = getAssetDir('thumbnail');
const thumbAssets = generateAllThumbnails(series.episodes, thumbDir);
thumbAssets.forEach(a => saveAssetToIndex(a));
console.log(`   ✅ ${thumbAssets.length} thumbnails\n`);

// ── Résumé final ──────────────────────────────────────────────────────────
const stats = queue.getStats();
console.log('══════════════════════════════════════');
console.log('🎉 Production terminée !');
console.log(`   📸 Assets générés pour ${series.episodes.length} épisodes × ${series.episodes[0]?.scenes.length ?? 5} scènes`);
console.log(`   🖼️  Images  : ${getAssetDir('image')}`);
console.log(`   🎙️  Audio   : ${getAssetDir('voice')}`);
console.log(`   🎬 Vidéos  : ${getAssetDir('video')}`);
console.log(`   🖼️  Thumbs  : ${thumbDir}`);
console.log(`\nPour voir les assets : npm run dev  →  onglet "Assets"`);
console.log('══════════════════════════════════════\n');

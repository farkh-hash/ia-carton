#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { generateMusicPrompt, exportMusicCueSheet, createSoundEffectList, exportSoundEffectList } from '../music/index.js';
import { getSourceFilePath } from '../seasons/index.js';
import { createLogger } from '../logger/index.js';

const log = createLogger('music:plan');
const seasonArg = process.argv.findIndex(a => a === '--season');
const seasonId = seasonArg >= 0 ? parseInt(process.argv[seasonArg + 1] ?? '1', 10) : 1;

console.log('\n🎵 Plan musical & bruitage\n================================\n');

const sourcePath = getSourceFilePath(seasonId);
try {
  const { series, errors } = parseMarkdown(sourcePath);
  if (errors.length > 0) { errors.forEach(e => log.error(e)); process.exit(1); }

  for (const episode of series.episodes) {
    const musicPrompt = generateMusicPrompt(episode);
    const { path: cuePath } = exportMusicCueSheet(episode);
    const sfxList = createSoundEffectList(episode);
    const sfxPath = exportSoundEffectList(sfxList, episode.id);

    log.success(`EP${String(episode.id).padStart(2, '0')} — Mood : ${musicPrompt.mood} | ${musicPrompt.tempo} | ${musicPrompt.genre}`);
    console.log(`  🎵 Cue sheet → ${cuePath}`);
    console.log(`  🔊 ${sfxList.length} effets sonores → ${sfxPath}`);
    console.log(`  🎹 Prompt générateur : "${musicPrompt.generatorPrompt.slice(0, 80)}…"`);
  }

  console.log(`\n✅ Plans musicaux générés dans data/music/\n`);
} catch {
  log.warn(`Fichier source introuvable : ${sourcePath}`);
  process.exit(1);
}

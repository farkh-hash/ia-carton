#!/usr/bin/env node
import { createSeason, registerSeason, getSourceFilePath, updateSeasonStatus } from '../seasons/index.js';
import { parseMarkdown } from '../parser/index.js';
import { createLogger } from '../logger/index.js';

const log = createLogger('season:build');
const seasonArg = process.argv.findIndex(a => a === '--season');
const seasonId = seasonArg >= 0 ? parseInt(process.argv[seasonArg + 1] ?? '1', 10) : 1;
const ACTION = process.argv[2] ?? 'info';

console.log(`\n🎬 saphir-pipeline — Saison ${seasonId}`);
console.log('================================\n');

if (ACTION === 'create') {
  const config = createSeason(seasonId);
  registerSeason(config);
  log.success(`Saison ${seasonId} créée : ${config.inputDir}`);
  console.log(`📁 Dossiers créés :`);
  console.log(`   Input  : ${config.inputDir}`);
  console.log(`   Output : ${config.outputDir}`);
  console.log(`   Assets : ${config.assetsDir}`);
  console.log(`   Final  : ${config.finalDir}`);
  console.log(`\n📝 Placez votre fichier Markdown dans : ${config.inputDir}/${config.sourceFile}\n`);
} else {
  // Info / build
  const sourcePath = getSourceFilePath(seasonId);
  try {
    const result = parseMarkdown(sourcePath);
    if (result.errors.length > 0) {
      result.errors.forEach(e => log.error(e));
    } else {
      log.success(`Saison ${seasonId} — ${result.series.episodes.length} épisodes détectés`);
      updateSeasonStatus(seasonId, 'production');
      result.series.episodes.forEach(ep =>
        console.log(`  EP${String(ep.id).padStart(2,'0')} : ${ep.title} (${ep.scenes.length} scènes)`)
      );
    }
  } catch {
    log.warn(`Fichier source introuvable : ${sourcePath}`);
    log.info('Utilisez : npm run season:build create --season 1');
  }
  console.log();
}

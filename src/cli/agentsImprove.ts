#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { buildImprovedScenes, saveImprovedScenes } from '../agents/index.js';
import { getSourceFilePath } from '../seasons/index.js';
import { createLogger } from '../logger/index.js';

const log = createLogger('agents:improve');
const seasonArg = process.argv.findIndex(a => a === '--season');
const seasonId = seasonArg >= 0 ? parseInt(process.argv[seasonArg + 1] ?? '1', 10) : 1;

console.log('\n✍️  Agents IA — Amélioration automatique\n================================\n');

const sourcePath = getSourceFilePath(seasonId);
try {
  const { series, errors } = parseMarkdown(sourcePath);
  if (errors.length > 0) { errors.forEach(e => log.error(e)); process.exit(1); }

  let totalApplied = 0;
  for (const episode of series.episodes) {
    const improved = buildImprovedScenes(episode);
    const path = saveImprovedScenes(improved, episode.id);
    const applied = improved.reduce((s, sc) => s + sc.appliedSuggestions, 0);
    totalApplied += applied;
    log.success(`EP${String(episode.id).padStart(2, '0')} — ${applied} amélioration(s) appliquée(s) → ${path}`);
  }

  console.log(`\n✅ ${totalApplied} amélioration(s) exportées dans data/agents/\n`);
} catch {
  log.warn(`Fichier source introuvable : ${sourcePath}`);
  process.exit(1);
}

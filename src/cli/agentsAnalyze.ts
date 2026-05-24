#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { runAllAgents, saveAgentsReport, AGENT_REGISTRY } from '../agents/index.js';
import { getSourceFilePath } from '../seasons/index.js';
import { createLogger } from '../logger/index.js';

const log = createLogger('agents:analyze');
const seasonArg = process.argv.findIndex(a => a === '--season');
const seasonId = seasonArg >= 0 ? parseInt(process.argv[seasonArg + 1] ?? '1', 10) : 1;

console.log('\n🎬 Agents IA — Analyse cinématique\n================================\n');
console.log(`Agents actifs : ${AGENT_REGISTRY.map(a => a.name).join(', ')}\n`);

const sourcePath = getSourceFilePath(seasonId);
try {
  const { series, errors } = parseMarkdown(sourcePath);
  if (errors.length > 0) { errors.forEach(e => log.error(e)); process.exit(1); }

  for (const episode of series.episodes) {
    const report = runAllAgents(episode);
    const path = saveAgentsReport(report);
    log.success(`EP${String(episode.id).padStart(2, '0')} analysé — score moyen : ${report.avgScore}/100 — ${report.totalSuggestions} suggestion(s) — ${path}`);

    if (report.topIssues.length > 0) {
      console.log(`  🔴 Top issues :`);
      report.topIssues.slice(0, 3).forEach(i => console.log(`     • [${i.field}] ${i.reason}`));
    }
  }

  console.log(`\n✅ Analyse complète — ${series.episodes.length} épisode(s) traité(s)\n`);
} catch {
  log.warn(`Fichier source introuvable : ${sourcePath}`);
  log.info('Exécutez d\'abord : npm run parse');
  process.exit(1);
}

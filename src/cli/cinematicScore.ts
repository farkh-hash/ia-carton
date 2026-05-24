#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { buildCinematicReport, exportCinematicReport } from '../cinematic/index.js';
import { getSourceFilePath } from '../seasons/index.js';
import { createLogger } from '../logger/index.js';

const log = createLogger('cinematic:score');
const seasonArg = process.argv.findIndex(a => a === '--season');
const seasonId = seasonArg >= 0 ? parseInt(process.argv[seasonArg + 1] ?? '1', 10) : 1;

console.log('\n🎞️  Score cinématique\n================================\n');

const sourcePath = getSourceFilePath(seasonId);
try {
  const { series, errors } = parseMarkdown(sourcePath);
  if (errors.length > 0) { errors.forEach(e => log.error(e)); process.exit(1); }

  for (const episode of series.episodes) {
    const report = buildCinematicReport(episode);
    const path = exportCinematicReport(report);
    log.success(`EP${String(episode.id).padStart(2, '0')} — Score : ${report.avgScore}/100 (${report.topGrade}) — Rythme : ${report.pacing.pacingRhythm} → ${path}`);
    console.log(`  Continuité : ${report.continuityIssues.length} problème(s)`);
    console.log(`  Transitions : ${report.transitions.transitions.length} suggérée(s)`);
  }

  console.log(`\n✅ Rapports cinématiques générés dans data/cinematic/\n`);
} catch {
  log.warn(`Fichier source introuvable : ${sourcePath}`);
  process.exit(1);
}

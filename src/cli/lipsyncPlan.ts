#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { exportLipSyncPlan, getLipSyncToolInfo } from '../lipsync/index.js';
import type { LipSyncTool } from '../lipsync/index.js';
import { getSourceFilePath } from '../seasons/index.js';
import { createLogger } from '../logger/index.js';

const log = createLogger('lipsync:plan');
const seasonArg = process.argv.findIndex(a => a === '--season');
const seasonId = seasonArg >= 0 ? parseInt(process.argv[seasonArg + 1] ?? '1', 10) : 1;
const toolArg = process.argv.findIndex(a => a === '--tool');
const tool: LipSyncTool = (['wav2lip', 'sadtalker', 'musetalk'] as LipSyncTool[]).includes(
  process.argv[toolArg + 1] as LipSyncTool
) ? (process.argv[toolArg + 1] as LipSyncTool) : 'sadtalker';

console.log('\n👄 Plan Lip Sync\n================================\n');
console.log(`Outil sélectionné : ${tool}`);
console.log(`Note : ${getLipSyncToolInfo(tool).notes}\n`);

const sourcePath = getSourceFilePath(seasonId);
try {
  const { series, errors } = parseMarkdown(sourcePath);
  if (errors.length > 0) { errors.forEach(e => log.error(e)); process.exit(1); }

  for (const episode of series.episodes) {
    const plan = exportLipSyncPlan(episode, tool);
    log.success(`EP${String(episode.id).padStart(2, '0')} — ${plan.totalAssets} asset(s) | Ready: ${plan.readyCount} | Pending: ${plan.pendingCount} | Missing: ${plan.missingCount}`);
    console.log(`  ⏱  Estimation : ~${plan.estimatedProcessingMinutes} min de traitement`);
    console.log(`  💻 Commande : ${plan.cliCommand.slice(0, 60)}…`);
  }

  console.log(`\n✅ Plans lip sync générés dans data/lipsync/\n`);
} catch {
  log.warn(`Fichier source introuvable : ${sourcePath}`);
  process.exit(1);
}

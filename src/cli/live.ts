#!/usr/bin/env node
import { loadLiveStatus, resetLiveStatus, liveEmitter } from '../live/index.js';
import { readLastLogs } from '../logger/index.js';

console.log('\n📡 saphir-pipeline — Monitoring Live');
console.log('=====================================');
console.log('  (Ctrl+C pour quitter)\n');

function printStatus(): void {
  const status = loadLiveStatus();
  const ts = new Date().toISOString().slice(11, 19);
  const running = status.isRunning ? `⚙️  ${status.activeTask} (${status.progress}%)` : '💤 Idle';
  process.stdout.write(`\r[${ts}] ${running}                     `);
}

// Écoute les événements live du process actuel
liveEmitter.on('event', (evt: { type: string; message?: string; episodeId?: number; platform?: string; progress?: number }) => {
  const icon: Record<string, string> = {
    'render:progress': '🖼️ ',
    'render:done': '✅',
    'upload:progress': '⬆️ ',
    'upload:done': '✅',
    'publish:done': '🚀',
    'publish:error': '❌',
    'log': '📝',
  };
  const ts = new Date().toISOString().slice(11, 19);
  const prefix = icon[evt.type] ?? '•';
  const ep = evt.episodeId ? ` EP${evt.episodeId}` : '';
  const pf = evt.platform ? ` [${evt.platform}]` : '';
  console.log(`\n[${ts}]${ep}${pf} ${prefix} ${evt.message ?? evt.type}`);
});

// Lecture des derniers logs
console.log('── Derniers logs ──────────────────');
readLastLogs(10).forEach(l => console.log(' ', l));
console.log('───────────────────────────────────\n');

// Polling status toutes les 2s
const interval = setInterval(printStatus, 2000);
printStatus();

// Arrêt propre
process.on('SIGINT', () => {
  clearInterval(interval);
  console.log('\n\n👋 Monitoring arrêté.\n');
  process.exit(0);
});

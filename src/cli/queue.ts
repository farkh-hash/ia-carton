#!/usr/bin/env node
import { QueueManager } from '../queue/index.js';
import { loadRenderReport, loadFailedRenders } from '../monitoring/index.js';
import { computeAssetStats } from '../assets/index.js';

const cmd = process.argv[2] ?? 'status';

const queue = new QueueManager();

switch (cmd) {
  case 'status': {
    const stats = queue.getStats();
    const report = loadRenderReport();
    const assetStats = computeAssetStats();

    console.log('\n📊 saphir-pipeline — État de la Queue');
    console.log('=======================================');
    console.log(`  ⏳ En attente   : ${stats.pending}`);
    console.log(`  ⚙️  En cours     : ${stats.processing}`);
    console.log(`  ✅ Terminés     : ${stats.completed}`);
    console.log(`  ❌ Échoués      : ${stats.failed}`);
    console.log(`  📋 Total        : ${stats.total}`);

    console.log('\n📦 Assets générés');
    console.log('------------------');
    console.log(`  🖼️  Images      : ${assetStats.byType.image}`);
    console.log(`  🎙️  Voix        : ${assetStats.byType.voice}`);
    console.log(`  🎬 Vidéos      : ${assetStats.byType.video}`);
    console.log(`  🖼️  Thumbnails  : ${assetStats.byType.thumbnail}`);
    console.log(`  💾 Taille disque: ${(assetStats.diskSizeBytes / 1024).toFixed(1)} Ko`);
    console.log(`  🔴 Placeholders : ${assetStats.placeholders} | ✅ Réels : ${assetStats.real}`);

    if (report) {
      console.log('\n📄 Dernier rapport de rendu');
      console.log('----------------------------');
      console.log(`  Type     : ${report.type}`);
      console.log(`  Provider : ${report.provider}`);
      console.log(`  Démarré  : ${report.startedAt}`);
      if (report.completedAt) console.log(`  Terminé  : ${report.completedAt}`);
      console.log(`  Jobs     : ${report.completedJobs}/${report.totalJobs} ✅  ${report.failedJobs} ❌`);
    }
    console.log();
    break;
  }

  case 'retry': {
    const n = queue.retryAll();
    console.log(`\n🔁 ${n} job(s) remis en file d'attente.\n`);
    break;
  }

  case 'clear': {
    const n = queue.clearCompleted();
    console.log(`\n🧹 ${n} job(s) terminés supprimés de la queue.\n`);
    break;
  }

  case 'clear-all': {
    queue.clearAll();
    console.log('\n🗑️  Queue entièrement vidée.\n');
    break;
  }

  case 'failed': {
    const failed = loadFailedRenders();
    if (failed.length === 0) {
      console.log('\n✅ Aucun rendu échoué.\n');
      break;
    }
    console.log(`\n❌ ${failed.length} rendu(s) échoué(s) :`);
    console.log('─'.repeat(50));
    for (const f of failed) {
      console.log(`  [${f.type}] EP${f.episodeId} SC${f.sceneId} — ${f.provider}`);
      console.log(`    Erreur : ${f.error}`);
      console.log(`    Date   : ${f.failedAt}`);
    }
    console.log();
    break;
  }

  case 'list': {
    const statusFilter = process.argv[3] as 'pending' | 'processing' | 'completed' | 'failed' | undefined;
    const jobs = queue.getJobs(statusFilter);
    const label = statusFilter ? `[${statusFilter}]` : '[tous]';
    console.log(`\n📋 Jobs de la queue ${label} : ${jobs.length}`);
    console.log('─'.repeat(60));
    for (const j of jobs.slice(0, 50)) {
      const icon = { pending: '⏳', processing: '⚙️ ', completed: '✅', failed: '❌' }[j.status];
      console.log(`  ${icon} ${j.id.slice(0, 8)} | ${j.type.padEnd(9)} | priorité ${j.priority} | retries ${j.retries}/${j.maxRetries}`);
    }
    if (jobs.length > 50) console.log(`  … et ${jobs.length - 50} autres`);
    console.log();
    break;
  }

  default:
    console.log('\nUsage : npm run queue [status|retry|clear|clear-all|failed|list]\n');
    console.log('  status    — Résumé de la queue et des assets (défaut)');
    console.log('  retry     — Remettre tous les jobs échoués en attente');
    console.log('  clear     — Supprimer les jobs terminés');
    console.log('  clear-all — Vider toute la queue');
    console.log('  failed    — Lister les rendus échoués');
    console.log('  list      — Lister les jobs (optionnel : pending|processing|completed|failed)\n');
}

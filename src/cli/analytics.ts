#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import {
  generateMockMetrics,
  buildAnalyticsReport,
  exportAnalyticsJson,
  exportAnalyticsCsv,
  generateGrowthReport,
  exportGrowthCsv,
} from '../analytics/index.js';
import { createLogger } from '../logger/index.js';
import { resolve } from 'path';
import type { Platform } from '../publishing/types.js';

const log = createLogger('analytics');
const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';
const PLATFORMS: Platform[] = ['youtube', 'tiktok', 'instagram', 'twitter', 'facebook'];

console.log('\n📊 saphir-pipeline — Rapport Analytics');
console.log('=======================================\n');

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const result = parseMarkdown(inputPath);
if (result.errors.length > 0) { result.errors.forEach(e => log.error(e)); process.exit(1); }

// Générer les métriques (mock si pas de tokens analytics)
const metrics = result.series.episodes.flatMap(ep =>
  PLATFORMS.map(p => generateMockMetrics(ep.id, p, new Date().toISOString()))
);

const report = buildAnalyticsReport(metrics);
const jsonPath = exportAnalyticsJson(report);
const csvPath = exportAnalyticsCsv(metrics);

const growth = generateGrowthReport(PLATFORMS);
const growthPath = exportGrowthCsv(growth);

console.log(`📈 Résultats globaux :`);
console.log(`   Vues totales     : ${report.totalViews.toLocaleString('fr-FR')}`);
console.log(`   Likes totaux     : ${report.totalLikes.toLocaleString('fr-FR')}`);
console.log(`   Partages         : ${report.totalShares.toLocaleString('fr-FR')}`);
console.log(`   Rétention moy.   : ${report.avgRetentionPct}%`);
console.log(`   CTR moyen        : ${report.avgCtrPct}%`);
console.log(`   Abonnés gagnés   : +${report.totalSubscriberGain}`);
if (report.bestEpisode) console.log(`   Meilleur épisode : EP${report.bestEpisode}`);
if (report.bestPlatform) console.log(`   Meilleure plateforme : ${report.bestPlatform}`);

console.log(`\n📁 Exports :`);
console.log(`   JSON    : ${jsonPath}`);
console.log(`   CSV     : ${csvPath}`);
console.log(`   Croissance : ${growthPath}\n`);

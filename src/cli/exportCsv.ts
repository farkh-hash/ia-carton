#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { loadOrInitStatus, saveProductionStatus } from '../production/status.js';
import { exportProductionCsv } from '../exporters/csv.js';
import { resolve } from 'path';

const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const OUTPUT_DIR = process.env['OUTPUT_DIR'] ?? 'data/output';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const outputDir = resolve(OUTPUT_DIR);

console.log('\n📊 saphir-pipeline — Export CSV');
console.log('================================');

const { series, errors } = parseMarkdown(inputPath);

if (errors.length > 0) {
  console.error('❌ Erreurs de parsing :');
  errors.forEach(e => console.error(`   ${e}`));
  process.exit(1);
}

const status = loadOrInitStatus(series, outputDir);
saveProductionStatus(status, outputDir);

const csvPath = exportProductionCsv(series, status, outputDir);
console.log(`✅ ${csvPath}`);

const statusPath = resolve(outputDir, 'production-status.json');
console.log(`✅ ${statusPath}`);

console.log(`\n🎉 CSV exporté : ${series.episodes.reduce((a, e) => a + e.scenes.length, 0)} scènes`);
console.log('Ouvrez le fichier dans Excel ou Google Sheets pour gérer votre production.\n');

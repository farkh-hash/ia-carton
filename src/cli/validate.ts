#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { validateSeries, formatValidationReport } from '../production/validator.js';
import { writeFileSync, mkdirSync } from 'fs';
import { resolve, join } from 'path';

const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const OUTPUT_DIR = process.env['OUTPUT_DIR'] ?? 'data/output';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const outputDir = resolve(OUTPUT_DIR);

console.log('\n🔍 saphir-pipeline — Validation qualité');
console.log('========================================');
console.log(`📂 Source : ${inputPath}\n`);

const { series, errors } = parseMarkdown(inputPath);

if (errors.length > 0) {
  console.error('❌ Erreurs de parsing :');
  errors.forEach(e => console.error(`   ${e}`));
  process.exit(1);
}

const report = validateSeries(series);

// Affichage console
for (const ep of report.episodes) {
  const epOk = ep.validCount === ep.scenes.length;
  const icon = epOk ? '✅' : '⚠️ ';
  console.log(`${icon} Épisode ${ep.episodeId} — Score : ${ep.averageScore}/100 (${ep.validCount}/${ep.scenes.length} scènes valides)`);
  for (const scene of ep.scenes) {
    if (scene.errors.length > 0 || scene.warnings.length > 0) {
      console.log(`   Scène ${scene.sceneId} [${scene.score}/100]`);
      scene.errors.forEach(e => console.log(`     ❌ ${e}`));
      scene.warnings.forEach(w => console.log(`     ⚠️  ${w}`));
    }
  }
}

console.log('');
console.log(`📊 Résultat : ${report.validScenes}/${report.totalScenes} scènes valides — Score moyen : ${report.averageScore}/100`);

// Sauvegarde rapport
mkdirSync(outputDir, { recursive: true });
const reportPath = join(outputDir, 'validation-report.json');
writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf-8');

const textPath = join(outputDir, 'validation-report.txt');
writeFileSync(textPath, formatValidationReport(report), 'utf-8');

console.log(`\n💾 Rapport sauvegardé → ${reportPath}`);
console.log(`💾 Rapport texte → ${textPath}\n`);

if (report.invalidScenes > 0) {
  process.exit(1);
}

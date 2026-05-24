#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { resolve, join } from 'path';
import { writeFileSync, mkdirSync } from 'fs';

const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const OUTPUT_DIR = process.env['OUTPUT_DIR'] ?? 'data/output';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const outputDir = resolve(OUTPUT_DIR);

console.log('\n🎬 saphir-pipeline — Parser Markdown');
console.log('=====================================');
console.log(`📂 Source : ${inputPath}`);
console.log(`📁 Output : ${outputDir}\n`);

const result = parseMarkdown(inputPath);

if (result.errors.length > 0) {
  console.error('❌ Erreurs :');
  result.errors.forEach(e => console.error(`   ${e}`));
  process.exit(1);
}

if (result.warnings.length > 0) {
  console.warn('⚠️  Avertissements :');
  result.warnings.forEach(w => console.warn(`   ${w}`));
}

const { series } = result;

console.log(`✅ Série   : ${series.title}`);
console.log(`   Saison  : ${series.season}`);
console.log(`   Épisodes: ${series.episodes.length}`);
console.log(
  `   Scènes  : ${series.episodes.reduce((a, e) => a + e.scenes.length, 0)}`
);
console.log(`   Perso.  : ${series.characters.map(c => c.name).join(', ')}`);

// Sauvegarde le résultat de parsing dans parse-result.json
mkdirSync(outputDir, { recursive: true });
const outPath = join(outputDir, 'parse-result.json');
writeFileSync(outPath, JSON.stringify(result.series, null, 2), 'utf-8');
console.log(`\n💾 Résultat sauvegardé → ${outPath}`);
console.log('\nLancez maintenant : npm run export\n');

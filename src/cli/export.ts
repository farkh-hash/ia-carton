#!/usr/bin/env node
import { parseMarkdown } from '../parser/index.js';
import { exportSeriesJson, exportAllEpisodesJson } from '../exporters/json.js';
import { exportPromptsTxt } from '../exporters/txt.js';
import { exportStoryboardHtml } from '../exporters/html.js';
import { exportProductionPlan } from '../exporters/markdown.js';
import { resolve } from 'path';

const INPUT_DIR = process.env['INPUT_DIR'] ?? 'data/input';
const OUTPUT_DIR = process.env['OUTPUT_DIR'] ?? 'data/output';
const SOURCE_FILE = process.env['SOURCE_FILE'] ?? 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md';

const inputPath = resolve(INPUT_DIR, SOURCE_FILE);
const outputDir = resolve(OUTPUT_DIR);

console.log('\n🎬 saphir-pipeline — Export complet');
console.log('====================================');
console.log(`📂 Source : ${inputPath}`);
console.log(`📁 Output : ${outputDir}\n`);

const result = parseMarkdown(inputPath);

if (result.errors.length > 0) {
  console.error('❌ Erreurs de parsing :');
  result.errors.forEach(e => console.error(`   ${e}`));
  process.exit(1);
}

const { series } = result;
const files: string[] = [];

// 1. JSON global
const seriesFile = exportSeriesJson(series, outputDir);
files.push(seriesFile);
console.log(`✅ ${seriesFile}`);

// 2. JSON par épisode
const episodeFiles = exportAllEpisodesJson(series, outputDir);
episodeFiles.forEach(f => { files.push(f); console.log(`✅ ${f}`); });

// 3. Prompts TXT
const txtFiles = exportPromptsTxt(series, outputDir);
txtFiles.forEach(f => { files.push(f); console.log(`✅ ${f}`); });

// 4. Storyboard HTML
const htmlFile = exportStoryboardHtml(series, outputDir);
files.push(htmlFile);
console.log(`✅ ${htmlFile}`);

// 5. Plan de production
const planFile = exportProductionPlan(series, outputDir);
files.push(planFile);
console.log(`✅ ${planFile}`);

console.log(`\n🎉 Export terminé : ${files.length} fichiers générés dans ${outputDir}`);
console.log('\nPour visualiser le storyboard : ouvrez data/output/storyboard.html dans votre navigateur');
console.log('Pour lancer l\'interface web : npm run dev\n');

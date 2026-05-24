#!/usr/bin/env node
import { execSync } from 'child_process';
import { existsSync, readdirSync, rmSync } from 'fs';
import { resolve, join } from 'path';

const OUTPUT_DIR = resolve('data/output');
const ZIP_NAME = 'saphir-pipeline-export.zip';
const ZIP_PATH = join(OUTPUT_DIR, ZIP_NAME);

console.log('\n📦 saphir-pipeline — Export ZIP');
console.log('================================');
console.log(`📁 Source  : ${OUTPUT_DIR}`);
console.log(`📦 Archive : ${ZIP_PATH}\n`);

if (!existsSync(OUTPUT_DIR)) {
  console.error(`❌ Le dossier output n'existe pas : ${OUTPUT_DIR}`);
  console.error('Lancez d\'abord : npm run export\n');
  process.exit(1);
}

const files = readdirSync(OUTPUT_DIR).filter(f => f !== ZIP_NAME);
if (files.length === 0) {
  console.error('❌ Aucun fichier à compresser. Lancez d\'abord : npm run export\n');
  process.exit(1);
}

// Supprime l'ancien ZIP s'il existe
if (existsSync(ZIP_PATH)) {
  rmSync(ZIP_PATH);
}

console.log(`📝 Fichiers inclus : ${files.length}`);
files.forEach(f => console.log(`   - ${f}`));
console.log('');

try {
  // Utilise PowerShell Compress-Archive (natif Windows, pas de dépendances)
  const cmd = `powershell -Command "Compress-Archive -Path '${OUTPUT_DIR}\\*' -DestinationPath '${ZIP_PATH}' -Force"`;
  execSync(cmd, { stdio: 'pipe' });

  if (existsSync(ZIP_PATH)) {
    const { statSync } = await import('fs');
    const size = (statSync(ZIP_PATH).size / 1024).toFixed(1);
    console.log(`✅ Archive créée : ${ZIP_PATH} (${size} Ko)`);
    console.log('\nPartagez ce ZIP avec votre équipe de production.\n');
  } else {
    throw new Error('Archive non créée');
  }
} catch (e) {
  console.error('❌ Erreur lors de la création du ZIP :', e);
  process.exit(1);
}

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { writeFileSync, mkdirSync, existsSync, readFileSync, rmSync } from 'fs';
import { join } from 'path';
import { parseMarkdown } from '../src/parser/index.js';
import { initProductionStatus, updateSceneStatus } from '../src/production/status.js';
import { exportProductionCsv } from '../src/exporters/csv.js';

const FIXTURE_DIR = join('tests', 'fixtures');
const OUTPUT_DIR = join('tests', 'output-csv');
const FIXTURE_MD = join(FIXTURE_DIR, 'sample-csv.md');

const SAMPLE_MD = `\\# MINI-SÉRIE : \\*\\*SAPHIR VS PIOUPIOU\\*\\*

\\### Saison 1

Style : Pixar cartoon
Format : 5 épisodes × 30 secondes
Structure : 5 scènes × 6 secondes
Rendu : ultra détaillé 3D

\\---

\\# ÉPISODE 1 — « TEST »

\\## Scène 1 — "Test"

⏱ 0s → 6s

\\### Prompt image

Un balcon, Saphir, style Pixar.

\\### Narration

> « Test narration. »

\\### Effets

\\* effet1

\\### Décor

\\* décor1

\\---

\\## Scène 2 — "Test 2"

⏱ 6s → 12s

\\### Prompt image

Pioupiou sur sa chaise, style cartoon.

\\### Narration

> « Test narration 2. »

\\### Effets

\\* effet2

\\### Décor

\\* décor2
`;

beforeAll(() => {
  mkdirSync(FIXTURE_DIR, { recursive: true });
  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(FIXTURE_MD, SAMPLE_MD, 'utf-8');

});

afterAll(() => {
  if (existsSync(OUTPUT_DIR)) {
    rmSync(OUTPUT_DIR, { recursive: true, force: true });
  }
});

describe('exportProductionCsv', () => {
  it('génère un fichier CSV', () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const status = initProductionStatus(series);
    const csvPath = exportProductionCsv(series, status, OUTPUT_DIR);
    expect(existsSync(csvPath)).toBe(true);
  });

  it('CSV contient les en-têtes', () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const status = initProductionStatus(series);
    exportProductionCsv(series, status, OUTPUT_DIR);
    const content = readFileSync(join(OUTPUT_DIR, 'production-tracker.csv'), 'utf-8');
    expect(content).toContain('Episode ID');
    expect(content).toContain('Scene ID');
    expect(content).toContain('Status');
  });

  it('CSV contient toutes les scènes', () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const status = initProductionStatus(series);
    exportProductionCsv(series, status, OUTPUT_DIR);
    const content = readFileSync(join(OUTPUT_DIR, 'production-tracker.csv'), 'utf-8');
    const lines = content.split('\n').filter(Boolean);
    // 1 header + N scènes
    expect(lines.length).toBe(1 + series.episodes.reduce((a, e) => a + e.scenes.length, 0));
  });

  it('CSV contient le statut draft par défaut', () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const status = initProductionStatus(series);
    exportProductionCsv(series, status, OUTPUT_DIR);
    const content = readFileSync(join(OUTPUT_DIR, 'production-tracker.csv'), 'utf-8');
    expect(content).toContain('draft');
  });

  it('CSV reflète le statut mis à jour', () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    let status = initProductionStatus(series);
    status = updateSceneStatus(status, 1, 1, 'final_ready');
    exportProductionCsv(series, status, OUTPUT_DIR);
    const content = readFileSync(join(OUTPUT_DIR, 'production-tracker.csv'), 'utf-8');
    expect(content).toContain('final_ready');
  });

  it('CSV gère les caractères spéciaux dans les titres', () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const status = initProductionStatus(series);
    expect(() => exportProductionCsv(series, status, OUTPUT_DIR)).not.toThrow();
  });
});

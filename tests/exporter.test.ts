import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { writeFileSync, mkdirSync, rmSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { parseMarkdown } from '../src/parser/index.js';
import { exportSeriesJson, exportAllEpisodesJson } from '../src/exporters/json.js';
import { exportStoryboardHtml } from '../src/exporters/html.js';
import { exportProductionPlan } from '../src/exporters/markdown.js';
import { buildImagePromptsFile, buildVideoPromptsFile, buildNarrationFile } from '../src/prompts/index.js';

const FIXTURE_DIR = join('tests', 'fixtures');
const OUTPUT_DIR = join('tests', 'output');
const FIXTURE_MD = join(FIXTURE_DIR, 'sample.md');

const SAMPLE_MD = `\\# MINI-SÉRIE : \\*\\*SAPHIR VS PIOUPIOU\\*\\*

\\### Saison 1 — "Le Territoire Impossible"

Style : Pixar cartoon
Format : 5 épisodes × 30 secondes
Structure : 5 scènes × 6 secondes
Rendu : ultra détaillé 3D

\\---

\\# ÉPISODE 1 — « LE BALCON MAUDIT »

\\## Scène 1 — "Test Scène"

⏱ 0s → 6s

\\### Prompt image

Un chat sur un balcon, style Pixar.

\\### Narration

> « La narration test. »

\\### Effets

\\* effet cartoon

\\### Décor

\\* balcon test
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

describe('Export JSON', () => {
  it("exporte series.json valide", () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const filePath = exportSeriesJson(series, OUTPUT_DIR);
    expect(existsSync(filePath)).toBe(true);

    const data = JSON.parse(readFileSync(filePath, 'utf-8'));
    expect(data.title).toContain('SAPHIR VS PIOUPIOU');
    expect(typeof data.totalEpisodes).toBe('number');
    expect(Array.isArray(data.episodes)).toBe(true);
  });

  it("exporte les JSONs par épisode", () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const files = exportAllEpisodesJson(series, OUTPUT_DIR);
    expect(files.length).toBeGreaterThan(0);
    files.forEach(f => {
      expect(existsSync(f)).toBe(true);
      const data = JSON.parse(readFileSync(f, 'utf-8'));
      expect(data.id).toBeTypeOf('number');
      expect(Array.isArray(data.scenes)).toBe(true);
    });
  });

  it("épisode JSON contient les scènes avec promptImage et promptVideo", () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const files = exportAllEpisodesJson(series, OUTPUT_DIR);
    const ep = JSON.parse(readFileSync(files[0], 'utf-8'));
    expect(ep.scenes.length).toBeGreaterThan(0);
    expect(ep.scenes[0]).toHaveProperty('promptImage');
    expect(ep.scenes[0]).toHaveProperty('promptVideo');
  });
});

describe('Export HTML Storyboard', () => {
  it("génère storyboard.html", () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const filePath = exportStoryboardHtml(series, OUTPUT_DIR);
    expect(existsSync(filePath)).toBe(true);
    const content = readFileSync(filePath, 'utf-8');
    expect(content).toContain('<!DOCTYPE html>');
    expect(content).toContain('SAPHIR VS PIOUPIOU');
    expect(content).toContain('copyText');
  });
});

describe('Export Plan de production', () => {
  it("génère production-plan.md", () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const filePath = exportProductionPlan(series, OUTPUT_DIR);
    expect(existsSync(filePath)).toBe(true);
    const content = readFileSync(filePath, 'utf-8');
    expect(content).toContain('Plan de Production');
    expect(content).toContain('SAPHIR VS PIOUPIOU');
  });
});

describe('Génération des prompts', () => {
  it("prompts image contient les en-têtes d'épisode", () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const content = buildImagePromptsFile(series);
    expect(content).toContain('PROMPTS IMAGE');
    expect(content).toContain('ÉPISODE');
  });

  it("prompts vidéo contient '6 secondes'", () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const content = buildVideoPromptsFile(series);
    expect(content).toContain('6 secondes');
  });

  it("narration contient le texte des scènes", () => {
    const { series } = parseMarkdown(FIXTURE_MD);
    const content = buildNarrationFile(series);
    expect(content).toContain('NARRATION');
  });
});

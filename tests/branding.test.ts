import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync, readFileSync } from 'fs';
import {
  generateIntroCard,
  generateOutroCard,
  addEpisodeTitleCard,
  addLogoPlaceholder,
} from '../src/branding/index.js';

const TEST_DIR = 'tests/fixtures/branding-out';

describe('generateIntroCard', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('crée un fichier HTML', () => {
    const card = generateIntroCard(TEST_DIR, 'SAPHIR VS PIOUPIOU');
    expect(existsSync(card.localPath)).toBe(true);
    expect(card.localPath).toMatch(/\.html$/);
  });

  it('le type est intro', () => {
    const card = generateIntroCard(TEST_DIR, 'SAPHIR VS PIOUPIOU');
    expect(card.type).toBe('intro');
  });

  it('contient le titre de la série', () => {
    const card = generateIntroCard(TEST_DIR, 'SAPHIR VS PIOUPIOU');
    const html = readFileSync(card.localPath, 'utf-8');
    expect(html).toContain('SAPHIR VS PIOUPIOU');
  });

  it('échappe le HTML dans le titre', () => {
    const card = generateIntroCard(TEST_DIR, '<script>alert(1)</script>');
    const html = readFileSync(card.localPath, 'utf-8');
    expect(html).not.toContain('<script>');
  });

  it('durée par défaut = 3s', () => {
    const card = generateIntroCard(TEST_DIR, 'Test');
    expect(card.durationSeconds).toBe(3);
  });
});

describe('generateOutroCard', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('crée un fichier HTML de type outro', () => {
    const card = generateOutroCard(TEST_DIR, 'SAPHIR VS PIOUPIOU');
    expect(card.type).toBe('outro');
    expect(existsSync(card.localPath)).toBe(true);
  });

  it('durée par défaut = 5s', () => {
    const card = generateOutroCard(TEST_DIR, 'Test');
    expect(card.durationSeconds).toBe(5);
  });
});

describe('addEpisodeTitleCard', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('crée un fichier HTML de type titlecard', () => {
    const card = addEpisodeTitleCard(TEST_DIR, 1, 'ÉPISODE 1 — LE BALCON MAUDIT');
    expect(card.type).toBe('titlecard');
    expect(existsSync(card.localPath)).toBe(true);
  });

  it('le fichier contient le numéro d\'épisode', () => {
    const card = addEpisodeTitleCard(TEST_DIR, 3, 'ÉPISODE 3 — SUPER TITRE');
    const html = readFileSync(card.localPath, 'utf-8');
    expect(html).toContain('03');
  });

  it('nettoie le préfixe ÉPISODE X — du titre', () => {
    const card = addEpisodeTitleCard(TEST_DIR, 1, 'ÉPISODE 1 — LE BALCON MAUDIT');
    const html = readFileSync(card.localPath, 'utf-8');
    expect(html).toContain('LE BALCON MAUDIT');
  });

  it('durée par défaut = 3s', () => {
    const card = addEpisodeTitleCard(TEST_DIR, 1, 'Test');
    expect(card.durationSeconds).toBe(3);
  });
});

describe('addLogoPlaceholder', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('crée un fichier HTML de type logo', () => {
    const card = addLogoPlaceholder(TEST_DIR);
    expect(card.type).toBe('logo');
    expect(existsSync(card.localPath)).toBe(true);
  });

  it('durée par défaut = 2s', () => {
    const card = addLogoPlaceholder(TEST_DIR);
    expect(card.durationSeconds).toBe(2);
  });
});

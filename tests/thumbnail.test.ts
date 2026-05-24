import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync, readFileSync } from 'fs';
import { generateThumbnail, generateAllThumbnails, addMemeText } from '../src/thumbnails/index.js';
import type { Episode } from '../src/parser/types.js';

const TEST_DIR = 'tests/fixtures/thumbs-out';

const episode: Episode = {
  id: 1,
  title: 'ÉPISODE 1 — LE BALCON MAUDIT',
  synopsis: 'Saphir tente d\'attraper Pioupiou.',
  theme: 'chat vs pigeon',
  scenes: [],
};

describe('generateThumbnail', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('crée un fichier HTML', () => {
    const asset = generateThumbnail({ episode, outputDir: TEST_DIR, style: 'youtube' });
    expect(existsSync(asset.localPath)).toBe(true);
    expect(asset.localPath).toMatch(/\.html$/);
  });

  it('retourne un asset de type thumbnail', () => {
    const asset = generateThumbnail({ episode, outputDir: TEST_DIR, style: 'youtube' });
    expect(asset.type).toBe('thumbnail');
    expect(asset.isPlaceholder).toBe(false);
  });

  it('metadata contient les dimensions youtube (1280×720)', () => {
    const asset = generateThumbnail({ episode, outputDir: TEST_DIR, style: 'youtube' });
    expect(asset.metadata['width']).toBe(1280);
    expect(asset.metadata['height']).toBe(720);
  });

  it('metadata contient les dimensions tiktok (1080×1920)', () => {
    const asset = generateThumbnail({ episode, outputDir: TEST_DIR, style: 'tiktok' });
    expect(asset.metadata['width']).toBe(1080);
    expect(asset.metadata['height']).toBe(1920);
  });

  it('le fichier HTML contient le numéro d\'épisode', () => {
    const asset = generateThumbnail({ episode, outputDir: TEST_DIR });
    const html = readFileSync(asset.localPath, 'utf-8');
    expect(html).toContain('Épisode 1');
  });

  it('le titre est nettoyé du préfixe ÉPISODE X —', () => {
    const asset = generateThumbnail({ episode, outputDir: TEST_DIR });
    const html = readFileSync(asset.localPath, 'utf-8');
    expect(html).toContain('LE BALCON MAUDIT');
    expect(html).not.toContain('ÉPISODE 1 —');
  });
});

describe('generateAllThumbnails', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('génère 2 thumbnails par épisode (youtube + tiktok)', () => {
    const episodes = [episode, { ...episode, id: 2, title: 'ÉPISODE 2 — OPÉRATION THON' }];
    const assets = generateAllThumbnails(episodes, TEST_DIR);
    expect(assets).toHaveLength(4);
  });

  it('chaque asset a le bon episodeId', () => {
    const assets = generateAllThumbnails([episode], TEST_DIR);
    expect(assets.every(a => a.episodeId === 1)).toBe(true);
  });
});

describe('addMemeText', () => {
  it('retourne un meme connu pour LE BALCON MAUDIT', () => {
    expect(addMemeText('LE BALCON MAUDIT')).toBe('😂 Il a encore raté !');
  });

  it('retourne le fallback pour un titre inconnu', () => {
    expect(addMemeText('LA CHASSE AU TRÉSOR')).toBe('🔥 Tu vas pas y croire !');
  });

  it('est insensible à la casse', () => {
    expect(addMemeText('Le Balcon Maudit')).toBe('😂 Il a encore raté !');
  });
});

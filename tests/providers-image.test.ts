import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync } from 'fs';
import { IMAGE_PROVIDERS, getImageProvider } from '../src/providers/images/index.js';
import { writePlaceholderImage, generatePlaceholderSvg } from '../src/providers/images/placeholder.js';
import type { ImageGenParams, ProviderConfig } from '../src/providers/types.js';

const TEST_DIR = 'tests/fixtures/image-out';

const baseParams: ImageGenParams = {
  prompt: 'Un chat orange sur un balcon à Paris',
  episodeId: 1,
  sceneId: 2,
  width: 1920,
  height: 1080,
  outputDir: TEST_DIR,
};

const noKeyConfig: ProviderConfig = {};
const withKeyConfig: ProviderConfig = { apiKey: 'sk-fake-test-key' };

describe('IMAGE_PROVIDERS registry', () => {
  it('contient 5 providers', () => {
    expect(IMAGE_PROVIDERS).toHaveLength(5);
  });

  it('IDs uniques', () => {
    const ids = IMAGE_PROVIDERS.map(p => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('getImageProvider retourne openai par défaut', () => {
    const p = getImageProvider('unknown-provider');
    expect(p.id).toBe('openai');
  });

  it('getImageProvider trouve replicate', () => {
    const p = getImageProvider('replicate');
    expect(p.id).toBe('replicate');
  });
});

describe('generatePlaceholderSvg', () => {
  it('génère un SVG valide', () => {
    const svg = generatePlaceholderSvg(baseParams);
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
  });

  it('contient les dimensions correctes', () => {
    const svg = generatePlaceholderSvg(baseParams);
    expect(svg).toContain('width="1920"');
    expect(svg).toContain('height="1080"');
  });

  it('contient le numéro d\'épisode et de scène', () => {
    const svg = generatePlaceholderSvg(baseParams);
    expect(svg).toContain('Épisode 1');
    expect(svg).toContain('Scène 2');
  });

  it('échappe les caractères dangereux dans le prompt', () => {
    const params = { ...baseParams, prompt: '<script>alert("xss")</script>' };
    const svg = generatePlaceholderSvg(params);
    expect(svg).not.toContain('<script>');
  });
});

describe('writePlaceholderImage', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('crée un fichier SVG sur disque', () => {
    const asset = writePlaceholderImage(baseParams, 'test-provider');
    expect(existsSync(asset.localPath)).toBe(true);
  });

  it('retourne un asset avec isPlaceholder=true', () => {
    const asset = writePlaceholderImage(baseParams, 'test-provider');
    expect(asset.isPlaceholder).toBe(true);
    expect(asset.type).toBe('image');
  });

  it('l\'asset contient les bons episodeId et sceneId', () => {
    const asset = writePlaceholderImage(baseParams, 'test-provider');
    expect(asset.episodeId).toBe(1);
    expect(asset.sceneId).toBe(2);
  });
});

describe('OpenAIImageProvider — mode offline', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('isAvailable retourne false sans clé API', () => {
    const p = getImageProvider('openai');
    expect(p.isAvailable(noKeyConfig)).toBe(false);
  });

  it('isAvailable retourne true avec clé API', () => {
    const p = getImageProvider('openai');
    expect(p.isAvailable(withKeyConfig)).toBe(true);
  });

  it('génère un placeholder SVG sans clé API', async () => {
    const p = getImageProvider('openai');
    const asset = await p.generate(baseParams, noKeyConfig);
    expect(asset.isPlaceholder).toBe(true);
    expect(asset.localPath).toMatch(/\.svg$/);
  });

  it('generateBatch retourne autant d\'assets que de params', async () => {
    const p = getImageProvider('openai');
    const params = [baseParams, { ...baseParams, sceneId: 3 }];
    const assets = await p.generateBatch(params, noKeyConfig);
    expect(assets).toHaveLength(2);
  });
});

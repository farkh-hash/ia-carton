import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync } from 'fs';
import { VIDEO_PROVIDERS, getVideoProvider } from '../src/providers/video/index.js';
import type { VideoGenParams, ProviderConfig } from '../src/providers/types.js';

const TEST_DIR = 'tests/fixtures/video-out';

const baseParams: VideoGenParams = {
  promptVideo: 'Saphir saute sur la rambarde, pigeon en arrière-plan.',
  duration: 6,
  aspectRatio: '16:9',
  episodeId: 1,
  sceneId: 1,
  outputDir: TEST_DIR,
};

const noKeyConfig: ProviderConfig = {};
const withKeyConfig: ProviderConfig = { apiKey: 'fake-runway-key' };

describe('VIDEO_PROVIDERS registry', () => {
  it('contient 4 providers', () => {
    expect(VIDEO_PROVIDERS).toHaveLength(4);
  });

  it('IDs uniques', () => {
    const ids = VIDEO_PROVIDERS.map(p => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('getVideoProvider retourne runway par défaut', () => {
    const p = getVideoProvider('unknown');
    expect(p.id).toBe('runway');
  });

  it('getVideoProvider trouve luma', () => {
    const p = getVideoProvider('luma');
    expect(p.id).toBe('luma');
  });

  it('getVideoProvider trouve pika', () => {
    const p = getVideoProvider('pika');
    expect(p.id).toBe('pika');
  });
});

describe('RunwayProvider — mode offline', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('isAvailable retourne false sans clé', () => {
    const p = getVideoProvider('runway');
    expect(p.isAvailable(noKeyConfig)).toBe(false);
  });

  it('isAvailable retourne true avec clé', () => {
    const p = getVideoProvider('runway');
    expect(p.isAvailable(withKeyConfig)).toBe(true);
  });

  it('génère un placeholder HTML sans clé', async () => {
    const p = getVideoProvider('runway');
    const asset = await p.generate(baseParams, noKeyConfig);
    expect(asset.isPlaceholder).toBe(true);
    expect(asset.type).toBe('video');
  });

  it('le placeholder est un fichier HTML', async () => {
    const p = getVideoProvider('runway');
    const asset = await p.generate(baseParams, noKeyConfig);
    expect(asset.localPath).toMatch(/\.html$/);
    expect(existsSync(asset.localPath)).toBe(true);
  });

  it('batchGenerateVideos retourne n assets', async () => {
    const p = getVideoProvider('runway');
    const params = [baseParams, { ...baseParams, sceneId: 2 }];
    const assets = await p.batchGenerateVideos(params, noKeyConfig);
    expect(assets).toHaveLength(2);
  });
});

describe('LumaProvider — mode offline', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('génère un placeholder sans clé', async () => {
    const p = getVideoProvider('luma');
    const asset = await p.generate(baseParams, noKeyConfig);
    expect(asset.isPlaceholder).toBe(true);
  });
});

describe('StableVideoProvider — mode offline', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('génère toujours un placeholder (pas de clé requise)', async () => {
    const p = getVideoProvider('stablevideo');
    const asset = await p.generate(baseParams, noKeyConfig);
    expect(asset.isPlaceholder).toBe(true);
  });
});

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync } from 'fs';
import {
  PUBLISHING_PROVIDERS,
  loadPublishingConfig,
  publishToAll,
  createPublishSession,
  savePublishSession,
  getPublishingProvider,
} from '../src/publishing/index.js';
import type { PublishParams, PublishingConfig, Platform } from '../src/publishing/index.js';

const TEST_DIR = 'tests/fixtures/publishing-out';

const mockParams: Omit<PublishParams, 'platform'> = {
  episodeId: 1,
  title: 'Test Episode',
  description: 'Test desc',
  videoPath: 'test.mp4',
  hashtags: ['#test'],
  thumbnailPath: undefined,
  captionsPath: undefined,
};

const noConfig: PublishingConfig = { accessToken: undefined };

beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true, force: true }); });

describe('PUBLISHING_PROVIDERS', () => {
  it('exposes 5 providers', () => {
    expect(PUBLISHING_PROVIDERS).toHaveLength(5);
  });

  it('has expected platform ids', () => {
    const ids = PUBLISHING_PROVIDERS.map(p => p.id);
    expect(ids).toContain('youtube');
    expect(ids).toContain('tiktok');
    expect(ids).toContain('instagram');
    expect(ids).toContain('twitter');
    expect(ids).toContain('facebook');
  });

  it('all providers have name and id', () => {
    for (const p of PUBLISHING_PROVIDERS) {
      expect(p.id).toBeTruthy();
      expect(p.name).toBeTruthy();
    }
  });
});

describe('getPublishingProvider', () => {
  it('returns correct provider for youtube', () => {
    const p = getPublishingProvider('youtube');
    expect(p.id).toBe('youtube');
  });

  it('returns correct provider for tiktok', () => {
    const p = getPublishingProvider('tiktok');
    expect(p.id).toBe('tiktok');
  });
});

describe('isAvailable (no tokens)', () => {
  it('returns false without tokens', () => {
    for (const p of PUBLISHING_PROVIDERS) {
      expect(p.isAvailable(noConfig)).toBe(false);
    }
  });

  it('returns true with access token', () => {
    const p = getPublishingProvider('youtube');
    expect(p.isAvailable({ accessToken: 'fake-token-123' })).toBe(true);
  });
});

describe('publishVideo (mock mode)', () => {
  it('returns mock result when no token', async () => {
    const p = getPublishingProvider('youtube');
    const result = await p.publishVideo({ ...mockParams, platform: 'youtube' }, noConfig);
    expect(result.success).toBe(true);
    expect(result.mock).toBe(true);
    expect(result.platform).toBe('youtube');
    expect(result.videoId).toBeTruthy();
  });

  it('mock result has url', async () => {
    const p = getPublishingProvider('tiktok');
    const result = await p.publishVideo({ ...mockParams, platform: 'tiktok' }, noConfig);
    expect(result.url).toBeTruthy();
    expect(result.url).toContain('tiktok');
  });

  it('all 5 providers return mock results', async () => {
    const platforms: Platform[] = ['youtube', 'tiktok', 'instagram', 'twitter', 'facebook'];
    for (const platform of platforms) {
      const p = getPublishingProvider(platform);
      const result = await p.publishVideo({ ...mockParams, platform }, noConfig);
      expect(result.success).toBe(true);
      expect(result.platform).toBe(platform);
    }
  });
});

describe('schedulePublication (mock mode)', () => {
  it('returns scheduled mock result', async () => {
    const p = getPublishingProvider('youtube');
    const date = new Date(Date.now() + 86400000);
    const result = await p.schedulePublication({ ...mockParams, platform: 'youtube' }, date, noConfig);
    expect(result.success).toBe(true);
    expect(result.scheduledAt).toBeTruthy();
  });
});

describe('publishToAll', () => {
  it('publishes to multiple platforms', async () => {
    const configs = loadPublishingConfig();
    const results = await publishToAll(mockParams, ['youtube', 'tiktok'], configs);
    expect(results).toHaveLength(2);
    expect(results[0]?.platform).toBe('youtube');
    expect(results[1]?.platform).toBe('tiktok');
  });

  it('all results succeed in mock mode', async () => {
    const configs = loadPublishingConfig();
    const platforms: Platform[] = ['youtube', 'tiktok', 'instagram', 'twitter', 'facebook'];
    const results = await publishToAll(mockParams, platforms, configs);
    expect(results.every(r => r.success)).toBe(true);
  });
});

describe('createPublishSession / savePublishSession', () => {
  it('creates a valid session', async () => {
    const configs = loadPublishingConfig();
    const results = await publishToAll(mockParams, ['youtube'], configs);
    const session = createPublishSession(1, results);
    expect(session.id).toBeTruthy();
    expect(session.episodeId).toBe(1);
    expect(session.totalPlatforms).toBe(1);
    expect(session.successCount).toBe(1);
    expect(session.failedCount).toBe(0);
  });

  it('savePublishSession writes file', async () => {
    const configs = loadPublishingConfig();
    const results = await publishToAll(mockParams, ['youtube'], configs);
    const session = createPublishSession(1, results);
    const path = savePublishSession(session);
    expect(existsSync(path)).toBe(true);
  });
});

describe('loadPublishingConfig', () => {
  it('returns config for all 5 platforms', () => {
    const configs = loadPublishingConfig();
    const platforms: Platform[] = ['youtube', 'tiktok', 'instagram', 'twitter', 'facebook'];
    for (const p of platforms) {
      expect(configs[p]).toBeDefined();
    }
  });
});

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync, readFileSync } from 'fs';
import {
  generateMockMetrics,
  buildAnalyticsReport,
  exportAnalyticsJson,
  exportAnalyticsCsv,
  generateGrowthReport,
  exportGrowthCsv,
  calculateRetention,
} from '../src/analytics/index.js';

const TEST_DIR = 'tests/fixtures/analytics-out';

beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true, force: true }); });

describe('generateMockMetrics', () => {
  it('returns metrics with correct shape', () => {
    const m = generateMockMetrics(1, 'youtube', new Date().toISOString());
    expect(m.episodeId).toBe(1);
    expect(m.platform).toBe('youtube');
    expect(m.views).toBeGreaterThan(0);
    expect(m.likes).toBeGreaterThanOrEqual(0);
    expect(m.comments).toBeGreaterThanOrEqual(0);
    expect(m.shares).toBeGreaterThanOrEqual(0);
  });

  it('likes < views', () => {
    const m = generateMockMetrics(1, 'tiktok', new Date().toISOString());
    expect(m.likes).toBeLessThan(m.views);
  });

  it('avgRetentionPct is between 0 and 100', () => {
    const m = generateMockMetrics(2, 'instagram', new Date().toISOString());
    expect(m.avgRetentionPct).toBeGreaterThanOrEqual(0);
    expect(m.avgRetentionPct).toBeLessThanOrEqual(100);
  });

  it('ctrPct is positive', () => {
    const m = generateMockMetrics(1, 'twitter', new Date().toISOString());
    expect(m.ctrPct).toBeGreaterThan(0);
  });

  it('watchTimeSeconds > 0', () => {
    const m = generateMockMetrics(1, 'facebook', new Date().toISOString());
    expect(m.watchTimeSeconds).toBeGreaterThan(0);
  });
});

describe('buildAnalyticsReport', () => {
  it('aggregates totals correctly', () => {
    const now = new Date().toISOString();
    const metrics = [
      generateMockMetrics(1, 'youtube', now),
      generateMockMetrics(1, 'tiktok', now),
      generateMockMetrics(2, 'youtube', now),
    ];
    const report = buildAnalyticsReport(metrics);
    const expectedViews = metrics.reduce((s, m) => s + m.views, 0);
    expect(report.totalViews).toBe(expectedViews);
    expect(report.totalLikes).toBeGreaterThan(0);
    expect(report.generatedAt).toBeTruthy();
  });

  it('bestPlatform is one of the input platforms', () => {
    const now = new Date().toISOString();
    const metrics = [
      generateMockMetrics(1, 'youtube', now),
      generateMockMetrics(1, 'tiktok', now),
    ];
    const report = buildAnalyticsReport(metrics);
    expect(['youtube', 'tiktok']).toContain(report.bestPlatform);
  });

  it('avgRetentionPct is between 0 and 100', () => {
    const now = new Date().toISOString();
    const metrics = [generateMockMetrics(1, 'youtube', now)];
    const report = buildAnalyticsReport(metrics);
    expect(report.avgRetentionPct).toBeGreaterThanOrEqual(0);
    expect(report.avgRetentionPct).toBeLessThanOrEqual(100);
  });

  it('bestEpisode is set', () => {
    const now = new Date().toISOString();
    const metrics = [
      generateMockMetrics(1, 'youtube', now),
      generateMockMetrics(2, 'youtube', now),
    ];
    const report = buildAnalyticsReport(metrics);
    expect([1, 2]).toContain(report.bestEpisode);
  });
});

describe('exportAnalyticsJson', () => {
  it('writes JSON file', () => {
    const now = new Date().toISOString();
    const metrics = [generateMockMetrics(1, 'youtube', now)];
    const report = buildAnalyticsReport(metrics);
    const path = exportAnalyticsJson(report);
    expect(existsSync(path)).toBe(true);
    const content = JSON.parse(readFileSync(path, 'utf-8'));
    expect(content.totalViews).toBe(report.totalViews);
  });
});

describe('exportAnalyticsCsv', () => {
  it('writes CSV file', () => {
    const now = new Date().toISOString();
    const metrics = [
      generateMockMetrics(1, 'youtube', now),
      generateMockMetrics(1, 'tiktok', now),
    ];
    const path = exportAnalyticsCsv(metrics);
    expect(existsSync(path)).toBe(true);
    const content = readFileSync(path, 'utf-8');
    expect(content).toContain('episodeId');
    expect(content).toContain('youtube');
  });
});

describe('generateGrowthReport', () => {
  it('returns array with entries per platform', () => {
    const reports = generateGrowthReport(['youtube', 'tiktok']);
    expect(reports.length).toBeGreaterThanOrEqual(2);
    const platforms = reports.map(r => r.platform);
    expect(platforms).toContain('youtube');
    expect(platforms).toContain('tiktok');
  });

  it('weeklyGain is a number', () => {
    const reports = generateGrowthReport(['youtube']);
    expect(typeof reports[0]?.weeklyGain).toBe('number');
  });
});

describe('exportGrowthCsv', () => {
  it('writes growth CSV', () => {
    const reports = generateGrowthReport(['youtube', 'tiktok']);
    const path = exportGrowthCsv(reports);
    expect(existsSync(path)).toBe(true);
    const content = readFileSync(path, 'utf-8');
    expect(content).toContain('platform');
  });
});

describe('calculateRetention', () => {
  it('returns 100 when watch time equals total', () => {
    expect(calculateRetention(30, 30)).toBe(100);
  });

  it('returns 50 for half watch time', () => {
    expect(calculateRetention(15, 30)).toBe(50);
  });

  it('returns 0 for 0 watch time', () => {
    expect(calculateRetention(0, 30)).toBe(0);
  });

  it('caps at 100 even if watch time exceeds total', () => {
    expect(calculateRetention(60, 30)).toBe(100);
  });
});

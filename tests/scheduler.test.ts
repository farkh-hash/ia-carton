import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync } from 'fs';
import {
  bestPostingTime,
  nextBestDate,
  dailyPostingPlan,
  queueAutoPublish,
  recurringSeasons,
} from '../src/scheduler/index.js';

const TEST_DIR = 'tests/fixtures/scheduler-out';

beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true, force: true }); });

describe('bestPostingTime', () => {
  it('returns a slot for youtube', () => {
    const slot = bestPostingTime('youtube');
    expect(slot.platform).toBe('youtube');
    expect(typeof slot.hour).toBe('number');
    expect(slot.hour).toBeGreaterThanOrEqual(0);
    expect(slot.hour).toBeLessThan(24);
  });

  it('returns slots for all platforms', () => {
    const platforms = ['youtube', 'tiktok', 'instagram', 'twitter', 'facebook'] as const;
    for (const p of platforms) {
      const slot = bestPostingTime(p);
      expect(slot.platform).toBe(p);
    }
  });

  it('returns day of week', () => {
    const slot = bestPostingTime('tiktok');
    expect(slot.dayOfWeek).toBeGreaterThanOrEqual(0);
    expect(slot.dayOfWeek).toBeLessThanOrEqual(6);
  });
});

describe('nextBestDate', () => {
  it('returns a future date', () => {
    const next = nextBestDate('youtube');
    expect(next.getTime()).toBeGreaterThan(Date.now() - 1000);
  });

  it('from parameter is respected', () => {
    const from = new Date(Date.now() + 7 * 86400000);
    const next = nextBestDate('tiktok', from);
    expect(next.getTime()).toBeGreaterThanOrEqual(from.getTime() - 86400000);
  });
});

describe('dailyPostingPlan', () => {
  it('creates a plan with entries for each platform', () => {
    const plan = dailyPostingPlan(1, ['youtube', 'tiktok']);
    expect(plan.posts.length).toBeGreaterThanOrEqual(2);
    const platforms = plan.posts.map(s => s.platform);
    expect(platforms).toContain('youtube');
    expect(platforms).toContain('tiktok');
  });

  it('all posts have scheduledAt', () => {
    const plan = dailyPostingPlan(1, ['youtube', 'instagram']);
    for (const post of plan.posts) {
      expect(post.scheduledAt).toBeTruthy();
      expect(new Date(post.scheduledAt).getTime()).toBeGreaterThan(0);
    }
  });

  it('accepts custom start date', () => {
    const start = new Date(Date.now() + 14 * 86400000);
    const plan = dailyPostingPlan(2, ['youtube'], start);
    expect(plan.totalPlatforms).toBe(1);
  });
});

describe('queueAutoPublish', () => {
  it('writes plan to disk and returns path', () => {
    const plan = dailyPostingPlan(1, ['youtube', 'tiktok']);
    const path = queueAutoPublish(plan);
    expect(existsSync(path)).toBe(true);
  });

  it('path contains plan- prefix', () => {
    const plan = dailyPostingPlan(3, ['youtube']);
    const path = queueAutoPublish(plan);
    expect(path).toContain('plan-');
  });
});

describe('recurringSeasons', () => {
  it('returns one plan per episode', () => {
    const plans = recurringSeasons(3, ['youtube', 'tiktok']);
    expect(plans).toHaveLength(3);
  });

  it('episode ids are sequential', () => {
    const plans = recurringSeasons(5, ['youtube']);
    const ids = plans.map(p => p.posts[0]?.episodeId);
    expect(ids).toEqual([1, 2, 3, 4, 5]);
  });

  it('plans are staggered in time', () => {
    const plans = recurringSeasons(3, ['youtube'], 1);
    const dates = plans.map(p => new Date(p.posts[0]!.scheduledAt).getTime());
    expect(dates[1]!).toBeGreaterThan(dates[0]!);
    expect(dates[2]!).toBeGreaterThan(dates[1]!);
  });
});

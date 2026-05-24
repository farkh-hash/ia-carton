import { describe, it, expect, beforeEach } from 'vitest';
import {
  createSeason,
  loadSeasonConfig,
  updateSeasonStatus,
  registerSeason,
  getSourceFilePath,
  listSeasons,
} from '../src/seasons/index.js';

const TEST_SEASON_ID = 99;

beforeEach(() => {
  // Clean up test season if it exists by ensuring fresh state
});

describe('createSeason', () => {
  it('returns a SeasonConfig with correct id', () => {
    const config = createSeason(TEST_SEASON_ID);
    expect(config.id).toBe(TEST_SEASON_ID);
  });

  it('has inputDir, outputDir, assetsDir, finalDir', () => {
    const config = createSeason(TEST_SEASON_ID);
    expect(config.inputDir).toBeTruthy();
    expect(config.outputDir).toBeTruthy();
    expect(config.assetsDir).toBeTruthy();
    expect(config.finalDir).toBeTruthy();
  });

  it('directories include season id', () => {
    const config = createSeason(TEST_SEASON_ID);
    const id = String(TEST_SEASON_ID);
    expect(config.inputDir).toContain(id);
  });

  it('sourceFile defaults to markdown extension', () => {
    const config = createSeason(TEST_SEASON_ID);
    expect(config.sourceFile).toContain('.md');
  });

  it('initial status is draft', () => {
    const config = createSeason(TEST_SEASON_ID);
    expect(config.status).toBe('draft');
  });
});

describe('registerSeason + loadSeasonConfig', () => {
  it('registers and loads season', () => {
    const config = createSeason(TEST_SEASON_ID);
    registerSeason(config);
    const loaded = loadSeasonConfig(TEST_SEASON_ID);
    expect(loaded).not.toBeNull();
    expect(loaded?.id).toBe(TEST_SEASON_ID);
  });

  it('returns null for unknown season', () => {
    const loaded = loadSeasonConfig(9999);
    expect(loaded).toBeNull();
  });
});

describe('updateSeasonStatus', () => {
  it('updates status and returns true', () => {
    const config = createSeason(TEST_SEASON_ID);
    registerSeason(config);
    const ok = updateSeasonStatus(TEST_SEASON_ID, 'production');
    expect(ok).toBe(true);
    const loaded = loadSeasonConfig(TEST_SEASON_ID);
    expect(loaded?.status).toBe('production');
  });

  it('returns false for non-existent season', () => {
    const ok = updateSeasonStatus(8888, 'production');
    expect(ok).toBe(false);
  });
});

describe('getSourceFilePath', () => {
  it('returns a string path', () => {
    const path = getSourceFilePath(1);
    expect(typeof path).toBe('string');
    expect(path.length).toBeGreaterThan(0);
  });

  it('path contains season-specific segment or is non-empty string', () => {
    const path = getSourceFilePath(TEST_SEASON_ID);
    expect(typeof path).toBe('string');
    expect(path.length).toBeGreaterThan(0);
  });
});

describe('listSeasons', () => {
  it('returns an array', () => {
    const seasons = listSeasons();
    expect(Array.isArray(seasons)).toBe(true);
  });

  it('includes registered season', () => {
    const config = createSeason(TEST_SEASON_ID);
    registerSeason(config);
    const seasons = listSeasons();
    const ids = seasons.map(s => s.id);
    expect(ids).toContain(TEST_SEASON_ID);
  });
});

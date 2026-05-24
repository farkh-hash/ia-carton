import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync, readFileSync } from 'fs';
import {
  exportEpisode,
  saveEditReport,
  saveFinalAssets,
  generatePublishingChecklist,
} from '../src/editing/exporter.js';
import type { EpisodeTimeline } from '../src/editing/timeline.js';
import type { ExportResult } from '../src/editing/exporter.js';

const TEST_DIR = 'tests/fixtures/exporter-out';

const mockTimeline: EpisodeTimeline = {
  episodeId: 1,
  title: 'LE BALCON MAUDIT',
  totalDuration: 30,
  hasAllVideos: false,
  hasAllAudio: false,
  missingScenes: [1, 2, 3, 4, 5],
  clips: Array.from({ length: 5 }, (_, i) => ({
    episodeId: 1, sceneId: i + 1,
    duration: 6, startTime: i * 6,
    isVideoPlaceholder: true, isAudioPlaceholder: true,
    subtitleText: `Narration scène ${i + 1}`,
  })),
};

describe('exportEpisode — mode mock (pas de FFmpeg ou vidéo inexistante)', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('retourne un résultat avec success=true même sans FFmpeg', () => {
    const result = exportEpisode('non-existent.mp4', mockTimeline, 'youtube', TEST_DIR);
    expect(result.success).toBe(true);
  });

  it('génère un fichier HTML preview en mode mock', () => {
    const result = exportEpisode('non-existent.mp4', mockTimeline, 'youtube', TEST_DIR);
    expect(result.mock).toBe(true);
    expect(existsSync(result.outputPath)).toBe(true);
    expect(result.outputPath).toMatch(/\.html$/);
  });

  it('le HTML contient les infos du template youtube', () => {
    const result = exportEpisode('non-existent.mp4', mockTimeline, 'youtube', TEST_DIR);
    const html = readFileSync(result.outputPath, 'utf-8');
    expect(html).toContain('1920');
    expect(html).toContain('1080');
  });

  it('génère des previews pour tous les formats', () => {
    for (const platform of ['youtube', 'tiktok', 'shorts', 'reels', 'square'] as const) {
      const result = exportEpisode('none.mp4', mockTimeline, platform, TEST_DIR);
      expect(result.success).toBe(true);
      expect(result.platform).toBe(platform);
    }
  });

  it('le résultat contient episodeId et durationSeconds', () => {
    const result = exportEpisode('none.mp4', mockTimeline, 'tiktok', TEST_DIR);
    expect(result.episodeId).toBe(1);
    expect(result.durationSeconds).toBe(30);
  });
});

describe('saveEditReport', () => {
  beforeEach(() => mkdirSync('data/final', { recursive: true }));
  afterEach(() => { if (existsSync('data/final')) rmSync('data/final', { recursive: true }); });

  it('sauvegarde le rapport et retourne le chemin', () => {
    const report = {
      episodeId: 1, title: 'Test',
      startedAt: new Date().toISOString(), completedAt: new Date().toISOString(),
      exports: [], totalDuration: 30, sceneCount: 5,
      hasSubtitles: true, hasIntroOutro: true, allMock: true,
    };
    const path = saveEditReport(report);
    expect(existsSync(path)).toBe(true);
    const saved = JSON.parse(readFileSync(path, 'utf-8'));
    expect(saved.episodeId).toBe(1);
  });
});

describe('generatePublishingChecklist', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('génère un fichier Markdown', () => {
    const path = generatePublishingChecklist(mockTimeline, [], TEST_DIR);
    expect(existsSync(path)).toBe(true);
    expect(path).toMatch(/\.md$/);
  });

  it('le contenu mentionne la durée de l\'épisode', () => {
    const path = generatePublishingChecklist(mockTimeline, [], TEST_DIR);
    const md = readFileSync(path, 'utf-8');
    expect(md).toContain('30s');
  });

  it('contient les checks de publication', () => {
    const path = generatePublishingChecklist(mockTimeline, [], TEST_DIR);
    const md = readFileSync(path, 'utf-8');
    expect(md).toContain('YouTube');
    expect(md).toContain('Thumbnail');
  });
});

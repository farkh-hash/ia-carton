import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync, readFileSync } from 'fs';
import { validateEpisodeExport } from '../src/editing/exporter.js';
import { mergeSceneVideos } from '../src/editing/merger.js';
import { isFFmpegAvailable, resetFFmpegCache } from '../src/editing/ffmpeg.js';
import type { EpisodeTimeline } from '../src/editing/timeline.js';
import type { ExportResult } from '../src/editing/exporter.js';

const TEST_DIR = 'tests/fixtures/validation-out';

const goodTimeline: EpisodeTimeline = {
  episodeId: 1, title: 'Test',
  totalDuration: 30,
  hasAllVideos: true, hasAllAudio: true,
  missingScenes: [],
  clips: Array.from({ length: 5 }, (_, i) => ({
    episodeId: 1, sceneId: i + 1,
    duration: 6, startTime: i * 6,
    isVideoPlaceholder: false, isAudioPlaceholder: false,
  })),
};

const makeExport = (override: Partial<ExportResult> = {}): ExportResult => ({
  episodeId: 1, platform: 'youtube', outputPath: 'out.mp4',
  mock: false, success: true, durationSeconds: 30,
  fileSizeBytes: 1000, exportedAt: new Date().toISOString(),
  ...override,
});

describe('validateEpisodeExport', () => {
  it('retourne vide pour un épisode valide', () => {
    const errors = validateEpisodeExport(goodTimeline, [makeExport()]);
    expect(errors).toHaveLength(0);
  });

  it('signale une durée trop courte', () => {
    const tl = { ...goodTimeline, totalDuration: 20 };
    const errors = validateEpisodeExport(tl, [makeExport()]);
    expect(errors.some(e => e.includes('Durée'))).toBe(true);
  });

  it('signale une durée trop longue', () => {
    const tl = { ...goodTimeline, totalDuration: 40 };
    const errors = validateEpisodeExport(tl, [makeExport()]);
    expect(errors.some(e => e.includes('Durée'))).toBe(true);
  });

  it('signale un mauvais nombre de scènes', () => {
    const tl = { ...goodTimeline, clips: goodTimeline.clips.slice(0, 3) };
    const errors = validateEpisodeExport(tl, [makeExport()]);
    expect(errors.some(e => e.includes('scènes'))).toBe(true);
  });

  it('signale l\'audio manquant', () => {
    const clips = goodTimeline.clips.map(c => ({ ...c, isAudioPlaceholder: true }));
    const tl = { ...goodTimeline, hasAllAudio: false, clips };
    const errors = validateEpisodeExport(tl, [makeExport()]);
    expect(errors.some(e => e.includes('Audio'))).toBe(true);
  });

  it('signale les scènes manquantes', () => {
    const tl = { ...goodTimeline, missingScenes: [3, 4] };
    const errors = validateEpisodeExport(tl, [makeExport()]);
    expect(errors.some(e => e.includes('image'))).toBe(true);
  });

  it('signale les exports échoués', () => {
    const errors = validateEpisodeExport(goodTimeline, [makeExport({ success: false })]);
    expect(errors.some(e => e.includes('Exports'))).toBe(true);
  });
});

describe('mergeSceneVideos — mode mock', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  const timeline: EpisodeTimeline = {
    episodeId: 2, title: 'Test',
    totalDuration: 30, hasAllVideos: false, hasAllAudio: false,
    missingScenes: [1, 2, 3, 4, 5],
    clips: Array.from({ length: 5 }, (_, i) => ({
      episodeId: 2, sceneId: i + 1,
      duration: 6, startTime: i * 6,
      isVideoPlaceholder: true, isAudioPlaceholder: true,
      subtitleText: `Scène ${i + 1}`,
    })),
  };

  it('crée un fichier HTML animatic en mode mock', () => {
    const result = mergeSceneVideos(timeline, TEST_DIR);
    expect(result.mock).toBe(true);
    expect(result.success).toBe(true);
    expect(existsSync(result.outputPath)).toBe(true);
  });

  it('le HTML animatic contient les infos des scènes', () => {
    const result = mergeSceneVideos(timeline, TEST_DIR);
    const html = readFileSync(result.outputPath, 'utf-8');
    expect(html).toContain('Scène 1');
    expect(html).toContain('Épisode 2');
  });
});

describe('isFFmpegAvailable', () => {
  it('retourne un booléen', () => {
    const result = isFFmpegAvailable();
    expect(typeof result).toBe('boolean');
  });

  it('resetFFmpegCache permet une re-détection', () => {
    const first = isFFmpegAvailable();
    resetFFmpegCache();
    const second = isFFmpegAvailable();
    expect(second).toBe(first);
  });
});

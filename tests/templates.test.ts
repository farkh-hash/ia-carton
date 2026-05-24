import { describe, it, expect } from 'vitest';
import {
  VIDEO_TEMPLATES,
  getTemplate,
  getAllTemplates,
  buildFFmpegArgs,
} from '../src/templates/index.js';

describe('VIDEO_TEMPLATES', () => {
  it('contient les 5 templates attendus', () => {
    const ids = Object.keys(VIDEO_TEMPLATES);
    expect(ids).toContain('youtube');
    expect(ids).toContain('tiktok');
    expect(ids).toContain('reels');
    expect(ids).toContain('shorts');
    expect(ids).toContain('square');
  });

  it('youtube est 1920×1080', () => {
    expect(VIDEO_TEMPLATES.youtube.width).toBe(1920);
    expect(VIDEO_TEMPLATES.youtube.height).toBe(1080);
  });

  it('tiktok est 1080×1920', () => {
    expect(VIDEO_TEMPLATES.tiktok.width).toBe(1080);
    expect(VIDEO_TEMPLATES.tiktok.height).toBe(1920);
  });

  it('square est 1080×1080', () => {
    expect(VIDEO_TEMPLATES.square.width).toBe(1080);
    expect(VIDEO_TEMPLATES.square.height).toBe(1080);
  });

  it('tous les templates ont fps, videoBitrate, audioBitrate', () => {
    for (const t of Object.values(VIDEO_TEMPLATES)) {
      expect(t.fps).toBeGreaterThan(0);
      expect(t.videoBitrate).toBeTruthy();
      expect(t.audioBitrate).toBeTruthy();
    }
  });

  it('les formats verticaux (tiktok/reels/shorts) ont maxDuration', () => {
    expect(VIDEO_TEMPLATES.tiktok.maxDuration).toBeDefined();
    expect(VIDEO_TEMPLATES.shorts.maxDuration).toBeDefined();
    expect(VIDEO_TEMPLATES.reels.maxDuration).toBeDefined();
  });
});

describe('getTemplate', () => {
  it('retourne le bon template', () => {
    expect(getTemplate('youtube').id).toBe('youtube');
    expect(getTemplate('tiktok').id).toBe('tiktok');
  });
});

describe('getAllTemplates', () => {
  it('retourne 5 templates', () => {
    expect(getAllTemplates()).toHaveLength(5);
  });

  it('chaque template a un id unique', () => {
    const ids = getAllTemplates().map(t => t.id);
    expect(new Set(ids).size).toBe(5);
  });
});

describe('buildFFmpegArgs', () => {
  it('génère des args FFmpeg valides pour youtube', () => {
    const args = buildFFmpegArgs(getTemplate('youtube'), 'input.mp4', 'output.mp4');
    expect(args).toContain('-i');
    expect(args).toContain('input.mp4');
    expect(args).toContain('output.mp4');
    expect(args).toContain('libx264');
  });

  it('contient le scale pour la résolution', () => {
    const args = buildFFmpegArgs(getTemplate('youtube'), 'input.mp4', 'output.mp4');
    const vfArg = args[args.indexOf('-vf') + 1];
    expect(vfArg).toContain('1920');
    expect(vfArg).toContain('1080');
  });

  it('contient movflags faststart pour streaming web', () => {
    const args = buildFFmpegArgs(getTemplate('youtube'), 'in.mp4', 'out.mp4');
    expect(args).toContain('+faststart');
  });
});

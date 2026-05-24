import type { VideoTemplate, PlatformId } from './types.js';

export type { VideoTemplate, PlatformId };

export const VIDEO_TEMPLATES: Record<PlatformId, VideoTemplate> = {
  youtube: {
    id: 'youtube',
    name: 'YouTube 16:9',
    width: 1920, height: 1080,
    aspectRatio: '16:9',
    fps: 30,
    videoBitrate: '8M',
    audioBitrate: '192k',
    audioSampleRate: 44100,
    format: 'mp4',
    crf: 18,
    preset: 'slow',
    description: 'YouTube HD — 1920×1080, 30fps, haute qualité',
  },
  tiktok: {
    id: 'tiktok',
    name: 'TikTok 9:16',
    width: 1080, height: 1920,
    aspectRatio: '9:16',
    fps: 60,
    videoBitrate: '6M',
    audioBitrate: '128k',
    audioSampleRate: 44100,
    format: 'mp4',
    crf: 20,
    preset: 'fast',
    maxDuration: 60,
    description: 'TikTok vertical — 1080×1920, 60fps',
  },
  reels: {
    id: 'reels',
    name: 'Instagram Reels 9:16',
    width: 1080, height: 1920,
    aspectRatio: '9:16',
    fps: 30,
    videoBitrate: '5M',
    audioBitrate: '128k',
    audioSampleRate: 44100,
    format: 'mp4',
    crf: 21,
    preset: 'medium',
    maxDuration: 90,
    description: 'Instagram Reels — 1080×1920, 30fps',
  },
  shorts: {
    id: 'shorts',
    name: 'YouTube Shorts 9:16',
    width: 1080, height: 1920,
    aspectRatio: '9:16',
    fps: 60,
    videoBitrate: '6M',
    audioBitrate: '128k',
    audioSampleRate: 44100,
    format: 'mp4',
    crf: 20,
    preset: 'fast',
    maxDuration: 60,
    description: 'YouTube Shorts — 1080×1920, 60fps',
  },
  square: {
    id: 'square',
    name: 'Carré 1:1',
    width: 1080, height: 1080,
    aspectRatio: '1:1',
    fps: 30,
    videoBitrate: '4M',
    audioBitrate: '128k',
    audioSampleRate: 44100,
    format: 'mp4',
    crf: 22,
    preset: 'medium',
    description: 'Format carré — 1080×1080, 30fps (Instagram Feed)',
  },
};

export function getTemplate(id: PlatformId): VideoTemplate {
  return VIDEO_TEMPLATES[id];
}

export function getAllTemplates(): VideoTemplate[] {
  return Object.values(VIDEO_TEMPLATES);
}

export function buildFFmpegArgs(template: VideoTemplate, inputPath: string, outputPath: string): string[] {
  return [
    '-i', inputPath,
    '-vf', `scale=${template.width}:${template.height}:force_original_aspect_ratio=decrease,pad=${template.width}:${template.height}:(ow-iw)/2:(oh-ih)/2`,
    '-r', String(template.fps),
    '-c:v', 'libx264',
    '-crf', String(template.crf),
    '-preset', template.preset,
    '-b:v', template.videoBitrate,
    '-c:a', 'aac',
    '-b:a', template.audioBitrate,
    '-ar', String(template.audioSampleRate),
    '-movflags', '+faststart',
    '-pix_fmt', 'yuv420p',
    outputPath,
  ];
}

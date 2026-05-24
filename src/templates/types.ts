export type PlatformId = 'youtube' | 'tiktok' | 'reels' | 'shorts' | 'square';

export interface VideoTemplate {
  id: PlatformId;
  name: string;
  width: number;
  height: number;
  aspectRatio: string;
  fps: number;
  videoBitrate: string;
  audioBitrate: string;
  audioSampleRate: number;
  format: 'mp4';
  crf: number;
  preset: 'slow' | 'medium' | 'fast' | 'ultrafast';
  maxDuration?: number;
  description: string;
}

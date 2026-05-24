import type { IPublishingProvider, PublishParams, PublishResult, PublishingConfig } from '../types.js';
import { writeMockPublish, writeMockSchedule } from './mock.js';
import { auditLog } from '../../security/index.js';

export class YouTubeProvider implements IPublishingProvider {
  readonly id = 'youtube' as const;
  readonly name = 'YouTube Data API v3';

  isAvailable(config: PublishingConfig): boolean {
    return !!config.accessToken;
  }

  async publishVideo(params: PublishParams, config: PublishingConfig): Promise<PublishResult> {
    if (!this.isAvailable(config)) {
      auditLog({ action: 'publish', platform: 'youtube', episodeId: params.episodeId, result: 'mock' });
      return writeMockPublish(params, 'youtube');
    }
    try {
      const res = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?part=snippet,status', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${config.accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          snippet: { title: params.title, description: params.description, tags: params.hashtags },
          status: { privacyStatus: params.scheduledAt ? 'private' : 'public' },
        }),
        signal: AbortSignal.timeout(config.timeout ?? 120_000),
      });
      if (!res.ok) throw new Error(`YouTube API ${res.status}`);
      const data = await res.json() as { id: string };
      auditLog({ action: 'publish', platform: 'youtube', episodeId: params.episodeId, result: 'success' });
      return {
        platform: 'youtube', success: true, mock: false,
        videoId: data.id, url: `https://youtube.com/watch?v=${data.id}`,
        publishedAt: new Date().toISOString(), episodeId: params.episodeId, retries: 0,
      };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      auditLog({ action: 'publish', platform: 'youtube', episodeId: params.episodeId, result: 'failure', details: { error } });
      return writeMockPublish(params, 'youtube', error);
    }
  }

  async schedulePublication(params: PublishParams, date: Date, config: PublishingConfig): Promise<PublishResult> {
    if (!this.isAvailable(config)) return writeMockSchedule(params, date, 'youtube');
    return this.publishVideo({ ...params, scheduledAt: date.toISOString() }, config);
  }

  async uploadThumbnail(videoId: string, thumbnailPath: string, config: PublishingConfig): Promise<boolean> {
    if (!this.isAvailable(config)) return false;
    try {
      const { readFileSync } = await import('fs');
      const thumb = readFileSync(thumbnailPath);
      const res = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${videoId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${config.accessToken}`, 'Content-Type': 'image/jpeg' },
        body: thumb,
      });
      return res.ok;
    } catch { return false; }
  }

  async uploadCaptions(videoId: string, captionsPath: string, config: PublishingConfig): Promise<boolean> {
    if (!this.isAvailable(config)) return false;
    try {
      const { readFileSync } = await import('fs');
      const srt = readFileSync(captionsPath, 'utf-8');
      const res = await fetch(`https://www.googleapis.com/upload/youtube/v3/captions?part=snippet`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${config.accessToken}`, 'Content-Type': 'application/octet-stream' },
        body: srt,
      });
      return res.ok;
    } catch { return false; }
  }
}

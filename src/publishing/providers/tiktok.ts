import type { IPublishingProvider, PublishParams, PublishResult, PublishingConfig } from '../types.js';
import { writeMockPublish, writeMockSchedule } from './mock.js';
import { auditLog } from '../../security/index.js';

export class TikTokProvider implements IPublishingProvider {
  readonly id = 'tiktok' as const;
  readonly name = 'TikTok API v2';

  isAvailable(config: PublishingConfig): boolean {
    return !!config.accessToken;
  }

  async publishVideo(params: PublishParams, config: PublishingConfig): Promise<PublishResult> {
    if (!this.isAvailable(config)) {
      auditLog({ action: 'publish', platform: 'tiktok', episodeId: params.episodeId, result: 'mock' });
      return writeMockPublish(params, 'tiktok');
    }
    try {
      const res = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${config.accessToken}`, 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({
          post_info: { title: params.title.slice(0, 150), privacy_level: 'PUBLIC_TO_EVERYONE' },
          source_info: { source: 'FILE_UPLOAD', video_size: 0, chunk_size: 10_000_000, total_chunk_count: 1 },
        }),
        signal: AbortSignal.timeout(config.timeout ?? 120_000),
      });
      if (!res.ok) throw new Error(`TikTok API ${res.status}`);
      const data = await res.json() as { data: { publish_id: string } };
      auditLog({ action: 'publish', platform: 'tiktok', episodeId: params.episodeId, result: 'success' });
      return {
        platform: 'tiktok', success: true, mock: false,
        videoId: data.data.publish_id, url: `https://tiktok.com/@user/video/${data.data.publish_id}`,
        publishedAt: new Date().toISOString(), episodeId: params.episodeId, retries: 0,
      };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      auditLog({ action: 'publish', platform: 'tiktok', episodeId: params.episodeId, result: 'failure', details: { error } });
      return writeMockPublish(params, 'tiktok', error);
    }
  }

  async schedulePublication(params: PublishParams, date: Date, config: PublishingConfig): Promise<PublishResult> {
    if (!this.isAvailable(config)) return writeMockSchedule(params, date, 'tiktok');
    return this.publishVideo({ ...params, scheduledAt: date.toISOString() }, config);
  }

  async uploadThumbnail(_videoId: string, _thumbnailPath: string, _config: PublishingConfig): Promise<boolean> {
    return false; // TikTok API ne supporte pas l'upload de thumbnail personnalisée
  }

  async uploadCaptions(_videoId: string, _captionsPath: string, _config: PublishingConfig): Promise<boolean> {
    return false; // Non supporté via API publique
  }
}

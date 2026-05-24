import type { IPublishingProvider, PublishParams, PublishResult, PublishingConfig } from '../types.js';
import { writeMockPublish, writeMockSchedule } from './mock.js';
import { auditLog } from '../../security/index.js';

export class InstagramProvider implements IPublishingProvider {
  readonly id = 'instagram' as const;
  readonly name = 'Instagram Graph API (Meta)';

  isAvailable(config: PublishingConfig): boolean {
    return !!config.accessToken && !!config.accountId;
  }

  async publishVideo(params: PublishParams, config: PublishingConfig): Promise<PublishResult> {
    if (!this.isAvailable(config)) {
      auditLog({ action: 'publish', platform: 'instagram', episodeId: params.episodeId, result: 'mock' });
      return writeMockPublish(params, 'instagram');
    }
    try {
      // Step 1: Create media container
      const caption = `${params.title}\n\n${params.hashtags.join(' ')}`;
      const createRes = await fetch(
        `https://graph.facebook.com/v18.0/${config.accountId}/reels`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ video_url: params.videoPath, caption, access_token: config.accessToken }),
          signal: AbortSignal.timeout(config.timeout ?? 120_000),
        }
      );
      if (!createRes.ok) throw new Error(`Meta API container: ${createRes.status}`);
      const { id: containerId } = await createRes.json() as { id: string };

      // Step 2: Publish
      const publishRes = await fetch(
        `https://graph.facebook.com/v18.0/${config.accountId}/media_publish`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ creation_id: containerId, access_token: config.accessToken }),
        }
      );
      if (!publishRes.ok) throw new Error(`Meta API publish: ${publishRes.status}`);
      const { id: mediaId } = await publishRes.json() as { id: string };

      auditLog({ action: 'publish', platform: 'instagram', episodeId: params.episodeId, result: 'success' });
      return {
        platform: 'instagram', success: true, mock: false,
        videoId: mediaId, url: `https://www.instagram.com/p/${mediaId}/`,
        publishedAt: new Date().toISOString(), episodeId: params.episodeId, retries: 0,
      };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      auditLog({ action: 'publish', platform: 'instagram', episodeId: params.episodeId, result: 'failure', details: { error } });
      return writeMockPublish(params, 'instagram', error);
    }
  }

  async schedulePublication(params: PublishParams, date: Date, config: PublishingConfig): Promise<PublishResult> {
    if (!this.isAvailable(config)) return writeMockSchedule(params, date, 'instagram');
    return this.publishVideo({ ...params, scheduledAt: date.toISOString() }, config);
  }

  async uploadThumbnail(_videoId: string, _thumbnailPath: string, _config: PublishingConfig): Promise<boolean> {
    return false;
  }

  async uploadCaptions(_videoId: string, _captionsPath: string, _config: PublishingConfig): Promise<boolean> {
    return false;
  }
}

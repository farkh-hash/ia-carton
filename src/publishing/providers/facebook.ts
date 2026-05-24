import type { IPublishingProvider, PublishParams, PublishResult, PublishingConfig } from '../types.js';
import { writeMockPublish, writeMockSchedule } from './mock.js';
import { auditLog } from '../../security/index.js';

export class FacebookProvider implements IPublishingProvider {
  readonly id = 'facebook' as const;
  readonly name = 'Facebook Graph API (Meta)';

  isAvailable(config: PublishingConfig): boolean {
    return !!config.accessToken && !!config.accountId;
  }

  async publishVideo(params: PublishParams, config: PublishingConfig): Promise<PublishResult> {
    if (!this.isAvailable(config)) {
      auditLog({ action: 'publish', platform: 'facebook', episodeId: params.episodeId, result: 'mock' });
      return writeMockPublish(params, 'facebook');
    }
    try {
      const description = `${params.title}\n\n${params.hashtags.join(' ')}`;
      const res = await fetch(
        `https://graph.facebook.com/v18.0/${config.accountId}/videos`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            file_url: params.videoPath,
            description,
            access_token: config.accessToken,
          }),
          signal: AbortSignal.timeout(config.timeout ?? 120_000),
        }
      );
      if (!res.ok) throw new Error(`Facebook API ${res.status}`);
      const data = await res.json() as { id: string };
      auditLog({ action: 'publish', platform: 'facebook', episodeId: params.episodeId, result: 'success' });
      return {
        platform: 'facebook', success: true, mock: false,
        videoId: data.id, url: `https://www.facebook.com/video/${data.id}`,
        publishedAt: new Date().toISOString(), episodeId: params.episodeId, retries: 0,
      };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      auditLog({ action: 'publish', platform: 'facebook', episodeId: params.episodeId, result: 'failure', details: { error } });
      return writeMockPublish(params, 'facebook', error);
    }
  }

  async schedulePublication(params: PublishParams, date: Date, config: PublishingConfig): Promise<PublishResult> {
    if (!this.isAvailable(config)) return writeMockSchedule(params, date, 'facebook');
    return this.publishVideo({ ...params, scheduledAt: date.toISOString() }, config);
  }

  async uploadThumbnail(_v: string, _t: string, _c: PublishingConfig): Promise<boolean> { return false; }
  async uploadCaptions(_v: string, _cap: string, _c: PublishingConfig): Promise<boolean> { return false; }
}

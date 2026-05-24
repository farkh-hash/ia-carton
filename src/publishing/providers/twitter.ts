import type { IPublishingProvider, PublishParams, PublishResult, PublishingConfig } from '../types.js';
import { writeMockPublish, writeMockSchedule } from './mock.js';
import { auditLog } from '../../security/index.js';

export class TwitterProvider implements IPublishingProvider {
  readonly id = 'twitter' as const;
  readonly name = 'X/Twitter API v2';

  isAvailable(config: PublishingConfig): boolean {
    return !!config.apiKey && !!config.apiSecret && !!config.accessToken;
  }

  async publishVideo(params: PublishParams, config: PublishingConfig): Promise<PublishResult> {
    if (!this.isAvailable(config)) {
      auditLog({ action: 'publish', platform: 'twitter', episodeId: params.episodeId, result: 'mock' });
      return writeMockPublish(params, 'twitter');
    }
    try {
      const tweetText = `${params.title.slice(0, 200)} ${params.hashtags.slice(0, 5).join(' ')}`.slice(0, 280);
      const res = await fetch('https://api.twitter.com/2/tweets', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: tweetText }),
        signal: AbortSignal.timeout(config.timeout ?? 30_000),
      });
      if (!res.ok) throw new Error(`Twitter API ${res.status}`);
      const data = await res.json() as { data: { id: string } };
      auditLog({ action: 'publish', platform: 'twitter', episodeId: params.episodeId, result: 'success' });
      return {
        platform: 'twitter', success: true, mock: false,
        videoId: data.data.id, url: `https://x.com/i/web/status/${data.data.id}`,
        publishedAt: new Date().toISOString(), episodeId: params.episodeId, retries: 0,
      };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      auditLog({ action: 'publish', platform: 'twitter', episodeId: params.episodeId, result: 'failure', details: { error } });
      return writeMockPublish(params, 'twitter', error);
    }
  }

  async schedulePublication(params: PublishParams, date: Date, config: PublishingConfig): Promise<PublishResult> {
    if (!this.isAvailable(config)) return writeMockSchedule(params, date, 'twitter');
    return this.publishVideo({ ...params, scheduledAt: date.toISOString() }, config);
  }

  async uploadThumbnail(_v: string, _t: string, _c: PublishingConfig): Promise<boolean> { return false; }
  async uploadCaptions(_v: string, _c: string, _conf: PublishingConfig): Promise<boolean> { return false; }
}

import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import type { IPublishingProvider, PublishParams, PublishResult, PublishingConfig, PublishSession, Platform } from './types.js';
import { YouTubeProvider } from './providers/youtube.js';
import { TikTokProvider } from './providers/tiktok.js';
import { InstagramProvider } from './providers/instagram.js';
import { TwitterProvider } from './providers/twitter.js';
import { FacebookProvider } from './providers/facebook.js';
import { PUBLISHING_DIR } from './providers/mock.js';

export type { Platform, PublishParams, PublishResult, PublishingConfig, PublishSession };

export const PUBLISHING_PROVIDERS: IPublishingProvider[] = [
  new YouTubeProvider(),
  new TikTokProvider(),
  new InstagramProvider(),
  new TwitterProvider(),
  new FacebookProvider(),
];

export function getPublishingProvider(id: Platform): IPublishingProvider {
  return PUBLISHING_PROVIDERS.find(p => p.id === id) ?? new YouTubeProvider();
}

export function loadPublishingConfig(): Record<Platform, PublishingConfig> {
  return {
    youtube:   { accessToken: process.env['YOUTUBE_ACCESS_TOKEN'], channelId: process.env['YOUTUBE_CHANNEL_ID'] },
    tiktok:    { accessToken: process.env['TIKTOK_ACCESS_TOKEN'] },
    instagram: { accessToken: process.env['INSTAGRAM_ACCESS_TOKEN'], accountId: process.env['INSTAGRAM_ACCOUNT_ID'] },
    twitter:   { apiKey: process.env['TWITTER_API_KEY'], apiSecret: process.env['TWITTER_API_SECRET'], accessToken: process.env['TWITTER_ACCESS_TOKEN'] },
    facebook:  { accessToken: process.env['FACEBOOK_ACCESS_TOKEN'], accountId: process.env['FACEBOOK_PAGE_ID'] },
  };
}

export async function publishToAll(
  params: Omit<PublishParams, 'platform'>,
  platforms: Platform[],
  configs: Record<Platform, PublishingConfig>
): Promise<PublishResult[]> {
  const results: PublishResult[] = [];
  for (const platform of platforms) {
    const provider = getPublishingProvider(platform);
    const result = await provider.publishVideo({ ...params, platform }, configs[platform]);
    results.push(result);
  }
  return results;
}

export async function retryFailedUploads(sessionId: string): Promise<number> {
  const path = join(PUBLISHING_DIR, `session-${sessionId}.json`);
  if (!existsSync(path)) return 0;
  const session = JSON.parse(readFileSync(path, 'utf-8')) as PublishSession;
  const failed = session.results.filter(r => !r.success);
  // In real mode, would re-attempt; in mock mode, returns count
  return failed.length;
}

export function savePublishSession(session: PublishSession): string {
  mkdirSync(PUBLISHING_DIR, { recursive: true });
  const path = join(PUBLISHING_DIR, `session-${session.id}.json`);
  writeFileSync(path, JSON.stringify(session, null, 2), 'utf-8');
  return path;
}

export function createPublishSession(episodeId: number, results: PublishResult[]): PublishSession {
  return {
    id: randomUUID(),
    episodeId,
    startedAt: results[0]?.publishedAt ?? new Date().toISOString(),
    completedAt: new Date().toISOString(),
    results,
    totalPlatforms: results.length,
    successCount: results.filter(r => r.success).length,
    failedCount: results.filter(r => !r.success).length,
  };
}

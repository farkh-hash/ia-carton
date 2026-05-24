export type Platform = 'youtube' | 'tiktok' | 'instagram' | 'twitter' | 'facebook';

export interface PublishParams {
  videoPath: string;
  title: string;
  description: string;
  hashtags: string[];
  thumbnailPath?: string;
  captionsPath?: string;
  episodeId: number;
  platform: Platform;
  scheduledAt?: string;
  tags?: string[];
  isShort?: boolean;
}

export interface PublishResult {
  platform: Platform;
  success: boolean;
  mock: boolean;
  videoId?: string;
  url?: string;
  scheduledAt?: string;
  error?: string;
  publishedAt: string;
  episodeId: number;
  retries: number;
}

export interface PublishingConfig {
  apiKey?: string;
  apiSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  channelId?: string;
  accountId?: string;
  sandbox?: boolean;
  timeout?: number;
}

export interface IPublishingProvider {
  readonly id: Platform;
  readonly name: string;
  isAvailable(config: PublishingConfig): boolean;
  publishVideo(params: PublishParams, config: PublishingConfig): Promise<PublishResult>;
  schedulePublication(params: PublishParams, date: Date, config: PublishingConfig): Promise<PublishResult>;
  uploadThumbnail(videoId: string, thumbnailPath: string, config: PublishingConfig): Promise<boolean>;
  uploadCaptions(videoId: string, captionsPath: string, config: PublishingConfig): Promise<boolean>;
}

export interface PublishSession {
  id: string;
  episodeId: number;
  startedAt: string;
  completedAt?: string;
  results: PublishResult[];
  totalPlatforms: number;
  successCount: number;
  failedCount: number;
}

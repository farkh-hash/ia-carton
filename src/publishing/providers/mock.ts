import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import type { PublishParams, PublishResult, Platform } from '../types.js';

export const PUBLISHING_DIR = 'data/publishing';

export function writeMockPublish(params: PublishParams, platform: Platform, error?: string): PublishResult {
  mkdirSync(join(PUBLISHING_DIR, platform), { recursive: true });
  const videoId = `mock-${platform}-ep${params.episodeId}-${randomUUID().slice(0, 8)}`;
  const result: PublishResult = {
    platform, success: true, mock: true,
    videoId, url: `https://${platform}.com/watch?v=${videoId}`,
    scheduledAt: params.scheduledAt,
    publishedAt: new Date().toISOString(),
    episodeId: params.episodeId,
    retries: 0,
    error,
  };
  const metaPath = join(PUBLISHING_DIR, platform, `ep${String(params.episodeId).padStart(2,'0')}-publish.json`);
  writeFileSync(metaPath, JSON.stringify({ params, result }, null, 2), 'utf-8');
  return result;
}

export function writeMockSchedule(params: PublishParams, date: Date, platform: Platform): PublishResult {
  return writeMockPublish({ ...params, scheduledAt: date.toISOString() }, platform);
}

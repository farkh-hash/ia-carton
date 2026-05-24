import { writeFileSync, readFileSync, readdirSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import type { Platform } from '../publishing/types.js';

const SCHEDULER_DIR = 'data/scheduler';

export interface PostingSlot {
  platform: Platform;
  hour: number;
  minute: number;
  dayOfWeek: number; // 0=dim, 1=lun, …, 6=sam
  timezone: string;
  priority: number;
}

export interface ScheduledPost {
  id: string;
  episodeId: number;
  platform: Platform;
  scheduledAt: string;
  status: 'pending' | 'published' | 'failed';
  createdAt: string;
}

export interface DailyPostingPlan {
  date: string;
  posts: ScheduledPost[];
  totalPlatforms: number;
  estimatedReach: number;
}

// Meilleurs créneaux par plateforme (données empiriques)
const BEST_SLOTS: Record<Platform, PostingSlot> = {
  youtube:   { platform: 'youtube',   hour: 15, minute: 0,  dayOfWeek: 5, timezone: 'Europe/Paris', priority: 1 },
  tiktok:    { platform: 'tiktok',    hour: 19, minute: 0,  dayOfWeek: 2, timezone: 'Europe/Paris', priority: 1 },
  instagram: { platform: 'instagram', hour: 12, minute: 0,  dayOfWeek: 3, timezone: 'Europe/Paris', priority: 1 },
  twitter:   { platform: 'twitter',   hour: 10, minute: 0,  dayOfWeek: 1, timezone: 'Europe/Paris', priority: 1 },
  facebook:  { platform: 'facebook',  hour: 13, minute: 0,  dayOfWeek: 4, timezone: 'Europe/Paris', priority: 2 },
};

export function bestPostingTime(platform: Platform): PostingSlot {
  return BEST_SLOTS[platform];
}

export function nextBestDate(platform: Platform, from = new Date()): Date {
  const slot = bestPostingTime(platform);
  const date = new Date(from);
  const currentDay = date.getDay();
  const daysUntil = (slot.dayOfWeek - currentDay + 7) % 7 || 7;
  date.setDate(date.getDate() + daysUntil);
  date.setHours(slot.hour, slot.minute, 0, 0);
  return date;
}

export function dailyPostingPlan(
  episodeId: number,
  platforms: Platform[],
  startDate = new Date()
): DailyPostingPlan {
  const posts: ScheduledPost[] = platforms.map((platform, i) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    const slot = bestPostingTime(platform);
    date.setHours(slot.hour, slot.minute, 0, 0);
    return {
      id: `post-${episodeId}-${platform}-${Date.now() + i}`,
      episodeId,
      platform,
      scheduledAt: date.toISOString(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
  });

  return {
    date: startDate.toISOString().slice(0, 10),
    posts,
    totalPlatforms: platforms.length,
    estimatedReach: platforms.length * 2000,
  };
}

export function queueAutoPublish(plan: DailyPostingPlan): string {
  mkdirSync(SCHEDULER_DIR, { recursive: true });
  const path = join(SCHEDULER_DIR, `plan-${plan.date}-ep${plan.posts[0]?.episodeId ?? 0}.json`);
  writeFileSync(path, JSON.stringify(plan, null, 2), 'utf-8');
  return path;
}

export function recurringSeasons(episodeCount: number, platforms: Platform[], weeksBetween = 1): DailyPostingPlan[] {
  const plans: DailyPostingPlan[] = [];
  const now = new Date();
  for (let ep = 1; ep <= episodeCount; ep++) {
    const date = new Date(now);
    date.setDate(date.getDate() + (ep - 1) * 7 * weeksBetween);
    plans.push(dailyPostingPlan(ep, platforms, date));
  }
  return plans;
}

export function loadScheduledPosts(): ScheduledPost[] {
  try {
    if (!existsSync(SCHEDULER_DIR)) return [];
    const files = readdirSync(SCHEDULER_DIR).filter(f => f.endsWith('.json'));
    return files.flatMap(f => {
      try {
        const plan = JSON.parse(readFileSync(join(SCHEDULER_DIR, f), 'utf-8')) as DailyPostingPlan;
        return plan.posts;
      } catch { return []; }
    });
  } catch { return []; }
}

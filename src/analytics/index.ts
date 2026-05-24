import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import type { Episode } from '../parser/types.js';
import type { PublishResult } from '../publishing/types.js';

const ANALYTICS_DIR = 'data/analytics';

export interface EpisodeMetrics {
  episodeId: number;
  platform: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  watchTimeSeconds: number;
  avgRetentionPct: number;
  ctrPct: number;
  subscriberGain: number;
  publishedAt: string;
  measuredAt: string;
}

export interface AnalyticsReport {
  generatedAt: string;
  totalViews: number;
  totalLikes: number;
  totalShares: number;
  avgRetentionPct: number;
  avgCtrPct: number;
  totalSubscriberGain: number;
  bestEpisode: number | null;
  bestPlatform: string | null;
  metrics: EpisodeMetrics[];
}

export interface GrowthReport {
  date: string;
  platform: string;
  subscribers: number;
  weeklyGain: number;
  monthlyGain: number;
  projectedMonthly: number;
}

// Génère des métriques réalistes basées sur le contenu (mode mock)
export function generateMockMetrics(episodeId: number, platform: string, publishedAt: string): EpisodeMetrics {
  const seed = episodeId * 137 + platform.length * 31;
  const base = 1000 + (seed % 9000);
  const daysOld = Math.max(1, Math.floor((Date.now() - new Date(publishedAt).getTime()) / 86_400_000));
  const views = Math.floor(base * Math.min(daysOld, 30) * (platform === 'youtube' ? 1.5 : platform === 'tiktok' ? 3 : 1));

  return {
    episodeId, platform,
    views,
    likes: Math.floor(views * 0.08),
    comments: Math.floor(views * 0.012),
    shares: Math.floor(views * 0.025),
    watchTimeSeconds: Math.floor(views * 0.65 * (platform === 'tiktok' ? 18 : 22)),
    avgRetentionPct: 45 + (seed % 35),
    ctrPct: parseFloat((2 + (seed % 8) * 0.5).toFixed(1)),
    subscriberGain: Math.floor(views * 0.003),
    publishedAt,
    measuredAt: new Date().toISOString(),
  };
}

export function buildAnalyticsReport(metrics: EpisodeMetrics[]): AnalyticsReport {
  if (metrics.length === 0) {
    return {
      generatedAt: new Date().toISOString(),
      totalViews: 0, totalLikes: 0, totalShares: 0,
      avgRetentionPct: 0, avgCtrPct: 0, totalSubscriberGain: 0,
      bestEpisode: null, bestPlatform: null, metrics: [],
    };
  }

  const totalViews = metrics.reduce((s, m) => s + m.views, 0);
  const totalLikes = metrics.reduce((s, m) => s + m.likes, 0);
  const totalShares = metrics.reduce((s, m) => s + m.shares, 0);
  const avgRetentionPct = Math.round(metrics.reduce((s, m) => s + m.avgRetentionPct, 0) / metrics.length);
  const avgCtrPct = parseFloat((metrics.reduce((s, m) => s + m.ctrPct, 0) / metrics.length).toFixed(1));
  const totalSubscriberGain = metrics.reduce((s, m) => s + m.subscriberGain, 0);

  const best = metrics.reduce((a, b) => a.views > b.views ? a : b);
  const platformViews: Record<string, number> = {};
  metrics.forEach(m => { platformViews[m.platform] = (platformViews[m.platform] ?? 0) + m.views; });
  const bestPlatform = Object.entries(platformViews).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  return {
    generatedAt: new Date().toISOString(),
    totalViews, totalLikes, totalShares, avgRetentionPct, avgCtrPct, totalSubscriberGain,
    bestEpisode: best.episodeId, bestPlatform, metrics,
  };
}

export function exportAnalyticsJson(report: AnalyticsReport): string {
  mkdirSync(ANALYTICS_DIR, { recursive: true });
  const path = join(ANALYTICS_DIR, 'analytics-report.json');
  writeFileSync(path, JSON.stringify(report, null, 2), 'utf-8');
  return path;
}

export function exportAnalyticsCsv(metrics: EpisodeMetrics[]): string {
  mkdirSync(ANALYTICS_DIR, { recursive: true });
  const path = join(ANALYTICS_DIR, 'analytics-report.csv');
  const headers = 'episodeId,platform,views,likes,comments,shares,watchTimeSeconds,avgRetentionPct,ctrPct,subscriberGain,publishedAt';
  const rows = metrics.map(m =>
    `${m.episodeId},${m.platform},${m.views},${m.likes},${m.comments},${m.shares},${m.watchTimeSeconds},${m.avgRetentionPct},${m.ctrPct},${m.subscriberGain},"${m.publishedAt}"`
  );
  writeFileSync(path, '﻿' + [headers, ...rows].join('\n'), 'utf-8');
  return path;
}

export function generateGrowthReport(platforms: string[]): GrowthReport[] {
  const now = new Date().toISOString().slice(0, 10);
  return platforms.map(platform => {
    const seed = platform.length * 97;
    const base = 500 + (seed % 4500);
    return {
      date: now, platform,
      subscribers: base,
      weeklyGain: Math.floor(base * 0.04),
      monthlyGain: Math.floor(base * 0.15),
      projectedMonthly: Math.floor(base * 0.2),
    };
  });
}

export function exportGrowthCsv(reports: GrowthReport[]): string {
  mkdirSync(ANALYTICS_DIR, { recursive: true });
  const path = join(ANALYTICS_DIR, 'growth-report.csv');
  const headers = 'date,platform,subscribers,weeklyGain,monthlyGain,projectedMonthly';
  const rows = reports.map(r => `${r.date},${r.platform},${r.subscribers},${r.weeklyGain},${r.monthlyGain},${r.projectedMonthly}`);
  writeFileSync(path, '﻿' + [headers, ...rows].join('\n'), 'utf-8');
  return path;
}

export function calculateRetention(watchTimeSeconds: number, totalDurationSeconds: number): number {
  if (totalDurationSeconds === 0) return 0;
  return Math.min(100, Math.round((watchTimeSeconds / (totalDurationSeconds * 1)) * 100));
}

export function loadAnalyticsReport(): AnalyticsReport | null {
  const path = join(ANALYTICS_DIR, 'analytics-report.json');
  try {
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, 'utf-8')) as AnalyticsReport;
  } catch { return null; }
}

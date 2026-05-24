import { useState, useEffect } from 'react';
import type { Series } from '../../parser/types.js';
import type { AnalyticsReport } from '../../analytics/index.js';
import styles from './Analytics.module.css';

interface AnalyticsProps { series: Series; }

const PLATFORMS = ['youtube', 'tiktok', 'instagram', 'twitter', 'facebook'];
const PLATFORM_ICONS: Record<string, string> = { youtube: '📺', tiktok: '📱', instagram: '📸', twitter: '🐦', facebook: '👥' };

async function loadAnalytics(): Promise<AnalyticsReport | null> {
  try {
    const res = await fetch('/data/analytics/analytics-report.json');
    if (!res.ok) return null;
    return await res.json() as AnalyticsReport;
  } catch { return null; }
}

// Mock data for UI when no real analytics
function buildMockReport(series: Series): AnalyticsReport {
  const now = new Date().toISOString();
  const metrics = series.episodes.flatMap(ep =>
    PLATFORMS.map(p => {
      const seed = ep.id * 137 + p.length * 31;
      const views = 1000 + (seed % 9000);
      return {
        episodeId: ep.id, platform: p, views,
        likes: Math.floor(views * 0.08), comments: Math.floor(views * 0.012),
        shares: Math.floor(views * 0.025), watchTimeSeconds: Math.floor(views * 0.65 * 20),
        avgRetentionPct: 45 + (seed % 35), ctrPct: parseFloat((2 + (seed % 8) * 0.5).toFixed(1)),
        subscriberGain: Math.floor(views * 0.003), publishedAt: now, measuredAt: now,
      };
    })
  );
  const totalViews = metrics.reduce((s, m) => s + m.views, 0);
  return {
    generatedAt: now, totalViews,
    totalLikes: Math.floor(totalViews * 0.08),
    totalShares: Math.floor(totalViews * 0.025),
    avgRetentionPct: 62, avgCtrPct: 4.2,
    totalSubscriberGain: Math.floor(totalViews * 0.003),
    bestEpisode: 1, bestPlatform: 'tiktok', metrics,
  };
}

export function Analytics({ series }: AnalyticsProps) {
  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [isMock, setIsMock] = useState(false);

  useEffect(() => {
    loadAnalytics().then(r => {
      if (r) { setReport(r); setIsMock(false); }
      else { setReport(buildMockReport(series)); setIsMock(true); }
    });
  }, [series]);

  if (!report) return <div className={styles.empty}>Chargement…</div>;

  // Views par plateforme
  const byPlatform = PLATFORMS.map(p => ({
    platform: p,
    views: report.metrics.filter(m => m.platform === p).reduce((s, m) => s + m.views, 0),
  })).sort((a, b) => b.views - a.views);
  const maxViews = byPlatform[0]?.views ?? 1;

  // Views par épisode
  const byEpisode = series.episodes.map(ep => ({
    ep,
    views: report.metrics.filter(m => m.episodeId === ep.id).reduce((s, m) => s + m.views, 0),
  }));
  const maxEpViews = byEpisode.reduce((m, e) => Math.max(m, e.views), 1);

  return (
    <div className={styles.root}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <h2 className={styles.title}>Analytics</h2>
        {isMock && <span style={{ fontSize: 11, background: 'rgba(255,107,53,0.2)', color: '#ff6b35', padding: '2px 8px', borderRadius: 4 }}>données simulées — lancez npm run analytics</span>}
      </div>

      <div className={styles.kpiGrid}>
        <div className={styles.kpi}><div className={styles.kpiNum}>{report.totalViews.toLocaleString('fr-FR')}</div><div className={styles.kpiLabel}>Vues</div></div>
        <div className={styles.kpi}><div className={styles.kpiNum}>{report.totalLikes.toLocaleString('fr-FR')}</div><div className={styles.kpiLabel}>Likes</div></div>
        <div className={styles.kpi}><div className={styles.kpiNum}>{report.avgRetentionPct}%</div><div className={styles.kpiLabel}>Rétention</div></div>
        <div className={styles.kpi}><div className={styles.kpiNum}>{report.avgCtrPct}%</div><div className={styles.kpiLabel}>CTR</div></div>
        <div className={styles.kpi}><div className={styles.kpiNum}>+{report.totalSubscriberGain.toLocaleString('fr-FR')}</div><div className={styles.kpiLabel}>Abonnés</div></div>
        <div className={styles.kpi}><div className={styles.kpiNum}>{report.bestPlatform ?? '—'}</div><div className={styles.kpiLabel}>Best Platform</div></div>
      </div>

      <div className={styles.charts}>
        <div className={styles.chart}>
          <div className={styles.chartTitle}>Vues par plateforme</div>
          {byPlatform.map(({ platform, views }) => (
            <div key={platform} className={styles.bar}>
              <span className={styles.barLabel}>{PLATFORM_ICONS[platform]} {platform}</span>
              <div className={styles.barTrack}><div className={styles.barFill} style={{ width: `${(views / maxViews) * 100}%` }} /></div>
              <span className={styles.barValue}>{views.toLocaleString('fr-FR')}</span>
            </div>
          ))}
        </div>

        <div className={styles.chart}>
          <div className={styles.chartTitle}>Vues par épisode</div>
          {byEpisode.map(({ ep, views }) => (
            <div key={ep.id} className={styles.bar}>
              <span className={styles.barLabel}>EP{String(ep.id).padStart(2,'0')}</span>
              <div className={styles.barTrack}><div className={styles.barFill} style={{ width: `${(views / maxEpViews) * 100}%`, background: 'var(--accent)' }} /></div>
              <span className={styles.barValue}>{views.toLocaleString('fr-FR')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

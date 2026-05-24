import { useState, useEffect, useCallback } from 'react';
import type { Series } from '../../parser/types.js';
import type { PublishResult } from '../../publishing/types.js';
import styles from './Publishing.module.css';

interface PublishingProps { series: Series; }

const PLATFORMS = [
  { id: 'youtube',   icon: '📺', name: 'YouTube',   env: 'YOUTUBE_ACCESS_TOKEN' },
  { id: 'tiktok',    icon: '📱', name: 'TikTok',    env: 'TIKTOK_ACCESS_TOKEN' },
  { id: 'instagram', icon: '📸', name: 'Instagram', env: 'INSTAGRAM_ACCESS_TOKEN' },
  { id: 'twitter',   icon: '🐦', name: 'X/Twitter', env: 'TWITTER_ACCESS_TOKEN' },
  { id: 'facebook',  icon: '👥', name: 'Facebook',  env: 'FACEBOOK_ACCESS_TOKEN' },
];

async function loadPublishSessions(): Promise<PublishResult[]> {
  try {
    const dirs = await fetch('/data/publishing/').then(r => r.text()).catch(() => '');
    return [];
  } catch { return []; }
}

export function Publishing({ series }: PublishingProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set(['youtube', 'tiktok']));
  const [epId, setEpId] = useState(series.episodes[0]?.id ?? 1);
  const [results, setResults] = useState<PublishResult[]>([]);
  const [cliHint, setCliHint] = useState<string | null>(null);

  const toggle = (id: string) => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const handlePublish = () => {
    const platforms = [...selected].join(',');
    setCliHint(`EPISODE=${epId} PLATFORMS=${platforms} npm run publish`);
  };

  const handleSchedule = () => {
    const platforms = [...selected].join(',');
    setCliHint(`EPISODE=${epId} PLATFORMS=${platforms} npm run publish:scheduled`);
  };

  return (
    <div className={styles.root}>
      <h2 className={styles.title}>Publication multi-réseaux</h2>

      <div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>Plateformes</div>
        <div className={styles.platforms}>
          {PLATFORMS.map(p => (
            <div key={p.id} className={`${styles.card} ${selected.has(p.id) ? styles.selected : ''}`} onClick={() => toggle(p.id)}>
              <div className={styles.cardIcon}>{p.icon}</div>
              <div className={styles.cardName}>{p.name}</div>
              <div className={`${styles.cardStatus} ${styles.statusMock}`}>Mode mock (pas de token)</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <select
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '8px 12px', fontSize: 14 }}
          value={epId} onChange={e => setEpId(parseInt(e.target.value, 10))}
        >
          {series.episodes.map(ep => (
            <option key={ep.id} value={ep.id}>EP{String(ep.id).padStart(2,'0')} — {ep.title.replace(/^ÉPISODE\s+\d+\s*[—-]\s*/i, '')}</option>
          ))}
        </select>
        <div className={styles.actions}>
          <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={handlePublish}>🚀 Publier</button>
          <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={handleSchedule}>⏰ Programmer</button>
        </div>
      </div>

      {cliHint && (
        <div style={{ background: 'rgba(108,63,197,0.1)', border: '1px solid rgba(108,63,197,0.3)', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Commande à exécuter dans le terminal :</div>
          <code style={{ fontSize: 13, color: 'var(--primary)' }}>{cliHint}</code>
        </div>
      )}

      {results.length === 0 && (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>🚀</div>
          <p>Aucune publication enregistrée.</p>
          <p style={{ fontSize: 13, marginTop: 8 }}>Lancez <code>npm run publish</code> pour publier.</p>
        </div>
      )}
    </div>
  );
}

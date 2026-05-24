import { useState, useEffect, useCallback } from 'react';
import type { Series } from '../../parser/types.js';
import type { ExportResult } from '../../editing/exporter.js';
import styles from './FinalCut.module.css';

interface FinalCutProps {
  series: Series;
}

interface TemplateInfo {
  id: string;
  icon: string;
  name: string;
  desc: string;
  resolution: string;
}

const TEMPLATES: TemplateInfo[] = [
  { id: 'youtube', icon: '📺', name: 'YouTube',       desc: 'HD 16:9 · 30fps',    resolution: '1920×1080' },
  { id: 'tiktok',  icon: '📱', name: 'TikTok',        desc: 'Vertical · 60fps',    resolution: '1080×1920' },
  { id: 'reels',   icon: '🎞️', name: 'Reels',         desc: 'Instagram · 30fps',   resolution: '1080×1920' },
  { id: 'shorts',  icon: '⚡', name: 'Shorts',         desc: 'YouTube · 60fps',     resolution: '1080×1920' },
  { id: 'square',  icon: '⬛', name: 'Carré',          desc: 'Instagram Feed',       resolution: '1080×1080' },
];

async function loadFinalAssets(): Promise<ExportResult[]> {
  try {
    const res = await fetch('/data/final/final-assets.json');
    if (!res.ok) return [];
    return await res.json() as ExportResult[];
  } catch {
    return [];
  }
}

export function FinalCut({ series }: FinalCutProps) {
  const [selectedEpId, setSelectedEpId] = useState<number>(series.episodes[0]?.id ?? 1);
  const [selectedPlatforms, setSelectedPlatforms] = useState<Set<string>>(new Set(['youtube', 'tiktok']));
  const [status, setStatus] = useState<string | null>(null);
  const [finalAssets, setFinalAssets] = useState<ExportResult[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    loadFinalAssets().then(setFinalAssets);
  }, []);

  const togglePlatform = useCallback((id: string) => {
    setSelectedPlatforms(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleExport = useCallback(async () => {
    if (selectedPlatforms.size === 0) {
      setErrors(['Sélectionnez au moins un format.']);
      return;
    }
    setStatus(`Export EP${selectedEpId} en cours (${[...selectedPlatforms].join(', ')})…`);
    setErrors([]);

    // In-browser: just show instruction since CLI is needed
    await new Promise(r => setTimeout(r, 800));
    setStatus(null);
    setErrors([
      `L'export vidéo nécessite le CLI. Lancez dans le terminal :`,
      `npm run edit:episode -- --episode ${selectedEpId}`,
      `ou : PLATFORMS=${[...selectedPlatforms].join(',')} npm run edit:episode -- --episode ${selectedEpId}`,
    ]);
    await loadFinalAssets().then(setFinalAssets);
  }, [selectedEpId, selectedPlatforms]);

  const refresh = useCallback(() => loadFinalAssets().then(setFinalAssets), []);

  const visibleAssets = finalAssets.filter(a => a.episodeId === selectedEpId);

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <h2 className={styles.title}>Final Cut</h2>
        <span className={`${styles.ffmpegBadge} ${styles.ffmpegOff}`}>
          ⚠️ FFmpeg requis pour MP4
        </span>
      </div>

      {/* Sélecteur */}
      <div className={styles.controls}>
        <div className={styles.field}>
          <span className={styles.label}>Épisode</span>
          <select
            className={styles.select}
            value={selectedEpId}
            onChange={e => setSelectedEpId(parseInt(e.target.value, 10))}
          >
            {series.episodes.map(ep => (
              <option key={ep.id} value={ep.id}>
                EP{String(ep.id).padStart(2, '0')} — {ep.title.replace(/^ÉPISODE\s+\d+\s*[—-]\s*/i, '')}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>{selectedPlatforms.size} format(s) sélectionné(s)</span>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {selectedPlatforms.size === 0 ? 'Aucun sélectionné' : [...selectedPlatforms].join(' · ')}
          </span>
        </div>

        <button className={styles.exportBtn} onClick={handleExport}>
          🎬 Lancer l'export
        </button>
      </div>

      {/* Formats */}
      <div>
        <div className={styles.sectionTitle} style={{ marginBottom: 12 }}>Formats d'export</div>
        <div className={styles.platformGrid}>
          {TEMPLATES.map(t => (
            <div
              key={t.id}
              className={`${styles.platformCard} ${selectedPlatforms.has(t.id) ? styles.selected : ''}`}
              onClick={() => togglePlatform(t.id)}
            >
              <div className={styles.platformIcon}>{t.icon}</div>
              <div className={styles.platformName}>{t.name}</div>
              <div className={styles.platformDesc}>{t.desc}</div>
              <div className={styles.platformRes}>{t.resolution}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Statut */}
      {status && <div className={styles.status}>⚙️ {status}</div>}

      {/* Erreurs / instructions CLI */}
      {errors.length > 0 && (
        <div className={styles.errorList}>
          {errors.map((e, i) => (
            <div key={i} className={styles.errorItem}>
              {i === 0 ? '⚠️ ' : '   '}<code>{e}</code>
            </div>
          ))}
        </div>
      )}

      {/* Résultats */}
      {visibleAssets.length > 0 && (
        <div>
          <div className={styles.sectionTitle} style={{ marginBottom: 12 }}>
            Exports EP{selectedEpId} ({visibleAssets.length})
            <button
              style={{ marginLeft: 12, fontSize: 12, background: 'none', border: '1px solid var(--border)', borderRadius: 4, padding: '2px 8px', color: 'var(--text-muted)', cursor: 'pointer' }}
              onClick={refresh}
            >↻</button>
          </div>
          <div className={styles.results}>
            {visibleAssets.map((asset, i) => (
              <ExportCard key={i} asset={asset} />
            ))}
          </div>
        </div>
      )}

      {visibleAssets.length === 0 && (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🎬</div>
          <p>Aucun export pour l'épisode {selectedEpId}.</p>
          <p style={{ marginTop: 8, fontSize: 13 }}>Lancez <code>npm run edit:episode -- --episode {selectedEpId}</code></p>
        </div>
      )}
    </div>
  );
}

function ExportCard({ asset }: { asset: ExportResult }) {
  const icon = {
    youtube: '📺', tiktok: '📱', reels: '🎞️', shorts: '⚡', square: '⬛',
  }[asset.platform] ?? '🎬';

  const size = asset.fileSizeBytes
    ? asset.fileSizeBytes > 1024 * 1024
      ? `${(asset.fileSizeBytes / 1024 / 1024).toFixed(1)} Mo`
      : `${(asset.fileSizeBytes / 1024).toFixed(0)} Ko`
    : null;

  return (
    <div className={styles.resultCard}>
      <span className={styles.resultIcon}>{icon}</span>
      <div className={styles.resultInfo}>
        <div className={styles.resultTitle}>
          {asset.platform.toUpperCase()} · EP{asset.episodeId}
          {asset.durationSeconds && ` · ${asset.durationSeconds}s`}
          {size && ` · ${size}`}
        </div>
        <div className={styles.resultPath}>{asset.outputPath}</div>
      </div>
      <span className={asset.mock ? styles.mockBadge : styles.realBadge}>
        {asset.mock ? 'preview' : 'réel'}
      </span>
      {asset.outputPath.endsWith('.html') && (
        <a href={asset.outputPath.replace(/\\/g, '/')} target="_blank" rel="noopener noreferrer">
          <button className={styles.openBtn}>Ouvrir ↗</button>
        </a>
      )}
    </div>
  );
}

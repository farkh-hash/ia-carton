import { useState, useEffect } from 'react';
import type { GeneratedAsset, AssetType } from '../../providers/types.js';
import { AudioPlayer } from './AudioPlayer.js';
import styles from './AssetsView.module.css';

const TYPE_ICONS: Record<AssetType, string> = {
  image: '🖼️',
  voice: '🎙️',
  video: '🎬',
  thumbnail: '📸',
};

const FILTERS: { id: AssetType | 'all'; label: string }[] = [
  { id: 'all',       label: 'Tous' },
  { id: 'image',     label: 'Images' },
  { id: 'voice',     label: 'Voix' },
  { id: 'video',     label: 'Vidéos' },
  { id: 'thumbnail', label: 'Thumbnails' },
];

async function loadAssets(): Promise<GeneratedAsset[]> {
  try {
    const res = await fetch('/data/assets/index.json');
    if (!res.ok) return [];
    return await res.json() as GeneratedAsset[];
  } catch {
    return [];
  }
}

export function AssetsView() {
  const [assets, setAssets] = useState<GeneratedAsset[]>([]);
  const [filter, setFilter] = useState<AssetType | 'all'>('all');

  useEffect(() => {
    loadAssets().then(setAssets);
  }, []);

  const filtered = filter === 'all' ? assets : assets.filter(a => a.type === filter);
  const byType = (t: AssetType) => assets.filter(a => a.type === t).length;

  return (
    <div className={styles.root}>
      <div className={styles.stats}>
        <div className={styles.statCard}>
          <div className={styles.statNum}>{assets.length}</div>
          <div className={styles.statLabel}>Total</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNum}>{byType('image')}</div>
          <div className={styles.statLabel}>Images</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNum}>{byType('voice')}</div>
          <div className={styles.statLabel}>Voix</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNum}>{byType('video')}</div>
          <div className={styles.statLabel}>Vidéos</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNum}>{assets.filter(a => a.isPlaceholder).length}</div>
          <div className={styles.statLabel}>Placeholders</div>
        </div>
      </div>

      <div className={styles.toolbar}>
        {FILTERS.map(f => (
          <button
            key={f.id}
            className={`${styles.filterBtn} ${filter === f.id ? styles.active : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.id !== 'all' ? TYPE_ICONS[f.id as AssetType] + ' ' : ''}{f.label}
          </button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>
          {filtered.length} asset{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>📦</div>
          <p>Aucun asset généré.</p>
          <p style={{ marginTop: 8, fontSize: 13 }}>
            Lancez <code>npm run auto:produce</code> pour générer les assets.
          </p>
        </div>
      ) : (
        <div className={styles.grid}>
          {filtered.map(asset => (
            <AssetCard key={asset.id} asset={asset} />
          ))}
        </div>
      )}
    </div>
  );
}

function AssetCard({ asset }: { asset: GeneratedAsset }) {
  const label = `EP${asset.episodeId} SC${asset.sceneId} — ${asset.provider}`;

  return (
    <div className={styles.card}>
      <div className={styles.preview}>
        {asset.type === 'image' || asset.type === 'thumbnail' ? (
          asset.isPlaceholder ? (
            <span className={styles.previewPlaceholder}>{TYPE_ICONS[asset.type]}</span>
          ) : (
            <img className={styles.previewImg} src={asset.localPath} alt={asset.prompt} loading="lazy" />
          )
        ) : asset.type === 'video' ? (
          asset.isPlaceholder ? (
            <span className={styles.previewPlaceholder}>🎬</span>
          ) : (
            <video className={styles.previewImg} src={asset.localPath} muted playsInline />
          )
        ) : (
          <span className={styles.previewPlaceholder}>🎙️</span>
        )}
        {asset.isPlaceholder && <span className={styles.placeholderBadge}>placeholder</span>}
      </div>

      <div className={styles.meta}>
        <div className={styles.metaTitle}>{TYPE_ICONS[asset.type]} {label}</div>
        <div className={styles.metaSub}>{asset.prompt.slice(0, 60)}{asset.prompt.length > 60 ? '…' : ''}</div>
      </div>

      {asset.type === 'voice' && (
        <div style={{ padding: '0 12px 12px' }}>
          <AudioPlayer
            src={asset.localPath}
            label={label}
            isPlaceholder={asset.isPlaceholder}
          />
        </div>
      )}
    </div>
  );
}

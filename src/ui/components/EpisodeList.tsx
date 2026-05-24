import type { Episode } from '../../parser/types.js';
import styles from './EpisodeList.module.css';

interface Props {
  episodes: Episode[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export function EpisodeList({ episodes, selectedId, onSelect }: Props) {
  return (
    <div className={styles.list}>
      <div className={styles.heading}>Épisodes</div>
      {episodes.map(ep => (
        <button
          key={ep.id}
          className={`${styles.item} ${selectedId === ep.id ? styles.active : ''}`}
          onClick={() => onSelect(ep.id)}
        >
          <span className={styles.num}>Ép. {ep.id}</span>
          <span className={styles.epTitle}>
            {ep.title.replace(/^ÉPISODE\s+\d+\s*[—-]\s*/i, '')}
          </span>
          <span className={styles.meta}>
            {ep.scenes.length} scènes · {ep.scenes.length * 6}s
          </span>
          {ep.format === 'summary' && (
            <span className={styles.badge}>Résumé</span>
          )}
        </button>
      ))}
    </div>
  );
}

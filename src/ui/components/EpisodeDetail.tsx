import type { Episode } from '../../parser/types.js';
import { SceneCard } from './SceneCard.js';
import styles from './EpisodeDetail.module.css';

interface Props {
  episode: Episode;
}

export function EpisodeDetail({ episode }: Props) {
  return (
    <div className={styles.container}>
      <div className={styles.epHeader}>
        <h2 className={styles.epTitle}>{episode.title}</h2>
        {episode.theme && (
          <p className={styles.theme}>{episode.theme}</p>
        )}
        <div className={styles.epMeta}>
          <span>{episode.scenes.length} scènes</span>
          <span>·</span>
          <span>{episode.scenes.length * 6}s</span>
          {episode.format === 'summary' && (
            <span className={styles.badge}>Format résumé</span>
          )}
        </div>
        {episode.keyMoments && episode.keyMoments.length > 0 && (
          <div className={styles.keyMoments}>
            <div className={styles.keyLabel}>Moments clés</div>
            <ol className={styles.keyList}>
              {episode.keyMoments.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <div className={styles.grid}>
        {episode.scenes.map(scene => (
          <SceneCard key={scene.id} scene={scene} />
        ))}
      </div>
    </div>
  );
}

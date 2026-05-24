import { useState } from 'react';
import type { Scene } from '../../parser/types.js';
import { CopyButton } from './CopyButton.js';
import styles from './SceneCard.module.css';

interface Props {
  scene: Scene;
}

export function SceneCard({ scene }: Props) {
  const [activeTab, setActiveTab] = useState<'image' | 'video' | 'narration'>('image');

  const promptMap = {
    image: scene.promptImage,
    video: scene.promptVideo,
    narration: scene.narration,
  } as const;

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.badge}>Scène {scene.id}</span>
        <span className={styles.title}>{scene.title.replace(/^Scène\s+\d+\s*[—-]\s*/i, '')}</span>
        <span className={styles.time}>{scene.timeStart}s → {scene.timeEnd}s</span>
      </div>

      <div className={styles.tabs}>
        {(['image', 'video', 'narration'] as const).map(tab => (
          <button
            key={tab}
            className={`${styles.tab} ${activeTab === tab ? styles.activeTab : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'image' ? '🖼 Image' : tab === 'video' ? '🎬 Vidéo' : '🎙 Narration'}
          </button>
        ))}
      </div>

      <div className={styles.promptArea}>
        <p className={`${styles.promptText} ${activeTab === 'narration' ? styles.narration : ''}`}>
          {promptMap[activeTab] || <span className={styles.empty}>— Non disponible —</span>}
        </p>
        <CopyButton text={promptMap[activeTab]} />
      </div>

      {scene.effects.length > 0 && (
        <div className={styles.meta}>
          <span className={styles.metaLabel}>Effets</span>
          <div className={styles.tags}>
            {scene.effects.map((e, i) => <span key={i} className={styles.tag}>{e}</span>)}
          </div>
        </div>
      )}

      {scene.decor.length > 0 && (
        <div className={styles.meta}>
          <span className={styles.metaLabel}>Décor</span>
          <div className={styles.tags}>
            {scene.decor.map((d, i) => <span key={i} className={`${styles.tag} ${styles.decorTag}`}>{d}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}

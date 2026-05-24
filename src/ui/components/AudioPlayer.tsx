import { useState, useRef, useCallback } from 'react';
import styles from './AudioPlayer.module.css';

interface AudioPlayerProps {
  src: string;
  label?: string;
  isPlaceholder?: boolean;
}

export function AudioPlayer({ src, label, isPlaceholder }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const toggle = useCallback(() => {
    if (isPlaceholder) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(src);
      audioRef.current.addEventListener('timeupdate', () => {
        const a = audioRef.current;
        if (a && a.duration) setProgress((a.currentTime / a.duration) * 100);
      });
      audioRef.current.addEventListener('ended', () => { setPlaying(false); setProgress(0); });
    }
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play().catch(() => setPlaying(false));
      setPlaying(true);
    }
  }, [src, playing, isPlaceholder]);

  if (isPlaceholder) {
    return (
      <div className={styles.player}>
        <div className={styles.playBtn} style={{ opacity: 0.4, cursor: 'default' }}>🎙️</div>
        <span className={styles.placeholder}>Script texte — Générer avec ElevenLabs / XTTS</span>
      </div>
    );
  }

  return (
    <div className={styles.player}>
      <button className={styles.playBtn} onClick={toggle} title={playing ? 'Pause' : 'Lecture'}>
        {playing ? '⏸' : '▶'}
      </button>
      <div className={styles.info}>
        {label && <div className={styles.label}>{label}</div>}
        <div className={styles.progress}>
          <div className={styles.bar} style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}

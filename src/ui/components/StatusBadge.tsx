import type { SceneStatus } from '../../parser/types.js';
import { SCENE_STATUS_LABELS } from '../../parser/types.js';
import styles from './StatusBadge.module.css';

interface Props {
  status: SceneStatus;
  size?: 'sm' | 'md';
}

const STATUS_COLORS: Record<SceneStatus, string> = {
  draft: 'gray',
  prompt_ready: 'blue',
  image_generated: 'purple',
  video_generated: 'orange',
  voice_ready: 'teal',
  final_ready: 'green',
};

const STATUS_ICONS: Record<SceneStatus, string> = {
  draft: '📝',
  prompt_ready: '✍️',
  image_generated: '🖼',
  video_generated: '🎬',
  voice_ready: '🎙',
  final_ready: '✅',
};

export function StatusBadge({ status, size = 'md' }: Props) {
  return (
    <span
      className={`${styles.badge} ${styles[STATUS_COLORS[status]]} ${size === 'sm' ? styles.sm : ''}`}
    >
      <span>{STATUS_ICONS[status]}</span>
      <span>{SCENE_STATUS_LABELS[status]}</span>
    </span>
  );
}

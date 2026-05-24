import { useState, useCallback } from 'react';
import type { Series, ProductionStatus, SceneStatus } from '../../parser/types.js';
import { SCENE_STATUS_ORDER, SCENE_STATUS_LABELS } from '../../parser/types.js';
import { initProductionStatus, updateSceneStatus, computeProductionStats } from '../../production/status.js';
import { StatusBadge } from './StatusBadge.js';
import styles from './Dashboard.module.css';

interface Props {
  series: Series;
}

export function Dashboard({ series }: Props) {
  const [status, setStatus] = useState<ProductionStatus>(() =>
    initProductionStatus(series)
  );
  const [filterEp, setFilterEp] = useState<number | 'all'>('all');

  const handleStatusChange = useCallback(
    (epId: number, sceneId: number, newStatus: SceneStatus) => {
      setStatus(prev => updateSceneStatus(prev, epId, sceneId, newStatus));
    },
    []
  );

  const getSceneStatusValue = (epId: number, sceneId: number): SceneStatus => {
    return (
      status.scenes.find(s => s.episodeId === epId && s.sceneId === sceneId)?.status ?? 'draft'
    );
  };

  const stats = computeProductionStats(status);
  const totalScenes = status.scenes.length;
  const finalCount = stats.final_ready;
  const progress = totalScenes > 0 ? Math.round((finalCount / totalScenes) * 100) : 0;

  const filteredEpisodes =
    filterEp === 'all' ? series.episodes : series.episodes.filter(e => e.id === filterEp);

  const handleExportStatus = () => {
    const blob = new Blob([JSON.stringify(status, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'production-status.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.dashboard}>
      {/* Stats globales */}
      <div className={styles.statsBar}>
        <div className={styles.mainStat}>
          <div className={styles.progressRing}>
            <svg viewBox="0 0 36 36" className={styles.ringsvg}>
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="3"
              />
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="#22c55e"
                strokeWidth="3"
                strokeDasharray={`${progress}, 100`}
              />
            </svg>
            <span className={styles.ringLabel}>{progress}%</span>
          </div>
          <div>
            <div className={styles.statTitle}>Production finale</div>
            <div className={styles.statSub}>{finalCount}/{totalScenes} scènes</div>
          </div>
        </div>

        <div className={styles.statusCounts}>
          {SCENE_STATUS_ORDER.map(s => (
            <div key={s} className={styles.statusCount}>
              <StatusBadge status={s} size="sm" />
              <span className={styles.countNum}>{stats[s]}</span>
            </div>
          ))}
        </div>

        <button className={styles.exportBtn} onClick={handleExportStatus}>
          ⬇ Exporter status.json
        </button>
      </div>

      {/* Filtre épisode */}
      <div className={styles.filterBar}>
        <button
          className={`${styles.filterBtn} ${filterEp === 'all' ? styles.active : ''}`}
          onClick={() => setFilterEp('all')}
        >
          Tous
        </button>
        {series.episodes.map(ep => (
          <button
            key={ep.id}
            className={`${styles.filterBtn} ${filterEp === ep.id ? styles.active : ''}`}
            onClick={() => setFilterEp(ep.id)}
          >
            Ép. {ep.id}
          </button>
        ))}
      </div>

      {/* Table par épisode */}
      {filteredEpisodes.map(ep => {
        const epScenes = status.scenes.filter(s => s.episodeId === ep.id);
        const epDone = epScenes.filter(s => s.status === 'final_ready').length;
        const epProgress = epScenes.length > 0 ? Math.round((epDone / epScenes.length) * 100) : 0;

        return (
          <div key={ep.id} className={styles.episodeBlock}>
            <div className={styles.epHeader}>
              <div className={styles.epTitle}>{ep.title}</div>
              <div className={styles.epProgress}>
                <div className={styles.progressBar}>
                  <div className={styles.progressFill} style={{ width: `${epProgress}%` }} />
                </div>
                <span className={styles.progressText}>{epProgress}%</span>
              </div>
            </div>

            <div className={styles.sceneTable}>
              <div className={styles.tableHeader}>
                <span>Scène</span>
                <span>Durée</span>
                <span>Narration</span>
                <span>Statut</span>
                <span>Changer statut</span>
              </div>

              {ep.scenes.map(scene => {
                const currentStatus = getSceneStatusValue(ep.id, scene.id);
                const sceneLabel = scene.title.replace(/^Scène\s+\d+\s*[—-]\s*/i, '');

                return (
                  <div key={scene.id} className={styles.tableRow}>
                    <span className={styles.sceneTitle}>
                      <span className={styles.sceneNum}>{scene.id}</span>
                      {sceneLabel.slice(0, 35)}{sceneLabel.length > 35 ? '…' : ''}
                    </span>
                    <span className={styles.cellMuted}>{scene.timeStart}s→{scene.timeEnd}s</span>
                    <span className={styles.cellMuted}>
                      {scene.narration ? scene.narration.slice(0, 30) + '…' : '—'}
                    </span>
                    <span><StatusBadge status={currentStatus} size="sm" /></span>
                    <span>
                      <select
                        className={styles.statusSelect}
                        value={currentStatus}
                        onChange={e =>
                          handleStatusChange(ep.id, scene.id, e.target.value as SceneStatus)
                        }
                      >
                        {SCENE_STATUS_ORDER.map(s => (
                          <option key={s} value={s}>
                            {SCENE_STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

import { useMemo } from 'react';
import type { Series } from '../../parser/types.js';
import { validateSeries } from '../../production/validator.js';
import styles from './QualityReport.module.css';

interface Props {
  series: Series;
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div className={styles.scoreBar}>
      <div className={styles.scoreTrack}>
        <div className={styles.scoreFill} style={{ width: `${score}%`, background: color }} />
      </div>
      <span className={styles.scoreNum} style={{ color }}>{score}</span>
    </div>
  );
}

export function QualityReport({ series }: Props) {
  const report = useMemo(() => validateSeries(series), [series]);

  const globalColor =
    report.averageScore >= 80 ? '#22c55e' : report.averageScore >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className={styles.report}>
      {/* Résumé global */}
      <div className={styles.summary}>
        <div className={styles.globalScore}>
          <div className={styles.bigScore} style={{ color: globalColor }}>
            {report.averageScore}
            <span className={styles.bigScoreSub}>/100</span>
          </div>
          <div className={styles.globalLabel}>Score moyen</div>
        </div>

        <div className={styles.summaryStats}>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{report.totalScenes}</span>
            <span className={styles.statLabel}>Scènes totales</span>
          </div>
          <div className={`${styles.statItem} ${styles.green}`}>
            <span className={styles.statValue}>✅ {report.validScenes}</span>
            <span className={styles.statLabel}>Valides</span>
          </div>
          <div className={`${styles.statItem} ${report.invalidScenes > 0 ? styles.red : ''}`}>
            <span className={styles.statValue}>
              {report.invalidScenes > 0 ? `❌ ${report.invalidScenes}` : '0'}
            </span>
            <span className={styles.statLabel}>Invalides</span>
          </div>
        </div>

        <div className={styles.checks}>
          <div className={styles.checkTitle}>Critères de validation</div>
          <ul className={styles.checkList}>
            <li>⏱ Durée de 6 secondes exactes</li>
            <li>🖼 Prompt image ≥ 15 caractères</li>
            <li>🎬 Prompt vidéo ≥ 15 caractères</li>
            <li>🎙 Narration présente</li>
            <li>✨ Au moins 1 effet</li>
            <li>🏙 Au moins 1 élément de décor</li>
          </ul>
        </div>
      </div>

      {/* Par épisode */}
      {report.episodes.map(ep => (
        <div key={ep.episodeId} className={styles.epBlock}>
          <div className={styles.epHeader}>
            <div className={styles.epTitle}>{ep.episodeTitle}</div>
            <div className={styles.epStats}>
              <span>{ep.validCount}/{ep.scenes.length} valides</span>
              <ScoreBar score={ep.averageScore} />
            </div>
          </div>

          <div className={styles.sceneList}>
            {ep.scenes.map(scene => (
              <div
                key={scene.sceneId}
                className={`${styles.sceneRow} ${!scene.isValid ? styles.invalid : ''}`}
              >
                <div className={styles.sceneLeft}>
                  <span className={styles.sceneBadge}>
                    {scene.isValid ? '✅' : '❌'} Scène {scene.sceneId}
                  </span>
                  <ScoreBar score={scene.score} />
                </div>

                <div className={styles.sceneIssues}>
                  {scene.errors.map((e, i) => (
                    <div key={i} className={styles.error}>❌ {e}</div>
                  ))}
                  {scene.warnings.map((w, i) => (
                    <div key={i} className={styles.warning}>⚠️ {w}</div>
                  ))}
                  {scene.errors.length === 0 && scene.warnings.length === 0 && (
                    <div className={styles.ok}>Tous les critères validés</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

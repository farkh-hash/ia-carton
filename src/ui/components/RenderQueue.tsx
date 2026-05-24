import { useState, useEffect, useCallback } from 'react';
import type { QueueState, Job, JobStatus } from '../../queue/types.js';
import styles from './RenderQueue.module.css';

const STATUS_ICONS: Record<JobStatus, string> = {
  pending:    '⏳',
  processing: '⚙️',
  completed:  '✅',
  failed:     '❌',
};

const STATUS_LABELS: Record<JobStatus, string> = {
  pending:    'En attente',
  processing: 'En cours',
  completed:  'Terminé',
  failed:     'Échoué',
};

async function fetchQueueState(): Promise<QueueState | null> {
  try {
    const res = await fetch('/data/queue/queue.json');
    if (!res.ok) return null;
    return await res.json() as QueueState;
  } catch {
    return null;
  }
}

export function RenderQueue() {
  const [state, setState] = useState<QueueState | null>(null);
  const [filter, setFilter] = useState<JobStatus | 'all'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    const data = await fetchQueueState();
    setState(data);
    setRefreshing(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const jobs: Job[] = state?.jobs ?? [];
  const filtered = filter === 'all' ? jobs : jobs.filter(j => j.status === filter);
  const stats = state?.stats;

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <h2 className={styles.title}>File de rendu</h2>
        <div className={styles.actions}>
          <button className={styles.btn} onClick={refresh} disabled={refreshing}>
            {refreshing ? '…' : '↻ Rafraîchir'}
          </button>
        </div>
      </div>

      {stats && (
        <div className={styles.statsRow}>
          <span className={`${styles.pill} ${styles.pillPending}`}
            style={{ cursor: 'pointer' }} onClick={() => setFilter(filter === 'pending' ? 'all' : 'pending')}>
            ⏳ {stats.pending} en attente
          </span>
          <span className={`${styles.pill} ${styles.pillProcessing}`}
            style={{ cursor: 'pointer' }} onClick={() => setFilter(filter === 'processing' ? 'all' : 'processing')}>
            ⚙️ {stats.processing} en cours
          </span>
          <span className={`${styles.pill} ${styles.pillCompleted}`}
            style={{ cursor: 'pointer' }} onClick={() => setFilter(filter === 'completed' ? 'all' : 'completed')}>
            ✅ {stats.completed} terminés
          </span>
          <span className={`${styles.pill} ${styles.pillFailed}`}
            style={{ cursor: 'pointer' }} onClick={() => setFilter(filter === 'failed' ? 'all' : 'failed')}>
            ❌ {stats.failed} échoués
          </span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className={styles.empty}>
          {state === null
            ? 'Aucun fichier queue.json trouvé. Lancez npm run auto:produce.'
            : filter === 'all' ? 'Queue vide.' : `Aucun job ${filter}.`
          }
        </div>
      ) : (
        <div className={styles.table}>
          <div className={styles.tableHead}>
            <span>Job ID</span>
            <span>Type</span>
            <span>Statut</span>
            <span>Retries</span>
            <span></span>
          </div>
          {filtered.slice(0, 100).map(job => (
            <JobRow key={job.id} job={job} />
          ))}
          {filtered.length > 100 && (
            <div style={{ padding: '10px 16px', fontSize: 12, color: 'var(--text-muted)' }}>
              … et {filtered.length - 100} autres jobs
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function JobRow({ job }: { job: Job }) {
  return (
    <div className={styles.row}>
      <div>
        <code style={{ fontSize: 11, color: 'var(--text-muted)' }}>{job.id.slice(0, 12)}…</code>
        {job.error && <div className={styles.error}>{job.error}</div>}
      </div>
      <span style={{ textTransform: 'capitalize' }}>{job.type}</span>
      <span>
        <span className={`${styles.statusBadge} ${styles[job.status]}`}>
          {STATUS_ICONS[job.status]} {STATUS_LABELS[job.status]}
        </span>
      </span>
      <span style={{ color: 'var(--text-muted)' }}>{job.retries}/{job.maxRetries}</span>
      <span>
        {job.status === 'failed' && (
          <button className={styles.retryBtn} title="Relancer">↻</button>
        )}
      </span>
    </div>
  );
}

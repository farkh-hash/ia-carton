import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { QueueManager } from '../src/queue/index.js';

const TEST_DIR = 'tests/fixtures/queue-test';
const TEST_FILE = join(TEST_DIR, 'queue.json');

function makeQueue() {
  return new QueueManager(TEST_FILE);
}

describe('QueueManager', () => {
  beforeEach(() => {
    mkdirSync(TEST_DIR, { recursive: true });
    if (existsSync(TEST_FILE)) rmSync(TEST_FILE);
  });

  afterEach(() => {
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
  });

  it('démarre vide', () => {
    const q = makeQueue();
    expect(q.getStats().total).toBe(0);
    expect(q.getJobs()).toHaveLength(0);
  });

  it('addJob crée un job pending', () => {
    const q = makeQueue();
    const job = q.addJob('image', { prompt: 'test' });
    expect(job.status).toBe('pending');
    expect(job.type).toBe('image');
    expect(job.id).toBeTruthy();
  });

  it('getStats compte correctement', () => {
    const q = makeQueue();
    q.addJob('image', {});
    q.addJob('voice', {});
    q.addJob('video', {});
    const stats = q.getStats();
    expect(stats.pending).toBe(3);
    expect(stats.total).toBe(3);
  });

  it('getNextPending retourne le job de plus haute priorité', () => {
    const q = makeQueue();
    q.addJob('image', { scene: 1 }, 0);
    q.addJob('voice', { scene: 1 }, 5);
    const next = q.getNextPending();
    expect(next?.type).toBe('voice');
  });

  it('markProcessing change le statut', () => {
    const q = makeQueue();
    const job = q.addJob('image', {});
    q.markProcessing(job.id);
    expect(q.getJobs('processing')).toHaveLength(1);
    expect(q.getJobs('pending')).toHaveLength(0);
  });

  it('completeJob met le statut completed avec résultat', () => {
    const q = makeQueue();
    const job = q.addJob('thumbnail', {});
    q.markProcessing(job.id);
    q.completeJob(job.id, { path: '/some/file.svg' });
    expect(q.getJobs('completed')).toHaveLength(1);
    const completed = q.getJobs('completed')[0];
    expect(completed?.result).toEqual({ path: '/some/file.svg' });
  });

  it('failJob avec retries disponibles remet en pending', () => {
    const q = makeQueue();
    const job = q.addJob('image', {}, 0, 3);
    q.markProcessing(job.id);
    q.failJob(job.id, 'network error');
    expect(q.getJobs('pending')).toHaveLength(1);
    expect(q.getJobs('pending')[0]?.retries).toBe(1);
  });

  it('failJob sans retries restants marque failed', () => {
    const q = makeQueue();
    const job = q.addJob('image', {}, 0, 0);
    q.markProcessing(job.id);
    q.failJob(job.id, 'fatal');
    expect(q.getJobs('failed')).toHaveLength(1);
  });

  it('retry remet un job failed en pending', () => {
    const q = makeQueue();
    const job = q.addJob('voice', {}, 0, 0);
    q.markProcessing(job.id);
    q.failJob(job.id, 'err');
    q.retry(job.id);
    const pending = q.getJobs('pending');
    expect(pending).toHaveLength(1);
    expect(pending[0]?.retries).toBe(0);
  });

  it('retryAll remet tous les failed en pending', () => {
    const q = makeQueue();
    for (let i = 0; i < 3; i++) {
      const j = q.addJob('image', {}, 0, 0);
      q.markProcessing(j.id);
      q.failJob(j.id, 'err');
    }
    const n = q.retryAll();
    expect(n).toBe(3);
    expect(q.getStats().pending).toBe(3);
    expect(q.getStats().failed).toBe(0);
  });

  it('clearCompleted supprime seulement les terminés', () => {
    const q = makeQueue();
    const j1 = q.addJob('image', {});
    const j2 = q.addJob('voice', {});
    q.completeJob(j1.id, {});
    const n = q.clearCompleted();
    expect(n).toBe(1);
    expect(q.getStats().total).toBe(1);
    expect(q.getJobs('pending')).toHaveLength(1);
  });

  it('clearAll vide toute la queue', () => {
    const q = makeQueue();
    q.addJob('image', {});
    q.addJob('voice', {});
    q.clearAll();
    expect(q.getStats().total).toBe(0);
  });

  it('persiste les jobs sur disque et les recharge', () => {
    const q1 = makeQueue();
    q1.addJob('video', { ep: 1 });
    q1.addJob('thumbnail', { ep: 2 });

    const q2 = makeQueue();
    expect(q2.getStats().total).toBe(2);
    expect(q2.getJobs('pending')).toHaveLength(2);
  });

  it('récupère les jobs processing au redémarrage', () => {
    const q1 = makeQueue();
    const job = q1.addJob('image', {});
    q1.markProcessing(job.id);

    const q2 = makeQueue();
    expect(q2.getJobs('processing')).toHaveLength(0);
    expect(q2.getJobs('pending')).toHaveLength(1);
  });

  it('getState retourne stats et updatedAt', () => {
    const q = makeQueue();
    q.addJob('image', {});
    const state = q.getState();
    expect(state.stats.total).toBe(1);
    expect(state.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('filtre les jobs par statut', () => {
    const q = makeQueue();
    const j1 = q.addJob('image', {});
    const j2 = q.addJob('voice', {});
    q.markProcessing(j1.id);
    expect(q.getJobs('processing')).toHaveLength(1);
    expect(q.getJobs('pending')).toHaveLength(1);
  });
});

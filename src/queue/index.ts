import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import type { Job, JobType, JobStatus, QueueState, QueueStats } from './types.js';

const QUEUE_DIR = 'data/queue';
const QUEUE_FILE = join(QUEUE_DIR, 'queue.json');

function ensureDir(): void {
  mkdirSync(QUEUE_DIR, { recursive: true });
}

function computeStats(jobs: Job[]): QueueStats {
  const counts = { pending: 0, processing: 0, completed: 0, failed: 0 };
  for (const j of jobs) counts[j.status]++;
  return { ...counts, total: jobs.length };
}

export class QueueManager {
  private jobs: Job[] = [];

  constructor(private readonly queueFile = QUEUE_FILE) {
    this.load();
  }

  private load(): void {
    try {
      if (existsSync(this.queueFile)) {
        const raw = readFileSync(this.queueFile, 'utf-8');
        const state = JSON.parse(raw) as QueueState;
        this.jobs = state.jobs;
        // Remettre les jobs "processing" en "pending" (crash recovery)
        this.jobs = this.jobs.map(j =>
          j.status === 'processing' ? { ...j, status: 'pending' as JobStatus } : j
        );
      }
    } catch {
      this.jobs = [];
    }
  }

  private save(): void {
    ensureDir();
    const state: QueueState = {
      jobs: this.jobs,
      stats: computeStats(this.jobs),
      updatedAt: new Date().toISOString(),
    };
    writeFileSync(this.queueFile, JSON.stringify(state, null, 2), 'utf-8');
  }

  addJob<T>(type: JobType, payload: T, priority = 0, maxRetries = 3): Job<T> {
    const job: Job<T> = {
      id: randomUUID(),
      type,
      status: 'pending',
      payload,
      retries: 0,
      maxRetries,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      priority,
    };
    this.jobs.push(job);
    this.save();
    return job;
  }

  getNextPending(): Job | undefined {
    return [...this.jobs]
      .filter(j => j.status === 'pending')
      .sort((a, b) => b.priority - a.priority || a.createdAt.localeCompare(b.createdAt))[0];
  }

  markProcessing(id: string): void {
    this.updateJob(id, { status: 'processing' });
  }

  completeJob(id: string, result: unknown): void {
    this.updateJob(id, { status: 'completed', result });
  }

  failJob(id: string, error: string): void {
    const job = this.jobs.find(j => j.id === id);
    if (!job) return;
    if (job.retries < job.maxRetries) {
      this.updateJob(id, { status: 'pending', retries: job.retries + 1, error });
    } else {
      this.updateJob(id, { status: 'failed', error });
    }
  }

  retry(id: string): void {
    const job = this.jobs.find(j => j.id === id);
    if (!job || job.status !== 'failed') return;
    this.updateJob(id, { status: 'pending', retries: 0, error: undefined });
  }

  retryAll(): number {
    const failed = this.jobs.filter(j => j.status === 'failed');
    failed.forEach(j => this.retry(j.id));
    return failed.length;
  }

  getStats(): QueueStats {
    return computeStats(this.jobs);
  }

  getJobs(status?: JobStatus): Job[] {
    return status ? this.jobs.filter(j => j.status === status) : [...this.jobs];
  }

  clearCompleted(): number {
    const before = this.jobs.length;
    this.jobs = this.jobs.filter(j => j.status !== 'completed');
    this.save();
    return before - this.jobs.length;
  }

  clearAll(): void {
    this.jobs = [];
    this.save();
  }

  private updateJob(id: string, patch: Partial<Job>): void {
    this.jobs = this.jobs.map(j =>
      j.id === id ? { ...j, ...patch, updatedAt: new Date().toISOString() } : j
    );
    this.save();
  }

  getState(): QueueState {
    return {
      jobs: this.jobs,
      stats: computeStats(this.jobs),
      updatedAt: new Date().toISOString(),
    };
  }
}

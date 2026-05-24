export type JobType = 'image' | 'voice' | 'video' | 'thumbnail';
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Job<T = unknown> {
  id: string;
  type: JobType;
  status: JobStatus;
  payload: T;
  result?: unknown;
  error?: string;
  retries: number;
  maxRetries: number;
  createdAt: string;
  updatedAt: string;
  priority: number;
}

export interface QueueStats {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  total: number;
}

export interface QueueState {
  jobs: Job[];
  stats: QueueStats;
  updatedAt: string;
}

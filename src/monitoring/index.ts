import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';
import type { GeneratedAsset } from '../providers/types.js';

const OUTPUT_DIR = 'data/output';

export interface RenderSession {
  id: string;
  startedAt: string;
  completedAt?: string;
  provider: string;
  type: 'image' | 'voice' | 'video' | 'thumbnail' | 'full';
  totalJobs: number;
  completedJobs: number;
  failedJobs: number;
  assets: GeneratedAsset[];
  errors: string[];
}

export interface FailedRender {
  jobId: string;
  type: string;
  episodeId: number;
  sceneId: number;
  provider: string;
  error: string;
  failedAt: string;
  retries: number;
}

export function createSession(type: RenderSession['type'], provider: string, totalJobs: number): RenderSession {
  return {
    id: `session-${Date.now()}`,
    startedAt: new Date().toISOString(),
    provider,
    type,
    totalJobs,
    completedJobs: 0,
    failedJobs: 0,
    assets: [],
    errors: [],
  };
}

export function saveRenderReport(session: RenderSession): string {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const filePath = join(OUTPUT_DIR, 'render-report.json');
  const completed = { ...session, completedAt: session.completedAt ?? new Date().toISOString() };
  writeFileSync(filePath, JSON.stringify(completed, null, 2), 'utf-8');
  return filePath;
}

export function appendFailedRender(failed: FailedRender): string {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const filePath = join(OUTPUT_DIR, 'failed-renders.json');
  const existing: FailedRender[] = loadFailedRenders();
  existing.push(failed);
  writeFileSync(filePath, JSON.stringify(existing, null, 2), 'utf-8');
  return filePath;
}

export function loadFailedRenders(): FailedRender[] {
  const filePath = join(OUTPUT_DIR, 'failed-renders.json');
  try {
    if (!existsSync(filePath)) return [];
    return JSON.parse(readFileSync(filePath, 'utf-8')) as FailedRender[];
  } catch {
    return [];
  }
}

export function loadRenderReport(): RenderSession | null {
  const filePath = join(OUTPUT_DIR, 'render-report.json');
  try {
    if (!existsSync(filePath)) return null;
    return JSON.parse(readFileSync(filePath, 'utf-8')) as RenderSession;
  } catch {
    return null;
  }
}

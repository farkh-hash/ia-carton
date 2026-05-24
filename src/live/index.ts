import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { EventEmitter } from 'events';

const LIVE_DIR = 'data/live';
const STATUS_FILE = join(LIVE_DIR, 'status.json');

export type LiveEventType =
  | 'render'
  | 'render:start' | 'render:progress' | 'render:done' | 'render:error'
  | 'upload:start' | 'upload:progress' | 'upload:done' | 'upload:error'
  | 'publish:start' | 'publish:done' | 'publish:error'
  | 'log';

export interface LiveEvent {
  type: LiveEventType;
  timestamp: string;
  episodeId?: number;
  platform?: string;
  progress?: number;
  message?: string;
  error?: string;
  meta?: Record<string, unknown>;
}

export interface LiveStatus {
  updatedAt: string;
  activeTask: string | null;
  progress: number;
  recentEvents: LiveEvent[];
  isRunning: boolean;
}

// Singleton event emitter — partagé dans le process Node.js
export const liveEmitter = new EventEmitter();

export function emitLiveEvent(event: Omit<LiveEvent, 'timestamp'>): void {
  const full: LiveEvent = { ...event, timestamp: new Date().toISOString() };
  liveEmitter.emit('event', full);
  liveEmitter.emit(event.type, full);
  persistEvent(full);
}

export function renderProgress(episodeId: number, scenesDone: number, totalScenes: number): void {
  const progress = Math.round((scenesDone / Math.max(totalScenes, 1)) * 100);
  emitLiveEvent({
    type: 'render:progress',
    episodeId,
    progress,
    message: `Scène ${scenesDone}/${totalScenes}`,
  });
}

export function uploadProgress(episodeId: number, platform: string, bytesUploaded: number, totalBytes: number): void {
  const progress = totalBytes > 0 ? Math.round((bytesUploaded / totalBytes) * 100) : 0;
  emitLiveEvent({
    type: 'upload:progress',
    episodeId,
    platform,
    progress,
    message: `${Math.round(bytesUploaded / 1024)}Ko / ${Math.round(totalBytes / 1024)}Ko`,
  });
}

export function publishProgress(episodeId: number, platform: string, done: number, total: number): void {
  const progress = Math.round((done / Math.max(total, 1)) * 100);
  emitLiveEvent({ type: 'publish:start', episodeId, platform, progress, message: `${done}/${total}` });
}

export function logLive(message: string, episodeId?: number): void {
  emitLiveEvent({ type: 'log', message, episodeId });
}

function persistEvent(event: LiveEvent): void {
  try {
    mkdirSync(LIVE_DIR, { recursive: true });
    const status = loadLiveStatus();
    status.recentEvents = [event, ...status.recentEvents].slice(0, 50);
    status.updatedAt = event.timestamp;
    if (event.progress !== undefined) status.progress = event.progress;
    if (event.type.endsWith(':start')) { status.isRunning = true; status.activeTask = event.type.split(':')[0] ?? null; }
    if (event.type.endsWith(':done') || event.type.endsWith(':error')) { status.isRunning = false; status.progress = 100; }
    writeFileSync(STATUS_FILE, JSON.stringify(status, null, 2), 'utf-8');
  } catch { /* non-blocking */ }
}

export function loadLiveStatus(): LiveStatus {
  try {
    if (!existsSync(STATUS_FILE)) return { updatedAt: new Date().toISOString(), activeTask: null, progress: 0, recentEvents: [], isRunning: false };
    return JSON.parse(readFileSync(STATUS_FILE, 'utf-8')) as LiveStatus;
  } catch {
    return { updatedAt: new Date().toISOString(), activeTask: null, progress: 0, recentEvents: [], isRunning: false };
  }
}

export function resetLiveStatus(): void {
  mkdirSync(LIVE_DIR, { recursive: true });
  const status: LiveStatus = { updatedAt: new Date().toISOString(), activeTask: null, progress: 0, recentEvents: [], isRunning: false };
  writeFileSync(STATUS_FILE, JSON.stringify(status, null, 2), 'utf-8');
}

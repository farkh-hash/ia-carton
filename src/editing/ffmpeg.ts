import { spawnSync, execSync } from 'child_process';

let _available: boolean | undefined;

export function isFFmpegAvailable(): boolean {
  if (_available !== undefined) return _available;
  try {
    const result = spawnSync('ffmpeg', ['-version'], { timeout: 5000, windowsHide: true });
    _available = result.status === 0;
  } catch {
    _available = false;
  }
  return _available;
}

export function resetFFmpegCache(): void {
  _available = undefined;
}

export interface FFmpegResult {
  success: boolean;
  mock: boolean;
  error?: string;
  command?: string;
}

export function runFFmpeg(args: string[]): FFmpegResult {
  if (!isFFmpegAvailable()) {
    return { success: false, mock: true, error: 'FFmpeg non disponible — mode mock activé' };
  }
  const cmd = `ffmpeg -y ${args.map(a => (a.includes(' ') ? `"${a}"` : a)).join(' ')}`;
  try {
    execSync(cmd, { stdio: 'pipe', timeout: 300_000 });
    return { success: true, mock: false, command: cmd };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    return { success: false, mock: false, error };
  }
}

export function getFFmpegVersion(): string | null {
  try {
    const out = execSync('ffmpeg -version', { encoding: 'utf-8', stdio: 'pipe', timeout: 5000 });
    const match = out.match(/ffmpeg version (\S+)/);
    return match?.[1] ?? 'unknown';
  } catch {
    return null;
  }
}

import { writeFileSync, readFileSync, mkdirSync, existsSync, statSync } from 'fs';
import { join } from 'path';
import { isFFmpegAvailable, runFFmpeg } from './ffmpeg.js';
import { buildFFmpegArgs, getTemplate } from '../templates/index.js';
import type { EpisodeTimeline } from './timeline.js';
import type { PlatformId } from '../templates/types.js';

export const FINAL_DIR = 'data/final';

export interface ExportResult {
  episodeId: number;
  platform: PlatformId;
  outputPath: string;
  mock: boolean;
  success: boolean;
  durationSeconds?: number;
  fileSizeBytes?: number;
  error?: string;
  exportedAt: string;
}

export interface EditReport {
  episodeId: number;
  title: string;
  startedAt: string;
  completedAt: string;
  exports: ExportResult[];
  totalDuration: number;
  sceneCount: number;
  hasSubtitles: boolean;
  hasIntroOutro: boolean;
  allMock: boolean;
}

export function exportEpisode(
  mergedVideoPath: string,
  timeline: EpisodeTimeline,
  platform: PlatformId,
  outputDir: string
): ExportResult {
  mkdirSync(outputDir, { recursive: true });
  const epNum = String(timeline.episodeId).padStart(2, '0');
  const template = getTemplate(platform);
  const outputPath = join(outputDir, `episode-${epNum}-${platform}.mp4`);
  const now = new Date().toISOString();

  if (!isFFmpegAvailable() || !existsSync(mergedVideoPath)) {
    return writeMockExport(timeline, platform, outputDir, epNum, now);
  }

  const args = buildFFmpegArgs(template, mergedVideoPath, outputPath);
  const result = runFFmpeg(args);

  if (!result.success) {
    return writeMockExport(timeline, platform, outputDir, epNum, now, result.error);
  }

  const fileSizeBytes = existsSync(outputPath) ? statSync(outputPath).size : 0;
  return {
    episodeId: timeline.episodeId,
    platform,
    outputPath,
    mock: false,
    success: true,
    durationSeconds: timeline.totalDuration,
    fileSizeBytes,
    exportedAt: now,
  };
}

function writeMockExport(
  timeline: EpisodeTimeline,
  platform: PlatformId,
  outputDir: string,
  epNum: string,
  now: string,
  error?: string
): ExportResult {
  const template = getTemplate(platform);
  const outputPath = join(outputDir, `episode-${epNum}-${platform}-preview.html`);

  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Export Preview EP${timeline.episodeId} — ${platform}</title>
<style>
  body { background:#111; color:#eee; font-family:sans-serif; padding:24px; max-width:900px; }
  h1 { font-size:22px; } .badge { background:#ff6b35; color:white; padding:2px 8px;
    border-radius:4px; font-size:11px; margin-left:8px; }
  .info { background:#1a1a2e; border:1px solid #333; border-radius:10px; padding:16px; margin:16px 0; }
  .row { display:flex; justify-content:space-between; padding:4px 0;
    border-bottom:1px solid #222; font-size:14px; }
  .row:last-child { border:none; }
  .key { color:#888; } .val { color:#fff; font-weight:600; }
  .scenes { display:flex; gap:12px; flex-wrap:wrap; margin-top:16px; }
  .scene { background:#0d0d1a; border:1px solid #2a2a4a; border-radius:8px;
    padding:10px; width:160px; font-size:12px; }
  .st { font-weight:bold; color:#6c3fc5; margin-bottom:4px; }
</style></head>
<body>
  <h1>EP${timeline.episodeId} — ${platform.toUpperCase()} <span class="badge">MOCK</span></h1>
  <div class="info">
    <div class="row"><span class="key">Résolution</span><span class="val">${template.width}×${template.height}</span></div>
    <div class="row"><span class="key">FPS</span><span class="val">${template.fps}</span></div>
    <div class="row"><span class="key">Durée</span><span class="val">${timeline.totalDuration}s</span></div>
    <div class="row"><span class="key">Scènes</span><span class="val">${timeline.clips.length}</span></div>
    <div class="row"><span class="key">Bitrate vidéo</span><span class="val">${template.videoBitrate}</span></div>
    <div class="row"><span class="key">FFmpeg</span><span class="val" style="color:#f56565">Non disponible</span></div>
    ${error ? `<div class="row"><span class="key">Erreur</span><span class="val" style="color:#f56565">${error}</span></div>` : ''}
  </div>
  <div class="scenes">
    ${timeline.clips.map(c => `
      <div class="scene">
        <div class="st">Scène ${c.sceneId}</div>
        <div>${c.duration}s — ${c.startTime}s→${c.startTime + c.duration}s</div>
        ${c.subtitleText ? `<div style="color:#888;margin-top:4px;font-style:italic">${c.subtitleText.slice(0, 50)}…</div>` : ''}
      </div>`).join('')}
  </div>
</body></html>`;

  writeFileSync(outputPath, html, 'utf-8');
  return {
    episodeId: timeline.episodeId,
    platform,
    outputPath,
    mock: true,
    success: true,
    durationSeconds: timeline.totalDuration,
    fileSizeBytes: 0,
    error,
    exportedAt: now,
  };
}

export function saveEditReport(report: EditReport): string {
  mkdirSync(FINAL_DIR, { recursive: true });
  const epNum = String(report.episodeId).padStart(2, '0');
  const path = join(FINAL_DIR, `edit-report-ep${epNum}.json`);
  writeFileSync(path, JSON.stringify(report, null, 2), 'utf-8');
  return path;
}

export function saveFinalAssets(exports: ExportResult[]): string {
  mkdirSync(FINAL_DIR, { recursive: true });
  const path = join(FINAL_DIR, 'final-assets.json');
  let existing: ExportResult[] = [];
  try {
    if (existsSync(path)) existing = JSON.parse(readFileSync(path, 'utf-8')) as ExportResult[];
  } catch { /* empty */ }
  const merged = [...existing.filter(e => !exports.some(n => n.episodeId === e.episodeId && n.platform === e.platform)), ...exports];
  writeFileSync(path, JSON.stringify(merged, null, 2), 'utf-8');
  return path;
}

export function generatePublishingChecklist(
  timeline: EpisodeTimeline,
  exports: ExportResult[],
  outputDir: string
): string {
  mkdirSync(outputDir, { recursive: true });
  const epNum = String(timeline.episodeId).padStart(2, '0');
  const path = join(outputDir, `publishing-checklist-ep${epNum}.md`);
  const hasYoutube = exports.some(e => e.platform === 'youtube' && e.success);
  const hasShort = exports.some(e => (e.platform === 'tiktok' || e.platform === 'shorts') && e.success);
  const hasMock = exports.some(e => e.mock);

  const check = (ok: boolean) => ok ? '✅' : '⬜';

  const md = `# Checklist Publication — Épisode ${timeline.episodeId}

> Généré le ${new Date().toLocaleDateString('fr-FR')}

## Exports vidéo

${check(hasYoutube)} Export YouTube (1920×1080) ${hasYoutube && !hasMock ? '' : '← nécessite FFmpeg'}
${check(hasShort)} Export Short/Reel (1080×1920)
${check(exports.some(e => e.platform === 'square'))} Export Carré (1080×1080)

## Qualité

${check(timeline.totalDuration >= 25 && timeline.totalDuration <= 35)} Durée ≈ 30s (actuel : ${timeline.totalDuration}s)
${check(timeline.clips.length === 5)} 5 scènes présentes (actuel : ${timeline.clips.length})
${check(timeline.hasAllAudio)} Audio/voix-off sur toutes les scènes
${check(!timeline.missingScenes.length)} Aucune scène manquante

## Contenu à préparer

⬜ Titre YouTube (60 chars max)
⬜ Description avec timestamps
⬜ Tags (30 tags max)
⬜ Thumbnail uploadée
⬜ Sous-titres SRT/VTT

## Publication

⬜ Programmer la publication YouTube
⬜ Poster sur TikTok / Reels / Shorts
⬜ Partager sur réseaux sociaux

---
*Généré par saphir-pipeline v4.0.0*
`;

  writeFileSync(path, md, 'utf-8');
  return path;
}

export function validateEpisodeExport(timeline: EpisodeTimeline, exports: ExportResult[]): string[] {
  const errors: string[] = [];
  if (timeline.totalDuration < 25 || timeline.totalDuration > 35) {
    errors.push(`Durée invalide : ${timeline.totalDuration}s (attendu 25-35s)`);
  }
  if (timeline.clips.length !== 5) {
    errors.push(`Nombre de scènes incorrect : ${timeline.clips.length} (attendu 5)`);
  }
  if (!timeline.hasAllAudio) {
    errors.push(`Audio manquant sur les scènes : ${timeline.clips.filter(c => c.isAudioPlaceholder).map(c => c.sceneId).join(', ')}`);
  }
  if (timeline.missingScenes.length > 0) {
    errors.push(`Scènes sans vidéo ni image : ${timeline.missingScenes.join(', ')}`);
  }
  const failedExports = exports.filter(e => !e.success);
  if (failedExports.length > 0) {
    errors.push(`Exports échoués : ${failedExports.map(e => e.platform).join(', ')}`);
  }
  return errors;
}

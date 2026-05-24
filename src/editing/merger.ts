import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { isFFmpegAvailable, runFFmpeg } from './ffmpeg.js';
import { buildConcatManifest } from './timeline.js';
import type { EpisodeTimeline, SceneClip } from './timeline.js';

export interface MergeResult {
  outputPath: string;
  mock: boolean;
  success: boolean;
  error?: string;
}

export function mergeSceneVideos(timeline: EpisodeTimeline, outputDir: string): MergeResult {
  mkdirSync(outputDir, { recursive: true });
  const epNum = String(timeline.episodeId).padStart(2, '0');
  const clipsWithVideo = timeline.clips.filter(c => c.videoPath && existsSync(c.videoPath));

  if (!isFFmpegAvailable() || clipsWithVideo.length === 0) {
    return writeMockMerge(timeline, outputDir, epNum);
  }

  const manifestPath = join(outputDir, `concat-ep${epNum}.txt`);
  writeFileSync(manifestPath, buildConcatManifest(timeline.clips), 'utf-8');
  const outputPath = join(outputDir, `episode-${epNum}-merged.mp4`);

  const result = runFFmpeg([
    '-f', 'concat', '-safe', '0',
    '-i', manifestPath,
    '-c', 'copy',
    outputPath,
  ]);

  if (!result.success) {
    return writeMockMerge(timeline, outputDir, epNum, result.error);
  }

  return { outputPath, mock: false, success: true };
}

function writeMockMerge(
  timeline: EpisodeTimeline,
  outputDir: string,
  epNum: string,
  error?: string
): MergeResult {
  const outputPath = join(outputDir, `episode-${epNum}-preview.html`);
  const html = buildAnimaticHtml(timeline);
  writeFileSync(outputPath, html, 'utf-8');
  return { outputPath, mock: true, success: true, error };
}

function buildAnimaticHtml(timeline: EpisodeTimeline): string {
  const sceneCards = timeline.clips.map((clip, i) => `
    <div class="scene">
      <div class="scene-num">Scène ${clip.sceneId}</div>
      <div class="scene-preview">
        ${clip.imagePath
          ? `<img src="${clip.imagePath.replace(/\\/g, '/')}" alt="scene ${clip.sceneId}" />`
          : `<div class="no-image">🎬 ${clip.sceneTitle ?? `Scène ${clip.sceneId}`}</div>`}
      </div>
      <div class="scene-time">${clip.startTime}s — ${clip.startTime + clip.duration}s (${clip.duration}s)</div>
      ${clip.subtitleText ? `<div class="subtitle">${clip.subtitleText}</div>` : ''}
    </div>`).join('');

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Animatic EP${timeline.episodeId}</title>
<style>
  body { background:#111; color:#eee; font-family:sans-serif; padding:24px; }
  h1 { font-size:24px; margin-bottom:4px; }
  .meta { color:#888; font-size:14px; margin-bottom:24px; }
  .timeline { display:flex; gap:16px; flex-wrap:wrap; }
  .scene { background:#1a1a2e; border:1px solid #333; border-radius:10px; width:280px; overflow:hidden; }
  .scene-num { background:#6c3fc5; color:white; padding:6px 12px; font-size:13px; font-weight:bold; }
  .scene-preview { height:158px; overflow:hidden; background:#000; display:flex; align-items:center; justify-content:center; }
  .scene-preview img { width:100%; height:100%; object-fit:cover; }
  .no-image { color:#444; font-size:40px; }
  .scene-time { padding:6px 12px; font-size:11px; color:#888; }
  .subtitle { padding:0 12px 10px; font-size:13px; color:#aaa; font-style:italic; }
  .mock-badge { display:inline-block; background:#ff6b35; color:white; padding:2px 8px;
    border-radius:4px; font-size:11px; margin-left:8px; vertical-align:middle; }
</style></head>
<body>
  <h1>Épisode ${timeline.episodeId} — ${timeline.title} <span class="mock-badge">ANIMATIC</span></h1>
  <div class="meta">Durée totale : ${timeline.totalDuration}s · ${timeline.clips.length} scènes · FFmpeg requis pour export vidéo réel</div>
  <div class="timeline">${sceneCards}</div>
</body></html>`;
}

export function attachVoiceover(
  videoPath: string,
  audioPath: string,
  outputPath: string,
  audioVolume = 1.0
): MergeResult {
  if (!isFFmpegAvailable() || !existsSync(videoPath) || !existsSync(audioPath)) {
    return { outputPath: videoPath, mock: true, success: true, error: 'FFmpeg ou fichiers manquants' };
  }

  const result = runFFmpeg([
    '-i', videoPath,
    '-i', audioPath,
    '-c:v', 'copy',
    '-filter_complex', `[1:a]volume=${audioVolume}[a]`,
    '-map', '0:v', '-map', '[a]',
    '-shortest',
    outputPath,
  ]);

  return {
    outputPath: result.success ? outputPath : videoPath,
    mock: !result.success,
    success: result.success,
    error: result.error,
  };
}

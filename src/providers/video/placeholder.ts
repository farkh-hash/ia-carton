import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { VideoGenParams, GeneratedAsset } from '../types.js';

export function writePlaceholderVideo(params: VideoGenParams, provider: string): GeneratedAsset {
  mkdirSync(params.outputDir, { recursive: true });
  const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-${provider}-${Date.now()}`;
  const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-${provider}-preview.html`;
  const localPath = join(params.outputDir, filename);

  const hue = (params.episodeId * 60 + params.sceneId * 30) % 360;
  const promptSnippet = params.promptVideo.slice(0, 200);

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>Scène EP${params.episodeId}-SC${params.sceneId} — ${provider}</title>
<style>
  body { margin:0; background: linear-gradient(135deg, hsl(${hue},60%,10%), hsl(${(hue+40)%360},70%,20%));
    font-family: sans-serif; color: #fff; display:flex; align-items:center; justify-content:center;
    min-height: 100vh; flex-direction: column; padding: 2rem; text-align:center; }
  .card { background: rgba(0,0,0,0.4); border-radius: 16px; padding: 2rem; max-width: 600px; border: 2px solid hsl(${hue},60%,50%); }
  h2 { color: hsl(${hue},80%,70%); margin-bottom: 1rem; }
  .badge { background: rgba(255,255,255,0.1); padding: .4rem 1rem; border-radius: 20px; font-size: .8rem; margin: .5rem; display:inline-block; }
  .prompt { background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 8px; text-align:left; font-size:.85rem; line-height:1.6; margin-top:1rem; color:#ddd; }
  .icon { font-size: 4rem; margin-bottom: 1rem; }
</style>
</head>
<body>
<div class="card">
  <div class="icon">🎬</div>
  <h2>VIDEO PLACEHOLDER</h2>
  <div class="badge">Épisode ${params.episodeId}</div>
  <div class="badge">Scène ${params.sceneId}</div>
  <div class="badge">${params.duration}s · ${params.aspectRatio}</div>
  <div class="badge">${provider}</div>
  <div class="prompt">${promptSnippet}</div>
  <p style="margin-top:1rem;color:rgba(255,255,255,.5);font-size:.8rem">
    Générer la vraie vidéo avec une clé API ${provider} dans .env
  </p>
</div>
</body>
</html>`;

  writeFileSync(localPath, html, 'utf-8');

  return {
    id, type: 'video', provider,
    localPath, prompt: params.promptVideo,
    episodeId: params.episodeId, sceneId: params.sceneId,
    generatedAt: new Date().toISOString(), isPlaceholder: true,
    metadata: { duration: params.duration, aspectRatio: params.aspectRatio, format: 'html' },
  };
}

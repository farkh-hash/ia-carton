import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { ImageGenParams, GeneratedAsset } from '../types.js';

function makeId(epId: number, sceneId: number): string {
  return `ep${String(epId).padStart(2, '0')}-sc${String(sceneId).padStart(2, '0')}-${Date.now()}`;
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max - 3) + '...' : text;
}

// Génère un SVG placeholder qui ressemble à une scène de storyboard
export function generatePlaceholderSvg(params: ImageGenParams): string {
  const { episodeId, sceneId, prompt, width, height } = params;
  const promptSnippet = truncate(prompt.replace(/[<>&"']/g, ' '), 120);
  const hue = (episodeId * 60 + sceneId * 30) % 360;
  const hue2 = (hue + 40) % 360;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="hsl(${hue},60%,15%)"/>
      <stop offset="100%" stop-color="hsl(${hue2},70%,25%)"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <!-- Cercle décoratif -->
  <circle cx="${width / 2}" cy="${height * 0.38}" r="${Math.min(width, height) * 0.18}"
    fill="none" stroke="hsl(${hue},80%,60%)" stroke-width="3" opacity="0.5"/>
  <text x="${width / 2}" y="${height * 0.38}"
    text-anchor="middle" dominant-baseline="middle"
    font-family="sans-serif" font-size="${Math.min(width, height) * 0.16}"
    fill="hsl(${hue},80%,70%)" opacity="0.7">🎬</text>
  <!-- Labels -->
  <text x="${width / 2}" y="${height * 0.60}"
    text-anchor="middle" font-family="sans-serif" font-size="${Math.min(width, height) * 0.045}"
    font-weight="bold" fill="white" opacity="0.9">
    Épisode ${episodeId} — Scène ${sceneId}
  </text>
  <text x="${width / 2}" y="${height * 0.67}"
    text-anchor="middle" font-family="sans-serif" font-size="${Math.min(width, height) * 0.032}"
    fill="rgba(255,255,255,0.6)" opacity="0.8">
    PLACEHOLDER — Générer avec IA
  </text>
  <!-- Prompt snippet (multi-lignes simulées) -->
  <foreignObject x="${width * 0.08}" y="${height * 0.73}" width="${width * 0.84}" height="${height * 0.20}">
    <p xmlns="http://www.w3.org/1999/xhtml"
      style="margin:0;font-family:sans-serif;font-size:${Math.min(width, height) * 0.025}px;
             color:rgba(255,255,255,0.5);text-align:center;line-height:1.4;overflow:hidden;">
      ${promptSnippet}
    </p>
  </foreignObject>
  <!-- Bordure décorative -->
  <rect x="4" y="4" width="${width - 8}" height="${height - 8}"
    fill="none" stroke="hsl(${hue},60%,50%)" stroke-width="2" stroke-dasharray="8,4" opacity="0.4"/>
</svg>`;
}

export function writePlaceholderImage(params: ImageGenParams, provider: string): GeneratedAsset {
  mkdirSync(params.outputDir, { recursive: true });
  const id = makeId(params.episodeId, params.sceneId);
  const filename = `ep${String(params.episodeId).padStart(2, '0')}-sc${String(params.sceneId).padStart(2, '0')}-${provider}.svg`;
  const localPath = join(params.outputDir, filename);

  writeFileSync(localPath, generatePlaceholderSvg(params), 'utf-8');

  return {
    id,
    type: 'image',
    provider,
    localPath,
    prompt: params.prompt,
    episodeId: params.episodeId,
    sceneId: params.sceneId,
    generatedAt: new Date().toISOString(),
    isPlaceholder: true,
    metadata: { width: params.width, height: params.height, format: 'svg' },
  };
}

export function writeMetadata(asset: GeneratedAsset, outputDir: string): void {
  mkdirSync(outputDir, { recursive: true });
  const metaPath = join(outputDir, `${asset.id}-meta.json`);
  writeFileSync(metaPath, JSON.stringify(asset, null, 2), 'utf-8');
}

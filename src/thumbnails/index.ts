import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Episode } from '../parser/types.js';
import type { GeneratedAsset } from '../providers/types.js';

export interface ThumbnailParams {
  episode: Episode;
  outputDir: string;
  style?: 'youtube' | 'tiktok' | 'minimal';
}

export function generateThumbnail(params: ThumbnailParams): GeneratedAsset {
  mkdirSync(params.outputDir, { recursive: true });

  const { episode, style = 'youtube' } = params;
  const hue = (episode.id * 60) % 360;
  const hue2 = (hue + 60) % 360;
  const titleClean = episode.title.replace(/^ÉPISODE\s+\d+\s*[—-]\s*/i, '');
  const epNum = String(episode.id).padStart(2, '0');
  const filename = `thumbnail-ep${epNum}-${style}.html`;
  const localPath = join(params.outputDir, filename);
  const id = `thumbnail-ep${epNum}-${Date.now()}`;

  const html = buildThumbnailHtml(episode.id, titleClean, hue, hue2, style, episode.theme ?? '');
  writeFileSync(localPath, html, 'utf-8');

  return {
    id,
    type: 'thumbnail',
    provider: 'local-html',
    localPath,
    prompt: titleClean,
    episodeId: episode.id,
    sceneId: 0,
    generatedAt: new Date().toISOString(),
    isPlaceholder: false,
    metadata: { style, width: style === 'tiktok' ? 1080 : 1280, height: style === 'tiktok' ? 1920 : 720 },
  };
}

function buildThumbnailHtml(
  epId: number,
  title: string,
  hue: number,
  hue2: number,
  style: string,
  theme: string
): string {
  const isVertical = style === 'tiktok';
  const w = isVertical ? 1080 : 1280;
  const h = isVertical ? 1920 : 720;
  const titleSize = isVertical ? '80px' : '64px';
  const memeText = addMemeText(title);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Thumbnail EP${epId} — ${title}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body {
    width:${w}px; height:${h}px; overflow:hidden;
    background: linear-gradient(135deg, hsl(${hue},70%,15%) 0%, hsl(${hue2},80%,25%) 50%, hsl(${(hue+120)%360},60%,10%) 100%);
    font-family: 'Impact', 'Arial Black', sans-serif;
    display:flex; flex-direction:column; align-items:center; justify-content:center;
    position:relative;
  }
  .bg-circles {
    position:absolute; inset:0; overflow:hidden; opacity:0.15;
  }
  .circle { position:absolute; border-radius:50%; background: hsl(${hue},80%,60%); }
  .ep-badge {
    background: hsl(${hue},80%,50%);
    color: white; font-size:${isVertical ? '48px':'36px'};
    padding: ${isVertical ? '20px 50px':'12px 35px'};
    border-radius: 60px; letter-spacing:3px;
    margin-bottom: ${isVertical ? '60px':'40px'};
    text-transform: uppercase; box-shadow: 0 4px 30px rgba(0,0,0,0.5);
  }
  .main-title {
    font-size: ${titleSize}; color: white;
    text-align:center; text-transform:uppercase;
    letter-spacing:4px; line-height:1.2;
    text-shadow: 4px 4px 0 hsl(${hue},80%,20%), -2px -2px 0 rgba(0,0,0,0.5);
    max-width: 90%; margin-bottom: ${isVertical ? '60px':'30px'};
  }
  .characters {
    font-size: ${isVertical ? '120px':'90px'};
    margin-bottom: ${isVertical ? '40px':'20px'};
  }
  .meme-text {
    font-size: ${isVertical ? '52px':'40px'}; color: #FFD700;
    text-shadow: 3px 3px 0 #000, -1px -1px 0 #000;
    text-align:center; max-width:90%; text-transform:uppercase; letter-spacing:2px;
  }
  .series-tag {
    position:absolute; bottom:${isVertical ? '80px':'40px'};
    right:${isVertical ? '60px':'40px'};
    font-size:${isVertical ? '36px':'22px'}; color:rgba(255,255,255,0.5);
    letter-spacing:2px;
  }
</style>
</head>
<body>
  <div class="bg-circles">
    <div class="circle" style="width:600px;height:600px;top:-200px;right:-200px;"></div>
    <div class="circle" style="width:400px;height:400px;bottom:-100px;left:-100px;background:hsl(${hue2},80%,60%)"></div>
  </div>
  <div class="ep-badge">Épisode ${epId}</div>
  <div class="characters">🐱⚡🐦</div>
  <div class="main-title">${escapeHtml(title)}</div>
  <div class="meme-text">${escapeHtml(memeText)}</div>
  <div class="series-tag">SAPHIR VS PIOUPIOU</div>
</body>
</html>`;
}

export function addEpisodeTitle(html: string, title: string): string {
  return html.replace('</title>', ` — ${title}</title>`);
}

export function addMemeText(episodeTitle: string): string {
  const memes: Record<string, string> = {
    'LE BALCON MAUDIT': '😂 Il a encore raté !',
    'OPÉRATION THON': '🐟 La mission impossible ratée',
    'LE DRONE APOCALYPTIQUE': '💥 L\'IA l\'a retourné contre lui',
    'LE FAUX ROI': '🐦 Pigeons : 1 — Chat : 0',
    'LE DERNIER DUEL': '👵 C\'était son balcon depuis le début',
  };
  for (const [key, meme] of Object.entries(memes)) {
    if (episodeTitle.toUpperCase().includes(key)) return meme;
  }
  return '🔥 Tu vas pas y croire !';
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function generateAllThumbnails(
  episodes: Episode[],
  outputDir: string
): GeneratedAsset[] {
  mkdirSync(outputDir, { recursive: true });
  return episodes.flatMap(ep => [
    generateThumbnail({ episode: ep, outputDir, style: 'youtube' }),
    generateThumbnail({ episode: ep, outputDir, style: 'tiktok' }),
  ]);
}

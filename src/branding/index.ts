import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

export interface BrandingCard {
  localPath: string;
  type: 'intro' | 'outro' | 'titlecard' | 'logo';
  durationSeconds: number;
}

function escapeHtml(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function generateIntroCard(outputDir: string, seriesTitle: string, durationSeconds = 3): BrandingCard {
  mkdirSync(outputDir, { recursive: true });
  const localPath = join(outputDir, 'intro-card.html');
  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Intro</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { width:1920px; height:1080px; background:#0f0f1a;
    display:flex; flex-direction:column; align-items:center; justify-content:center;
    font-family:'Impact','Arial Black',sans-serif; overflow:hidden; }
  .logo { font-size:120px; margin-bottom:30px; animation:pulse 1s infinite alternate; }
  @keyframes pulse { from { transform:scale(1); } to { transform:scale(1.08); } }
  .title { font-size:72px; color:#fff; text-transform:uppercase; letter-spacing:6px;
    text-shadow:0 0 40px #6c3fc5, 4px 4px 0 #000; text-align:center; }
  .sub { font-size:28px; color:rgba(255,255,255,0.4); letter-spacing:4px; margin-top:20px; }
  .bar { width:200px; height:4px; background:#6c3fc5; margin-top:40px; border-radius:2px; }
</style></head>
<body>
  <div class="logo">🐱⚡🐦</div>
  <div class="title">${escapeHtml(seriesTitle)}</div>
  <div class="sub">UNE SÉRIE ORIGINALE IA</div>
  <div class="bar"></div>
</body></html>`;
  writeFileSync(localPath, html, 'utf-8');
  return { localPath, type: 'intro', durationSeconds };
}

export function generateOutroCard(outputDir: string, seriesTitle: string, durationSeconds = 5): BrandingCard {
  mkdirSync(outputDir, { recursive: true });
  const localPath = join(outputDir, 'outro-card.html');
  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Outro</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { width:1920px; height:1080px; background:#0f0f1a;
    display:flex; flex-direction:column; align-items:center; justify-content:center;
    font-family:'Impact','Arial Black',sans-serif; overflow:hidden; }
  .emoji { font-size:80px; margin-bottom:24px; }
  .title { font-size:52px; color:#fff; text-transform:uppercase; letter-spacing:4px;
    text-shadow:4px 4px 0 #000; text-align:center; margin-bottom:16px; }
  .sub { font-size:28px; color:rgba(255,255,255,0.5); letter-spacing:3px; }
  .cta { margin-top:40px; font-size:32px; color:#ff6b35; letter-spacing:2px;
    text-transform:uppercase; text-shadow:2px 2px 0 #000; }
  .series { font-size:22px; color:rgba(255,255,255,0.3); margin-top:60px; letter-spacing:3px; }
</style></head>
<body>
  <div class="emoji">❤️ 🐱 ❤️</div>
  <div class="title">${escapeHtml(seriesTitle)}</div>
  <div class="sub">À SUIVRE...</div>
  <div class="cta">👍 LIKE · 🔔 ABONNEZ-VOUS · 💬 COMMENTEZ</div>
  <div class="series">Produit avec IA · Saphir vs Pioupiou</div>
</body></html>`;
  writeFileSync(localPath, html, 'utf-8');
  return { localPath, type: 'outro', durationSeconds };
}

export function addEpisodeTitleCard(
  outputDir: string,
  episodeId: number,
  episodeTitle: string,
  durationSeconds = 3
): BrandingCard {
  mkdirSync(outputDir, { recursive: true });
  const epNum = String(episodeId).padStart(2, '0');
  const localPath = join(outputDir, `titlecard-ep${epNum}.html`);
  const cleanTitle = episodeTitle.replace(/^ÉPISODE\s+\d+\s*[—-]\s*/i, '');
  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>EP${episodeId}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { width:1920px; height:1080px;
    background:linear-gradient(135deg,hsl(${(episodeId*60)%360},70%,12%) 0%,hsl(${(episodeId*60+60)%360},80%,22%) 100%);
    display:flex; flex-direction:column; align-items:center; justify-content:center;
    font-family:'Impact','Arial Black',sans-serif; overflow:hidden; }
  .ep { font-size:36px; color:rgba(255,255,255,0.5); letter-spacing:8px;
    text-transform:uppercase; margin-bottom:20px; }
  .num { font-size:180px; color:white; line-height:1;
    text-shadow:6px 6px 0 rgba(0,0,0,0.4); margin-bottom:20px; }
  .title { font-size:56px; color:#fff; text-transform:uppercase; letter-spacing:4px;
    text-shadow:4px 4px 0 rgba(0,0,0,0.5); text-align:center; max-width:80%; }
</style></head>
<body>
  <div class="ep">Épisode</div>
  <div class="num">${epNum}</div>
  <div class="title">${escapeHtml(cleanTitle)}</div>
</body></html>`;
  writeFileSync(localPath, html, 'utf-8');
  return { localPath, type: 'titlecard', durationSeconds };
}

export function addLogoPlaceholder(outputDir: string, durationSeconds = 2): BrandingCard {
  mkdirSync(outputDir, { recursive: true });
  const localPath = join(outputDir, 'logo-placeholder.html');
  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Logo</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { width:1920px; height:1080px; background:#000;
    display:flex; align-items:center; justify-content:center;
    font-family:sans-serif; }
  .logo { width:300px; height:300px; border:4px dashed rgba(255,255,255,0.2);
    border-radius:20px; display:flex; align-items:center; justify-content:center;
    color:rgba(255,255,255,0.3); font-size:24px; text-align:center; padding:20px; }
</style></head>
<body>
  <div class="logo">LOGO<br>PLACEHOLDER<br>300×300</div>
</body></html>`;
  writeFileSync(localPath, html, 'utf-8');
  return { localPath, type: 'logo', durationSeconds };
}

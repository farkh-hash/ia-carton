import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Series, Episode, Scene } from '../parser/types.js';
import { enhanceImagePrompt, enhanceVideoPrompt } from '../prompts/index.js';

function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSceneCard(scene: Scene, ep: Episode): string {
  const imgPrompt = escapeHtml(enhanceImagePrompt(scene));
  const vidPrompt = escapeHtml(enhanceVideoPrompt(scene));
  const narration = escapeHtml(scene.narration);
  const effects = scene.effects.map(e => `<li>${escapeHtml(e)}</li>`).join('');
  const decor = scene.decor.map(d => `<li>${escapeHtml(d)}</li>`).join('');

  return `
    <div class="scene-card" data-ep="${ep.id}" data-scene="${scene.id}">
      <div class="scene-header">
        <span class="scene-badge">Scène ${scene.id}</span>
        <h3 class="scene-title">${escapeHtml(scene.title)}</h3>
        <span class="scene-time">${scene.timeStart}s → ${scene.timeEnd}s</span>
      </div>

      <div class="prompt-block">
        <div class="prompt-label">Prompt Image</div>
        <p class="prompt-text" id="img-${ep.id}-${scene.id}">${imgPrompt}</p>
        <button class="copy-btn" onclick="copyText('img-${ep.id}-${scene.id}')">📋 Copier</button>
      </div>

      <div class="prompt-block">
        <div class="prompt-label">Prompt Vidéo</div>
        <p class="prompt-text" id="vid-${ep.id}-${scene.id}">${vidPrompt}</p>
        <button class="copy-btn" onclick="copyText('vid-${ep.id}-${scene.id}')">📋 Copier</button>
      </div>

      ${
        scene.narration
          ? `
      <div class="prompt-block">
        <div class="prompt-label">Narration</div>
        <p class="prompt-text narration" id="nar-${ep.id}-${scene.id}">${narration}</p>
        <button class="copy-btn" onclick="copyText('nar-${ep.id}-${scene.id}')">📋 Copier</button>
      </div>`
          : ''
      }

      ${
        effects
          ? `<div class="meta-block"><span class="meta-label">Effets</span><ul>${effects}</ul></div>`
          : ''
      }
      ${
        decor
          ? `<div class="meta-block"><span class="meta-label">Décor</span><ul>${decor}</ul></div>`
          : ''
      }
    </div>`;
}

function renderEpisodeSection(ep: Episode): string {
  const theme = ep.theme
    ? `<p class="episode-theme">${escapeHtml(ep.theme)}</p>`
    : '';
  const badge = ep.format === 'summary' ? ' <span class="format-badge">Résumé</span>' : '';
  const scenes = ep.scenes.map(s => renderSceneCard(s, ep)).join('');

  return `
  <section class="episode-section" id="ep-${ep.id}">
    <div class="episode-header">
      <h2>${escapeHtml(ep.title)}${badge}</h2>
      ${theme}
      <span class="duration-info">${ep.scenes.length} scènes · ${ep.scenes.length * 6}s</span>
    </div>
    <div class="scenes-grid">
      ${scenes}
    </div>
  </section>`;
}

function renderNavLinks(episodes: Episode[]): string {
  return episodes
    .map(
      ep =>
        `<a href="#ep-${ep.id}" class="nav-link" onclick="filterEpisode(${ep.id})">${ep.id}. ${escapeHtml(ep.title.replace(/.*—\s*/, ''))}</a>`
    )
    .join('');
}

export function exportStoryboardHtml(series: Series, outputDir: string): string {
  ensureDir(outputDir);
  const filePath = join(outputDir, 'storyboard.html');

  const totalScenes = series.episodes.reduce((a, e) => a + e.scenes.length, 0);
  const totalDuration = series.episodes.length * 30;

  const episodeSections = series.episodes.map(renderEpisodeSection).join('');
  const navLinks = renderNavLinks(series.episodes);

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Storyboard — ${escapeHtml(series.title)}</title>
  <style>
    :root {
      --primary: #6c3fc5;
      --accent: #ff6b35;
      --bg: #0f0f1a;
      --surface: #1a1a2e;
      --card: #16213e;
      --text: #e8e8f0;
      --muted: #888;
      --border: #2a2a4a;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: var(--bg); color: var(--text); line-height: 1.6; }

    /* HEADER */
    .site-header { background: linear-gradient(135deg, var(--primary), #1a0a40); padding: 2rem; text-align: center; border-bottom: 2px solid var(--accent); }
    .site-header h1 { font-size: 2rem; letter-spacing: 2px; color: #fff; text-shadow: 0 0 20px rgba(108,63,197,0.8); }
    .site-header .subtitle { color: #ccc; margin-top: 0.5rem; font-size: 0.9rem; }
    .stats { display: flex; justify-content: center; gap: 2rem; margin-top: 1rem; flex-wrap: wrap; }
    .stat { text-align: center; }
    .stat .value { font-size: 1.5rem; font-weight: bold; color: var(--accent); }
    .stat .label { font-size: 0.75rem; color: var(--muted); text-transform: uppercase; }

    /* NAV */
    .nav-bar { background: var(--surface); padding: 1rem 2rem; display: flex; gap: 1rem; flex-wrap: wrap; align-items: center; border-bottom: 1px solid var(--border); }
    .nav-bar .nav-title { font-weight: bold; color: var(--primary); margin-right: 1rem; }
    .nav-link { color: var(--text); text-decoration: none; padding: 0.3rem 0.8rem; border-radius: 20px; background: var(--card); font-size: 0.85rem; transition: background 0.2s; white-space: nowrap; }
    .nav-link:hover { background: var(--primary); }

    /* FILTER */
    .filter-bar { padding: 1rem 2rem; background: var(--bg); border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
    .filter-bar label { color: var(--muted); font-size: 0.85rem; }
    .filter-bar button { padding: 0.4rem 1rem; border: 1px solid var(--border); background: var(--card); color: var(--text); border-radius: 20px; cursor: pointer; font-size: 0.85rem; transition: all 0.2s; }
    .filter-bar button:hover, .filter-bar button.active { background: var(--primary); border-color: var(--primary); color: white; }

    /* CONTENT */
    .content { max-width: 1400px; margin: 0 auto; padding: 2rem; }

    /* EPISODE */
    .episode-section { margin-bottom: 3rem; }
    .episode-header { margin-bottom: 1.5rem; padding: 1.5rem; background: var(--surface); border-radius: 12px; border-left: 4px solid var(--accent); }
    .episode-header h2 { font-size: 1.4rem; color: #fff; }
    .episode-theme { color: var(--muted); margin-top: 0.5rem; font-style: italic; }
    .duration-info { display: inline-block; margin-top: 0.5rem; font-size: 0.8rem; background: var(--card); padding: 0.2rem 0.6rem; border-radius: 10px; color: var(--accent); }
    .format-badge { font-size: 0.65rem; background: #2a4a2a; color: #7aff7a; padding: 0.2rem 0.5rem; border-radius: 8px; vertical-align: middle; margin-left: 0.5rem; }

    /* SCENES GRID */
    .scenes-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 1.5rem; }

    /* SCENE CARD */
    .scene-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 1.5rem; transition: transform 0.2s, box-shadow 0.2s; }
    .scene-card:hover { transform: translateY(-2px); box-shadow: 0 8px 32px rgba(108,63,197,0.3); }
    .scene-header { display: flex; align-items: center; gap: 0.8rem; margin-bottom: 1rem; flex-wrap: wrap; }
    .scene-badge { background: var(--primary); color: white; padding: 0.2rem 0.6rem; border-radius: 8px; font-size: 0.75rem; font-weight: bold; }
    .scene-title { flex: 1; font-size: 0.95rem; color: #ccc; }
    .scene-time { font-size: 0.75rem; color: var(--accent); background: rgba(255,107,53,0.1); padding: 0.2rem 0.5rem; border-radius: 6px; }

    /* PROMPT BLOCK */
    .prompt-block { margin-bottom: 1rem; }
    .prompt-label { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 1px; color: var(--primary); font-weight: bold; margin-bottom: 0.3rem; }
    .prompt-text { font-size: 0.85rem; color: var(--text); background: rgba(255,255,255,0.03); padding: 0.8rem; border-radius: 8px; border: 1px solid var(--border); line-height: 1.5; }
    .prompt-text.narration { font-style: italic; color: #d4b8ff; }
    .copy-btn { margin-top: 0.4rem; padding: 0.3rem 0.8rem; background: transparent; border: 1px solid var(--border); color: var(--muted); border-radius: 6px; cursor: pointer; font-size: 0.75rem; transition: all 0.2s; }
    .copy-btn:hover { background: var(--primary); border-color: var(--primary); color: white; }
    .copy-btn.copied { background: #1a4a1a; border-color: #7aff7a; color: #7aff7a; }

    /* META BLOCK */
    .meta-block { margin-top: 0.8rem; }
    .meta-label { font-size: 0.7rem; text-transform: uppercase; color: var(--muted); font-weight: bold; }
    .meta-block ul { list-style: none; margin-top: 0.3rem; display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .meta-block ul li { font-size: 0.75rem; background: rgba(255,255,255,0.05); padding: 0.2rem 0.5rem; border-radius: 10px; color: #bbb; }

    /* TOAST */
    .toast { position: fixed; bottom: 2rem; right: 2rem; background: var(--primary); color: white; padding: 0.8rem 1.5rem; border-radius: 8px; opacity: 0; transition: opacity 0.3s; pointer-events: none; z-index: 1000; }
    .toast.show { opacity: 1; }

    /* HIDDEN */
    .episode-section.hidden { display: none; }

    @media (max-width: 600px) {
      .scenes-grid { grid-template-columns: 1fr; }
      .stats { gap: 1rem; }
    }
  </style>
</head>
<body>

<header class="site-header">
  <h1>${escapeHtml(series.title)}</h1>
  <p class="subtitle">${escapeHtml(series.season)} · ${escapeHtml(series.style)}</p>
  <div class="stats">
    <div class="stat"><div class="value">${series.episodes.length}</div><div class="label">Épisodes</div></div>
    <div class="stat"><div class="value">${totalScenes}</div><div class="label">Scènes</div></div>
    <div class="stat"><div class="value">${totalDuration}s</div><div class="label">Durée totale</div></div>
    <div class="stat"><div class="value">4K 9:16</div><div class="label">Format</div></div>
  </div>
</header>

<nav class="nav-bar">
  <span class="nav-title">Épisodes</span>
  ${navLinks}
</nav>

<div class="filter-bar">
  <label>Filtrer :</label>
  <button class="active" onclick="filterEpisode(0)">Tous</button>
  ${series.episodes.map(ep => `<button onclick="filterEpisode(${ep.id})">Ép. ${ep.id}</button>`).join('')}
</div>

<main class="content">
  ${episodeSections}
</main>

<div class="toast" id="toast">✅ Copié !</div>

<script>
function copyText(id) {
  const el = document.getElementById(id);
  if (!el) return;
  navigator.clipboard.writeText(el.textContent || '').then(() => {
    const btn = el.nextElementSibling;
    if (btn) { btn.textContent = '✅ Copié!'; btn.classList.add('copied'); setTimeout(() => { btn.textContent = '📋 Copier'; btn.classList.remove('copied'); }, 2000); }
    const toast = document.getElementById('toast');
    if (toast) { toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2000); }
  });
}

function filterEpisode(id) {
  document.querySelectorAll('.filter-bar button').forEach(b => b.classList.remove('active'));
  const sections = document.querySelectorAll('.episode-section');
  if (id === 0) {
    sections.forEach(s => s.classList.remove('hidden'));
    document.querySelector('.filter-bar button')?.classList.add('active');
  } else {
    sections.forEach(s => {
      if (s.id === 'ep-' + id) { s.classList.remove('hidden'); }
      else { s.classList.add('hidden'); }
    });
    const btns = document.querySelectorAll('.filter-bar button');
    btns.forEach(b => { if (b.textContent?.trim() === 'Ép. ' + id) b.classList.add('active'); });
  }
}
</script>

</body>
</html>`;

  writeFileSync(filePath, html, 'utf-8');
  return filePath;
}

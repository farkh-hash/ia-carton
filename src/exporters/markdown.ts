import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Series } from '../parser/types.js';

function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
}

function formatDate(): string {
  return new Date().toISOString().split('T')[0];
}

export function exportProductionPlan(series: Series, outputDir: string): string {
  ensureDir(outputDir);
  const filePath = join(outputDir, 'production-plan.md');
  const date = formatDate();

  const lines: string[] = [
    `# Plan de Production — ${series.title}`,
    '',
    `**Date de génération :** ${date}`,
    `**Saison :** ${series.season}`,
    `**Format :** ${series.format}`,
    `**Structure :** ${series.structure}`,
    `**Rendu :** ${series.render}`,
    '',
    '---',
    '',
    '## Résumé exécutif',
    '',
    `Ce plan couvre la production complète de **${series.episodes.length} épisodes** de la série "${series.title}".`,
    `Chaque épisode dure **30 secondes**, composé de **5 scènes de 6 secondes**.`,
    `Durée totale de la saison : **${series.episodes.length * 30} secondes (${Math.round(series.episodes.length * 30 / 60)} min 30s)**.`,
    '',
    '---',
    '',
    '## Personnages',
    '',
  ];

  for (const char of series.characters) {
    lines.push(`### ${char.name}`);
    for (const trait of char.traits) {
      lines.push(`- ${trait}`);
    }
    lines.push('');
  }

  lines.push('---', '', '## Épisodes', '');

  for (const ep of series.episodes) {
    lines.push(`### Épisode ${ep.id} — ${ep.title}`);
    if (ep.theme) {
      lines.push(`> ${ep.theme}`);
    }
    lines.push('');
    lines.push(`| # | Scène | Durée | Narration |`);
    lines.push(`|---|-------|-------|-----------|`);
    for (const scene of ep.scenes) {
      const narration = scene.narration.slice(0, 60) + (scene.narration.length > 60 ? '…' : '');
      lines.push(
        `| ${scene.id} | ${scene.title.replace(/.*—\s*/, '')} | ${scene.timeStart}s→${scene.timeEnd}s | ${narration} |`
      );
    }
    lines.push('');
  }

  lines.push(
    '---',
    '',
    '## Outils de production recommandés',
    '',
    '### Génération image',
    '- Midjourney v6 / DALL-E 3 (prompts fournis dans `prompts-image.txt`)',
    '- ComfyUI avec modèle Pixar 3D LoRA',
    '',
    '### Génération vidéo',
    '- **Runway ML Gen-3** — meilleure cohérence de personnage',
    '- **Pika Labs** — effets cartoon rapides',
    '- **Luma AI Dream Machine** — mouvements fluides',
    '',
    '### Voix-off',
    '- **ElevenLabs** — voix françaises HD (prompts dans `narration.txt`)',
    '- **Coqui TTS** — solution open-source locale',
    '',
    '### Montage',
    '- CapCut (TikTok natif)',
    '- DaVinci Resolve (version finale 4K)',
    '',
    '---',
    '',
    '## Fichiers exportés',
    '',
    '| Fichier | Description |',
    '|---------|-------------|',
    '| `series.json` | Métadonnées de la série |',
    '| `episode-01.json` … `episode-05.json` | Données structurées par épisode |',
    '| `prompts-image.txt` | Prompts image optimisés |',
    '| `prompts-video.txt` | Prompts vidéo (Runway/Pika/Luma) |',
    '| `narration.txt` | Scripts voix-off (ElevenLabs) |',
    '| `storyboard.html` | Interface visuelle interactive |',
    '| `production-plan.md` | Ce document |',
    '',
    '---',
    '',
    `*Généré par saphir-pipeline le ${date}*`,
  );

  writeFileSync(filePath, lines.join('\n'), 'utf-8');
  return filePath;
}

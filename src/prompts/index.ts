import type { Scene, Episode, Series } from '../parser/types.js';

const STYLE_SUFFIX =
  'style Pixar ultra détaillé, cartoon 3D cinématographique, lumière cinéma, ' +
  'profondeur de champ, rendu 4K, animation exagérée slapstick, humour TikTok';

const CHARACTER_CONTEXT =
  'Saphir le chat roux dramatique aux yeux dorés, ' +
  'Pioupiou le pigeon troll calme avec lunettes pixel noires';

export function enhanceImagePrompt(scene: Scene): string {
  let base = scene.promptImage.trim();
  if (!base) {
    base = `${scene.title}, scène d'animation cartoon`;
  }
  // Ajoute contexte personnages si absent
  if (!base.toLowerCase().includes('saphir') && !base.toLowerCase().includes('pioupiou')) {
    base = `${base}, ${CHARACTER_CONTEXT}`;
  }
  // Ajoute style si absent
  if (!base.toLowerCase().includes('pixar') && !base.toLowerCase().includes('3d')) {
    base = `${base}, ${STYLE_SUFFIX}`;
  }
  return base;
}

export function enhanceVideoPrompt(scene: Scene): string {
  const imageBase = enhanceImagePrompt(scene);
  const effectsStr =
    scene.effects.length > 0
      ? scene.effects.slice(0, 4).join(', ')
      : 'mouvement fluide, animation dynamique';
  const decorStr =
    scene.decor.length > 0 ? scene.decor.slice(0, 2).join(', ') : '';

  const parts = [
    imageBase,
    `Décor: ${decorStr || 'balcon parisien, Paris urbain'}`,
    `Effets: ${effectsStr}`,
    'Durée: 6 secondes',
    'Format: 9:16 vertical TikTok',
    '24 fps, mouvement caméra cinématique',
  ];
  return parts.join(' | ');
}

export function enhanceNarration(scene: Scene, episodeTitle: string): string {
  const narration = scene.narration.trim();
  if (!narration) return '';
  return `[Épisode: ${episodeTitle} | Scène ${scene.id} | ${scene.timeStart}s→${scene.timeEnd}s]\n« ${narration} »`;
}

export function buildImagePromptsFile(series: Series): string {
  const lines: string[] = [
    `# PROMPTS IMAGE — ${series.title}`,
    `# ${series.season} | Généré automatiquement par saphir-pipeline`,
    '',
  ];

  for (const ep of series.episodes) {
    lines.push(`## ${ep.title}`);
    lines.push('');
    for (const scene of ep.scenes) {
      const sceneLabel = scene.title.replace(/^Scène\s+\d+\s*[—-]\s*/i, '');
      lines.push(`### Scène ${scene.id} — ${sceneLabel}`);
      lines.push(`[${scene.timeStart}s → ${scene.timeEnd}s]`);
      lines.push('');
      lines.push(enhanceImagePrompt(scene));
      lines.push('');
      lines.push('---');
      lines.push('');
    }
  }
  return lines.join('\n');
}

export function buildVideoPromptsFile(series: Series): string {
  const lines: string[] = [
    `# PROMPTS VIDÉO — ${series.title}`,
    `# ${series.season} | Généré automatiquement par saphir-pipeline`,
    '# Compatible: Runway ML, Pika Labs, Luma AI Dream Machine',
    '',
  ];

  for (const ep of series.episodes) {
    lines.push(`## ${ep.title}`);
    lines.push('');
    for (const scene of ep.scenes) {
      const sceneLabel = scene.title.replace(/^Scène\s+\d+\s*[—-]\s*/i, '');
      lines.push(`### Scène ${scene.id} — ${sceneLabel}`);
      lines.push(`[${scene.timeStart}s → ${scene.timeEnd}s]`);
      lines.push('');
      lines.push(enhanceVideoPrompt(scene));
      lines.push('');
      lines.push('---');
      lines.push('');
    }
  }
  return lines.join('\n');
}

export function buildNarrationFile(series: Series): string {
  const lines: string[] = [
    `# NARRATION / VOIX-OFF — ${series.title}`,
    `# ${series.season} | Généré automatiquement par saphir-pipeline`,
    '# Compatible: ElevenLabs, Murf AI, Coqui TTS',
    '',
  ];

  for (const ep of series.episodes) {
    lines.push(`## ${ep.title}`);
    lines.push('');
    for (const scene of ep.scenes) {
      if (scene.narration) {
        lines.push(enhanceNarration(scene, ep.title));
        lines.push('');
      }
    }
    lines.push('---');
    lines.push('');
  }
  return lines.join('\n');
}

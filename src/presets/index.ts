import type { Preset, ToolName } from '../parser/types.js';

export const PRESETS: Preset[] = [
  {
    id: 'runway',
    name: 'Runway Gen-3 Alpha',
    imagePromptSuffix: '',
    videoPromptSuffix:
      'cinematic camera motion, smooth 3D animation, 24fps, 6 seconds, vertical 9:16, high fidelity',
    maxPromptLength: 500,
    aspectRatio: '9:16',
    notes: 'Meilleure cohérence de personnage. Idéal pour scènes avec dialogue et mouvement expressif.',
    supportsVideo: true,
    supportsImage: false,
  },
  {
    id: 'pika',
    name: 'Pika Labs 1.5',
    imagePromptSuffix: '--ar 9:16 --motion 5',
    videoPromptSuffix:
      'dynamic cartoon motion, exaggerated slapstick animation, TikTok viral style, fast cuts',
    maxPromptLength: 350,
    aspectRatio: '9:16',
    notes: 'Excellent pour effets cartoon et transitions rapides. Style TikTok natif.',
    supportsVideo: true,
    supportsImage: false,
  },
  {
    id: 'luma',
    name: 'Luma AI Dream Machine',
    imagePromptSuffix: '',
    videoPromptSuffix:
      'fluid movement, realistic physics simulation, cinematic 6s clip, smooth interpolation',
    maxPromptLength: 400,
    aspectRatio: '16:9',
    notes: 'Meilleurs mouvements fluides. Préférer pour scènes d\'action et poursuites.',
    supportsVideo: true,
    supportsImage: false,
  },
  {
    id: 'midjourney',
    name: 'Midjourney v6',
    imagePromptSuffix: '--ar 9:16 --style raw --q 2 --v 6',
    videoPromptSuffix: '',
    maxPromptLength: 600,
    aspectRatio: '9:16',
    notes: 'Qualité image Pixar exceptionnelle. Génération image uniquement.',
    supportsVideo: false,
    supportsImage: true,
  },
  {
    id: 'comfyui',
    name: 'ComfyUI + Pixar 3D LoRA',
    imagePromptSuffix:
      ', pixar 3d style, high quality render, detailed fur texture, masterpiece, best quality, ultra detailed',
    videoPromptSuffix: '',
    maxPromptLength: 1000,
    aspectRatio: '9:16',
    notes: 'Solution 100% locale. Utiliser avec LoRA Pixar 3D + SDXL ou Flux.',
    supportsVideo: false,
    supportsImage: true,
  },
];

export function getPreset(id: ToolName): Preset {
  const preset = PRESETS.find(p => p.id === id);
  if (!preset) throw new Error(`Preset inconnu : ${id}`);
  return preset;
}

export function applyPresetToImagePrompt(prompt: string, preset: Preset): string {
  let result = prompt.trim();
  if (preset.imagePromptSuffix) {
    result = `${result} ${preset.imagePromptSuffix}`;
  }
  if (preset.maxPromptLength && result.length > preset.maxPromptLength) {
    result = result.slice(0, preset.maxPromptLength - 3) + '...';
  }
  return result;
}

export function applyPresetToVideoPrompt(prompt: string, preset: Preset): string {
  let result = prompt.trim();
  if (preset.videoPromptSuffix) {
    result = `${result} | ${preset.videoPromptSuffix}`;
  }
  if (preset.maxPromptLength && result.length > preset.maxPromptLength) {
    result = result.slice(0, preset.maxPromptLength - 3) + '...';
  }
  return result;
}

import { describe, it, expect } from 'vitest';
import {
  PRESETS,
  getPreset,
  applyPresetToImagePrompt,
  applyPresetToVideoPrompt,
} from '../src/presets/index.js';

describe('PRESETS — structure', () => {
  it('contient 5 presets', () => {
    expect(PRESETS).toHaveLength(5);
  });

  it('chaque preset a les propriétés requises', () => {
    for (const p of PRESETS) {
      expect(p).toHaveProperty('id');
      expect(p).toHaveProperty('name');
      expect(p).toHaveProperty('aspectRatio');
      expect(p).toHaveProperty('maxPromptLength');
      expect(p).toHaveProperty('supportsVideo');
      expect(p).toHaveProperty('supportsImage');
      expect(typeof p.maxPromptLength).toBe('number');
    }
  });

  it('contient runway, pika, luma, midjourney, comfyui', () => {
    const ids = PRESETS.map(p => p.id);
    expect(ids).toContain('runway');
    expect(ids).toContain('pika');
    expect(ids).toContain('luma');
    expect(ids).toContain('midjourney');
    expect(ids).toContain('comfyui');
  });

  it('runway supporte la vidéo', () => {
    expect(getPreset('runway').supportsVideo).toBe(true);
  });

  it('midjourney supporte uniquement les images', () => {
    const mj = getPreset('midjourney');
    expect(mj.supportsImage).toBe(true);
    expect(mj.supportsVideo).toBe(false);
  });
});

describe('getPreset', () => {
  it('retourne le bon preset', () => {
    const p = getPreset('comfyui');
    expect(p.name).toContain('ComfyUI');
  });

  it('lève une erreur pour un ID inconnu', () => {
    // @ts-expect-error test intentionnel
    expect(() => getPreset('inexistant')).toThrow();
  });
});

describe('applyPresetToImagePrompt', () => {
  const basePrompt = 'Un chat roux sur un balcon parisien, style cartoon.';

  it('midjourney ajoute le suffixe --ar 9:16', () => {
    const result = applyPresetToImagePrompt(basePrompt, getPreset('midjourney'));
    expect(result).toContain('--ar 9:16');
  });

  it('comfyui ajoute pixar 3d style', () => {
    const result = applyPresetToImagePrompt(basePrompt, getPreset('comfyui'));
    expect(result.toLowerCase()).toContain('pixar');
  });

  it('runway ne modifie pas le prompt image', () => {
    const result = applyPresetToImagePrompt(basePrompt, getPreset('runway'));
    expect(result.trim()).toBe(basePrompt.trim());
  });

  it('tronque les prompts trop longs', () => {
    const longPrompt = 'a'.repeat(2000);
    const result = applyPresetToImagePrompt(longPrompt, getPreset('midjourney'));
    expect(result.length).toBeLessThanOrEqual(getPreset('midjourney').maxPromptLength);
  });
});

describe('applyPresetToVideoPrompt', () => {
  const basePrompt = 'Saphir surgit sur le balcon, animation cartoon exagérée.';

  it('runway ajoute le suffixe vidéo', () => {
    const result = applyPresetToVideoPrompt(basePrompt, getPreset('runway'));
    expect(result).toContain('cinematic');
  });

  it('pika ajoute TikTok style', () => {
    const result = applyPresetToVideoPrompt(basePrompt, getPreset('pika'));
    expect(result.toLowerCase()).toContain('tiktok');
  });

  it('midjourney ne modifie pas le prompt vidéo (imageOnly)', () => {
    const result = applyPresetToVideoPrompt(basePrompt, getPreset('midjourney'));
    expect(result.trim()).toBe(basePrompt.trim());
  });

  it('tronque les prompts trop longs', () => {
    const longPrompt = 'b'.repeat(2000);
    const result = applyPresetToVideoPrompt(longPrompt, getPreset('runway'));
    expect(result.length).toBeLessThanOrEqual(getPreset('runway').maxPromptLength);
  });
});

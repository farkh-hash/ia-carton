import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { IImageProvider, ImageGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderImage, writeMetadata } from './placeholder.js';

export class ComfyUIProvider implements IImageProvider {
  readonly id = 'comfyui';
  readonly name = 'ComfyUI (local)';

  isAvailable(config: ProviderConfig): boolean {
    return !!(config.baseUrl && config.baseUrl !== 'http://localhost:8188');
  }

  async generate(params: ImageGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderImage(params, this.id);
    }

    const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-comfyui-${Date.now()}`;
    const baseUrl = config.baseUrl ?? 'http://localhost:8188';

    try {
      // Prompt ComfyUI simplifié (workflow minimal texte→image)
      const workflow = {
        prompt: {
          '3': { class_type: 'KSampler', inputs: { seed: Math.floor(Math.random() * 1e9), steps: 20, cfg: 7, sampler_name: 'euler', scheduler: 'normal', denoise: 1, model: ['4', 0], positive: ['6', 0], negative: ['7', 0], latent_image: ['5', 0] } },
          '4': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: config.model ?? 'v1-5-pruned-emaonly.ckpt' } },
          '5': { class_type: 'EmptyLatentImage', inputs: { width: params.width, height: params.height, batch_size: 1 } },
          '6': { class_type: 'CLIPTextEncode', inputs: { text: params.prompt, clip: ['4', 1] } },
          '7': { class_type: 'CLIPTextEncode', inputs: { text: params.negativePrompt ?? 'ugly, low quality', clip: ['4', 1] } },
          '8': { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['4', 2] } },
          '9': { class_type: 'SaveImage', inputs: { filename_prefix: 'saphir', images: ['8', 0] } },
        },
      };

      const res = await fetch(`${baseUrl}/prompt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflow),
        signal: AbortSignal.timeout(config.timeout ?? 60000),
      });

      if (!res.ok) throw new Error(`ComfyUI error: ${res.status}`);
      const data = await res.json() as { prompt_id?: string };
      const promptId = data.prompt_id ?? 'unknown';

      mkdirSync(params.outputDir, { recursive: true });
      const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-comfyui-${promptId}.pending`;
      const localPath = join(params.outputDir, filename);
      writeFileSync(localPath, JSON.stringify({ promptId, status: 'queued' }), 'utf-8');

      return {
        id, type: 'image', provider: this.id, localPath,
        prompt: params.prompt, episodeId: params.episodeId, sceneId: params.sceneId,
        generatedAt: new Date().toISOString(), isPlaceholder: false,
        metadata: { promptId, status: 'queued', baseUrl },
      };
    } catch {
      return writePlaceholderImage(params, `${this.id}-error`);
    }
  }

  async generateBatch(params: ImageGenParams[], config: ProviderConfig): Promise<GeneratedAsset[]> {
    const results: GeneratedAsset[] = [];
    for (const p of params) {
      results.push(await this.generate(p, config));
    }
    return results;
  }

  saveMetadata(asset: GeneratedAsset, outputDir: string): void {
    writeMetadata(asset, outputDir);
  }
}

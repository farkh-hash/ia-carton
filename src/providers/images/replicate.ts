import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { IImageProvider, ImageGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderImage, writeMetadata } from './placeholder.js';

export class ReplicateImageProvider implements IImageProvider {
  readonly id = 'replicate';
  readonly name = 'Replicate (SDXL / Flux)';

  isAvailable(config: ProviderConfig): boolean {
    return !!config.apiKey;
  }

  async generate(params: ImageGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderImage(params, this.id);
    }

    const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-replicate-${Date.now()}`;
    const model = config.model ?? 'black-forest-labs/flux-schnell';
    try {
      const res = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
        method: 'POST',
        headers: {
          'Authorization': `Token ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: {
            prompt: params.prompt,
            negative_prompt: params.negativePrompt ?? 'ugly, blurry, low quality',
            width: params.width, height: params.height,
          },
        }),
        signal: AbortSignal.timeout(config.timeout ?? 60000),
      });

      if (!res.ok) throw new Error(`Replicate API error: ${res.status}`);
      const prediction = await res.json() as { output?: string[] };
      const url = prediction.output?.[0] ?? '';

      mkdirSync(params.outputDir, { recursive: true });
      const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-replicate.url`;
      const localPath = join(params.outputDir, filename);
      writeFileSync(localPath, url, 'utf-8');

      return {
        id, type: 'image', provider: this.id, localPath, remoteUrl: url,
        prompt: params.prompt, episodeId: params.episodeId, sceneId: params.sceneId,
        generatedAt: new Date().toISOString(), isPlaceholder: false,
        metadata: { model },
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

import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { IImageProvider, ImageGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderImage, writeMetadata } from './placeholder.js';

export class StabilityImageProvider implements IImageProvider {
  readonly id = 'stability';
  readonly name = 'Stability AI (SDXL)';

  isAvailable(config: ProviderConfig): boolean {
    return !!config.apiKey;
  }

  async generate(params: ImageGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderImage(params, this.id);
    }

    const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-stability-${Date.now()}`;
    try {
      const formData = new FormData();
      formData.append('prompt', params.prompt);
      if (params.negativePrompt) formData.append('negative_prompt', params.negativePrompt);
      formData.append('output_format', 'png');

      const res = await fetch('https://api.stability.ai/v2beta/stable-image/generate/core', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Accept': 'image/*',
        },
        body: formData,
        signal: AbortSignal.timeout(config.timeout ?? 60000),
      });

      if (!res.ok) throw new Error(`Stability API error: ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());

      mkdirSync(params.outputDir, { recursive: true });
      const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-stability.png`;
      const localPath = join(params.outputDir, filename);
      writeFileSync(localPath, buffer);

      return {
        id, type: 'image', provider: this.id, localPath,
        prompt: params.prompt, episodeId: params.episodeId, sceneId: params.sceneId,
        generatedAt: new Date().toISOString(), isPlaceholder: false,
        metadata: { format: 'png' },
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

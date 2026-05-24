import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { IImageProvider, ImageGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderImage, writeMetadata } from './placeholder.js';

export class OpenAIImageProvider implements IImageProvider {
  readonly id = 'openai';
  readonly name = 'OpenAI DALL-E 3';

  isAvailable(config: ProviderConfig): boolean {
    return !!config.apiKey;
  }

  async generate(params: ImageGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderImage(params, this.id);
    }

    const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-openai-${Date.now()}`;
    try {
      const res = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: config.model ?? 'dall-e-3',
          prompt: params.prompt,
          size: `${params.width}x${params.height}`,
          quality: 'hd',
          response_format: 'url',
          n: 1,
        }),
        signal: AbortSignal.timeout(config.timeout ?? 60000),
      });

      if (!res.ok) throw new Error(`OpenAI API error: ${res.status} ${res.statusText}`);

      const data = await res.json() as { data: Array<{ url: string }> };
      const url = data.data[0]?.url ?? '';

      mkdirSync(params.outputDir, { recursive: true });
      const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-openai.url`;
      const localPath = join(params.outputDir, filename);
      writeFileSync(localPath, url, 'utf-8');

      return {
        id, type: 'image', provider: this.id, localPath, remoteUrl: url,
        prompt: params.prompt, episodeId: params.episodeId, sceneId: params.sceneId,
        generatedAt: new Date().toISOString(), isPlaceholder: false,
        metadata: { model: config.model ?? 'dall-e-3', size: `${params.width}x${params.height}` },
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
